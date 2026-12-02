<?php
/**
 * pilotage.php — poste de pilotage technique d'Alphabette (/admin/pilotage/). Publié dans eu/api/ par scripts/build-static.mjs.
 *
 * ACCÈS : toutes les lectures et actions de pilotage exigent l'en-tête X-Labo-Admin = secret serveur ALPHABETTE_LABO_ADMIN_TOKEN
 * (jamais dans une page ni un bundle). Sans lui : 403 et aucune donnée. Seules deux entrées sont publiques :
 *   POST { action:"erreur", app, message, nav? }  → journal d'erreurs agrégé SANS donnée personnelle (filtrage serveur strict)
 *   GET  ?etat=1                                  → { <slug>: { bandeau, suspendue, statut } } (bandeau de maintenance, suspension)
 * Admin (POST) : manifeste · sante_app · erreurs · couts · agents · appliquer · seuils · rapport
 * Le trafic BYOK reste côté navigateur : il n'est jamais envoyé ici ni journalisé.
 */
declare(strict_types=1);

const STATUTS_APP = array('incubation', 'test', 'maintenance', 'publiee');
const ERREURS_PAR_JOUR = 40;            // par visiteur : un navigateur qui boucle ne remplit pas le journal
const MAX_ERREURS = 3000;

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex');

function repondre(int $code, array $d): void { http_response_code($code); echo json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }
function erreur(int $code, string $m): void { repondre($code, array('erreur' => $m)); }

function dossier(): string {
    foreach (array(dirname(__DIR__, 3) . '/alphabette-labo-donnees/pilotage', __DIR__ . '/donnees-privees/pilotage') as $i => $d) {
        if (!is_dir($d)) @mkdir($d, 0700, true);
        if (is_dir($d) && is_writable($d)) {
            if ($i > 0 && !file_exists(dirname($d) . '/.htaccess')) @file_put_contents(dirname($d) . '/.htaccess', "Require all denied\nDeny from all\n");
            return $d;
        }
    }
    erreur(503, 'Stockage indisponible.');
    return '';
}
function lire_json(string $f, array $defaut): array { $d = is_file($f) ? json_decode((string) @file_get_contents($f), true) : null; return is_array($d) ? $d : $defaut; }
function modifier(string $f, callable $fn) {
    $v = fopen($f . '.lock', 'c');
    if (!$v || !flock($v, LOCK_EX)) erreur(503, 'Service occupé.');
    $d = lire_json($f, array());
    $r = $fn($d);
    $tmp = $f . '.' . bin2hex(random_bytes(4));
    file_put_contents($tmp, json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT));
    @chmod($tmp, 0600);
    rename($tmp, $f);
    flock($v, LOCK_UN); fclose($v);
    return $r;
}

/** Manifeste central du parc (écrit au build : pilotage-manifeste.php ne produit aucune sortie si on l'appelle seul). */
function manifeste(): array {
    $f = __DIR__ . '/pilotage-manifeste.php';
    $m = is_file($f) ? include $f : array();
    return is_array($m) ? $m : array();
}

/** Retire toute donnée personnelle probable d'un message d'erreur : e-mails, numéros, jetons/clés, textes saisis, adresses avec paramètres. */
function nettoyer_message(string $t): string {
    $t = preg_replace('#https?://[^\s"\')]+#i', '[url]', $t) ?? '';
    $t = preg_replace('/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/', '[email]', $t) ?? '';
    $t = preg_replace('/\b(?:sk|pk|AIza|ghp|xox[bap]|Bearer)[A-Za-z0-9_\-\.]{8,}\b/i', '[clé]', $t) ?? '';
    $t = preg_replace('/\b[A-Za-z0-9_\-]{28,}\b/', '[jeton]', $t) ?? '';
    $t = preg_replace('/(?:\d[\s.\-]?){6,}/', '[nombre]', $t) ?? '';
    $t = preg_replace('/"[^"]{1,}"|\'[^\']{1,}\'|`[^`]*`/u', '"…"', $t) ?? '';   // textes saisis ou valeurs : jamais gardés
    $t = trim(preg_replace('/\s+/u', ' ', strip_tags($t)) ?? '');
    return mb_substr($t, 0, 200, 'UTF-8');
}
function famille_navigateur(string $ua): string {
    if (preg_match('/Edg\//', $ua)) return 'Edge';
    if (preg_match('/Firefox\//', $ua)) return 'Firefox';
    if (preg_match('/Chrome\//', $ua)) return 'Chrome';
    if (preg_match('/Safari\//', $ua)) return 'Safari';
    return 'Autre';
}
function empreinte(string $d): string {
    $f = $d . '/sel.txt';
    if (!is_file($f)) @file_put_contents($f, bin2hex(random_bytes(16)));
    return substr(hash('sha256', (string) @file_get_contents($f) . '|' . gmdate('Ymd') . '|' . ($_SERVER['REMOTE_ADDR'] ?? '')), 0, 20);
}

