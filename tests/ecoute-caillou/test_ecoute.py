"""« Écouter ce tome » (Cycle du Caillou Bleu) : essai réel dans un navigateur, sur dist-static/eu (MP3 présents).
Usage : bun run build:static puis python3 tests/ecoute-caillou/test_ecoute.py [dossier de captures]"""
import http.server, json, os, re, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

RACINE = Path(__file__).resolve().parents[2]
EU = RACINE / 'dist-static' / 'eu'
CAPTURES = Path(sys.argv[1]) if len(sys.argv) > 1 else None
DONNEES = json.loads((RACINE / 'data' / 'audio-caillou-bleu.json').read_text('utf8'))['tomes']
EN_ATTENTE = [n for n, t in DONNEES.items() if t.get('en_attente')]
DONNEES = {n: t for n, t in DONNEES.items() if n not in EN_ATTENTE}
appels_mp3 = []


class Serveur(http.server.SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def __init__(self, *a, **k): super().__init__(*a, directory=str(EU), **k)
    def log_message(self, *a): pass
    def handle(self):
        try: super().handle()
        except ConnectionError: pass
    def do_GET(self):
        p = self.translate_path(self.path)
        if p.endswith('.mp3'):
            appels_mp3.append(self.path)
            if os.path.isfile(p):
                n = os.path.getsize(p); m = re.match(r'bytes=(\d+)-(\d*)', self.headers.get('Range', ''))
                a = int(m[1]) if m else 0; b = min(int(m[2]) if m and m[2] else n - 1, n - 1)
                self.send_response(206 if m else 200); self.send_header('Content-Type', 'audio/mpeg'); self.send_header('Accept-Ranges', 'bytes')
                if m: self.send_header('Content-Range', f'bytes {a}-{b}/{n}')
                self.send_header('Content-Length', str(b - a + 1)); self.end_headers()
                try:
                    with open(p, 'rb') as f: f.seek(a); self.wfile.write(f.read(b - a + 1))
                except (BrokenPipeError, ConnectionResetError): pass
                return
        super().do_GET()


srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Serveur)
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{srv.server_port}'
echecs = 0
def ok(nom, vrai, detail=''):
    global echecs
    print(('ok   ' if vrai else 'ÉCHEC'), nom, detail); echecs += 0 if vrai else 1


def local(route):
    """La barre est chargée depuis alphabette.fr : on sert la copie construite."""
    u = route.request.url
    if u.startswith(BASE): return route.continue_()
    f = EU / re.sub(r'^https://[^/]+/', '', u).split('?')[0]
    if 'alphabette.' in u and f.is_file(): return route.fulfill(path=str(f), headers={'access-control-allow-origin': '*'})
    return route.abort()

def joue(page): page.wait_for_function("document.querySelector('.ec-etat').textContent === 'Lecture en cours'", timeout=15000)
def position(page): return page.evaluate("+document.querySelector('.ec-pos').value")

