"""Test interface ORBIT (labo/orbit) : filtres plateformes, listes, repli, nettoyage d'URL, tiroirs.
Mobile 390x844 + bureau 1440x900. Sert labo/orbit + dist/ (barre Alphabette). API absente = cas de panne."""
import os, sys, json, threading, http.server, socketserver, re
from playwright.sync_api import sync_playwright

RACINE = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DIST = os.path.join(RACINE, 'dist')
LABO = os.path.join(RACINE, 'labo')
ok_n, ko = 0, []


def verif(nom, cond, detail=''):
    global ok_n
    if cond:
        ok_n += 1; print('OK   ', nom)
    else:
        ko.append(nom); print('ECHEC', nom, detail)


class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        path = path.split('?')[0].split('#')[0]
        if path.startswith('/orbit/') or path == '/orbit':
            return os.path.join(LABO, path.lstrip('/').replace('/', os.sep)) if path != '/orbit' else os.path.join(LABO, 'orbit')
        return os.path.join(DIST, path.lstrip('/').replace('/', os.sep))

    def log_message(self, *a): pass


srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), H)
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{PORT}/orbit/index.html'


def ouvrir(nav, vp):
    ctx = nav.new_context(viewport=vp)
    page = ctx.new_page()
    errs = []
    page.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
    page.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    page.route('**/api/**', lambda r: r.abort())
    page.route(re.compile(r'https://(www\.)?(youtube-nocookie|youtube|tiktok|instagram|facebook)\.com/.*'), lambda r: r.fulfill(status=200, content_type='text/html', body='<html></html>'))
    page.goto(URL, wait_until='load'); page.wait_for_timeout(1500)
    return ctx, page, errs


def importer(page, adresse):
    page.click('#o-ouvrir-import'); page.fill('#o-import-url', adresse); page.click('#o-import-form button[type=submit]'); page.wait_for_timeout(900)
    etat = page.inner_text('#o-import-etat')
    if page.locator('#o-import[open]').count(): page.click('#o-import-annuler')
    return etat


