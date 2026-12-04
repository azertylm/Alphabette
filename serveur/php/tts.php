<?php
/**
 * Voix Alphabette — relais Google Gemini TTS, voix « Kore » (la même dans toutes les applis).
 *
 *   POST { text }  →  { fallback:false, audioBase64, mimeType:"audio/wav" }   (WAV 24 kHz mono 16 bits)
 *                     { fallback:true,  audioBase64:null }                      (erreur, quota, hors-ligne : le lecteur
 *                                                                               officiel bascule alors sur la voix fr-FR de l'appareil)
 *
 * La clé Gemini reste côté serveur (variable GEMINI_API_KEY ou ~/alphabette-iadebat/gemini.json {"cle":"…"}) : jamais envoyée
 * au navigateur. Version d'API « v1beta » (la v1 rejette speechConfig). Délai serveur ~14 s. Vie privée : aucun texte gardé.
 */
declare(strict_types=1);

const TTS_MODELE = 'gemini-3.8-flash-lite-tts';
const TTS_VOIX = 'Kore';
const TTS_MAX_CARACTERES = 700;     // le lecteur découpe en segments de ~300 caractères
const TTS_QUOTA_IP_JOUR = 400;
const TTS_QUOTA_TOTAL_JOUR = 6000;
const TTS_STYLE = 'Voix française chaleureuse, posée, fluide, expressive et très naturelle, articulation claire et confortable pour un lecteur senior.';

function tts_repli(int $code = 200): void {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode(array('fallback' => true, 'audioBase64' => null));
    exit;
}

function tts_maison(): string { return rtrim(getenv('HOME') ?: dirname((string) ($_SERVER['DOCUMENT_ROOT'] ?? __DIR__)), '/'); }
function tts_lire(string $f): array { $t = is_file($f) ? @file_get_contents($f) : false; $d = $t ? json_decode($t, true) : null; return is_array($d) ? $d : array(); }

function tts_cle(): string {
    $k = (string) getenv('GEMINI_API_KEY');
    if ($k === '') $k = (string) (tts_lire(tts_maison() . '/alphabette-iadebat/gemini.json')['cle'] ?? '');
    return preg_match('/^[A-Za-z0-9_-]{20,}$/', $k) ? $k : '';
}

/** Quota par visiteur (empreinte du jour) et global, sous verrou. */
function tts_quota(): bool {
    $dossier = tts_maison() . '/alphabette-voix';
    if (!is_dir($dossier)) @mkdir($dossier, 0700, true);
    if (!is_dir($dossier) || !is_writable($dossier)) return false;
    foreach (glob($dossier . '/quotas-*.json') ?: array() as $f) { if (filemtime($f) < time() - 2 * 86400) { @unlink($f); @unlink($f . '.lock'); } }
    $jour = gmdate('Y-m-d');
    $sel = (string) (tts_lire($dossier . '/sel.json')['sel'] ?? '');
    if ($sel === '') { $sel = bin2hex(random_bytes(16)); file_put_contents($dossier . '/sel.json', json_encode(array('sel' => $sel))); @chmod($dossier . '/sel.json', 0600); }
    $ip = (string) ($_SERVER['REMOTE_ADDR'] ?? '');
    if (!filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) {
        $fw = trim(explode(',', (string) ($_SERVER['HTTP_X_FORWARDED_FOR'] ?? ''))[0]);
        if (filter_var($fw, FILTER_VALIDATE_IP)) $ip = $fw;
    }
    $emp = substr(hash_hmac('sha256', $ip . '|' . $jour, $sel), 0, 20);
    $f = $dossier . '/quotas-' . $jour . '.json';
    $v = fopen($f . '.lock', 'c');
    if (!$v || !flock($v, LOCK_EX)) return false;
    $d = tts_lire($f);
    $total = (int) ($d['total'] ?? 0);
    $moi = (int) ($d['ip'][$emp] ?? 0);
    $ok = $total < TTS_QUOTA_TOTAL_JOUR && $moi < TTS_QUOTA_IP_JOUR;
    if ($ok) {
        $d['total'] = $total + 1;
        $d['ip'][$emp] = $moi + 1;
        $tmp = $f . '.' . bin2hex(random_bytes(4));
        file_put_contents($tmp, json_encode($d));
        @chmod($tmp, 0600);
        rename($tmp, $f);
    }
    flock($v, LOCK_UN); fclose($v);
    return $ok;
}

/** Enveloppe du PCM 16 bits en WAV (seulement si Gemini n'a pas déjà renvoyé un fichier RIFF). */
function tts_en_wav(string $audio, string $mime): string {
    if (substr($audio, 0, 4) === 'RIFF') return $audio;
    $rate = 24000;
    if (preg_match('/rate=(\d{4,6})/', $mime, $m)) $rate = (int) $m[1];
    $n = strlen($audio);
    return 'RIFF' . pack('V', 36 + $n) . 'WAVEfmt ' . pack('VvvVVvv', 16, 1, 1, $rate, $rate * 2, 2, 16) . 'data' . pack('V', $n) . $audio;
}

function tts_appel(string $cle, string $texte, bool $style): ?array {
    $part = array('text' => $texte);
    if ($style) $part['speechMetadata'] = array('style' => TTS_STYLE);
    $corps = array(
        'contents' => array(array('role' => 'user', 'parts' => array($part))),
        'generationConfig' => array(
            'responseModalities' => array('AUDIO'),
            'speechConfig' => array('voiceConfig' => array('prebuiltVoiceConfig' => array('voiceName' => TTS_VOIX))),
        ),
    );
    $c = curl_init('https://generativelanguage.googleapis.com/v1beta/models/' . TTS_MODELE . ':generateContent');
    curl_setopt_array($c, array(
        CURLOPT_RETURNTRANSFER => true, CURLOPT_POST => true, CURLOPT_TIMEOUT => 14, CURLOPT_CONNECTTIMEOUT => 6,
        CURLOPT_HTTPHEADER => array('Content-Type: application/json', 'x-goog-api-key: ' . $cle),
        CURLOPT_POSTFIELDS => json_encode($corps, JSON_UNESCAPED_UNICODE),
    ));
    $r = curl_exec($c);
    $code = (int) curl_getinfo($c, CURLINFO_HTTP_CODE);
    curl_close($c);
    if ($code !== 200 || !is_string($r)) return null;
    $d = json_decode($r, true);
    $in = $d['candidates'][0]['content']['parts'][0]['inlineData'] ?? null;
    if (!is_array($in) || empty($in['data'])) return null;
    return array('data' => base64_decode((string) $in['data'], true) ?: '', 'mime' => (string) ($in['mimeType'] ?? ''));
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') tts_repli(405);
$e = json_decode((string) file_get_contents('php://input', false, null, 0, 20000), true);
$texte = is_array($e) ? trim((string) ($e['text'] ?? '')) : '';
if ($texte === '' || mb_strlen($texte) > TTS_MAX_CARACTERES) tts_repli(400);
$cle = tts_cle();
if ($cle === '' || !tts_quota()) tts_repli();

$res = tts_appel($cle, $texte, true) ?? tts_appel($cle, $texte, false);   // repli automatique sans speechMetadata
if (!$res || $res['data'] === '') tts_repli();
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
echo json_encode(array('fallback' => false, 'audioBase64' => base64_encode(tts_en_wav($res['data'], $res['mime'])), 'mimeType' => 'audio/wav'));
