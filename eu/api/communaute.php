<?php
/**
 * communaute.php — mécanique communautaire bienveillante d'alphabette.eu (Tableau d'Honneur, Réseau, Quelle prochaine appli ?).
 * Publié dans eu/api/communaute.php par scripts/build-static.mjs. OVH Perso : PHP + JSON verrouillé HORS du site
 * (~/alphabette-labo-donnees/communaute/). Aucune adresse IP écrite, aucun cookie, aucun e-mail public.
 *
 * Identité : « compte » anonyme par appareil. inscrire → { uid, cle } ; seule l'empreinte de `cle` est gardée.
 * Les champs de collection suivent le cahier des charges : contributors, feedback_contributions, app_proposals, proposal_votes.
 *
 *  GET  ?honneur=1&periode=mois|tout&categorie=bugs|idees|accessibilite|createurs   (opt-in public seulement)
 *  GET  ?propositions=1[&statut=idee|a_l_etude|en_chantier|en_test_eu]               (triées par weighted_score)
 *  GET  ?similaires=<texte>                                                          (doublons avant validation)
 *  GET  ?export=priorise                                                             (JSON lisible par les agents IA)
 *  GET|POST ?mesure=1&src=qr-mairie&app=<slug>                                       (compteur agrégé anonyme)
 *  POST { action:"inscrire", pseudo }                      → { uid, cle }
 *  POST { action:"moi" | "profil" | "adhesion" | "retour" | "proposer" | "voter" | "retirer_vote" | "exporter" | "supprimer", uid, cle, … }
 *  POST { action:"admin_valider_retour" | "admin_statut_proposition" }   → en-tête X-Labo-Admin (ALPHABETTE_LABO_ADMIN_TOKEN)
 * Garde-fous : jamais de série quotidienne, de notification culpabilisante, de rétrogradation ni d'avantage payant.
 */
declare(strict_types=1);

