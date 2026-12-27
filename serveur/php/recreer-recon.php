<?php
/**
 * « Recréer un site » (alphabette.eu/apps/recreer-un-site/) — étape 1, Recon : la carte d'un site public.
 * Publié dans eu/api/recreer-recon.php par scripts/build-static.mjs. Sans IA, sans clé.
 *
 *   POST { url, accord: true }  → { carte } ou { erreur, motif }
 *
 * Salle blanche (« clean-room », principe de replica-skill) : la réponse décrit ce que le site FAIT (pages, sections,
 * composants, couleurs, famille de polices), jamais ce qu'il POSSÈDE. Aucun texte, image, code ni logo n'est renvoyé.
 * Seules exceptions, pour l'étape Brand : les noms à éviter, et des empreintes (suites de 6 mots hachées) qui
 * permettent de vérifier qu'aucune phrase d'origine ne se retrouve dans la recréation, sans jamais la transmettre.
 *
 * Refus nets : robots.txt qui interdit la page, réserve « fouille de textes et de données » (TDM), page protégée
 * (401, 402, 403, contrôle anti-robot), page de connexion. Rien n'est contourné : robot annoncé sous son vrai nom.
 * Sobriété : 5 pages au plus, l'une après l'autre avec une pause. Vie privée : rien n'est gardé (ni adresse, ni IP).
 * Sécurité réseau : mêmes règles que crash-audit.php (http/https, ports 80/443, IP publique vérifiée puis épinglée,
 * chaque redirection revérifiée).
 */
declare(strict_types=1);

const ROBOT = 'Alphabette-Recreer';
const AGENT = 'Mozilla/5.0 (compatible; Alphabette-Recreer/1.0; +https://alphabette.eu/apps/recreer-un-site/)';
const PAGE_MAX = 1_500_000;
const CSS_MAX = 400_000;
const PAGES_MAX = 5;
const CSS_FICHIERS_MAX = 4;
const ANALYSES_JOUR = 15;
const EMPREINTES_MAX = 6000;
const DUREE_MAX = 40.0;

header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex');
header('Content-Type: application/json; charset=utf-8');

