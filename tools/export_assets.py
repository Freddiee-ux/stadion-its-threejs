"""Ekspor thumbnail + file .glb untuk setiap aset, lalu verifikasi .glb bisa dimuat ulang.
Pemakaian: python3 tools/export_assets.py   (butuh: pip install playwright; Chrome)
"""
import base64, json, subprocess, sys, time, os
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 8766
CHROME = os.environ.get('CHROME') or next((p for p in [
    '/usr/bin/google-chrome',
    os.path.join(os.environ.get('PROGRAMFILES', 'C:/Program Files'), 'Google/Chrome/Application/chrome.exe'),
] if os.path.isfile(p)), '/usr/bin/google-chrome')
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT)], cwd=ROOT,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
base = f'http://localhost:{PORT}'
report = {}
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME, args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = b.new_page(viewport={'width': 1280, 'height': 800})
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(f'{base}/index.html'); pg.wait_for_timeout(500)
        ids = pg.evaluate("import('./src/registry.js').then(m => m.ASSETS.map(a => a.id))")
        only = sys.argv[1:]
        for aid in ids:
            if only and aid not in only: continue
            pg.goto(f'{base}/viewer.html?asset={aid}&capture')
            pg.wait_for_function('window.__ready === true', timeout=180000)
            pg.wait_for_timeout(200)
            pg.screenshot(path=f'{ROOT}/thumbs/{aid}.jpg')
            if aid == 'tribun-blender':
                # Simpan GLB Blender asli; thumbnail dibuat dari viewer yang memakai model ini.
                glb = open(f'{ROOT}/models/{aid}.glb', 'rb').read()
            else:
                glb = base64.b64decode(pg.evaluate('window.exportGLBBase64()'))
                open(f'{ROOT}/models/{aid}.glb', 'wb').write(glb)
            report[aid] = {'glb_kb': round(len(glb) / 1024, 1), 'info': pg.inner_text('#info').replace('\n', ' | ')}
            print(aid, report[aid]['glb_kb'], 'KB', errs[-1] if errs else '')
        # verifikasi: muat ulang setiap .glb dengan GLTFLoader
        pg.goto(f'{base}/index.html'); pg.wait_for_timeout(300)
        check = pg.evaluate("""async (ids) => {
          const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
          const loader = new GLTFLoader(); const out = {};
          for (const id of ids) {
            try { const g = await loader.loadAsync('./models/' + id + '.glb');
                  let m = 0; g.scene.traverse(o => { if (o.isMesh || o.isLine) m++; }); out[id] = 'OK, ' + m + ' mesh'; }
            catch (e) { out[id] = 'GAGAL: ' + e.message; }
          }
          return out; }""", list(report.keys()))
        for k, v in check.items():
            report[k]['reload'] = v
            print('  reload', k, v)
        b.close()
finally:
    srv.terminate()
json.dump(report, open(f'{ROOT}/models/export_report.json', 'w'), indent=1)