const BAREME = array('valide' => 10, 'integre_par_ia' => 25, 'accessibilite' => 20, 'entraide' => 15);
const TYPES_RETOUR = array('bug', 'amelioration', 'accessibilite', 'entraide');
const STATUTS_RETOUR = array('soumis', 'valide', 'integre_par_ia', 'refuse', 'doublon');
const PUBLICS = array('seniors', 'familles', 'etudiants', 'tous', 'artistes', 'local');
const STATUTS_PROP = array('idee', 'a_l_etude', 'en_chantier', 'en_test_eu');
const ROLES = array('membre', 'testeur_verifie', 'createur_tiers', 'admin');
const RETOURS_PAR_JOUR = 5;
const PROPOSITIONS_PAR_JOUR = 3;
const VOTES_PAR_JOUR = 60;
const INSCRIPTIONS_PAR_JOUR = 5;
const POIDS_MAX = 3;                    // plafond absolu du poids d'un vote
const MOTS_REFUSES = array('connard', 'connasse', 'salope', 'encule', 'pute', 'nique', 'nazi', 'viagra', 'casino', 'bitcoin', 'porn', 'xxx');
const MESURES_SRC = '/^[a-z0-9][a-z0-9-]{0,39}$/';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function repondre(int $code, array $d): void {
    http_response_code($code);
    echo json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
function erreur(int $code, string $m): void { repondre($code, array('erreur' => $m)); }

function dossier(): string {
    foreach (array(dirname(__DIR__, 3) . '/alphabette-labo-donnees/communaute', __DIR__ . '/donnees-privees/communaute') as $i => $d) {
        if (!is_dir($d)) @mkdir($d, 0700, true);
        if (is_dir($d) && is_writable($d)) {
            if ($i > 0 && !file_exists(dirname($d) . '/.htaccess')) @file_put_contents(dirname($d) . '/.htaccess', "Require all denied\nDeny from all\n");
            return $d;
        }
    }
    erreur(503, "Le service de la communauté n'est pas disponible pour le moment.");
    return '';
}
function lire_json(string $f, array $defaut): array {
    $d = is_file($f) ? json_decode((string) @file_get_contents($f), true) : null;
    return is_array($d) ? $d : $defaut;
}
/** Lecture + écriture sous verrou exclusif. */
function modifier(string $f, callable $fn) {
    $v = fopen($f . '.lock', 'c');
    if (!$v || !flock($v, LOCK_EX)) erreur(503, 'Service occupé, réessayez dans un instant.');
    $d = lire_json($f, array());
    $r = $fn($d);
    $tmp = $f . '.' . bin2hex(random_bytes(4));
    file_put_contents($tmp, json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT));
    @chmod($tmp, 0600);
    rename($tmp, $f);
    flock($v, LOCK_UN);
    fclose($v);
    return $r;
}
function texte(string $t, int $max): string {
    $t = trim(preg_replace('/\s+/u', ' ', strip_tags($t)) ?? '');
    return mb_substr($t, 0, $max, 'UTF-8');
}
function simplifier(string $t): string {
    $t = mb_strtolower($t, 'UTF-8');
    $t = strtr($t, array('à' => 'a', 'â' => 'a', 'ä' => 'a', 'é' => 'e', 'è' => 'e', 'ê' => 'e', 'ë' => 'e', 'î' => 'i', 'ï' => 'i',
        'ô' => 'o', 'ö' => 'o', 'ù' => 'u', 'û' => 'u', 'ü' => 'u', 'ç' => 'c', 'œ' => 'oe', 'æ' => 'ae', 'ÿ' => 'y'));
    return trim(preg_replace('/[^a-z0-9]+/', ' ', $t) ?? '');
}
/** '' si le texte public passe, sinon le message à afficher (liens, e-mail, téléphone, insultes). */
function refus_contenu(string $tout): string {
    if (preg_match('#https?://|www\.|\b[a-z0-9-]+\.(com|fr|eu|net|org|io|xyz|ru|info)\b#i', $tout)) return 'Pas de lien dans un texte public : décrivez simplement.';
    if (preg_match('/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/', $tout)) return "Pas d'adresse e-mail : le texte peut devenir public.";
    if (preg_match('/(?:\d[\s.-]?){8,}/', $tout)) return 'Pas de numéro de téléphone : le texte peut devenir public.';
    $mots = explode(' ', simplifier($tout));
    foreach (MOTS_REFUSES as $m) if (in_array($m, $mots, true)) return 'Ce texte ne peut pas être publié tel quel.';
    return '';
}
function empreinte(string $dossier): string {
    $f = $dossier . '/sel.txt';
    if (!is_file($f)) @file_put_contents($f, bin2hex(random_bytes(16)));
    return substr(hash('sha256', (string) @file_get_contents($f) . '|' . gmdate('Ymd') . '|' . ($_SERVER['REMOTE_ADDR'] ?? '')), 0, 20);
}
/** Compteur par visiteur/jour : 'ok' ou 'trop'. Aucun point n'est donné pour des clics répétés. */
function limite(string $dossier, string $type, int $max, string $qui = ''): string {
    $f = $dossier . '/limites-' . gmdate('Ymd') . '.json';
    foreach (glob($dossier . '/limites-*.json') ?: array() as $ancien) {
        if ($ancien !== $f && filemtime($ancien) < time() - 2 * 86400) { @unlink($ancien); @unlink($ancien . '.lock'); }
    }
    $k = $type . ':' . ($qui !== '' ? $qui : empreinte($dossier));
    return modifier($f, function (&$d) use ($k, $max) {
        if (($d[$k] ?? 0) >= $max) return 'trop';
        $d[$k] = ($d[$k] ?? 0) + 1;
        return 'ok';
    });
}
function identifiant(string $p): string { return $p . '_' . bin2hex(random_bytes(6)); }

$D = dossier();
$F_CONTRIB = $D . '/contributors.json';
$F_RETOURS = $D . '/feedback_contributions.json';
$F_PROPS = $D . '/app_proposals.json';
$F_VOTES = $D . '/proposal_votes.json';   // clé composite « proposal_id|uid » : un seul vote par personne et par proposition
$F_MESURES = $D . '/mesures.json';