with sync_playwright() as p:
    nav = p.chromium.launch(args=['--autoplay-policy=user-gesture-required'])
    for largeur in (360, 390, 1280):
        ctx = nav.new_context(viewport={'width': largeur, 'height': 800}, has_touch=largeur < 500, is_mobile=largeur < 500, accept_downloads=True, service_workers='block')
        ctx.route('**/*', local); page = ctx.new_page(); erreurs = []
        page.on('pageerror', lambda e: erreurs.append(str(e)))
        for n, tome in DONNEES.items():
            appels_mp3.clear()
            page.goto(f'{BASE}/le-cycle-du-caillou-bleu/tome-{n}/index.html'); page.wait_for_timeout(600)
            lim = page.evaluate('document.documentElement.scrollWidth - innerWidth')
            ok(f'{largeur}px tome {n} : pas de débordement', lim <= 0, str(lim))
            ok(f'{largeur}px tome {n} : {len(tome["chapitres"])} chapitres, titres exacts', page.locator('.ec-chap strong').all_inner_texts() == [c['titre'] for c in tome['chapitres']])
            ok(f'{largeur}px tome {n} : aucun MP3 chargé à l’ouverture', not appels_mp3, str(appels_mp3))
            if largeur == 390:
                for k in (1, len(tome['chapitres'])):
                    b = page.locator(f'.ec-chap[data-chapitre="{k}"] .ec-jouer'); b.click(); joue(page); page.wait_for_timeout(2500)
                    ok(f'tome {n} chapitre {k} : lecture réelle', position(page) >= 1, f'{position(page)} s')
                ok(f'tome {n} : un seul chapitre actif', page.locator('.ec-chap .ec-jouer.joue').count() == 1)
            petits = page.evaluate("""[...document.querySelectorAll('.ecoute button,.ecoute a,.ecoute input')].filter(x=>x.offsetParent).map(x=>[x.className||x.textContent,x.getBoundingClientRect()]).filter(([,r])=>r.height<48||r.width<48).map(([c,r])=>c+' '+r.width+'x'+r.height)""")
            ok(f'{largeur}px tome {n} : boutons d’au moins 48 px', not petits, str(petits))
        if CAPTURES and largeur != 1280:
            page.evaluate('localStorage.clear()'); page.goto('about:blank'); page.goto(f'{BASE}/le-cycle-du-caillou-bleu/tome-2/index.html'); page.evaluate('localStorage.removeItem("ab_ecoute_caillou")'); page.reload(); page.wait_for_timeout(500)
            page.locator('.ecoute').screenshot(path=str(CAPTURES / f'bloc-{largeur}.png'))
            page.locator('.ec-chap[data-chapitre="3"] .ec-jouer').click(); joue(page); page.wait_for_timeout(1500)
            page.screenshot(path=str(CAPTURES / f'lecture-{largeur}.png'))
            page.evaluate("document.documentElement.setAttribute('data-ab-theme','nuit')"); page.wait_for_timeout(300); page.screenshot(path=str(CAPTURES / f'nuit-{largeur}.png'))
        ok(f'{largeur}px : aucune erreur JavaScript', not erreurs, str(erreurs[:3]))
        ctx.close()

    # Parcours complet sur téléphone (tome 2)
    ctx = nav.new_context(viewport={'width': 390, 'height': 800}, has_touch=True, is_mobile=True, accept_downloads=True, service_workers='block')
    ctx.route('**/*', local); page = ctx.new_page(); url = f'{BASE}/le-cycle-du-caillou-bleu/tome-2/index.html'
    page.goto(url); page.locator('.ec-chap[data-chapitre="2"] .ec-jouer').click(); joue(page)
    for _ in range(4): page.get_by_role('button', name='Avancer de 15 secondes').click()
    page.wait_for_timeout(800); ok('avancer 4 × 15 s', 59 <= position(page) <= 64, f'{position(page)} s')
    page.get_by_role('button', name='Reculer de 15 secondes').click(); page.wait_for_timeout(500); ok('reculer 15 s', 44 <= position(page) <= 50, f'{position(page)} s')
    a = position(page); page.get_by_role('button', name='Vitesse 1,5').click(); page.wait_for_timeout(6000); b = position(page)
    ok('vitesse 1,5×', 8 <= b - a <= 11, f'{b - a} s lues en 6 s')
    page.locator('.ec-cmd .ec-jouer').click(); page.wait_for_timeout(300); c = position(page); page.wait_for_timeout(1200); ok('pause', position(page) == c)
    page.reload(); r = page.locator('.ec-reprendre'); ok('« Reprendre l’écoute » après rechargement', r.is_visible() and 'chapitre 2' in r.inner_text(), r.inner_text())
    r.click(); joue(page); page.wait_for_timeout(500); ok('reprise au bon endroit, vitesse gardée', abs(position(page) - c) <= 3 and page.locator('.ec-vit [aria-pressed=true]').inner_text() == '1,5×', f'{c} → {position(page)} s')
    # Haut-parleur de la barre : arrête la lecture
    if page.locator('#ab-lire').count():
        page.evaluate("document.getElementById('ab-lire').click()"); page.wait_for_timeout(400); ok('haut-parleur de la barre = arrêt', page.locator('.ec-etat').inner_text() == 'En pause')
        page.locator('.ec-cmd .ec-jouer').click(); joue(page)
    else: ok('haut-parleur de la barre présent', False)
    # Fin de chapitre : proposition, pas d'enchaînement
    page.evaluate("const r=document.querySelector('.ec-pos'); r.value=+r.max; r.dispatchEvent(new Event('change'))")
    s = page.locator('.ec-suivant'); s.wait_for(state='visible', timeout=15000); ok('fin : « Chapitre suivant » proposé', 'Les bâtisseurs du silence' in s.inner_text(), s.inner_text())
    if CAPTURES: page.screenshot(path=str(CAPTURES / 'fin.png'))
    page.wait_for_timeout(1500); ok('fin : pas d’enchaînement automatique', 'Chapitre 2' in page.locator('.ec-titre').inner_text())
    s.click(); joue(page); ok('chapitre suivant lancé', 'Chapitre 3' in page.locator('.ec-titre').inner_text())
    # Clavier
    page.locator('.ec-chap[data-chapitre="4"] .ec-jouer').focus(); page.keyboard.press('Enter'); joue(page); ok('clavier : Entrée lance le chapitre', 'Chapitre 4' in page.locator('.ec-titre').inner_text())
    # Téléchargement
    with page.expect_download() as d: page.locator('.ec-chap[data-chapitre="1"] .ec-tel').click()
    ok('téléchargement entier', os.path.getsize(d.value.path()) == DONNEES['2']['chapitres'][0]['octets'], d.value.suggested_filename)
    # Réseau coupé
    ctx.set_offline(True); page.locator('.ec-chap[data-chapitre="5"] .ec-jouer').click(); e = page.locator('.ec-erreur'); e.wait_for(state='visible', timeout=25000)
    ok('réseau coupé : message clair et lien MP3', 'réessayez' in e.inner_text() and e.get_by_role('link', name='Télécharger le MP3').is_visible())
    if CAPTURES: page.screenshot(path=str(CAPTURES / 'erreur.png'))
    ctx.set_offline(False); e.get_by_role('button', name='Réessayer').click(); joue(page); ok('« Réessayer » relance le chapitre', not e.is_visible())
    page.goto(f'{BASE}/le-cycle-du-caillou-bleu/index.html'); ok('page du Cycle : un lien « Écouter » par tome', page.locator('.ec-lien').count() == len(DONNEES))
    nav.close()
fr = [str(f) for f in (RACINE / 'dist-static' / 'le-cycle-du-caillou-bleu').rglob('index.html') if 'id="ecouter"' in f.read_text('utf8')]
ok('alphabette.fr inchangé', not fr and not (RACINE / 'dist-static' / 'audio').exists(), str(fr))
ok('tomes en attente : aucun bloc', all('id="ecouter"' not in (EU / 'le-cycle-du-caillou-bleu' / f'tome-{n}' / 'index.html').read_text('utf8') for n in EN_ATTENTE), str(EN_ATTENTE))
print(f'\n{echecs} échec(s)'); sys.exit(1 if echecs else 0)