$D = dossier();
$F_ETAT = $D . '/etat.json'; $F_ERR = $D . '/erreurs.json'; $F_SEUILS = $D . '/seuils.json'; $F_LIM = $D . '/limites-' . gmdate('Ymd') . '.json';
$methode = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$origine = (string) ($_SERVER['HTTP_ORIGIN'] ?? '');
header('Vary: Origin');
if ($origine !== '' && preg_match('#^https://([a-z0-9-]+\.)?alphabette\.(fr|eu)$#', $origine)) {
    header('Access-Control-Allow-Origin: ' . $origine);
    header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, X-Labo-Admin');
}
if ($methode === 'OPTIONS') { http_response_code(204); exit; }

// ---------- Entrées publiques ----------
if ($methode === 'GET' && isset($_GET['etat'])) {
    $sortie = array();
    foreach (lire_json($F_ETAT, array()) as $slug => $e) $sortie[$slug] = array('bandeau' => $e['bandeau'] ?? '', 'suspendue' => !empty($e['suspendue']), 'statut' => $e['statut'] ?? '');
    repondre(200, $sortie);
}
$e = $methode === 'POST' ? (json_decode((string) file_get_contents('php://input'), true) ?: array()) : array();
$action = (string) ($e['action'] ?? '');

if ($action === 'erreur') {
    $app = (string) ($e['app'] ?? '');
    if (!preg_match('/^[a-z0-9][a-z0-9-]{0,62}$/', $app)) erreur(400, 'Appli invalide.');
    $ok = modifier($F_LIM, function (&$d) {
        $k = empreinte(dossier());
        if (($d[$k] ?? 0) >= ERREURS_PAR_JOUR) return false;
        $d[$k] = ($d[$k] ?? 0) + 1; return true;
    });
    if (!$ok) repondre(200, array('ok' => true));
    $msg = nettoyer_message((string) ($e['message'] ?? ''));
    if ($msg === '') repondre(200, array('ok' => true));
    $nav = famille_navigateur((string) ($_SERVER['HTTP_USER_AGENT'] ?? ''));
    $cle = substr(hash('sha256', $app . '|' . $msg . '|' . $nav), 0, 16);
    modifier($F_ERR, function (&$d) use ($cle, $app, $msg, $nav) {
        $now = gmdate('c');
        if (isset($d[$cle])) { $d[$cle]['occurrences']++; $d[$cle]['derniere'] = $now; }
        elseif (count($d) < MAX_ERREURS) $d[$cle] = array('app' => $app, 'message' => $msg, 'navigateur' => $nav, 'occurrences' => 1, 'premiere' => $now, 'derniere' => $now);
        foreach ($d as $k => $x) if (strtotime($x['derniere']) < time() - 30 * 86400) unset($d[$k]);   // 30 jours de mémoire
    });
    repondre(200, array('ok' => true));
}

// ---------- Administration : secret serveur obligatoire ----------
$attendu = (string) getenv('ALPHABETTE_LABO_ADMIN_TOKEN');
$recu = (string) ($_SERVER['HTTP_X_LABO_ADMIN'] ?? '');
if (strlen($attendu) < 24) erreur(503, "Le poste de pilotage n'est pas configuré (variable ALPHABETTE_LABO_ADMIN_TOKEN).");
if (!hash_equals($attendu, $recu)) erreur(403, 'Accès refusé.');
if ($methode !== 'POST') erreur(405, 'Utilisez POST.');

function app_du_manifeste(string $slug): ?array { foreach (manifeste() as $a) if (($a['slug'] ?? '') === $slug) return $a; return null; }