/** Poids du vote, plafonné à 3 : nouveau 1 · testeur vérifié (≥ 1 retour validé) 2 · contributeur actif (≥ 3 retours livrés) 3. */
function poids_vote(array $c, array $retours): int {
    $valides = 0; $livres = 0;
    foreach ($retours as $r) {
        if (($r['author_uid'] ?? '') !== ($c['uid'] ?? '')) continue;
        if (in_array($r['status'] ?? '', array('valide', 'integre_par_ia'), true)) $valides++;
        if (($r['status'] ?? '') === 'integre_par_ia') $livres++;
    }
    return min(POIDS_MAX, $livres >= 3 ? 3 : ($valides >= 1 ? 2 : 1));
}

/** Recalcule points, rôle et badges d'un membre à partir de ses seuls retours validés (jamais à la baisse : aucune rétrogradation). */
function recalculer(array &$c, array $retours): void {
    $pts = 0; $valides = 0; $access = 0;
    foreach ($retours as $r) {
        if (($r['author_uid'] ?? '') !== $c['uid'] || !in_array($r['status'] ?? '', array('valide', 'integre_par_ia'), true)) continue;
        $valides++;
        $pts += (int) ($r['quality_points'] ?? 0);
        if (($r['type'] ?? '') === 'accessibilite') $access++;
    }
    $c['impact_score'] = max((int) ($c['impact_score'] ?? 0), $pts);
    $c['vote_weight'] = max((int) ($c['vote_weight'] ?? 1), poids_vote($c, $retours));
    $b = $c['badges'] ?? array();
    if ($valides >= 1) $b[] = 'testeur_verifie';
    if ($access >= 1) $b[] = 'oeil_d_aigle';
    if (($c['role'] ?? '') === 'createur_tiers') $b[] = 'batisseur';
    $c['badges'] = array_values(array_unique($b));
    if ($valides >= 1 && ($c['role'] ?? 'membre') === 'membre') $c['role'] = 'testeur_verifie';
}

function authentifier(): array {
    global $F_CONTRIB, $e;
    $uid = (string) ($e['uid'] ?? ''); $cle = (string) ($e['cle'] ?? '');
    $c = lire_json($F_CONTRIB, array())[$uid] ?? null;
    if (!$c || !preg_match('/^[a-f0-9]{32}$/', $uid) || !hash_equals((string) $c['cle_hash'], hash('sha256', $cle))) erreur(401, 'Adhésion introuvable : rejoignez le réseau pour continuer.');
    return $c;
}
function visible(array $c): array {
    unset($c['cle_hash']);
    return $c;
}
function pseudo_valide(string $p): string {
    $p = texte($p, 24);
    if (mb_strlen($p, 'UTF-8') < 2) erreur(400, 'Choisissez un pseudo de 2 à 24 caractères.');
    $r = refus_contenu($p);
    if ($r !== '') erreur(400, $r);
    return $p;
}
function score_pondere(string $pid, array $votes, array $contrib, array $retours): array {
    $brut = 0; $pond = 0;
    foreach ($votes as $k => $v) {
        if (strpos((string) $k, $pid . '|') !== 0) continue;
        $brut++;
        $c = $contrib[substr((string) $k, strlen($pid) + 1)] ?? null;
        $pond += $c ? poids_vote($c, $retours) : 1;
    }
    return array($brut, $pond);
}

// ---------- Lecture ----------
$origine = (string) ($_SERVER['HTTP_ORIGIN'] ?? '');
if ($origine !== '' && !preg_match('#^(https://((www\.)?alphabette|lidarsol)\.(eu|fr)|http://(localhost|127\.0\.0\.1)(:\d+)?)$#', $origine)) erreur(403, 'Origine refusée.');
$methode = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$e = $methode === 'POST' ? (json_decode((string) file_get_contents('php://input'), true) ?: array()) : array();

