"""Test InfoPerso : revue du jour audio, filet anti-panne, tiroirs. Mobile 390x844 + bureau 1440x900.
Lancer : python tests/info-revue/test_info_revue.py  (nécessite `bun run build` -> dist/)"""
import os, sys, json, threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright

RACINE = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DIST = os.path.join(RACINE, 'dist')
ok_n, ko = 0, []


def verif(nom, cond, detail=''):
    global ok_n
    if cond:
        ok_n += 1; print('OK   ', nom)
    else:
        ko.append(nom); print('ECHEC', nom, detail)


H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=DIST)
H.log_message = lambda *a, **k: None
srv = socketserver.TCPServer(('127.0.0.1', 0), H)
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{PORT}/info.html'

STUB = """
(() => {
  window.__dits = [];
  const voix = [{name:'Google français', lang:'fr-FR', localService:false}, {name:'Voix naturelle fr', lang:'fr-FR', localService:true}];
  const synth = {
    speaking:false, paused:false, onvoiceschanged:null,
    getVoices(){ return voix; },
    cancel(){ this.speaking=false; },
    pause(){ this.paused=true; }, resume(){ this.paused=false; },
    speak(u){ this.speaking=true; window.__dits.push({t:u.text, r:u.rate, v:u.voice && u.voice.name});
      setTimeout(()=>{ if(this.speaking && u.onend) u.onend({}); }, 1500); }
  };
  Object.defineProperty(window, 'speechSynthesis', {value: synth, configurable:true});
  window.SpeechSynthesisUtterance = function(t){ this.text=t; };
})();
"""

ARTICLES = {"genere_le": "2026-12-02T08:00:00Z", "sources": [{"nom": "Média A", "ok": True}], "articles": [
    {"id": "a1", "titre": "Premier sujet du jour", "resume": "Première phrase. Deuxième phrase du résumé.", "categorie": "Science", "source": "Média A", "date": "2026-12-02T07:00:00Z", "lien": "https://exemple.org/1"},
    {"id": "a2", "titre": "Deuxième sujet", "resume": "Un résumé court.", "categorie": "Culture", "source": "Média A", "date": "2026-12-02T06:00:00Z", "lien": "https://exemple.org/2"}]}


def ouvrir(nav, vp, mode):
    ctx = nav.new_context(viewport=vp)
    ctx.add_init_script(STUB)
    page = ctx.new_page()
    errs = []
    page.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
    page.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    if mode == 'live':
        page.route('**/api/info/actualites.json', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps(ARTICLES)))
    else:
        page.route('**/api/info/actualites.json', lambda r: r.abort())
    page.goto(URL, wait_until='load'); page.wait_for_timeout(1800)
    return ctx, page, errs


