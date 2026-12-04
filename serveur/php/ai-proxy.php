<?php
/**
 * A réflexion I — relais IA « Accès Alphabette (gratuit) ».
 *
 * Réutilise la clé OpenRouter déjà installée pour IA Débat (~/alphabette-iadebat/config.json, hors du site) :
 * aucune clé n'est jamais envoyée au navigateur. Mode GRATUIT uniquement : seuls les modèles « :free » d'OpenRouter
 * (ou son routeur gratuit) sont appelés, jamais un modèle payant.
 *
 *   POST { ping:true }                                  → { ok:true, actif:true }
 *   POST { aiId, messages:[{role,content}…] }           → { text, model, provider, gratuit:true }
 *
 * Honnêteté : « model » est le VRAI modèle qui a répondu (renvoyé par OpenRouter). Le navigateur ne choisit jamais
 * le modèle (le champ « model » éventuel est ignoré). Aucune réponse n'est simulée : en cas d'échec, une erreur claire.
 * Vie privée : l'adresse IP n'est pas gardée, seulement une empreinte qui change chaque jour (fichiers effacés après 2 jours).
 */
declare(strict_types=1);

const AR_QUOTA_IP_JOUR = 80;        // appels gratuits par visiteur et par jour (une séance complète en utilise ~25)
const AR_QUOTA_TOTAL_JOUR = 4000;   // garde-fou global
const AR_MAX_CARACTERES = 24000;
const AR_MAX_TOKENS = 1800;
const AR_PARENTS = array('mistral' => 'mistralai/', 'claude' => 'anthropic/', 'gemini' => 'google/', 'openai' => 'openai/', 'deepseek' => 'deepseek/', 'grok' => 'x-ai/', 'opensource' => 'meta-llama/');
const AR_EXCLUS = '/(image|audio|tts|embed|guard|omni|reasoning|code|lyria|1\.7b|-[0-9.]+b-a[0-9.]+b-reason)/i';

define('AR_OPENROUTER', rtrim(getenv('IADEBAT_OPENROUTER_BASE') ?: 'https://openrouter.ai', '/'));