if (isset($_GET['mesure']) || ($e['action'] ?? '') === 'mesure') {
    // Mesure anonyme : seulement « source + appli + jour » incrémente un total. Zéro cookie, zéro IP, zéro empreinte.
    $src = (string) ($_GET['src'] ?? ($e['src'] ?? '')); $app = (string) ($_GET['app'] ?? ($e['app'] ?? ''));
    if (!preg_match(MESURES_SRC, $src) || !preg_match(MESURES_SRC, $app)) erreur(400, 'Source ou appli invalide.');
    modifier($F_MESURES, function (&$d) use ($src, $app) { $k = gmdate('Y-m') . '|' . $app . '|' . $src; $d[$k] = ($d[$k] ?? 0) + 1; });
    repondre(200, array('ok' => true));
}
if ($methode === 'GET' && isset($_GET['honneur'])) {
    $contrib = lire_json($F_CONTRIB, array()); $retours = lire_json($F_RETOURS, array()); $props = lire_json($F_PROPS, array());
    $mois = isset($_GET['periode']) && $_GET['periode'] === 'mois';
    $cat = (string) ($_GET['categorie'] ?? '');
    $debut = gmdate('Y-m-01');
    $par = array();
    foreach ($retours as $r) {
        if (!in_array($r['status'] ?? '', array('valide', 'integre_par_ia'), true)) continue;
        if ($mois && substr((string) ($r['valide_le'] ?? ''), 0, 10) < $debut) continue;
        $u = (string) $r['author_uid'];
        $par[$u]['b'] = ($par[$u]['b'] ?? 0) + (($r['type'] ?? '') === 'bug' ? 1 : 0);
        $par[$u]['a'] = ($par[$u]['a'] ?? 0) + (($r['type'] ?? '') === 'accessibilite' ? 1 : 0);
        $par[$u]['i'] = ($par[$u]['i'] ?? 0) + (($r['type'] ?? '') === 'amelioration' ? 1 : 0);
        $par[$u]['livres'] = ($par[$u]['livres'] ?? 0) + (($r['status'] ?? '') === 'integre_par_ia' ? 1 : 0);
        $par[$u]['pts'] = ($par[$u]['pts'] ?? 0) + (int) $r['quality_points'];
    }
    foreach ($props as $p) { $u = (string) $p['author_uid']; $par[$u]['i'] = ($par[$u]['i'] ?? 0) + 1; }
    $liste = array();
    foreach ($par as $u => $s) {
        $c = $contrib[$u] ?? null;
        if (!$c || empty($c['public_opt_in'])) continue;          // vie privée : jamais sans opt-in
        $cle = array('bugs' => 'b', 'idees' => 'i', 'accessibilite' => 'a')[$cat] ?? null;
        if ($cat === 'createurs') { if (($c['role'] ?? '') !== 'createur_tiers') continue; $n = $s['pts'] ?? 0; }
        elseif ($cle) { $n = $s[$cle] ?? 0; if ($n < 1) continue; }
        else $n = $s['pts'] ?? 0;
        $liste[] = array('pseudo' => $c['pseudo'], 'badges' => $c['badges'] ?? array(), 'ameliorations_livrees' => $s['livres'] ?? 0,
            'lien_evolutions' => '/evolutions/', 'compte' => $n);
    }
    usort($liste, fn($a, $b) => $b['compte'] <=> $a['compte'] ?: strcmp($a['pseudo'], $b['pseudo']));
    repondre(200, array('membres' => array_slice($liste, 0, 100), 'periode' => $mois ? 'mois' : 'tout'));
}
if ($methode === 'GET' && (isset($_GET['propositions']) || ($_GET['export'] ?? '') === 'priorise')) {
    $contrib = lire_json($F_CONTRIB, array()); $retours = lire_json($F_RETOURS, array()); $votes = lire_json($F_VOTES, array());
    $statut = (string) ($_GET['statut'] ?? '');
    $liste = array();
    foreach (lire_json($F_PROPS, array()) as $p) {
        if (!empty($p['masquee']) || ($statut !== '' && $p['status'] !== $statut)) continue;
        list($brut, $pond) = score_pondere($p['id'], $votes, $contrib, $retours);
        $liste[] = array('id' => $p['id'], 'title' => $p['title'], 'problem_statement' => $p['problem_statement'], 'target_audience' => $p['target_audience'],
            'solution' => $p['solution'] ?? '', 'status' => $p['status'], 'raw_votes' => $brut, 'weighted_score' => $pond, 'created_at' => $p['created_at']);
    }
    usort($liste, fn($a, $b) => $b['weighted_score'] <=> $a['weighted_score'] ?: strcmp($b['created_at'], $a['created_at']));
    if (isset($_GET['export'])) repondre(200, array('genere_le' => gmdate('c'), 'consigne_agents' => 'Attentes de la communauté, triées par weighted_score décroissant.', 'propositions' => $liste));
    repondre(200, array('propositions' => array_slice($liste, 0, 300)));
}
if ($methode === 'GET' && isset($_GET['similaires'])) {
    $mots = array_filter(explode(' ', simplifier((string) $_GET['similaires'])), fn($m) => strlen($m) >= 4);
    $trouves = array();
    foreach (lire_json($F_PROPS, array()) as $p) {
        if (!empty($p['masquee'])) continue;
        $cible = ' ' . simplifier($p['title'] . ' ' . $p['problem_statement']) . ' ';
        $n = 0; foreach ($mots as $m) if (strpos($cible, ' ' . $m) !== false) $n++;
        if ($n >= 2 || ($mots && $n === count($mots))) $trouves[] = array('id' => $p['id'], 'title' => $p['title'], 'n' => $n);
    }
    usort($trouves, fn($a, $b) => $b['n'] <=> $a['n']);
    repondre(200, array('similaires' => array_slice($trouves, 0, 5)));
}
if ($methode !== 'POST') erreur(405, 'Méthode non autorisée.');

