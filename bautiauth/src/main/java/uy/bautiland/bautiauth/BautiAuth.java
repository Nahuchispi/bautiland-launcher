package uy.bautiland.bautiauth;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.google.gson.JsonObject;
import com.google.gson.reflect.TypeToken;
import com.mojang.brigadier.arguments.StringArgumentType;
import com.mojang.logging.LogUtils;
import net.minecraft.commands.Commands;
import net.minecraft.network.FriendlyByteBuf;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.player.Player;
import net.minecraftforge.common.MinecraftForge;
import net.minecraftforge.event.CommandEvent;
import net.minecraftforge.event.RegisterCommandsEvent;
import net.minecraftforge.event.ServerChatEvent;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.event.entity.living.LivingAttackEvent;
import net.minecraftforge.event.entity.player.AttackEntityEvent;
import net.minecraftforge.event.entity.player.PlayerEvent;
import net.minecraftforge.event.entity.player.PlayerInteractEvent;
import net.minecraftforge.event.level.BlockEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.fml.loading.FMLPaths;
import net.minecraftforge.network.NetworkDirection;
import net.minecraftforge.network.NetworkEvent;
import net.minecraftforge.network.NetworkRegistry;
import net.minecraftforge.network.PacketDistributor;
import net.minecraftforge.network.simple.SimpleChannel;
import org.slf4j.Logger;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.io.Reader;
import java.io.Writer;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Supplier;

/**
 * BautiAuth: login con clave para el server no premium de BautiLand.
 *
 * El launcher guarda en config/bautiauth-client.json una clave derivada
 * (SHA-256 de "bautiland|nick|contraseña"), nunca la contraseña.
 * Al entrar, el server manda un desafio aleatorio y el cliente responde con
 * HMAC-SHA256(clave, desafio). La primera vez que entra un nick, el server
 * guarda su clave (registro). Hasta validar, el jugador no puede moverse,
 * romper, atacar, escribir ni usar comandos, y a los 30 s lo saca.
 */
@Mod(BautiAuth.MODID)
public class BautiAuth {
    public static final String MODID = "bautiauth";
    private static final Logger LOG = LogUtils.getLogger();
    private static final String PROTOCOL = "1";
    private static final long TIMEOUT_MS = 30_000L;
    private static final Gson GSON = new GsonBuilder().setPrettyPrinting().create();
    private static final SecureRandom RNG = new SecureRandom();

    public static final SimpleChannel CHANNEL = NetworkRegistry.newSimpleChannel(
            new ResourceLocation(MODID, "main"), () -> PROTOCOL, PROTOCOL::equals, PROTOCOL::equals);

    private static final Map<UUID, Pending> PENDING = new ConcurrentHashMap<>();
    private static Map<String, String> users = null; // nick (minusculas) -> clave base64

    private record Pending(byte[] nonce, double x, double y, double z, long since) {}

    public BautiAuth() {
        CHANNEL.registerMessage(0, Challenge.class, Challenge::encode, Challenge::decode, Challenge::handle,
                Optional.of(NetworkDirection.PLAY_TO_CLIENT));
        CHANNEL.registerMessage(1, Response.class, Response::encode, Response::decode, Response::handle,
                Optional.of(NetworkDirection.PLAY_TO_SERVER));
        MinecraftForge.EVENT_BUS.register(this);
    }

    // ---------------------------------------------------------------- paquetes

    public record Challenge(byte[] nonce, boolean registered) {
        static void encode(Challenge m, FriendlyByteBuf b) { b.writeByteArray(m.nonce); b.writeBoolean(m.registered); }
        static Challenge decode(FriendlyByteBuf b) { return new Challenge(b.readByteArray(64), b.readBoolean()); }
        static void handle(Challenge m, Supplier<NetworkEvent.Context> ctx) {
            ctx.get().enqueueWork(() -> {
                byte[] key = readClientKey();
                if (key == null) {
                    CHANNEL.sendToServer(new Response(new byte[0], new byte[0]));
                    return;
                }
                byte[] proof = hmac(key, m.nonce);
                CHANNEL.sendToServer(new Response(proof, m.registered ? new byte[0] : key));
            });
            ctx.get().setPacketHandled(true);
        }
    }