function ar_repondre(int $code, array $d): void {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function ar_maison(): string { return rtrim(getenv('HOME') ?: dirname((string) ($_SERVER['DOCUMENT_ROOT'] ?? __DIR__)), '/'); }
function ar_lire(string $f): array { $t = is_file($f) ? @file_get_contents($f) : false; $d = $t ? json_decode($t, true) : null; return is_array($d) ? $d : array(); }
function ar_ecrire(string $f, array $d): void {
    $tmp = $f . '.' . bin2hex(random_bytes(4));
    file_put_contents($tmp, json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
    @chmod($tmp, 0600);
    rename($tmp, $f);
}

/** Clé OpenRouter d'Alphabette (installée pour IA Débat) : jamais exposée. */
function ar_config(): array { return ar_lire(ar_maison() . '/alphabette-iadebat/config.json'); }

function ar_http(string $methode, string $url, ?array $corps, array $entetes, int $delai = 45): array {
    $c = curl_init($url);
    $h = array('Accept: application/json');
    foreach ($entetes as $k => $v) $h[] = $k . ': ' . $v;
    if ($corps !== null) $h[] = 'Content-Type: application/json';
    curl_setopt_array($c, array(CURLOPT_RETURNTRANSFER => true, CURLOPT_CUSTOMREQUEST => $methode, CURLOPT_HTTPHEADER => $h,
        CURLOPT_TIMEOUT => $delai, CURLOPT_CONNECTTIMEOUT => min(10, $delai)));
    if ($corps !== null) curl_setopt($c, CURLOPT_POSTFIELDS, json_encode($corps, JSON_UNESCAPED_UNICODE));
    $r = curl_exec($c);
    $code = (int) curl_getinfo($c, CURLINFO_HTTP_CODE);
    curl_close($c);
    return array('code' => $code, 'corps' => is_string($r) ? $r : '');
}

/** Modèles « :free » actifs sur OpenRouter (catalogue partagé avec IA Débat, rafraîchi toutes les 6 h). */
function ar_modeles_gratuits(string $ia, int $rang): array {
    $dossier = ar_maison() . '/alphabette-iadebat';
    $f = $dossier . '/modeles.json';
    $c = ar_lire($f);
    $catalogue = (!empty($c['modeles']) && (int) ($c['lu'] ?? 0) > time() - 6 * 3600) ? $c['modeles'] : array();
    if (!$catalogue) {
        $r = ar_http('GET', AR_OPENROUTER . '/api/v1/models', null, array(), 15);
        if ($r['code'] === 200) {
            foreach ((json_decode($r['corps'], true)['data'] ?? array()) as $m) {
                if (!isset($m['id']) || !in_array('text', $m['architecture']['output_modalities'] ?? array('text'), true)) continue;
                $catalogue[] = array('id' => (string) $m['id'], 'cree' => (int) ($m['created'] ?? 0),
                    'entree' => (float) ($m['pricing']['prompt'] ?? 1), 'sortie' => (float) ($m['pricing']['completion'] ?? 1));
            }
            if ($catalogue && is_dir($dossier) && is_writable($dossier)) ar_ecrire($f, array('lu' => time(), 'modeles' => $catalogue));
        } else {
            $catalogue = $c['modeles'] ?? array();
        }
    }
    $pool = array();
    foreach ($catalogue as $m) {
        if (substr($m['id'], -5) === ':free' && !preg_match(AR_EXCLUS, $m['id'])) $pool[] = $m;
    }
    usort($pool, function ($a, $b) { return $b['cree'] <=> $a['cree']; });
    $ids = array_map(function ($m) { return $m['id']; }, $pool);
    $parent = AR_PARENTS[$ia] ?? '';
    $memes = array_values(array_filter($ids, function ($id) use ($parent) { return $parent !== '' && strpos($id, $parent) === 0; }));
    $autres = array_values(array_diff($ids, $memes));
    if ($autres) { $d = $rang % count($autres); $autres = array_merge(array_slice($autres, $d), array_slice($autres, 0, $d)); }
    $liste = array_slice(array_merge($memes, $autres), 0, 4);
    $liste[] = 'openrouter/free';
    return array_values(array_unique($liste));
}

function ar_est_gratuit(string $id): bool { return substr($id, -5) === ':free' || $id === 'openrouter/free'; }

/** Quota du jour, sous verrou : par empreinte de visiteur et au total. */
function ar_quota(array $cfg): void {
    $dossier = ar_maison() . '/alphabette-areflexion';
    if (!is_dir($dossier)) @mkdir($dossier, 0700, true);
    if (!is_dir($dossier) || !is_writable($dossier)) ar_repondre(503, array('erreur' => 'Le relais gratuit est indisponible pour le moment.'));
    foreach (glob($dossier . '/quotas-*.json') ?: array() as $f) { if (filemtime($f) < time() - 2 * 86400) { @unlink($f); @unlink($f . '.lock'); } }
    $jour = gmdate('Y-m-d');
    $ip = (string) ($_SERVER['REMOTE_ADDR'] ?? '');
    if (!filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) {
        $fw = trim(explode(',', (string) ($_SERVER['HTTP_X_FORWARDED_FOR'] ?? ''))[0]);
        if (filter_var($fw, FILTER_VALIDATE_IP)) $ip = $fw;
    }
    $empreinte = substr(hash_hmac('sha256', $ip . '|' . $jour, (string) ($cfg['secret'] ?? 'areflexion')), 0, 20);
    $f = $dossier . '/quotas-' . $jour . '.json';
    $v = fopen($f . '.lock', 'c');
    if (!$v || !flock($v, LOCK_EX)) ar_repondre(503, array('erreur' => 'Service occupé, réessayez dans un instant.'));
    $d = ar_lire($f);
    $total = (int) ($d['total'] ?? 0);
    $moi = (int) ($d['ip'][$empreinte] ?? 0);
    if ($total >= AR_QUOTA_TOTAL_JOUR || $moi >= AR_QUOTA_IP_JOUR) {
        flock($v, LOCK_UN); fclose($v);
        ar_repondre(429, array('erreur' => 'Limite gratuite du jour atteinte. Ajoutez votre propre clé (mode BYOK) ou revenez demain.', 'limite' => true));
    }
    $d['total'] = $total + 1;
    $d['ip'][$empreinte] = $moi + 1;
    ar_ecrire($f, $d);
    flock($v, LOCK_UN); fclose($v);
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') ar_repondre(405, array('erreur' => 'Utilisez POST.'));
$e = json_decode((string) file_get_contents('php://input', false, null, 0, 200000), true);
if (!is_array($e)) ar_repondre(400, array('erreur' => 'Requête invalide.'));

$cfg = ar_config();
if (empty($cfg['cle'])) ar_repondre(503, array('erreur' => 'Le relais gratuit n\'est pas encore activé. Utilisez votre propre clé ou l\'Atelier guidé hors-ligne.'));
if (!empty($e['ping'])) ar_repondre(200, array('ok' => true, 'actif' => true));

$ia = (string) ($e['aiId'] ?? '');
if (!isset(AR_PARENTS[$ia])) ar_repondre(400, array('erreur' => 'IA inconnue.'));
$messages = array();
$taille = 0;
foreach ((is_array($e['messages'] ?? null) ? $e['messages'] : array()) as $m) {
    $role = (string) ($m['role'] ?? '');
    $contenu = (string) ($m['content'] ?? '');
    if (!in_array($role, array('system', 'user', 'assistant'), true) || $contenu === '') continue;
    $taille += mb_strlen($contenu);
    $messages[] = array('role' => $role, 'content' => $contenu);
}
if (!$messages || $taille > AR_MAX_CARACTERES) ar_repondre(400, array('erreur' => 'Message vide ou trop long.'));

ar_quota($cfg);

$rang = (int) (abs(crc32($ia)) % 7);
$liste = array_values(array_filter(ar_modeles_gratuits($ia, $rang), 'ar_est_gratuit'));
$derniere = 'aucun modèle';
foreach ($liste as $i => $modele) {
    $r = ar_http('POST', AR_OPENROUTER . '/api/v1/chat/completions', array(
        'model' => $modele,
        'models' => array_slice($liste, $i, 3),       // secours côté OpenRouter : tous gratuits
        'messages' => $messages,
        'max_tokens' => AR_MAX_TOKENS,
        'temperature' => 0.7,
    ), array('Authorization' => 'Bearer ' . $cfg['cle'], 'HTTP-Referer' => 'https://alphabette.eu/apps/a-reflexion-i/', 'X-Title' => 'A reflexion I - Alphabette'));
    if ($r['code'] === 200) {
        $d = json_decode($r['corps'], true);
        $texte = trim((string) ($d['choices'][0]['message']['content'] ?? ''));
        if ($texte !== '') {
            $utilise = (string) ($d['model'] ?? $modele);
            ar_repondre(200, array('text' => $texte, 'model' => $utilise, 'provider' => explode('/', $utilise)[0], 'gratuit' => true));
        }
        $derniere = 'réponse vide';
        continue;
    }
    $dm = json_decode($r['corps'], true);
    $derniere = mb_substr(preg_replace('/\s+/', ' ', (string) ($dm['error']['message'] ?? $r['corps'])), 0, 120);
    if ($r['code'] === 401 || $r['code'] === 403) ar_repondre(503, array('erreur' => 'Le relais gratuit est en maintenance. Utilisez votre propre clé.'));
}
ar_repondre(503, array('erreur' => 'Serveur gratuit momentanément saturé (' . $derniere . '). Réessayez dans un instant.', 'sature' => true));
