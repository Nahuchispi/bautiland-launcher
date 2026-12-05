# BautiLand Launcher

Launcher propio del server BautiLand (Minecraft 1.20.1 Forge). Basado en [Helios Launcher](https://github.com/dscalzi/HeliosLauncher) (MIT).

- Inicio de sesión con Microsoft
- Instala y actualiza el modpack solo
- Entra directo al server y muestra si está ABIERTO o CERRADO
- Cambio de skin, config propia, pantalla de carga estilo GTA con la skin de cada integrante

El modpack se describe en `distribution/distribution.json`.

## Instalar BautiLand

- **Windows:** bajá `BautiLand-Setup-X.Y.Z.exe` del [último release](https://github.com/Nahuchispi/bautiland-launcher/releases/latest) y abrilo.
- **Ubuntu / Linux:** bajá `BautiLand-Setup-X.Y.Z.AppImage`, dale permiso de ejecución (clic derecho > Propiedades > Permitir ejecutar) y abrilo con doble clic.

Después el launcher se actualiza solo.

> Para publicar una versión: subí el número en `package.json`, creá el release `vX.Y.Z` como borrador en GitHub y hacé push; GitHub Actions compila y sube los archivos al borrador. Después publicalo.

## Novedades 1.0.5

- Renders nuevos de la pantalla de carga, con accesorios para cada integrante.
- Se suman Zakro78 y TheCarlitoxx.