function sonde(string $url): array {
    $h = parse_url($url, PHP_URL_HOST);
    $r = array('code' => 0, 'ms' => null, 'ssl_jours' => null, 'ssl_fin' => null, 'sw' => null, 'derniere_publication' => null);
    if (!$h || stripos($url, 'https://') !== 0 || !function_exists('curl_init')) return $r;
    $ch = curl_init($url);
    curl_setopt_array($ch, array(CURLOPT_RETURNTRANSFER => true, CURLOPT_FOLLOWLOCATION => true, CURLOPT_MAXREDIRS => 3, CURLOPT_TIMEOUT => 6, CURLOPT_CONNECTTIMEOUT => 4,
        CURLOPT_HEADER => true, CURLOPT_USERAGENT => 'Alphabette-Pilotage/1.0', CURLOPT_PROTOCOLS => CURLPROTO_HTTPS, CURLOPT_REDIR_PROTOCOLS => CURLPROTO_HTTPS));
    $rep = curl_exec($ch);
    $r['code'] = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $r['ms'] = (int) round(curl_getinfo($ch, CURLINFO_TOTAL_TIME) * 1000);
    if (is_string($rep) && preg_match('/^last-modified:\s*(.+)$/im', $rep, $m) && ($t = strtotime(trim($m[1])))) $r['derniere_publication'] = gmdate('c', $t);
    curl_close($ch);
    $ctx = @stream_context_create(array('ssl' => array('capture_peer_cert' => true, 'verify_peer' => true, 'SNI_enabled' => true, 'peer_name' => $h)));
    $s = @stream_socket_client('ssl://' . $h . ':443', $en, $es, 4, STREAM_CLIENT_CONNECT, $ctx);
    if ($s) {
        $p = stream_context_get_params($s);
        $c = isset($p['options']['ssl']['peer_certificate']) ? @openssl_x509_parse($p['options']['ssl']['peer_certificate']) : null;
        if ($c && isset($c['validTo_time_t'])) { $r['ssl_fin'] = gmdate('Y-m-d', (int) $c['validTo_time_t']); $r['ssl_jours'] = (int) floor(($c['validTo_time_t'] - time()) / 86400); }
        fclose($s);
    }
    // Version du Service Worker PWA : constante de version de /sw.js (50 Ko lus au plus, même hôte).
    $o = parse_url($url, PHP_URL_SCHEME) . '://' . $h;
    $ch = curl_init($o . '/sw.js');
    curl_setopt_array($ch, array(CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 4, CURLOPT_CONNECTTIMEOUT => 3, CURLOPT_RANGE => '0-50000', CURLOPT_PROTOCOLS => CURLPROTO_HTTPS));
    $sw = curl_exec($ch);
    if (is_string($sw) && curl_getinfo($ch, CURLINFO_HTTP_CODE) < 400 && preg_match('/(?:VERSION|CACHE_NAME|CACHE|CACHE_VERSION)\s*=\s*[\'"]([^\'"]{1,60})[\'"]/', $sw, $m)) $r['sw'] = $m[1];
    curl_close($ch);
    return $r;
}

/** Valeurs numériques seulement (jamais de texte, donc jamais de clé ni d'identifiant) d'un fichier de quotas du relais d'IA. */
function nombres(array $d, string $prefixe = ''): array {
    $o = array();
    foreach ($d as $k => $v) {
        if (is_array($v)) { $o += nombres($v, $prefixe . $k . '.'); continue; }
        if (is_int($v) || is_float($v)) $o[$prefixe . preg_replace('/[a-f0-9]{16,}/', '…', (string) $k)] = $v;
    }
    return $o;
}

