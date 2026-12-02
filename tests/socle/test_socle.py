"""Test du Socle commun (Playwright headless, mobile 390x844 + desktop 1440x900).
Lancer : python3 tests/socle/test_socle.py   (sert public/ en local, aucune dépendance réseau)."""
import functools, http.server, json, os, re, socketserver, sys, threading, tempfile
from playwright.sync_api import sync_playwright

RACINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public')
echecs = []

def verifie(cond, msg):
    print(('OK   ' if cond else 'ECHEC ') + msg)
    if not cond: echecs.append(msg)

class Muet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Muet, directory=RACINE))
port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{port}'

with sync_playwright() as p:
    nav = p.chromium.launch()
    for nom, vue in (('mobile 390', {'width': 390, 'height': 844}), ('desktop 1440', {'width': 1440, 'height': 900})):
        ctx = nav.new_context(viewport=vue, accept_downloads=True)
        page = ctx.new_page()
        erreurs = []
        page.on('console', lambda m: erreurs.append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: erreurs.append(str(e)))
        page.goto(base + '/hors-ligne.html')
        page.add_script_tag(url=base + '/assets/alphabette-socle.js')
        page.wait_for_selector('.ab-socle-bouton', timeout=8000)
        b = page.locator('.ab-socle-bouton').bounding_box()
        verifie(b['width'] >= 48 and b['height'] >= 48, f'[{nom}] bouton >= 48 px ({b["width"]:.0f}x{b["height"]:.0f})')
        page.click('.ab-socle-bouton')
        page.wait_for_selector('.ab-socle-tiroir')
        verifie(page.locator('.ab-socle-tiroir[role=dialog]').count() == 1, f'[{nom}] tiroir ouvert (role=dialog)')
        verifie(page.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), f'[{nom}] aucun débordement horizontal')
        # confort
        page.click('#ab-socle-texte'); page.click('#ab-socle-contraste')
        verifie(page.evaluate("document.documentElement.classList.contains('ab-socle-texte') && document.documentElement.classList.contains('ab-socle-contraste')"), f'[{nom}] texte agrandi + contraste appliqués')
        verifie(json.loads(page.evaluate("localStorage.getItem('alphabette_confort_v1')")) == {'texte': True, 'contraste': True}, f'[{nom}] réglages mémorisés (alphabette_confort_v1)')
        verifie(page.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), f'[{nom}] pas de débordement avec confort activé')
        # BYOK
        verifie('100 % local' in page.inner_text('.ab-socle-etat'), f'[{nom}] état initial « Mode 100 % local »')
        page.select_option('#ab-socle-four', 'mistral'); page.fill('#ab-socle-cle', 'cle-de-test-123')
        page.click('text=Enregistrer')
        verifie('Mistral' in page.inner_text('.ab-socle-etat'), f'[{nom}] indicateur « Clé active : Mistral »')
        verifie(json.loads(page.evaluate("localStorage.getItem('alphabette.ia.chaine')"))[0]['fournisseur'] == 'mistral', f'[{nom}] routeur existant alimenté (alphabette.ia.chaine)')
        # sauvegarde sans clés par défaut
        page.evaluate("localStorage.setItem('donnee_appli','42')")
        with page.expect_download() as dl:
            page.click('text=Sauvegarder sur mon appareil')
        d = dl.value
        verifie(re.fullmatch(r'alphabette-[a-z0-9-]+-\d{4}-\d{2}-\d{2}\.json', d.suggested_filename) is not None, f'[{nom}] nom de fichier {d.suggested_filename}')
        chemin = os.path.join(tempfile.gettempdir(), d.suggested_filename); d.save_as(chemin)
        contenu = json.load(open(chemin, encoding='utf-8'))
        verifie('donnee_appli' in contenu['items'] and 'alphabette_byok_v1' not in contenu['items'] and 'alphabette.ia.chaine' not in contenu['items'], f'[{nom}] sauvegarde sans clés API par défaut')
        # restauration : mauvais fichier refusé, bon fichier restauré
        mauvais = os.path.join(tempfile.gettempdir(), 'pas-alphabette.json'); open(mauvais, 'w').write('{"a":1}')
        page.set_input_files('input[type=file]', mauvais)
        page.wait_for_timeout(300)
        verifie('pas une sauvegarde' in page.inner_text('.ab-socle-tiroir'), f'[{nom}] fichier invalide refusé avant écriture')
        page.evaluate("localStorage.removeItem('donnee_appli')")
        page.set_input_files('input[type=file]', chemin)
        page.wait_for_selector('.ab-socle-confirme:not([hidden])')
        verifie('Restaurer' in page.inner_text('.ab-socle-confirme'), f'[{nom}] résumé avant confirmation')
        page.click('text=Oui, restaurer'); page.wait_for_load_state('load'); page.wait_for_timeout(1200)
        verifie(page.evaluate("localStorage.getItem('donnee_appli')") == '42', f'[{nom}] données restaurées')
        # Échap ferme
        page.add_script_tag(url=base + '/assets/alphabette-socle.js')
        page.wait_for_selector('.ab-socle-bouton'); page.click('.ab-socle-bouton'); page.keyboard.press('Escape')
        verifie(page.locator('.ab-socle-tiroir').count() == 0, f'[{nom}] Échap ferme le tiroir')
        verifie(not erreurs, f'[{nom}] 0 erreur console ({erreurs[:2]})')
        ctx.close()
    nav.close()
srv.shutdown()
print('\nRESULTAT :', 'TOUT VERT' if not echecs else f'{len(echecs)} échec(s)')
sys.exit(1 if echecs else 0)
