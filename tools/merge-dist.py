# Mezcla la distribucion nueva (Nebula+postprocess del PC) con la del repo:
# conserva campos propios del server (bautiCrew, bautiExtras, address...) y el modulo bautiauth,
# reemplaza modulos y files/, copia jars propios hosteados y verifica URLs + MD5.
# Uso: python3 tools/merge-dist.py <out-servers.zip> <distribution-final.json>
import zipfile, os, json, sys, shutil, hashlib, urllib.parse, tempfile
zp, fp = sys.argv[1:3]
tmp = tempfile.mkdtemp()
z = zipfile.ZipFile(zp)
for i in z.infolist():
    p = i.filename.replace('\\', '/')
    if p.endswith('/'): continue
    d = os.path.join(tmp, p); os.makedirs(os.path.dirname(d), exist_ok=True); open(d, 'wb').write(z.read(i))
D = 'distribution/servers/BautiLand-1.20.1'
old = json.load(open('distribution/distribution.json')); new = json.load(open(fp))
os_, ns = old['servers'][0], new['servers'][0]
oldids = {m['id'] for m in os_['modules']}; newids = {m['id'] for m in ns['modules']}
keep = [m for m in os_['modules'] if 'bautiauth' in m['id'] and m['id'] not in newids]
os_['modules'] = ns['modules'] + keep
print('removed', sorted(i for i in oldids - newids if 'bautiauth' not in i)); print('added', sorted(newids - oldids))
v = os_['version'].split('.'); v[-1] = str(int(v[-1]) + 1); os_['version'] = '.'.join(v); print('server version', os_['version'])
shutil.rmtree(D + '/files', ignore_errors=True); shutil.copytree(tmp + '/servers/BautiLand-1.20.1/files', D + '/files')
# Archivos de config FORZADOS: con MD5 el launcher los pisa si difieren (config/** es untracked = solo si faltan)
FORCE = ['config/DistantHorizons.toml']
def force(ms):
    for m in ms:
        a = m.get('artifact', {})
        if a.get('path') in FORCE:
            f = D + '/files/' + a['path']; b = open(f, 'rb').read()
            a['MD5'] = hashlib.md5(b).hexdigest(); a['size'] = len(b); print('forzado', a['path'], a['MD5'])
        force(m.get('subModules', []))
force(os_['modules'])
json.dump(old, open('distribution/distribution.json', 'w'), indent=2, ensure_ascii=False)
for f in os.listdir(tmp + '/servers/BautiLand-1.20.1/forgemods/required'):
    shutil.copy(tmp + '/servers/BautiLand-1.20.1/forgemods/required/' + f, D + '/forgemods/required/')
B = 'https://raw.githubusercontent.com/Nahuchispi/bautiland-launcher/main/distribution/'
miss, bad = [], []
def walk(ms):
    for m in ms:
        a = m.get('artifact', {}); u = a.get('url', '')
        if u.startswith(B):
            p = 'distribution/' + urllib.parse.unquote(u[len(B):])
            if not os.path.exists(p): miss.append(p)
            elif a.get('MD5') and hashlib.md5(open(p, 'rb').read()).hexdigest() != a['MD5']: bad.append(p)
        walk(m.get('subModules', []))
walk(os_['modules']); print('missing', miss, 'md5bad', bad)
