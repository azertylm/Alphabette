"""Tests Octet (marcheur) + vitrine .fr / Labo .eu — Playwright headless, mobile 390x844 et desktop 1440x900.
Sert dist/ (build vite) avec les JSON d'API de dist-static/ quand ils existent.   python3 tests/octet-marcheur/test_octet_marcheur.py"""
import functools, http.server, json, os, re, socketserver, sys, threading
from playwright.sync_api import sync_playwright

RAC = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DIST = os.path.join(RAC, 'dist')
echecs = []

def ok(cond, msg):
    print(('OK    ' if cond else 'ECHEC ') + msg)
    if not cond: echecs.append(msg)

def json_api(site):
    chemin = os.path.join(RAC, 'dist-static', 'eu' if site == 'eu' else '', 'api', 'apps.json')
    try: return open(chemin, encoding='utf-8').read()
    except OSError: return json.dumps(json.load(open(os.path.join(RAC, 'data', 'apps-registry.json'), encoding='utf-8')))

class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        c = self.translate_path(self.path.split('?')[0])
        if not os.path.exists(c) and '.' not in os.path.basename(self.path): self.path = '/index.html'
        return super().do_GET()

srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(H, directory=DIST))
base = f'http://127.0.0.1:{srv.server_address[1]}'
threading.Thread(target=srv.serve_forever, daemon=True).start()

def bulle_ouverte(page):
    for _ in range(5):
        try: page.locator('#octet-actor').click(force=True, timeout=4000)
        except Exception: pass
        page.wait_for_timeout(700)
        if page.evaluate("document.getElementById('octet-bubble').classList.contains('open')"): return True
    return False