function repondre(int $code, array $d): void {
    http_response_code($code);
    echo json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
function refuser(string $motif, string $message, int $code = 422): void { repondre($code, array('erreur' => $message, 'motif' => $motif)); }
function essai_local(): bool { return getenv('ALPHABETTE_AUDIT_LOCAL') === '1'; } // tests automatiques seulement

/** Compteur par visiteur et par jour : seule une empreinte du jour est écrite, jamais l'adresse IP. */
function limite(): bool {
    $maison = getenv('HOME') ?: dirname((string) ($_SERVER['DOCUMENT_ROOT'] ?? __DIR__));
    $d = rtrim($maison, '/') . '/alphabette-recreer';
    if (!is_dir($d)) @mkdir($d, 0700, true);
    if (!is_dir($d) || !is_writable($d)) refuser('service', "L'analyse est indisponible pour le moment.", 503);
    $v = fopen($d . '/verrou', 'c');
    flock($v, LOCK_EX);
    if (!is_file($d . '/sel.txt')) file_put_contents($d . '/sel.txt', bin2hex(random_bytes(16)));
    $sel = (string) file_get_contents($d . '/sel.txt');
    $f = $d . '/quotas-' . gmdate('Ymd') . '.json';
    foreach (glob($d . '/quotas-*.json') ?: array() as $ancien) if ($ancien !== $f) @unlink($ancien);
    $k = substr(hash_hmac('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . gmdate('Ymd'), $sel), 0, 20);
    $q = is_file($f) ? (json_decode((string) file_get_contents($f), true) ?: array()) : array();
    $ok = ($q[$k] ?? 0) < ANALYSES_JOUR;
    if ($ok) { $q[$k] = ($q[$k] ?? 0) + 1; file_put_contents($f, json_encode($q)); }
    flock($v, LOCK_UN);
    fclose($v);
    return $ok;
}

/* ───────────────────────────── lecture réseau sûre ───────────────────────────── */

function ip_publique(string $hote): ?string {
    $hote = trim(strtolower($hote), '[]');
    $ips = filter_var($hote, FILTER_VALIDATE_IP) ? array($hote) : (@gethostbynamel($hote) ?: array());
    if (!$ips || essai_local()) return $ips[0] ?? null;
    $drapeaux = FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE | (defined('FILTER_FLAG_GLOBAL_RANGE') ? FILTER_FLAG_GLOBAL_RANGE : 0);
    foreach ($ips as $ip) if (!filter_var($ip, FILTER_VALIDATE_IP, $drapeaux)) return null;
    return $ips[0];
}

function absolue(string $lien, string $base): string {
    $lien = trim($lien);
    if (preg_match('#^https?://#i', $lien)) return $lien;
    $b = parse_url($base);
    $origine = $b['scheme'] . '://' . $b['host'] . (isset($b['port']) ? ':' . $b['port'] : '');
    if (strpos($lien, '//') === 0) return $b['scheme'] . ':' . $lien;
    if (strpos($lien, '/') === 0) return $origine . $lien;
    if ($lien === '' || $lien[0] === '?' || $lien[0] === '#') return $origine . ($b['path'] ?? '/') . $lien;
    return $origine . preg_replace('#/[^/]*$#', '/', $b['path'] ?? '/') . $lien;
}

/** Lit une adresse. $autorise($url) est rappelé avant chaque saut de redirection (robots.txt s'applique aussi à la cible). */
function lire(string $url, int $max, float $delai, ?callable $autorise = null): array {
    for ($i = 0; $i <= 3; $i++) {
        $p = parse_url($url);
        $schema = strtolower((string) ($p['scheme'] ?? ''));
        if (!$p || !in_array($schema, array('http', 'https'), true) || empty($p['host']) || isset($p['user']) || isset($p['pass'])) return array('erreur' => "L'adresse doit commencer par https://");
        $port = (int) ($p['port'] ?? ($schema === 'https' ? 443 : 80));
        if (!in_array($port, array(80, 443), true) && !essai_local()) return array('erreur' => 'Cette adresse utilise un port non accepté.');
        $ip = ip_publique((string) $p['host']);
        if ($ip === null) return array('erreur' => 'Adresse introuvable, ou réservée à un réseau privé.');
        if ($i > 0 && $autorise !== null) $autorise($url);
        $corps = ''; $entetes = array(); $trop = false;
        $c = curl_init($url);
        curl_setopt_array($c, array(
            CURLOPT_FOLLOWLOCATION => false, CURLOPT_TIMEOUT_MS => (int) ($delai * 1000), CURLOPT_CONNECTTIMEOUT_MS => 4000,
            CURLOPT_PROTOCOLS => CURLPROTO_HTTP | CURLPROTO_HTTPS, CURLOPT_RESOLVE => array($p['host'] . ':' . $port . ':' . $ip),
            CURLOPT_PROXY => '', CURLOPT_ENCODING => '', CURLOPT_USERAGENT => AGENT,
            CURLOPT_HTTPHEADER => array('Accept: text/html,application/xhtml+xml,text/css,text/plain;q=0.8', 'Accept-Language: fr,en;q=0.5'),
            CURLOPT_WRITEFUNCTION => function ($ch, $m) use (&$corps, &$trop, $max) {
                $corps .= substr($m, 0, max(0, $max - strlen($corps)));
                $trop = strlen($corps) >= $max;
                return $trop ? 0 : strlen($m);
            },
            CURLOPT_HEADERFUNCTION => function ($ch, $l) use (&$entetes) {
                $kv = explode(':', $l, 2);
                if (count($kv) === 2) $entetes[strtolower(trim($kv[0]))][] = trim($kv[1]);
                return strlen($l);
            },
        ));
        curl_exec($c);
        $code = (int) curl_getinfo($c, CURLINFO_HTTP_CODE);
        curl_close($c);
        if ($code >= 300 && $code < 400 && !empty($entetes['location'][0])) { $url = absolue((string) $entetes['location'][0], $url); continue; }
        if ($code === 0) return array('erreur' => 'Le site ne répond pas, ou trop lentement.');
        return array('url' => $url, 'code' => $code, 'corps' => $corps, 'entetes' => $entetes);
    }
    return array('erreur' => 'Trop de redirections.');
}

/* ───────────────────────────── robots.txt et réserve de droits ───────────────────────────── */

/** Règles du groupe qui nous concerne (RFC 9309) : notre nom d'abord, « * » sinon. */
function regles_robots(string $txt): array {
    $groupes = array(); $agents = array(); $enRegles = false;
    foreach (preg_split('/\r\n|\r|\n/', preg_replace('/^\xEF\xBB\xBF/', '', $txt)) as $ligne) {
        $ligne = trim(preg_replace('/#.*/', '', $ligne));
        if (!preg_match('/^([a-z-]+)\s*:\s*(.*)$/i', $ligne, $m)) continue;
        $cle = strtolower($m[1]);
        if ($cle === 'user-agent') {
            if ($enRegles) { $agents = array(); $enRegles = false; }
            $agents[] = strtolower($m[2]);
            $groupes[strtolower($m[2])] = $groupes[strtolower($m[2])] ?? array();
        } elseif (($cle === 'allow' || $cle === 'disallow') && $agents) {
            $enRegles = true;
            if ($m[2] !== '') foreach ($agents as $a) $groupes[$a][] = array('ok' => $cle === 'allow', 'motif' => $m[2]);
        }
    }
    $nous = strtolower(ROBOT);
    return $groupes[$nous] ?? $groupes['*'] ?? array();
}
/** La règle la plus longue l'emporte ; à égalité, « Allow ». */
function robots_autorise(array $regles, string $chemin): bool {
    $longueur = -1; $ok = true;
    foreach ($regles as $r) {
        $fin = substr($r['motif'], -1) === '$';
        $re = '#^' . str_replace('\*', '.*', preg_quote($fin ? substr($r['motif'], 0, -1) : $r['motif'], '#')) . ($fin ? '$' : '') . '#';
        if (!preg_match($re, $chemin)) continue;
        $l = strlen($r['motif']);
        if ($l > $longueur || ($l === $longueur && $r['ok'])) { $longueur = $l; $ok = $r['ok']; }
    }
    return $ok;
}
function chemin(string $url): string {
    $p = parse_url($url);
    return ($p['path'] ?? '/') . (isset($p['query']) ? '?' . $p['query'] : '');
}
function origine(string $url): string {
    $p = parse_url($url);
    return strtolower($p['scheme'] . '://' . $p['host'] . (isset($p['port']) ? ':' . $p['port'] : ''));
}
/** Arrête tout si le site refuse l'analyse automatisée de cette adresse. */
function exiger_robots(string $url): void {
    static $memo = array();
    $o = origine($url);
    if (!isset($memo[$o])) {
        $r = lire($o . '/robots.txt', 500_000, 6.0);
        if (isset($r['erreur'])) refuser('injoignable', $r['erreur']);
        // Serveur en panne ou trop sollicité : on ne sait pas ce qui est permis, donc on s'abstient.
        if ($r['code'] >= 500 || $r['code'] === 429) refuser('robots', "Le site n'a pas pu donner ses règles (robots.txt). Par prudence, l'analyse s'arrête.");
        $memo[$o] = $r['code'] === 200 ? regles_robots($r['corps']) : array();
        $t = lire($o . '/.well-known/tdmrep.json', 100_000, 5.0);
        if (!isset($t['erreur']) && $t['code'] === 200 && is_array($j = json_decode($t['corps'], true))) {
            foreach ($j as $regle) if (is_array($regle) && (int) ($regle['tdm-reservation'] ?? 0) === 1) refuser_tdm();
        }
    }
    if (!robots_autorise($memo[$o], chemin($url))) refuser('robots', "Ce site demande aux robots de ne pas lire cette page (fichier robots.txt). Nous respectons son choix : l'analyse s'arrête ici.");
}
function refuser_tdm(): void { refuser('reserve', "Ce site réserve ses droits et refuse l'analyse automatisée de ses contenus. Nous respectons son choix : l'analyse s'arrête ici."); }

/* ───────────────────────────── lecture d'une page ───────────────────────────── */

const TYPES = array( // mots repérés dans les class, id, titres et liens → fonction de la section
    'temoignages' => 'testimonial|temoignage|témoignage|avis[-_ ]?client|review|ils nous font confiance',
    'tarifs' => 'pricing|tarif|\bprix\b|formule|abonnement',
    'faq' => '\bfaq\b|foire aux questions|questions? fr[ée]quentes?|accordion|accordeon',
    'galerie' => 'gallery|galerie|portfolio|carousel|slider|diaporama|r[ée]alisations',
    'equipe' => '\bteam\b|[ée]quipe|qui sommes',
    'horaires' => 'horaire|opening[-_ ]?hours|heures d.ouverture',
    'chiffres' => '\bstats?\b|counter|chiffres[-_ ]?cl',
    'etapes' => '\bsteps?\b|[ée]tapes|how[-_ ]?it[-_ ]?works|comment [çc]a marche',
    'actualites' => '\bblog\b|\bnews\b|actualit|articles?[-_ ]?list|latest[-_ ]?posts',
    'produits' => 'product|produit|boutique|\bshop\b|catalog|\bmenu[-_ ]?(carte|items)|la carte',
    'services' => 'service|feature|prestation|fonctionnalit|avantage|benefit',
    'contact' => 'contact',
    'histoire' => 'about|histoire|a[-_ ]?propos|à propos',
);
const PAGES = array(
    'contact' => 'contact', 'histoire' => 'about|a-propos|propos|histoire|qui-sommes|equipe', 'tarifs' => 'tarif|pricing|prix|formule',
    'produits' => 'produit|product|boutique|shop|catalogue|carte|menu', 'services' => 'service|prestation|fonctionnalit|feature|offre',
    'actualites' => 'blog|actualit|news|journal', 'faq' => 'faq|aide|help|question', 'galerie' => 'galerie|gallery|portfolio|realisation|photo',
);

function sans_accent(string $t): string {
    $t = mb_strtolower($t);
    return strtr($t, array('à' => 'a', 'â' => 'a', 'ä' => 'a', 'é' => 'e', 'è' => 'e', 'ê' => 'e', 'ë' => 'e', 'î' => 'i', 'ï' => 'i', 'ô' => 'o', 'ö' => 'o', 'ù' => 'u', 'û' => 'u', 'ü' => 'u', 'ç' => 'c', 'œ' => 'oe', 'æ' => 'ae'));
}
function mots(string $t): array { return preg_split('/[^a-z0-9]+/', sans_accent($t), -1, PREG_SPLIT_NO_EMPTY) ?: array(); }
/** Empreinte FNV-1a 32 bits, recalculable à l'identique dans le navigateur. */
function fnv(string $t): int {
    $h = 0x811c9dc5;
    for ($i = 0, $n = strlen($t); $i < $n; $i++) $h = (($h ^ ord($t[$i])) * 0x01000193) & 0xffffffff;
    return $h;
}

function document(string $html): DOMXPath {
    libxml_use_internal_errors(true);
    $doc = new DOMDocument();
    if (!preg_match('/charset\s*=\s*["\']?\s*utf-?8/i', substr($html, 0, 4000)) && preg_match('/charset\s*=\s*["\']?\s*([a-z0-9_-]+)/i', substr($html, 0, 4000), $m)) {
        $conv = @iconv($m[1], 'UTF-8//IGNORE', $html);
        if ($conv) $html = $conv;
    }
    @$doc->loadHTML('<?xml encoding="utf-8"?>' . $html, LIBXML_NONET | LIBXML_NOWARNING | LIBXML_NOERROR);
    return new DOMXPath($doc);
}
function nb(DOMXPath $x, string $q, ?DOMNode $n = null): int { $r = $n ? $x->query($q, $n) : $x->query($q); return $r ? $r->length : 0; }

function type_section(DOMXPath $x, DOMElement $s, int $rang): string {
    if ($rang === 0 && nb($x, './/h1', $s) > 0) return 'accueil';
    $indices = $s->getAttribute('class') . ' ' . $s->getAttribute('id') . ' ' . $s->getAttribute('aria-label');
    foreach ($x->query('.//h1|.//h2', $s) ?: array() as $i => $h) if ($i < 2) $indices .= ' ' . $h->textContent;
    $indices = mb_strtolower($indices);
    foreach (TYPES as $type => $re) if (preg_match('/' . $re . '/iu', $indices)) return $type;
    if (nb($x, './/details', $s) >= 2) return 'faq';
    if (nb($x, './/form', $s) > 0) return nb($x, './/textarea', $s) ? 'contact' : 'inscription';
    if (nb($x, './/img|.//picture', $s) >= 4) return 'galerie';
    if (nb($x, './/h3', $s) >= 2) return 'services';
    return 'texte';
}

/** Sections d'une page : <section>, <article> de premier niveau, sinon blocs directs de <main> ou de <body>. */
function sections(DOMXPath $x): array {
    $blocs = $x->query('//section[not(ancestor::section) and not(ancestor::nav) and not(ancestor::footer)]');
    if (!$blocs || $blocs->length < 2) $blocs = $x->query('//main/*[self::div or self::article or self::section]');
    if (!$blocs || $blocs->length < 2) $blocs = $x->query('//main/div/*[self::div or self::article or self::section]');
    if (!$blocs || $blocs->length < 2) $blocs = $x->query('//body/*[self::div or self::article or self::section or self::main]');
    $res = array();
    foreach ($blocs ?: array() as $b) {
        if (!$b instanceof DOMElement || trim($b->textContent) === '' && nb($x, './/img', $b) === 0) continue;
        $t = type_section($x, $b, count($res));
        $n = max(nb($x, './/h3', $b), nb($x, './/details', $b), nb($x, './/li', $b) <= 12 ? nb($x, './/li', $b) : 0);
        $dernier = count($res) - 1;
        if ($dernier >= 0 && $res[$dernier]['type'] === $t && $t === 'texte') continue;
        $res[] = array('type' => $t, 'elements' => max(1, min(12, $n)));
        if (count($res) >= 14) break;
    }
    return $res;
}

/** Page dont l'accès est protégé : on s'arrête, on ne cherche jamais à passer. */
function protegee(array $p, DOMXPath $x): ?string {
    if (in_array($p['code'], array(401, 402, 403, 407, 451), true)) return 'Cette page est protégée ou réservée à certains visiteurs. Nous ne contournons aucune protection.';
    if (preg_match('/cf-chl|challenge-platform|g-recaptcha-response.*interstitial|px-captcha|datadome/i', $p['corps']) && mb_strlen(trim((string) @$x->query('//body')->item(0)?->textContent)) < 1500) return 'Ce site vérifie que ses visiteurs sont humains. Nous ne contournons aucune protection.';
    if (preg_match('/"isAccessibleForFree"\s*:\s*"?false/i', $p['corps'])) return 'Cette page fait partie d\'une offre payante. Nous ne contournons aucun accès payant.';
    if (nb($x, '//input[@type="password"]') > 0 && count(sections($x)) <= 2) return "Cette adresse mène à une page de connexion. Seules les pages publiques peuvent être analysées.";
    return null;
}
function reserve_droits(array $p, DOMXPath $x): bool {
    if (trim(implode('', $p['entetes']['tdm-reservation'] ?? array())) === '1') return true;
    foreach ($x->query('//meta[@name]') ?: array() as $m) {
        $nom = strtolower($m->getAttribute('name')); $v = strtolower($m->getAttribute('content'));
        if ($nom === 'tdm-reservation' && trim($v) === '1') return true;
        if (in_array($nom, array('robots', strtolower(ROBOT)), true) && preg_match('/\bnoai\b/', $v)) return true;
    }
    return (bool) preg_match('/\bnoai\b/i', implode(',', $p['entetes']['x-robots-tag'] ?? array()));
}

/* ───────────────────────────── couleurs et polices ───────────────────────────── */

function palette(string $css): array {
    $compte = array();
    preg_match_all('/#([0-9a-f]{6}|[0-9a-f]{3})\b/i', $css, $m);
    foreach ($m[1] as $h) {
        $h = strtolower($h);
        if (strlen($h) === 3) $h = $h[0] . $h[0] . $h[1] . $h[1] . $h[2] . $h[2];
        $compte['#' . $h] = ($compte['#' . $h] ?? 0) + 1;
    }
    preg_match_all('/rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})/i', $css, $m, PREG_SET_ORDER);
    foreach ($m as $c) { $h = sprintf('#%02x%02x%02x', min(255, (int) $c[1]), min(255, (int) $c[2]), min(255, (int) $c[3])); $compte[$h] = ($compte[$h] ?? 0) + 1; }
    arsort($compte);
    return array_slice(array_keys($compte), 0, 12);
}
function polices(string $css): string {
    preg_match_all('/font-family\s*:\s*([^;}]+)/i', $css, $m);
    $t = strtolower(implode(' ', $m[1]));
    $sans = substr_count($t, 'sans-serif');
    $serif = preg_match_all('/(?<!sans-)serif/', $t);
    return $serif > $sans ? 'classique (à empattements)' : ($t === '' ? 'non précisée' : 'moderne (sans empattements)');
}

/* ───────────────────────────── carte du site ───────────────────────────── */

function cartographier(string $url): array {
    $debut = microtime(true);
    exiger_robots($url);
    $p = lire($url, PAGE_MAX, 12.0, 'exiger_robots');
    if (isset($p['erreur'])) refuser('injoignable', $p['erreur']);
    $x = document($p['corps']);
    if ($m = protegee($p, $x)) refuser('protege', $m);
    if ($p['code'] >= 400) refuser('injoignable', "Le site répond « erreur {$p['code']} » : la page n'a pas pu être lue.");
    if (stripos(implode('', $p['entetes']['content-type'] ?? array('text/html')), 'html') === false) refuser('format', "Cette adresse n'est pas une page de site internet.");
    if (reserve_droits($p, $x)) refuser_tdm();

    $base = $p['url'];
    $hote = strtolower((string) parse_url($base, PHP_URL_HOST));
    $hoteCourt = preg_replace('/^www\./', '', $hote);

    // Pages internes liées depuis l'accueil, une par fonction reconnue.
    $aLire = array(); $vus = array(rtrim(strtok($base, '?#'), '/') => 1); $conditions = null;
    foreach ($x->query('//a[@href]') ?: array() as $a) {
        $href = trim($a->getAttribute('href'));
        if ($href === '' || preg_match('/^(#|mailto:|tel:|javascript:|data:)/i', $href)) continue;
        $abs = (string) strtok(absolue($href, $base), '#');
        if (strtolower((string) parse_url($abs, PHP_URL_HOST)) !== $hote || origine($abs) !== origine($base)) continue;
        $indice = sans_accent($a->textContent . ' ' . (parse_url($abs, PHP_URL_PATH) ?? ''));
        if (!$conditions && preg_match('/conditions|cgu|terms|mentions/', $indice)) $conditions = $abs;
        $cle = rtrim((string) strtok($abs, '?'), '/');
        if (isset($vus[$cle]) || preg_match('/\.(pdf|jpe?g|png|zip|docx?)$|login|connexion|account|compte|panier|cart|checkout|logout|cgu|mentions|confidential|privacy|terms/i', $abs)) continue;
        foreach (PAGES as $type => $re) if (!isset($aLire[$type]) && preg_match('/' . $re . '/', $indice)) { $aLire[$type] = $abs; $vus[$cle] = 1; break; }
    }
    $lues = array(array('type' => 'accueil', 'x' => $x, 'html' => $p['corps']));
    $ignorees = 0;
    foreach (array_slice($aLire, 0, PAGES_MAX - 1, true) as $type => $adresse) {
        if (microtime(true) - $debut > DUREE_MAX * 0.6) break;
        if (!robots_page($adresse)) { $ignorees++; continue; }
        usleep(400_000);
        $q = lire($adresse, PAGE_MAX, 8.0, 'exiger_robots');
        if (isset($q['erreur']) || $q['code'] !== 200) { $ignorees++; continue; }
        $xq = document($q['corps']);
        if (protegee($q, $xq) || reserve_droits($q, $xq)) { $ignorees++; continue; }
        $lues[] = array('type' => $type, 'x' => $xq, 'html' => $q['corps']);
    }

    // Styles : couleurs et famille de polices seulement (le code CSS n'est ni gardé ni renvoyé).
    $css = '';
    foreach ($x->query('//style') ?: array() as $n) $css .= $n->textContent . "\n";
    foreach ($x->query('//*[@style]') ?: array() as $n) $css .= $n->getAttribute('style') . ";\n";
    $feuilles = 0;
    foreach ($x->query('//link[@href]') ?: array() as $n) {
        if (stripos($n->getAttribute('rel'), 'stylesheet') === false || $feuilles >= CSS_FICHIERS_MAX || microtime(true) - $debut > DUREE_MAX * 0.85) continue;
        $u = absolue($n->getAttribute('href'), $base);
        if (strtolower((string) parse_url($u, PHP_URL_HOST)) !== $hote || !robots_page($u)) continue;
        $f = lire($u, CSS_MAX, 6.0, 'exiger_robots');
        if (!isset($f['erreur']) && $f['code'] === 200) { $css .= $f['corps'] . "\n"; $feuilles++; }
    }

    // Fonctions repérées sur l'ensemble des pages lues.
    $pages = array(); $f = array(); $empreintes = array(); $texteTotal = 0;
    $compter = function (string $cle, int $n) use (&$f) { if ($n > 0) $f[$cle] = ($f[$cle] ?? 0) + $n; };
    foreach ($lues as $l) {
        $xl = $l['x'];
        $pages[] = array('type' => $l['type'], 'sections' => sections($xl), 'mobile' => nb($xl, '//meta[@name="viewport"]') > 0);
        $compter('menu', nb($xl, '//nav') ? 1 : 0);
        $compter('formulaire', nb($xl, '//form[.//textarea or .//input[@type="email"]]'));
        $compter('recherche', nb($xl, '//input[@type="search"]|//form[@role="search"]'));
        $compter('compte', nb($xl, '//a[contains(@href,"login") or contains(@href,"connexion") or contains(@href,"account") or contains(@href,"compte")]') ? 1 : 0);
        $compter('panier', nb($xl, '//a[contains(@href,"cart") or contains(@href,"panier")]') ? 1 : 0);
        $compter('video', nb($xl, '//video|//iframe[contains(@src,"youtu") or contains(@src,"vimeo")]'));
        $compter('carte', nb($xl, '//iframe[contains(@src,"maps") or contains(@src,"openstreetmap")]'));
        $compter('telephone', nb($xl, '//a[starts-with(@href,"tel:")]') ? 1 : 0);
        $compter('reseaux', nb($xl, '//a[contains(@href,"facebook.com") or contains(@href,"instagram.com") or contains(@href,"linkedin.com") or contains(@href,"youtube.com")]') ? 1 : 0);
        $compter('langues', nb($xl, '//link[@hreflang]') > 1 ? 1 : 0);
        $compter('images', nb($xl, '//img|//picture'));
        // Le script et le style ne sont pas du texte lu par le visiteur.
        foreach (iterator_to_array($xl->query('//script|//style|//noscript') ?: array()) as $n) $n->parentNode->removeChild($n);
        // Bloc par bloc : une suite de mots à cheval sur deux blocs n'est pas une phrase du site.
        foreach ($xl->query('//h1|//h2|//h3|//h4|//p|//li|//blockquote|//figcaption|//td|//button|//summary|//label') ?: array() as $n) {
            $w = mots($n->textContent);
            $texteTotal += count($w);
            for ($i = 0; $i + 6 <= count($w) && count($empreintes) < EMPREINTES_MAX; $i++) $empreintes[fnv(implode(' ', array_slice($w, $i, 6)))] = 1;
        }
    }
    if ($texteTotal < 25) refuser('script', "Ce site fabrique ses pages dans le navigateur : sans l'ouvrir comme une personne, on n'y lit presque rien. Il est trop complexe pour cet outil.");

    // Noms à bannir de la recréation : nom de domaine, nom déclaré du site, organisation.
    $noms = array(explode('.', $hoteCourt)[0]);
    foreach ($x->query('//meta[@property="og:site_name" or @name="application-name"]') ?: array() as $n) $noms[] = $n->getAttribute('content');
    if (preg_match_all('/"@type"\s*:\s*"(?:Organization|LocalBusiness|Restaurant|Store|Corporation|WebSite|Bakery)"[^{}]*?"name"\s*:\s*"([^"]{2,60})"/', $p['corps'], $m)) $noms = array_merge($noms, $m[1]);
    $titre = trim((string) ($x->query('//title')->item(0)->textContent ?? ''));
    foreach (preg_split('/\s+[|–—·:-]\s+/u', $titre) ?: array() as $bout) {
        // Un morceau de titre est un nom seulement s'il ressemble au nom de domaine.
        $a = implode('', mots($bout)); $d = implode('', mots(explode('.', $hoteCourt)[0]));
        if ($a !== '' && strlen($d) >= 3 && (strpos($d, $a) !== false && strlen($a) >= 4 || strpos($a, $d) !== false)) $noms[] = $bout;
    }
    $noms = array_values(array_unique(array_filter(array_map(function ($n) { return trim(preg_replace('/\s+/u', ' ', html_entity_decode((string) $n, ENT_QUOTES | ENT_HTML5, 'UTF-8'))); }, $noms), function ($n) { return mb_strlen($n) >= 3 && mb_strlen($n) <= 60; })));

    ksort($f);
    return array(
        'version' => 1, 'hote' => $hoteCourt, 'date' => gmdate('c'), 'conditions' => $conditions,
        'pages' => $pages, 'fonctions' => $f, 'pages_ignorees' => $ignorees,
        'style' => array('couleurs' => palette($css), 'police' => polices($css)),
        'a_eviter' => array('noms' => $noms, 'domaine' => $hoteCourt, 'empreintes' => array_keys($empreintes)),
    );
}
/** Même contrôle que exiger_robots, sans arrêter l'analyse (pages secondaires et feuilles de style de même origine). */
function robots_page(string $url): bool {
    static $regles = null, $pour = null;
    if ($pour !== origine($url)) {
        $r = lire(origine($url) . '/robots.txt', 500_000, 6.0);
        if (isset($r['erreur']) || $r['code'] >= 500 || $r['code'] === 429) return false;
        $regles = $r['code'] === 200 ? regles_robots($r['corps']) : array();
        $pour = origine($url);
    }
    return robots_autorise($regles, chemin($url));
}

/* ───────────────────────────── entrée ───────────────────────────── */

if (defined('RECREER_TEST')) return; // tests unitaires : fonctions seulement
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') refuser('methode', 'Méthode non prise en charge.', 405);
$origine = (string) ($_SERVER['HTTP_ORIGIN'] ?? '');
if ($origine !== '' && !preg_match('#^(https://((www\.)?alphabette|lidarsol)\.(eu|fr)|http://(localhost|127\.0\.0\.1)(:\d+)?)$#', $origine)) refuser('origine', 'Origine refusée.', 403);
if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 4096) refuser('taille', 'Demande trop longue.', 413);
$e = json_decode((string) file_get_contents('php://input'), true);
if (!is_array($e)) refuser('demande', 'Demande illisible.', 400);
if (($e['accord'] ?? false) !== true) refuser('accord', 'Cochez d\'abord la case qui confirme votre droit de vous inspirer de ce site.', 400);
$url = trim((string) ($e['url'] ?? ''));
if (preg_match('#^[a-z][a-z0-9+.-]*://#i', $url) && !preg_match('#^https?://#i', $url)) refuser('adresse', 'Seules les adresses http et https sont acceptées.', 400);
if ($url !== '' && !preg_match('#^https?://#i', $url)) $url = 'https://' . $url;
if (strlen($url) > 500 || !filter_var($url, FILTER_VALIDATE_URL)) refuser('adresse', "Cette adresse n'est pas complète. Exemple : https://mon-site.fr", 400);
if (!limite()) refuser('quota', "Vous avez fait beaucoup d'analyses aujourd'hui : revenez demain.", 429);
@set_time_limit(90);
repondre(200, array('carte' => cartographier($url)));