    public record Response(byte[] proof, byte[] key) {
        static void encode(Response m, FriendlyByteBuf b) { b.writeByteArray(m.proof); b.writeByteArray(m.key); }
        static Response decode(FriendlyByteBuf b) { return new Response(b.readByteArray(64), b.readByteArray(64)); }
        static void handle(Response m, Supplier<NetworkEvent.Context> ctx) {
            ServerPlayer sp = ctx.get().getSender();
            ctx.get().enqueueWork(() -> { if (sp != null) onResponse(sp, m); });
            ctx.get().setPacketHandled(true);
        }
    }

    // ---------------------------------------------------------------- cliente

    private static byte[] readClientKey() {
        Path f = FMLPaths.CONFIGDIR.get().resolve("bautiauth-client.json");
        try (Reader r = Files.newBufferedReader(f, StandardCharsets.UTF_8)) {
            JsonObject o = GSON.fromJson(r, JsonObject.class);
            if (o == null || !o.has("key")) return null;
            byte[] k = Base64.getDecoder().decode(o.get("key").getAsString());
            return k.length == 32 ? k : null;
        } catch (Exception e) {
            LOG.warn("[BautiAuth] No hay credenciales del launcher: {}", e.toString());
            return null;
        }
    }

    // ---------------------------------------------------------------- server

    private static Path usersFile() { return FMLPaths.CONFIGDIR.get().resolve("bautiauth-users.json"); }

    private static synchronized Map<String, String> users() {
        if (users == null) {
            users = new HashMap<>();
            Path f = usersFile();
            if (Files.exists(f)) {
                try (Reader r = Files.newBufferedReader(f, StandardCharsets.UTF_8)) {
                    Map<String, String> m = GSON.fromJson(r, new TypeToken<Map<String, String>>() {}.getType());
                    if (m != null) users.putAll(m);
                } catch (Exception e) {
                    LOG.error("[BautiAuth] No se pudo leer {}", f, e);
                }
            }
        }
        return users;
    }

    private static synchronized void saveUsers() {
        try (Writer w = Files.newBufferedWriter(usersFile(), StandardCharsets.UTF_8)) {
            GSON.toJson(new TreeMap<>(users()), w);
        } catch (Exception e) {
            LOG.error("[BautiAuth] No se pudo guardar {}", usersFile(), e);
        }
    }

    private static String nick(ServerPlayer sp) { return sp.getGameProfile().getName().toLowerCase(Locale.ROOT); }

    private static boolean isPending(Player p) { return p instanceof ServerPlayer && PENDING.containsKey(p.getUUID()); }

    private static void onResponse(ServerPlayer sp, Response m) {
        Pending p = PENDING.get(sp.getUUID());
        if (p == null) return;
        if (m.proof.length == 0) {
            kick(sp, "Entrá con el launcher de BautiLand (no encontramos tu cuenta).");
            return;
        }
        String nick = nick(sp);
        String stored = users().get(nick);
        if (stored != null) {
            byte[] expected = hmac(Base64.getDecoder().decode(stored), p.nonce);
            if (MessageDigest.isEqual(expected, m.proof)) {
                PENDING.remove(sp.getUUID());
                sp.sendSystemMessage(Component.literal("§a[BautiLand] Sesión iniciada. ¡Bienvenido!"));
            } else {
                LOG.warn("[BautiAuth] Clave incorrecta para {}", nick);
                kick(sp, "Clave incorrecta para " + sp.getGameProfile().getName()
                        + ". Si es tu nick, pedile a un admin que lo resetee.");
            }
        } else {
            if (m.key.length != 32 || !MessageDigest.isEqual(hmac(m.key, p.nonce), m.proof)) {
                kick(sp, "No se pudo registrar tu cuenta. Volvé a entrar desde el launcher.");
                return;
            }
            users().put(nick, Base64.getEncoder().encodeToString(m.key));
            saveUsers();
            PENDING.remove(sp.getUUID());
            LOG.info("[BautiAuth] Cuenta registrada: {}", nick);
            sp.sendSystemMessage(Component.literal("§a[BautiLand] Cuenta creada y sesión iniciada. ¡Bienvenido!"));
        }
    }