def ouvrir(nav, site, vue, reduit=False, ctx=None):
    ctx = ctx or nav.new_context(viewport=vue, reduced_motion='reduce' if reduit else 'no-preference')
    page = ctx.new_page(); page.errs = []; page.r404 = []
    page.on('pageerror', lambda e: page.errs.append(str(e)[:160]))
    page.on('console', lambda m: page.errs.append(m.text[:160]) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
    page.on('response', lambda r: page.r404.append(r.url) if r.status == 404 and '/api/' not in r.url and 'certificats' not in r.url else None)
    corps = json_api(site)
    page.route(re.compile(r'.*/api/apps(\.json)?(\?.*)?$'), lambda route: route.fulfill(status=200, content_type='application/json', body=corps))
    page.goto(base + ('/?labo' if site == 'eu' else '/'), wait_until='load'); page.wait_for_timeout(3000)
    return ctx, page

with sync_playwright() as p:
    nav = p.chromium.launch()
    for nom, vue in (('mobile 390', {'width': 390, 'height': 844}), ('desktop 1440', {'width': 1440, 'height': 900})):
        for site in ('fr', 'eu'):
            tag = f'[{site} {nom}]'
            ctx, page = ouvrir(nav, site, vue)
            ok(page.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), f'{tag} aucun débordement horizontal')
            ok(not page.errs, f'{tag} 0 erreur console ({page.errs[:2]})')
            ok(not page.r404, f'{tag} 0 erreur 404 sur les fichiers du site ({page.r404[:2]})')
            ok(page.locator('#octet-actor').count() == 1, f'{tag} Octet présent dans le DOM')
            ok(page.evaluate("getComputedStyle(document.getElementById('octet-stage')).pointerEvents") == 'none', f'{tag} calque d\'Octet en pointer-events: none')
            ok(page.evaluate("getComputedStyle(document.getElementById('octet-actor')).pointerEvents") == 'auto', f'{tag} seule la zone d\'Octet reçoit les clics')
            n = page.evaluate("""() => { const o = window.octet || window.Octet; if (!o) return -1;
                try { const r = o.scanPlatforms ? o.scanPlatforms() : null; if (Array.isArray(r)) return r.length; } catch (e) {}
                return Array.isArray(o.platforms) ? o.platforms.length : (o.platforms && o.platforms.size) || -2; }""")
            ok(n >= 2, f'{tag} au moins 2 corniches de texte détectées (trouvé : {n})')
            # clic sur Octet -> bulle dans l'écran
            bulle_ouverte(page); page.wait_for_timeout(300)
            bulle = page.evaluate("""() => { const b = document.getElementById('octet-bubble'); if (!b) return null; const r = b.getBoundingClientRect();
                return { visible: r.width > 0 && r.height > 0, dedans: r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 }; }""")
            ok(bulle and bulle['visible'] and bulle['dedans'], f'{tag} la bulle s\'ouvre sans dépasser de l\'écran ({bulle})')
            if site == 'fr':
                h1 = page.locator('h1[data-octet-perch="hero"]')
                ok(h1.count() == 1 and len(h1.inner_text().strip()) > 10, f'{tag} titre h1 réel (support d\'Octet)')
                for lib in ('Explorer les applications', 'Découvrir le Labo'):
                    bb = page.get_by_role('link', name=re.compile(lib)).first.bounding_box()
                    ok(bb and bb['height'] >= 48, f'{tag} bouton « {lib} » >= 48 px')
                ok(page.locator('[data-octet-perch="card"]').count() >= 1, f'{tag} cartes avec perchoir')
                txt = page.inner_text('body')
                ok(re.search(r'bouquet', txt, re.I) is None, f'{tag} aucun mot « bouquet »')
                ok('Alphabette' in txt and 'SASU' not in txt and 'contact@alphabette.fr' in txt, f'{tag} mentions Alphabette sans SASU + contact')
                ok(re.search(r'ORBITE', txt) is None and re.search(r'papierpapier\.FR|Papier ?Papier\.fr', txt) is None or 'PapierPapier.fr' in txt, f'{tag} orthographe ORBIT / PapierPapier.fr')
                tiers = [a['id'] for a in json.loads(json_api('fr'))['apps'] if a.get('communaute')]
                ok(not tiers, f'{tag} aucune app de créateur tiers dans la liste .fr ({tiers[:3]})')
            # repos via la bulle puis persistance après rechargement
            page.reload(wait_until='load'); page.wait_for_timeout(2500)
            for _ in range(5):
                bulle_ouverte(page)
                clique = page.evaluate("(() => { const b = [...document.querySelectorAll('#octet-bubble button')].find(x => /Mettre Octet au repos/.test(x.textContent)); if (b) { b.click(); return true; } return false; })()")
                if clique: break
                page.keyboard.press('Escape'); page.wait_for_timeout(400)
            page.wait_for_timeout(900)
            v1 = page.evaluate("localStorage.getItem('alphabette_octet_v1')")
            ok(v1 and json.loads(v1).get('repos') is True, f'{tag} « Mettre Octet au repos » mémorisé (alphabette_octet_v1)')
            page.reload(wait_until='load'); page.wait_for_timeout(2500)
            cache = page.evaluate("""() => { const a = document.getElementById('octet-actor'); if (!a) return true; const r = a.getBoundingClientRect(), s = getComputedStyle(a);
                return s.display === 'none' || s.visibility === 'hidden' || r.width === 0 || parseFloat(s.opacity) === 0; }""")
            ok(cache, f'{tag} Octet reste rangé après rechargement')
            if site == 'fr':
                # Ordre de Valentin (02/12/2026) : plus de lien « Mettre Octet au repos » dans le pied de page de la vitrine.
                ok(page.get_by_role('button', name=re.compile('Réveiller Octet|Mettre Octet au repos')).count() == 0, f'{tag} aucun lien de repos dans le pied de page')
                page.evaluate("window.AlphabetteOctet.reveiller()"); page.wait_for_timeout(800)
                ok(json.loads(page.evaluate("localStorage.getItem('alphabette_octet_v1')")).get('repos') is False, f'{tag} Octet réveillé et mémorisé')
            ctx.close()
    # mouvement réduit : Octet immobile
    ctx, page = ouvrir(nav, 'fr', {'width': 1440, 'height': 900}, reduit=True)
    pos = lambda: page.evaluate("(() => { const r = document.getElementById('octet-actor').getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y)]; })()")
    a = pos(); page.wait_for_timeout(6000); b = pos()
    ok(a == b, f'[mouvement réduit] Octet immobile ({a} -> {b})')
    ok(page.locator('#octet-actor').is_visible(), '[mouvement réduit] Octet visible et cliquable comme guide')
    ctx.close(); nav.close()
srv.shutdown()
print('\nRESULTAT :', 'TOUT VERT' if not echecs else f'{len(echecs)} échec(s)')
sys.exit(1 if echecs else 0)
