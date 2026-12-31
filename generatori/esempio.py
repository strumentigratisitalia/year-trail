# Ricrea esempio.mp4, esempio.jpg e og.jpg dall'anno inventato del sito, in italiano e in inglese (en/).
# Serve playwright (con chromium o chrome) e ffmpeg. Uso: python3 esempio.py [percorso di chrome]
import sys, os, subprocess, threading, http.server
from playwright.sync_api import sync_playwright
QUI = os.path.dirname(os.path.abspath(__file__)); SITO = os.path.dirname(QUI)
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *a, **k): super().__init__(*a, directory=SITO, **k)
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H)
threading.Thread(target=srv.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{srv.server_port}/'
V = os.path.join(QUI, 'video.mp4'); FINE = os.path.join(SITO, 'fine.png')
def ff(*a): subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *a], check=True)
opz = {'args': ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']}
if len(sys.argv) > 1: opz['executable_path'] = sys.argv[1]
with sync_playwright() as p:
    b = p.chromium.launch(**opz)
    for lingua, dove in (('it', ''), ('en', 'en/')):
        D = os.path.join(SITO, dove)
        g = b.new_context(viewport={'width': 1280, 'height': 860}, locale='it-IT', timezone_id='Europe/Rome', accept_downloads=True).new_page()
        g.goto(base + dove)
        g.evaluate("document.getElementById('sessanta').checked=false")
        g.click('#demo')
        g.wait_for_function("document.querySelector('.errore.on')||!document.getElementById('fatto').hidden", timeout=1500000)
        print(lingua, g.inner_text('#errore'), g.inner_text('#riepilogo'), flush=True)
        with g.expect_download() as d: g.click('#salva')
        d.value.save_as(V)
        ff('-i', V, '-vf', 'scale=540:960:flags=lanczos', '-c:v', 'libx264', '-crf', '28', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', os.path.join(D, 'esempio.mp4'))
        ff('-ss', '9', '-i', V, '-frames:v', '1', '-vf', 'scale=540:-1', '-q:v', '4', os.path.join(D, 'esempio.jpg'))
        ff('-sseof', '-1', '-i', V, '-frames:v', '1', '-vf', 'scale=540:-1', FINE)
        o = b.new_page(viewport={'width': 1200, 'height': 630})
        o.goto(base + 'generatori/og.html?' + lingua); o.wait_for_timeout(800)
        o.screenshot(path=os.path.join(D, 'og.jpg'), type='jpeg', quality=86); o.close()
        g.context.close()
os.remove(FINE); os.remove(V)