// ---------- Écriture ----------
$action = (string) ($e['action'] ?? '');

if (strpos($action, 'admin_') === 0) {
    $attendu = (string) getenv('ALPHABETTE_LABO_ADMIN_TOKEN');
    $recu = (string) ($_SERVER['HTTP_X_LABO_ADMIN'] ?? '');
    if (strlen($attendu) < 24) erreur(503, "L'administration n'est pas configurée (variable ALPHABETTE_LABO_ADMIN_TOKEN).");
    if (!hash_equals($attendu, $recu)) erreur(403, 'Accès refusé.');
    if ($action === 'admin_valider_retour') {
        $id = (string) ($e['id'] ?? ''); $st = (string) ($e['status'] ?? '');
        if (!in_array($st, STATUTS_RETOUR, true) || $st === 'soumis') erreur(400, 'Statut invalide.');
        $auteur = modifier($F_RETOURS, function (&$d) use ($id, $st) {
            if (!isset($d[$id])) return null;
            $r = &$d[$id];
            // Points seulement après validation, jamais avant ; type accessibilité = 20, entraide = 15, sinon 10 ; intégré = 25.
            $base = $r['type'] === 'accessibilite' ? BAREME['accessibilite'] : ($r['type'] === 'entraide' ? BAREME['entraide'] : BAREME['valide']);
            $r['status'] = $st;
            $r['quality_points'] = $st === 'integre_par_ia' ? max($base, BAREME['integre_par_ia']) : ($st === 'valide' ? $base : 0);
            if (in_array($st, array('valide', 'integre_par_ia'), true) && empty($r['valide_le'])) $r['valide_le'] = gmdate('c');
            return $r['author_uid'];
        });
        if ($auteur === null) erreur(404, 'Retour introuvable.');
        $retours = lire_json($F_RETOURS, array());
        modifier($F_CONTRIB, function (&$d) use ($auteur, $retours) { if (isset($d[$auteur])) recalculer($d[$auteur], $retours); });
        repondre(200, array('ok' => true));
    }
    if ($action === 'admin_statut_proposition') {
        $id = (string) ($e['id'] ?? ''); $st = (string) ($e['status'] ?? '');
        if (!in_array($st, STATUTS_PROP, true) && $st !== 'masquee') erreur(400, 'Statut invalide.');
        $ok = modifier($F_PROPS, function (&$d) use ($id, $st) {
            if (!isset($d[$id])) return false;
            if ($st === 'masquee') $d[$id]['masquee'] = true; else $d[$id]['status'] = $st;
            return true;
        });
        if (!$ok) erreur(404, 'Proposition introuvable.');
        repondre(200, array('ok' => true));
    }
    erreur(400, 'Action inconnue.');
}

