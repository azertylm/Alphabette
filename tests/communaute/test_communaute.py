#!/usr/bin/env python3
"""Tests de communaute.php et pilotage.php (php -S, données temporaires). Usage : python3 tests/communaute/test_communaute.py"""
import json, os, subprocess, sys, tempfile, time, shutil, urllib.request, urllib.error, base64

RACINE = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TOKEN = 'tokentokentokentokentoken1234'
tmp = tempfile.mkdtemp()
api = os.path.join(tmp, 'a', 'b', 'eu', 'api'); os.makedirs(api)
shutil.copy(os.path.join(RACINE, 'labo/serveur/communaute.php'), api)
shutil.copy(os.path.join(RACINE, 'serveur/php/pilotage.php'), api)
parc = [{'slug': 'c-x1', 'name': 'Tiers', 'url': 'https://example.org', 'statut': 'test', 'proprietaire': 'tiers'},
        {'slug': 'maison', 'name': 'Maison', 'url': 'https://example.org', 'statut': 'actif', 'proprietaire': 'alphabette'}]
open(os.path.join(api, 'pilotage-manifeste.php'), 'w').write("<?php\nreturn json_decode(base64_decode('%s'), true);\n" % base64.b64encode(json.dumps(parc).encode()).decode())
env = dict(os.environ, ALPHABETTE_LABO_ADMIN_TOKEN=TOKEN)
srv = subprocess.Popen(['php', '-S', '127.0.0.1:8097', '-t', os.path.join(tmp, 'a', 'b', 'eu')], env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
U = 'http://127.0.0.1:8097/api/'
ok = ko = 0

def appel(f, corps=None, admin=False, get=None):
    url = U + f + (('?' + get) if get else '')
    h = {'Content-Type': 'application/json'}
    if admin: h['X-Labo-Admin'] = TOKEN
    r = urllib.request.Request(url, data=json.dumps(corps).encode() if corps is not None else None, headers=h)
    try:
        with urllib.request.urlopen(r) as x: return x.status, json.loads(x.read())
    except urllib.error.HTTPError as e: return e.code, json.loads(e.read())

def verif(nom, cond):
    global ok, ko
    if cond: ok += 1
    else: ko += 1; print('ÉCHEC :', nom)

try:
    c = 'communaute.php'
    _, r = appel(c, {'action': 'inscrire', 'pseudo': 'Lina'}); A = {'uid': r['uid'], 'cle': r['cle']}
    verif('inscription', 'uid' in r)
    _, r2 = appel(c, {'action': 'inscrire', 'pseudo': 'Max'}); B = {'uid': r2['uid'], 'cle': r2['cle']}
    verif('pseudo avec e-mail refusé', appel(c, {'action': 'inscrire', 'pseudo': 'a@b.fr'})[0] == 400)
    verif('opt-in public à false par défaut', appel(c, {'action': 'moi', **A})[1]['profil']['public_opt_in'] is False)
    verif('honneur vide sans opt-in', appel(c, get='honneur=1&periode=tout')[1]['membres'] == [])
    verif('mauvaise clé refusée', appel(c, {'action': 'moi', 'uid': A['uid'], 'cle': 'x'})[0] == 401)
    # retour : aucun point avant validation
    _, f = appel(c, {'action': 'retour', **A, 'app_slug': 'orbit', 'type': 'accessibilite', 'texte': 'Le texte est trop petit sur mon téléphone'})
    verif('retour accepté', f.get('ok'))
    verif('aucun point avant validation', appel(c, {'action': 'moi', **A})[1]['profil']['impact_score'] == 0)
    verif('validation sans jeton refusée', appel(c, {'action': 'admin_valider_retour', 'id': f['id'], 'status': 'valide'})[0] == 403)
    appel(c, {'action': 'admin_valider_retour', 'id': f['id'], 'status': 'valide'}, admin=True)
    p = appel(c, {'action': 'moi', **A})[1]['profil']
    verif('+20 pts accessibilité', p['impact_score'] == 20)
    verif('badge Œil d\'Aigle + Testeur Vérifié', 'oeil_d_aigle' in p['badges'] and 'testeur_verifie' in p['badges'])
    appel(c, {'action': 'profil', **A, 'public_opt_in': True})
    verif('honneur affiche l\'opt-in', [m['pseudo'] for m in appel(c, get='honneur=1&periode=mois&categorie=accessibilite')[1]['membres']] == ['Lina'])
    verif('jamais d\'uid dans le tableau', 'uid' not in json.dumps(appel(c, get='honneur=1')[1]))
    # proposition + votes
    _, pr = appel(c, {'action': 'proposer', **A, 'title': 'Rappel de rendez-vous', 'problem_statement': "J'oublie mes rendez-vous médicaux chaque semaine", 'solution': 'Une appli qui me rappelle par la voix avant chaque rendez-vous', 'target_audience': 'seniors'})
    verif('proposition créée', 'id' in pr)
    _, dbl = appel(c, {'action': 'proposer', **B, 'title': 'Rappel de rendez-vous', 'problem_statement': "J'oublie mes rendez-vous médicaux chaque semaine", 'solution': 'Une appli qui me rappelle par la voix avant chaque rendez-vous', 'target_audience': 'seniors'})
    verif('doublon détecté', dbl.get('doublon_de') == pr['id'])
    verif('3 champs obligatoires', appel(c, {'action': 'proposer', **A, 'title': 'x', 'problem_statement': '', 'solution': '', 'target_audience': 'tous'})[0] == 400)
    v1 = appel(c, {'action': 'voter', **A, 'proposal_id': pr['id']})[1]; v2 = appel(c, {'action': 'voter', **A, 'proposal_id': pr['id']})[1]
    verif('anti-double-vote', v1['raw_votes'] == 1 and v2['raw_votes'] == 1)
    verif('poids 2 pour un testeur vérifié', v2['weighted_score'] == 2)
    v3 = appel(c, {'action': 'voter', **B, 'proposal_id': pr['id']})[1]
    verif('nouveau membre : poids 1', v3['raw_votes'] == 2 and v3['weighted_score'] == 3)
    verif('vote révocable', appel(c, {'action': 'retirer_vote', **B, 'proposal_id': pr['id']})[1]['raw_votes'] == 1)
    verif('similaires', len(appel(c, get='similaires=rappel+rendez-vous+medicaux')[1]['similaires']) == 1)
    verif('export priorisé', appel(c, get='export=priorise')[1]['propositions'][0]['weighted_score'] == 2)
    verif('mesure anonyme', appel(c, get='mesure=1&src=qr-mairie&app=papierpapier')[1]['ok'] and appel(c, get='mesure=1&src=A%20B&app=x')[0] == 400)
    verif('export du compte', appel(c, {'action': 'exporter', **A})[1]['profil']['pseudo'] == 'Lina')
    verif('suppression du compte', appel(c, {'action': 'supprimer', **A, 'confirmation': 'SUPPRIMER'})[1]['ok'] and appel(c, {'action': 'moi', **A})[0] == 401)
    # pilotage
    pl = 'pilotage.php'
    verif('pilotage sans jeton : 403', appel(pl, {'action': 'manifeste'})[0] == 403)
    verif('pilotage jeton faux : 403', appel(pl, {'action': 'rapport'}, get=None)[0] == 403)
    verif('manifeste admin', len(appel(pl, {'action': 'manifeste'}, admin=True)[1]['apps']) == 2)
    appel(pl, {'action': 'erreur', 'app': 'maison', 'message': 'Boom "texte saisi" a@b.fr 0612345678 sk-abcdefghijklmnop'})
    m = appel(pl, {'action': 'erreurs'}, admin=True)[1]['erreurs'][0]['message']
    verif('erreur sans PII', not any(x in m for x in ('a@b.fr', '0612345678', 'texte saisi', 'sk-abc')))
    verif('suspension : tiers seulement', appel(pl, {'action': 'appliquer', 'slug': 'maison', 'suspendue': True}, admin=True)[0] == 400
          and appel(pl, {'action': 'appliquer', 'slug': 'c-x1', 'suspendue': True, 'bandeau': 'Maintenance'}, admin=True)[0] == 200)
    verif('état public', appel(pl, get='etat=1')[1]['c-x1']['suspendue'] is True)
finally:
    srv.terminate(); shutil.rmtree(tmp, ignore_errors=True)
print(f'{ok} vérifications réussies, {ko} échec(s)')
sys.exit(1 if ko else 0)