    private static void kick(ServerPlayer sp, String why) {
        PENDING.remove(sp.getUUID());
        sp.connection.disconnect(Component.literal(why));
    }

    @SubscribeEvent
    public void onLogin(PlayerEvent.PlayerLoggedInEvent e) {
        if (!(e.getEntity() instanceof ServerPlayer sp)) return;
        if (!sp.server.isDedicatedServer()) return; // un mundo de un jugador no necesita login
        byte[] nonce = new byte[32];
        RNG.nextBytes(nonce);
        PENDING.put(sp.getUUID(), new Pending(nonce, sp.getX(), sp.getY(), sp.getZ(), System.currentTimeMillis()));
        boolean registered = users().containsKey(nick(sp));
        CHANNEL.send(PacketDistributor.PLAYER.with(() -> sp), new Challenge(nonce, registered));
    }

    @SubscribeEvent
    public void onLogout(PlayerEvent.PlayerLoggedOutEvent e) { PENDING.remove(e.getEntity().getUUID()); }

    @SubscribeEvent
    public void onTick(TickEvent.ServerTickEvent e) {
        if (e.phase != TickEvent.Phase.END || PENDING.isEmpty()) return;
        long now = System.currentTimeMillis();
        for (ServerPlayer sp : new ArrayList<>(e.getServer().getPlayerList().getPlayers())) {
            Pending p = PENDING.get(sp.getUUID());
            if (p == null) continue;
            if (now - p.since > TIMEOUT_MS) {
                kick(sp, "Se terminó el tiempo para iniciar sesión. Entrá con el launcher de BautiLand.");
            } else if (sp.distanceToSqr(p.x, p.y, p.z) > 0.01) {
                sp.connection.teleport(p.x, p.y, p.z, sp.getYRot(), sp.getXRot());
            }
        }
    }

    @SubscribeEvent
    public void onInteract(PlayerInteractEvent e) {
        if (e.isCancelable() && isPending(e.getEntity())) e.setCanceled(true);
    }

    @SubscribeEvent
    public void onAttack(AttackEntityEvent e) { if (isPending(e.getEntity())) e.setCanceled(true); }

    @SubscribeEvent
    public void onHurt(LivingAttackEvent e) { if (e.getEntity() instanceof Player pl && isPending(pl)) e.setCanceled(true); }

    @SubscribeEvent
    public void onBreak(BlockEvent.BreakEvent e) { if (isPending(e.getPlayer())) e.setCanceled(true); }

    @SubscribeEvent
    public void onChat(ServerChatEvent e) { if (isPending(e.getPlayer())) e.setCanceled(true); }

    @SubscribeEvent
    public void onCommand(CommandEvent e) {
        var src = e.getParseResults().getContext().getSource();
        if (src.getEntity() instanceof Player pl && isPending(pl)) e.setCanceled(true);
    }

    @SubscribeEvent
    public void onCommands(RegisterCommandsEvent e) {
        e.getDispatcher().register(Commands.literal("bautiauth")
                .requires(s -> s.hasPermission(3))
                .then(Commands.literal("reset")
                        .then(Commands.argument("nick", StringArgumentType.word())
                                .executes(c -> {
                                    String n = StringArgumentType.getString(c, "nick").toLowerCase(Locale.ROOT);
                                    boolean had = users().remove(n) != null;
                                    if (had) saveUsers();
                                    c.getSource().sendSuccess(() -> Component.literal(had
                                            ? "Cuenta de " + n + " reseteada: la próxima vez que entre se registra de nuevo."
                                            : "No hay cuenta registrada para " + n), true);
                                    return had ? 1 : 0;
                                }))));
    }

    // ---------------------------------------------------------------- util

    static byte[] hmac(byte[] key, byte[] data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(key, "HmacSHA256"));
            return mac.doFinal(data);
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }
}