switch ($action) {
    case 'manifeste':
        $etat = lire_json($F_ETAT, array());
        $liste = array();
        foreach (manifeste() as $a) $liste[] = $a + array('etat' => $etat[$a['slug']] ?? new stdClass());
        repondre(200, array('apps' => $liste, 'statuts' => STATUTS_APP));

    case 'sante_app':
        $a = app_du_manifeste((string) ($e['slug'] ?? ''));
        if (!$a) erreur(404, 'Appli inconnue.');
        repondre(200, array('slug' => $a['slug']) + sonde((string) $a['url']));

    case 'erreurs':
        $l = array_values(lire_json($F_ERR, array()));
        usort($l, fn($x, $y) => strcmp($y['derniere'], $x['derniere']));
        repondre(200, array('erreurs' => array_slice($l, 0, 200)));

    case 'couts':
        $priv = dirname(__DIR__, 3) . '/alphabette-iadebat';
        $q = lire_json($priv . '/quotas-' . gmdate('Ymd') . '.json', array());
        $credit = lire_json($priv . '/sante-credit.json', array());
        $seuils = lire_json($F_SEUILS, array('avertissement' => 70, 'critique' => 90, 'limites' => new stdClass()));
        $mesures = nombres($q);
        $limites = (array) ($seuils['limites'] ?? array());
        $lignes = array();
        foreach ($mesures as $cle => $valeur) {
            $lim = isset($limites[$cle]) ? (float) $limites[$cle] : null;
            $pct = $lim ? round(100 * $valeur / $lim, 1) : null;
            $niveau = $pct === null ? 'sans_seuil' : ($pct >= $seuils['critique'] ? 'critique' : ($pct >= $seuils['avertissement'] ? 'avertissement' : 'ok'));
            $lignes[] = array('mesure' => $cle, 'valeur' => $valeur, 'limite' => $lim, 'pourcentage' => $pct, 'niveau' => $niveau);
        }
        repondre(200, array('jour' => gmdate('Y-m-d'), 'mesures' => $lignes, 'credit' => nombres($credit), 'seuils' => array('avertissement' => $seuils['avertissement'], 'critique' => $seuils['critique']),
            'note' => 'Clés gérées par Alphabette uniquement (relais IA Débat). Le trafic BYOK reste dans le navigateur et n\'est jamais journalisé.'));

    case 'seuils':
        $av = max(1, min(99, (int) ($e['avertissement'] ?? 70))); $cr = max($av + 1, min(100, (int) ($e['critique'] ?? 90)));
        $lim = array();
        foreach ((array) ($e['limites'] ?? array()) as $k => $v) if (is_numeric($v) && $v > 0) $lim[preg_replace('/[^A-Za-z0-9_.…:-]/u', '', (string) $k)] = (float) $v;
        file_put_contents($F_SEUILS, json_encode(array('avertissement' => $av, 'critique' => $cr, 'limites' => $lim), JSON_UNESCAPED_UNICODE), LOCK_EX);
        repondre(200, array('ok' => true));

    case 'agents':
        $c = dirname($D) . '/communaute';
        $retours = lire_json($c . '/feedback_contributions.json', array());
        $props = lire_json($c . '/app_proposals.json', array());
        $votes = lire_json($c . '/proposal_votes.json', array());
        $attente = array(); $dernier = null;
        foreach ($retours as $r) {
            if (($r['status'] ?? '') === 'soumis') $attente[$r['app_slug']] = ($attente[$r['app_slug']] ?? 0) + 1;
            if (($r['status'] ?? '') === 'integre_par_ia') $dernier = max((string) $dernier, (string) ($r['valide_le'] ?? ''));
        }
        $top = array();
        foreach ($props as $p) {
            if (!empty($p['masquee'])) continue;
            $n = 0; foreach ($votes as $k => $_) if (strpos((string) $k, $p['id'] . '|') === 0) $n++;
            $top[] = array('id' => $p['id'], 'title' => $p['title'], 'status' => $p['status'], 'raw_votes' => $n);
        }
        usort($top, fn($x, $y) => $y['raw_votes'] <=> $x['raw_votes']);
        $log = lire_json(__DIR__ . '/labo-changelog.json', array());
        $mesures = lire_json(dirname($D) . '/communaute/mesures.json', array());
        arsort($mesures);
        repondre(200, array('retours_en_attente_par_appli' => $attente, 'propositions_en_tete' => array_slice($top, 0, 5), 'derniere_mise_a_jour_livree' => $dernier ?: ($log['derniere'] ?? null),
            'previews_en_attente_validation' => 'à consulter dans GitHub (pull requests ouvertes)', 'scans_qr_par_source' => array_slice($mesures, 0, 30, true)));

    case 'appliquer':
        $a = app_du_manifeste((string) ($e['slug'] ?? ''));
        if (!$a) erreur(404, 'Appli inconnue.');
        $slug = $a['slug'];
        $statut = isset($e['statut']) ? (string) $e['statut'] : null;
        if ($statut !== null && !in_array($statut, STATUTS_APP, true)) erreur(400, 'Statut invalide.');
        if (!empty($e['suspendue']) && ($a['proprietaire'] ?? '') !== 'tiers') erreur(400, 'Seule une appli tierce peut être suspendue ici.');
        modifier($F_ETAT, function (&$d) use ($slug, $statut, $e) {
            $x = $d[$slug] ?? array();
            if ($statut !== null) $x['statut'] = $statut;
            if (array_key_exists('bandeau', $e)) $x['bandeau'] = mb_substr(trim(strip_tags((string) $e['bandeau'])), 0, 160, 'UTF-8');
            if (array_key_exists('suspendue', $e)) $x['suspendue'] = (bool) $e['suspendue'];
            $x['modifie'] = gmdate('c');
            $d[$slug] = $x;
        });
        repondre(200, array('ok' => true));

    case 'rapport':
        $etat = lire_json($F_ETAT, array());
        $apps = array();
        foreach (manifeste() as $a) $apps[] = $a + array('etat' => $etat[$a['slug']] ?? new stdClass());
        repondre(200, array('genere_le' => gmdate('c'), 'apps' => $apps, 'erreurs' => array_values(lire_json($F_ERR, array()))));
}
erreur(400, 'Action inconnue.');
