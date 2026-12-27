<?php
/** Serveur d'essai : l'appli construite + son service, comme sur OVH. RECREER_CAS=interdit → un site qui refuse les robots. */
$c = (string) parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if ($c === '/api/recreer-recon.php') { require __DIR__ . '/../../serveur/php/recreer-recon.php'; return true; }
if (getenv('RECREER_CAS') === 'interdit') {
    if ($c === '/robots.txt') { header('Content-Type: text/plain'); echo "User-agent: *\nDisallow: /\n"; return true; }
    echo '<!doctype html><title>x</title><body><h1>Ne doit jamais être lu</h1></body>'; return true;
}
if ($c === '/robots.txt') { http_response_code(404); return true; }
$racine = realpath(__DIR__ . '/../../applis/recreer-un-site/dist');
$f = realpath($racine . preg_replace('#^/apps/recreer-un-site#', '', $c) . (substr($c, -1) === '/' ? 'index.html' : ''));
if (!$f || strpos($f, $racine) !== 0 || !is_file($f)) { http_response_code(404); return true; }
$t = array('html' => 'text/html; charset=utf-8', 'js' => 'text/javascript', 'css' => 'text/css', 'svg' => 'image/svg+xml', 'webp' => 'image/webp', 'png' => 'image/png', 'webmanifest' => 'application/manifest+json');
header('Content-Type: ' . ($t[pathinfo($f, PATHINFO_EXTENSION)] ?? 'application/octet-stream'));
readfile($f);
return true;