with sync_playwright() as p:
    nav = p.chromium.launch()
    for nom, vp in (('mobile 390', {'width': 390, 'height': 844}), ('bureau 1440', {'width': 1440, 'height': 900})):
        ctx, page, errs = ouvrir(nav, vp, 'panne')
        verif(f'[{nom}] panne : revue d\'exemple affichée (pas d\'écran vide)', page.locator('#feed >> text=Comment fonctionne votre revue').count() > 0)
        verif(f'[{nom}] panne : message honnête', 'exemple' in (page.inner_text('#liveStatus') + page.inner_text('#revue')).lower())
        verif(f'[{nom}] gros bouton « Lancer ma revue du jour »', page.locator('#revue .rv-lancer').is_visible())
        h = page.evaluate("document.querySelector('#revue .rv-lancer').getBoundingClientRect().height")
        verif(f'[{nom}] gros bouton >= 48px', h >= 48, h)
        verif(f'[{nom}] aucun débordement horizontal', page.evaluate('document.documentElement.scrollWidth <= innerWidth'))
        page.click('#revue .rv-lancer'); page.wait_for_timeout(600)
        dits = page.evaluate('window.__dits')
        verif(f'[{nom}] la lecture démarre (voix fr)', len(dits) > 0 and dits[0]['v'] in ('Google français', 'Voix naturelle fr'), dits[:1])
        verif(f'[{nom}] barre de lecture visible', page.locator('#revue .rv-barre').is_visible())
        petits = page.evaluate("""[...document.querySelectorAll('#revue button, #revue summary, #revue select')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0 && (r.height<47.5||r.width<47.5)}).map(e=>e.textContent.slice(0,20)+' '+Math.round(e.getBoundingClientRect().width)+'x'+Math.round(e.getBoundingClientRect().height))""")
        verif(f'[{nom}] boutons du lecteur >= 48px', not petits, petits)
        page.click('#revue .rv-pp'); page.wait_for_timeout(100)
        verif(f'[{nom}] pause', 'Lecture' in page.inner_text('#revue .rv-pp'))
        page.click('#revue .rv-pp'); page.click('#revue .rv-suiv'); page.wait_for_timeout(300)
        verif(f'[{nom}] sujet suivant', 'Sujet' in page.inner_text('#revue .rv-etat') and 'Sujet 1 ' not in page.inner_text('#revue .rv-etat'))
        page.click('#revue .rv-p15'); page.click('#revue .rv-m15')
        page.click('#revue .rv-vit button >> nth=0')
        verif(f'[{nom}] vitesse 0.85x mémorisée', json.loads(page.evaluate("localStorage.getItem('alphabette_info_audio_v1')"))['vitesse'] == 0.85)
        page.reload(wait_until='load'); page.wait_for_timeout(1200)
        verif(f'[{nom}] vitesse conservée après rechargement', page.locator('#revue .rv-vit button >> nth=0').get_attribute('aria-pressed') == 'true')
        for t in ('Mes thèmes et sources', 'Audio et minuteur', 'Synthèse IA'):
            page.click(f'#revue summary:has-text("{t}")')
        verif(f'[{nom}] 3 tiroirs ouvrables', page.locator('#revue details[open]').count() == 3)
        page.select_option('#rv-min', '20')
        verif(f'[{nom}] minuteur 20 min mémorisé', json.loads(page.evaluate("localStorage.getItem('alphabette_info_audio_v1')"))['minuteur'] == 20)
        page.click('#revue .rv-ia'); page.wait_for_timeout(200)
        verif(f'[{nom}] IA sans clé : message calme, revue intacte', 'Aucune clé' in page.inner_text('#revue .rv-ia-msg'))
        verif(f'[{nom}] 0 erreur console (panne)', not errs, errs[:3])
        verif(f'[{nom}] aucun débordement (tiroirs ouverts)', page.evaluate('document.documentElement.scrollWidth <= innerWidth'))
        ctx.close()
        ctx, page, errs = ouvrir(nav, vp, 'live')
        verif(f'[{nom}] flux live : sujets réels', page.locator('#feed >> text=Premier sujet du jour').count() > 0)
        cache = page.evaluate("localStorage.getItem('alphabette_info_cache_v1')")
        verif(f'[{nom}] dernière revue mise en cache', bool(cache) and 'Premier sujet' in cache)
        page.unroute('**/api/info/actualites.json'); page.route('**/api/info/actualites.json', lambda r: r.abort())
        page.reload(wait_until='load'); page.wait_for_timeout(1800)
        verif(f'[{nom}] réseau coupé : dernière revue en cache affichée', page.locator('#feed >> text=Premier sujet du jour').count() > 0 and 'dernière revue' in page.inner_text('#liveStatus'))
        verif(f'[{nom}] 0 erreur console (live)', not errs, errs[:3])
        ctx.close()
    nav.close()
srv.shutdown()
print(f'\nRESULTAT : {"TOUT VERT" if not ko else str(len(ko)) + " échec(s)"} / OK={ok_n}')
sys.exit(1 if ko else 0)