with sync_playwright() as p:
    nav = p.chromium.launch()
    for nom, vp in (('mobile 390', {'width': 390, 'height': 844}), ('bureau 1440', {'width': 1440, 'height': 900})):
        ctx, page, errs = ouvrir(nav, vp)
        verif(f'[{nom}] ORBIT affiché, exemples visibles (jamais vide)', page.locator('.o-carte').count() >= 1)
        verif(f'[{nom}] aucune fenêtre bloquante au lancement', page.locator('dialog[open]').count() == 0)
        verif(f'[{nom}] aucun débordement horizontal', page.evaluate('document.documentElement.scrollWidth <= innerWidth'))
        html = page.content()
        verif(f'[{nom}] zéro « Orbite » (orthographe ORBIT)', 'Orbite' not in page.inner_text('body') and 'Orbite' not in html.split('<script')[0])
        verif(f'[{nom}] note « exemples » + bouton Effacer', page.locator('#o-effacer-exemples').count() == 1)
        chips = page.locator('#o-plateformes button').all_inner_texts()
        verif(f'[{nom}] filtres Toutes/YouTube/TikTok/Instagram/Facebook/Plus tard/Favoris', len(chips) == 7 and 'Toutes' in chips[0], chips)
        # filtre YouTube
        page.click('#o-plateformes button >> text=YouTube'); page.wait_for_timeout(200)
        ids = page.locator('.o-carte').evaluate_all('l => l.map(e => e.dataset.id)')
        verif(f'[{nom}] filtre YouTube : que du YouTube', ids and all(i.startswith('yt:') for i in ids), ids[:4])
        page.click('#o-plateformes button >> text=Toutes')
        # import Instagram avec pistage
        etat = importer(page, 'https://www.instagram.com/reel/CxAbC123xyz/?igsh=MTIzNDU&utm_source=ig_web_copy_link&fbclid=zzz')
        verif(f'[{nom}] import Instagram accepté', 'En orbite' in etat, etat)
        page.click('#o-plateformes button >> text=Instagram'); page.wait_for_timeout(250)
        lien = page.locator('.o-carte .o-ecran__repli')
        verif(f'[{nom}] Instagram : repli « Ouvrir proprement » (pas de cadre cassé)', lien.count() == 1 and page.locator('.o-carte iframe').count() == 0)
        href = lien.first.get_attribute('href') if lien.count() else ''
        verif(f'[{nom}] URL nettoyée (sans igsh/utm/fbclid)', href and not re.search(r'igsh|utm_|fbclid', href) and 'CxAbC123xyz' in href, href)
        verif(f'[{nom}] repli : nouvel onglet sécurisé', lien.count() and lien.first.get_attribute('rel') == 'noopener noreferrer' and lien.first.get_attribute('target') == '_blank')
        # Facebook + TikTok
        importer(page, 'https://www.facebook.com/watch/?v=123456789&mibextid=abc')
        importer(page, 'https://www.tiktok.com/@moi/video/7300000000000000001?_r=1&is_from_webapp=1')
        page.click('#o-plateformes button >> text=Facebook'); page.wait_for_timeout(200)
        verif(f'[{nom}] filtre Facebook : 1 carte avec repli', page.locator('.o-carte').count() == 1 and page.locator('.o-ecran__repli').count() == 1)
        page.click('#o-plateformes button >> text=TikTok'); page.wait_for_timeout(200)
        verif(f'[{nom}] filtre TikTok : 1 carte', page.locator('.o-carte').count() == 1)
        # YouTube nocookie
        importer(page, 'https://youtu.be/dQw4w9WgXcQ?si=trackme&t=3')
        page.click('#o-plateformes button >> text=YouTube'); page.wait_for_timeout(250)
        carte = page.locator('.o-carte', has=page.locator('[aria-label*="Lire"]')).first
        page.locator('.o-carte .o-ecran__lecture').first.click(); page.wait_for_timeout(500)
        src = page.evaluate("document.querySelector('.o-carte iframe') ? document.querySelector('.o-carte iframe').src : ''")
        verif(f'[{nom}] YouTube : lecteur youtube-nocookie.com', 'youtube-nocookie.com' in src, src)
        # Plus tard / Favoris persistants
        page.click('#o-plateformes button >> text=Instagram'); page.wait_for_timeout(200)
        page.locator('.o-carte .o-actions button >> text=Plus tard').first.click()
        page.locator('.o-carte .o-actions button >> text=Favori').first.click()
        page.click('#o-plateformes button >> text=À regarder plus tard'); page.wait_for_timeout(250)
        verif(f'[{nom}] « À regarder plus tard » : 1 vidéo', page.locator('.o-carte').count() == 1)
        page.reload(wait_until='load'); page.wait_for_timeout(1500)
        page.click('#o-plateformes button >> text=À regarder plus tard'); page.wait_for_timeout(250)
        verif(f'[{nom}] « Plus tard » persiste après rechargement', page.locator('.o-carte').count() == 1)
        page.click('#o-plateformes button >> text=Favoris'); page.wait_for_timeout(250)
        verif(f'[{nom}] « Favoris » persiste après rechargement', page.locator('.o-carte').count() == 1)
        page.locator('.o-carte .o-actions button[aria-pressed=true] >> text=plus tard').first.click() if False else None
        page.click('#o-plateformes button >> text=À regarder plus tard'); page.wait_for_timeout(200)
        page.locator('.o-carte .o-actions button >> text=Gardée').first.click(); page.wait_for_timeout(250)
        verif(f'[{nom}] retrait de « Plus tard » persistant', page.locator('.o-carte').count() == 0)
        # nom de chaîne (pas une URL)
        etat = importer(page, 'Micode')
        verif(f'[{nom}] nom de chaîne : aide vers la recherche YouTube', 'YouTube' in etat)
        # exemples
        page.click('#o-plateformes button >> text=Toutes'); page.wait_for_timeout(200)
        n_avant = page.locator('.o-carte').count()
        if page.locator('#o-effacer-exemples').count() == 0:
            page.click('summary >> text=Gérer mes sources'); page.click('#o-exemples-bascule')
        else:
            page.click('#o-effacer-exemples')
        page.wait_for_timeout(300)
        verif(f'[{nom}] exemples effacés, mes vidéos gardées', 0 < page.locator('.o-carte').count() < n_avant and page.locator('.o-carte[data-id^="ig:"]').count() == 1, (n_avant, page.locator('.o-carte').count()))
        # tiroirs
        for t in ('Gérer mes sources', 'Mode calme', 'Clé IA'):
            s = page.locator(f'.o-tiroirs summary:has-text("{t}")')
            if s.evaluate('e => !e.parentElement.open'): s.click()
        verif(f'[{nom}] 3 tiroirs', page.locator('.o-tiroirs details[open]').count() == 3)
        page.click('#o-calme-20')
        verif(f'[{nom}] minuteur 20 min en 1 clic', '20 minutes' in page.inner_text('#o-calme-20-etat'))
        page.click('#o-vue-sobre')
        verif(f'[{nom}] vue liste sobre', page.evaluate("document.body.classList.contains('o-sobre')"))
        verif(f'[{nom}] Clé IA : fonctionne sans clé', 'clé' in page.inner_text('#o-ia-etat').lower() or '100' in page.inner_text('#o-ia-etat'))
        petits = page.evaluate("""[...document.querySelectorAll('main button, main a.o-bouton, .o-tiroirs summary, .o-tiroirs button, #o-plateformes button, .o-ligne button, .o-orbite')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.height<47.5||r.width<47.5)}).map(e=>(e.textContent||'').trim().slice(0,22)+' '+Math.round(e.getBoundingClientRect().width)+'x'+Math.round(e.getBoundingClientRect().height))""")
        verif(f'[{nom}] boutons >= 48px', not petits, petits[:6])
        verif(f'[{nom}] aucun débordement (fin)', page.evaluate('document.documentElement.scrollWidth <= innerWidth'))
        verif(f'[{nom}] 0 erreur console', not errs, errs[:3])
        ctx.close()
    nav.close()
srv.shutdown()
print(f'\nRESULTAT : {"TOUT VERT" if not ko else str(len(ko)) + " échec(s)"} / OK={ok_n}')
sys.exit(1 if ko else 0)