if ($action === 'inscrire') {
    if (limite($D, 'inscription', INSCRIPTIONS_PAR_JOUR) === 'trop') erreur(429, "Beaucoup d'inscriptions depuis cette connexion aujourd'hui : réessayez demain.");
    if (!empty($e['site_web'])) repondre(200, array('ok' => true));    // piège à robots : on fait semblant
    $pseudo = pseudo_valide((string) ($e['pseudo'] ?? ''));
    $uid = bin2hex(random_bytes(16)); $cle = bin2hex(random_bytes(24));
    modifier($F_CONTRIB, function (&$d) use ($uid, $cle, $pseudo) {
        $d[$uid] = array('uid' => $uid, 'pseudo' => $pseudo, 'public_opt_in' => false, 'joined_at' => gmdate('c'), 'badges' => array('curieux_de_l_atelier'),
            'impact_score' => 0, 'vote_weight' => 1, 'role' => 'membre', 'cle_hash' => hash('sha256', $cle));
    });
    repondre(200, array('ok' => true, 'uid' => $uid, 'cle' => $cle));
}

$c = authentifier();
$uid = $c['uid'];

switch ($action) {
    case 'moi':
        $retours = array_filter(lire_json($F_RETOURS, array()), fn($r) => ($r['author_uid'] ?? '') === $uid);
        repondre(200, array('profil' => visible($c), 'retours' => array_values($retours)));

    case 'profil':     // pseudo choisi librement ; l'opt-in public est à false tant que la personne n'a pas dit oui
        $pseudo = isset($e['pseudo']) ? pseudo_valide((string) $e['pseudo']) : $c['pseudo'];
        $opt = !empty($e['public_opt_in']);
        modifier($F_CONTRIB, function (&$d) use ($uid, $pseudo, $opt) { $d[$uid]['pseudo'] = $pseudo; $d[$uid]['public_opt_in'] = $opt; });
        repondre(200, array('ok' => true));

    case 'adhesion':   // testeur bienveillant, parrain intergénérationnel ou créateur tiers
        $voie = (string) ($e['voie'] ?? '');
        if (!in_array($voie, array('testeur', 'parrain', 'createur'), true)) erreur(400, 'Choisissez une voie : testeur, parrain ou créateur.');
        modifier($F_CONTRIB, function (&$d) use ($uid, $voie) {
            $b = $d[$uid]['badges'] ?? array();
            if ($voie === 'parrain') $b[] = 'parrain_intergenerationnel';
            if ($voie === 'createur') { $b[] = 'batisseur'; if (($d[$uid]['role'] ?? '') !== 'admin') $d[$uid]['role'] = 'createur_tiers'; }
            $d[$uid]['badges'] = array_values(array_unique($b));
        });
        repondre(200, array('ok' => true));

    case 'retour':
        if (limite($D, 'retour', RETOURS_PAR_JOUR, $uid) === 'trop') erreur(429, "Merci ! Vous avez beaucoup contribué aujourd'hui, reprenez demain.");
        $app = (string) ($e['app_slug'] ?? ''); $type = (string) ($e['type'] ?? ''); $txt = texte((string) ($e['texte'] ?? ''), 600);
        if (!preg_match('/^[a-z0-9][a-z0-9-]{0,62}$/', $app) || !in_array($type, TYPES_RETOUR, true)) erreur(400, 'Appli ou type invalide.');
        if (mb_strlen($txt, 'UTF-8') < 15) erreur(400, 'Décrivez votre retour en une ou deux phrases (15 caractères au moins).');
        $r = refus_contenu($txt); if ($r !== '') erreur(400, $r);
        $id = identifiant('fc');
        modifier($F_RETOURS, function (&$d) use ($id, $app, $type, $uid, $txt) {
            $d[$id] = array('id' => $id, 'app_slug' => $app, 'author_uid' => $uid, 'type' => $type, 'texte' => $txt, 'status' => 'soumis', 'quality_points' => 0, 'created_at' => gmdate('c'));
        });
        repondre(200, array('ok' => true, 'id' => $id, 'message' => 'Merci ! Les points sont attribués après validation.'));

    case 'proposer':
        if (limite($D, 'proposition', PROPOSITIONS_PAR_JOUR, $uid) === 'trop') erreur(429, "Déjà plusieurs idées aujourd'hui : reprenez demain.");
        $titre = texte((string) ($e['title'] ?? ''), 60); $pb = texte((string) ($e['problem_statement'] ?? ''), 240);
        $sol = texte((string) ($e['solution'] ?? ''), 240); $pub = (string) ($e['target_audience'] ?? '');
        if (mb_strlen($titre, 'UTF-8') < 3 || mb_strlen($pb, 'UTF-8') < 15 || mb_strlen($sol, 'UTF-8') < 15) erreur(400, 'Remplissez les trois champs (titre, problème concret, solution en 2 phrases).');
        if (!in_array($pub, PUBLICS, true)) erreur(400, 'Choisissez « Pour qui ? ».');
        $r = refus_contenu($titre . ' ' . $pb . ' ' . $sol); if ($r !== '') erreur(400, $r);
        $id = identifiant('ap');
        $res = modifier($F_PROPS, function (&$d) use ($id, $titre, $pb, $sol, $pub, $uid) {
            $nt = simplifier($titre);
            foreach ($d as $p) if (simplifier($p['title']) === $nt) return $p['id'];   // doublon exact : renvoie vers l'existante
            if (count($d) >= 2000) return '';
            $d[$id] = array('id' => $id, 'title' => $titre, 'problem_statement' => $pb, 'solution' => $sol, 'target_audience' => $pub, 'author_uid' => $uid,
                'status' => 'idee', 'created_at' => gmdate('c'));
            return null;
        });
        if ($res === '') erreur(503, 'La liste est pleine pour le moment.');
        if ($res !== null) repondre(200, array('ok' => true, 'doublon_de' => $res));
        repondre(200, array('ok' => true, 'id' => $id));

    case 'voter':
    case 'retirer_vote':
        if (limite($D, 'vote', VOTES_PAR_JOUR, $uid) === 'trop') erreur(429, 'Beaucoup de votes aujourd\'hui : reprenez demain.');
        $pid = (string) ($e['proposal_id'] ?? '');
        if (!isset(lire_json($F_PROPS, array())[$pid])) erreur(404, 'Proposition introuvable.');
        modifier($F_VOTES, function (&$d) use ($pid, $uid, $action) {
            $k = $pid . '|' . $uid;     // clé composite : un seul vote par personne et par proposition
            if ($action === 'voter') $d[$k] = array('at' => gmdate('c')); else unset($d[$k]);
        });
        list($brut, $pond) = score_pondere($pid, lire_json($F_VOTES, array()), lire_json($F_CONTRIB, array()), lire_json($F_RETOURS, array()));
        repondre(200, array('ok' => true, 'raw_votes' => $brut, 'weighted_score' => $pond, 'a_vote' => $action === 'voter'));

    case 'exporter':
        $retours = array_values(array_filter(lire_json($F_RETOURS, array()), fn($r) => ($r['author_uid'] ?? '') === $uid));
        $props = array_values(array_filter(lire_json($F_PROPS, array()), fn($p) => ($p['author_uid'] ?? '') === $uid));
        $votes = array();
        foreach (lire_json($F_VOTES, array()) as $k => $v) if (substr((string) $k, -strlen($uid)) === $uid) $votes[] = explode('|', (string) $k)[0];
        repondre(200, array('profil' => visible($c), 'retours' => $retours, 'propositions' => $props, 'votes_sur' => $votes));

    case 'supprimer':
        if (($e['confirmation'] ?? '') !== 'SUPPRIMER') erreur(400, 'Tapez SUPPRIMER pour confirmer.');
        modifier($F_CONTRIB, function (&$d) use ($uid) { unset($d[$uid]); });
        modifier($F_RETOURS, function (&$d) use ($uid) { foreach ($d as $k => $r) if (($r['author_uid'] ?? '') === $uid) unset($d[$k]); });
        modifier($F_PROPS, function (&$d) use ($uid) { foreach ($d as $k => $p) if (($p['author_uid'] ?? '') === $uid) $d[$k]['author_uid'] = 'supprime'; });
        modifier($F_VOTES, function (&$d) use ($uid) { foreach (array_keys($d) as $k) if (substr((string) $k, -strlen($uid)) === $uid) unset($d[$k]); });
        repondre(200, array('ok' => true, 'message' => 'Votre compte et vos contributions ont été effacés.'));
}
erreur(400, 'Action inconnue.');
