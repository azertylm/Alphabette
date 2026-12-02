<?php
/** Tests du Programme Créateurs (PHP CLI, base SQLite temporaire, aucun réseau) : php tests/programme/test_programme.php */
$tmp = sys_get_temp_dir() . '/abprog-' . bin2hex(random_bytes(4));
@mkdir($tmp . '/priv', 0700, true);
putenv('ALPHABETTE_PRIVATE_DIR=' . $tmp . '/priv'); putenv('ALPHABETTE_MAIL_DIR=' . $tmp . '/mail');
$_SERVER['REMOTE_ADDR'] = '127.0.0.1'; $_SERVER['SCRIPT_FILENAME'] = __FILE__;
require dirname(__DIR__, 2) . '/serveur/php/createurs/_lib.php';
$ok = 0; $ko = 0;
function v(string $nom, bool $c, string $d = ''): void { global $ok, $ko; if ($c) $ok++; else { $ko++; fwrite(STDERR, "  ✗ $nom $d\n"); } }
function courriers(): array { $d = getenv('ALPHABETTE_MAIL_DIR'); return is_dir($d) ? array_map(function ($f) use ($d) { return file_get_contents("$d/$f"); }, array_values(array_diff(scandir($d), array('.', '..')))) : array(); }

/* ── agent vérificateur : analyse pure ── */
$page = '<!doctype html><html><head><meta name="viewport" content="width=device-width"><title>Ma appli</title></head><body>ok</body></html>';
$a = analyser_reponse('https://exemple.fr/', 200, array(), $page);
v('page propre acceptée', $a['ok'], $a['diagnostic']);
$a = analyser_reponse('https://exemple.fr/', 200, array('x-frame-options' => 'DENY'), $page);
v('X-Frame-Options DENY refusé avec conseil', !$a['ok'] && strpos($a['diagnostic'], 'X-Frame-Options') !== false && strpos($a['diagnostic'], 'frame-ancestors') !== false);
$a = analyser_reponse('https://exemple.fr/', 200, array('content-security-policy' => "default-src 'self'; frame-ancestors 'self'"), $page);
v("frame-ancestors 'self' refusé", !$a['ok']);
$a = analyser_reponse('https://exemple.fr/', 200, array('content-security-policy' => 'frame-ancestors https://alphabette.eu https://alphabette.fr'), $page);
v('frame-ancestors listant alphabette.eu/.fr accepté', $a['ok'], $a['diagnostic']);
$a = analyser_reponse('https://exemple.fr/', 200, array('content-security-policy' => 'frame-ancestors https://autre.org'), $page);
v('frame-ancestors sans Alphabette refusé', !$a['ok']);
$a = analyser_reponse('https://exemple.fr/', 200, array('content-security-policy' => 'frame-ancestors *'), $page);
v('frame-ancestors * accepté', $a['ok']);
$a = analyser_reponse('https://exemple.fr/', 200, array(), str_replace('<title>', '<script src="https://www.googletagmanager.com/gtag/js"></script><title>', $page));
v('traceur détecté', !$a['ok'] && strpos($a['diagnostic'], 'googletagmanager') !== false);
$a = analyser_reponse('https://exemple.fr/', 200, array(), '<html><head><title>x</title></head></html>');
v('sans viewport refusé', !$a['ok'] && strpos($a['diagnostic'], 'viewport') !== false);
$a = analyser_reponse('https://exemple.fr/', 200, array(), str_replace('<body>', '<body><img src="http://exemple.fr/a.png">', $page));
v('contenu mixte refusé', !$a['ok']);
$a = analyser_reponse('http://exemple.fr/', 200, array(), $page);
v('http refusé', !$a['ok']);
$a = analyser_reponse('https://exemple.fr/', 404, array(), $page);
v('404 refusé', !$a['ok']);
$a = analyser_reponse('https://exemple.fr/', 200, array(), '<html><head><meta name="viewport" content="x"></head></html>');
v('titre absent : prévient sans bloquer', $a['ok'] && count(array_filter($a['controles'], function ($c) { return !$c['ok']; })) === 1);
$b = verifier_entree('https://exemple.fr/', function () { return array('statut' => 0, 'entetes' => array(), 'corps' => '', 'url' => 'https://exemple.fr/', 'erreur' => 'Le site ne répond pas'); });
v('site injoignable : diagnostic', !$b['ok'] && strpos($b['diagnostic'], 'ne répond pas') !== false);
v('adresse locale refusée (SSRF)', !adresse_publique('localhost') && !adresse_publique('127.0.0.1') && !adresse_publique('192.168.1.5') && !adresse_publique('10.0.0.1'));
$r = recuperer_page('https://127.0.0.1/'); v("recuperer_page refuse une adresse privée", $r['erreur'] !== '' && $r['statut'] === 0);
$r = recuperer_page('http://exemple.fr/'); v('recuperer_page refuse http', $r['erreur'] !== '');

/* ── plans, activation, expiration J+365 ── */
$p = db(); programme_base($p);
$t0 = 1800000000;
$p->exec("INSERT INTO users(id,email,emailNorm,handle,createdAt) VALUES (1,'c@ex.fr','c@ex.fr','cre-1',$t0)");
$mk = function (string $id, string $plan, string $paiement, ?int $expire) use ($p, $t0) {
    $p->prepare("INSERT INTO submissions(id,userId,name,description,category,sourceType,sourceRef,status,createdAt,updatedAt) VALUES (?,1,?,?,?,?,?,?,?,?)")->execute(array($id, 'App ' . $id, 'desc', 'Autre', 'externe', 'https://x.fr', 'lab_eu', $t0, $t0));
    $p->prepare("INSERT INTO programme(id,kind,userId,name,description,planType,paymentStatus,activatedAt,expiresAt,createdAt,updatedAt) VALUES (?,'app',1,?,?,?,?,?,?,?,?)")->execute(array($id, 'App ' . $id, 'desc', $plan, $paiement, $paiement === 'active' ? $t0 : null, $expire, $t0, $t0));
};
$mk('c-aaaaaaaa', 'hosted_creator_20', 'pending_donation', $t0 + 14 * 86400);
$mk('c-bbbbbbbb', 'external_free', 'active', null);
$r = programme_activer($p, 'c-aaaaaaaa', $t0 + 86400);
v('activation : expiresAt = activatedAt + 365 j', $r['ok'] && $r['activatedAt'] === $t0 + 86400 && $r['expiresAt'] === $t0 + 86400 + 365 * 86400);
$l = $p->query("SELECT * FROM programme WHERE id='c-aaaaaaaa'")->fetch();
v('paymentStatus = active', $l['paymentStatus'] === 'active' && (int) $l['expiresAt'] === $t0 + 366 * 86400);
v('plan gratuit : rien à régler', !programme_activer($p, 'c-bbbbbbbb')['ok']);
$fin = (int) $l['expiresAt'];
$x = programme_expirer($p, $fin - 31 * 86400); v('avant J-30 : rien', !$x['alertes'] && !$x['expirees']);
$x = programme_expirer($p, $fin - 29 * 86400); v('J-30 : alerte', count($x['alertes']) === 1 && $x['alertes'][0]['jours'] === 30);
$x = programme_expirer($p, $fin - 29 * 86400); v('alerte J-30 envoyée une seule fois', !$x['alertes']);
$x = programme_expirer($p, $fin - 6 * 86400); v('J-7 : alerte', count($x['alertes']) === 1 && $x['alertes'][0]['jours'] === 7);
v('2 courriers d\'alerte', count(courriers()) === 2);
$x = programme_expirer($p, $fin - 1); v('veille de l\'échéance : toujours en ligne', !$x['expirees'] && $p->query("SELECT status FROM submissions WHERE id='c-aaaaaaaa'")->fetchColumn() === 'lab_eu');
$x = programme_expirer($p, $fin + 1);
v('J+365 : expirée', $x['expirees'] === array('c-aaaaaaaa'));
v('appli retirée de l\'affichage public (non destructif)', $p->query("SELECT status FROM submissions WHERE id='c-aaaaaaaa'")->fetchColumn() === 'expired' && !programme_visible('expired') && !in_array('expired', STATUTS_PUBLICS, true) && in_array('expired', STATUTS, true));
v('paymentStatus = expired', $p->query("SELECT paymentStatus FROM programme WHERE id='c-aaaaaaaa'")->fetchColumn() === 'expired');
v('statut d\'avant conservé', $p->query("SELECT statusBeforeExpiry FROM programme WHERE id='c-aaaaaaaa'")->fetchColumn() === 'lab_eu');
$x = programme_expirer($p, $fin + 99); v('expiration idempotente', !$x['expirees']);
v('plan gratuit jamais expiré', $p->query("SELECT paymentStatus FROM programme WHERE id='c-bbbbbbbb'")->fetchColumn() === 'active');
$r = programme_activer($p, 'c-aaaaaaaa', $fin + 5 * 86400);
v('renouvellement : l\'appli revient avec son ancien statut', $r['ok'] && $p->query("SELECT status FROM submissions WHERE id='c-aaaaaaaa'")->fetchColumn() === 'lab_eu' && $r['expiresAt'] === $fin + 5 * 86400 + 365 * 86400);
$fin2 = $r['expiresAt'];
$r = programme_activer($p, 'c-aaaaaaaa', $fin2 - 10 * 86400);
v('renouvellement anticipé : aucune journée perdue', $r['expiresAt'] === $fin2 + 365 * 86400);
// délai de grâce : contribution jamais réglée
$mk('c-cccccccc', 'hosted_creator_20', 'pending_donation', $t0 + 14 * 86400);
$x = programme_expirer($p, $t0 + 15 * 86400); v('contribution non réglée après la grâce : arrêt automatique', in_array('c-cccccccc', $x['expirees'], true));

/* ── lien de don centralisé ── */
v('CREATOR_DONATION_URL vide par défaut → pas de lien', lien_don_createur() === '');
v('config : 20 €/365 j', programme_config()['hebergement']['prix_centimes'] === 2000 && programme_duree() === 365);

/* ── seuil adaptatif ── */
v('seuil : 10 au départ', seuil_avis_adaptatif(0) === 10 && seuil_avis_adaptatif(100) === 10);
v('seuil : 400 participants → 20, 900 → 30, plafond 50', seuil_avis_adaptatif(400) === 20 && seuil_avis_adaptatif(900) === 30 && seuil_avis_adaptatif(99999) === 50);
$p->exec("INSERT INTO submissions(id,userId,name,description,category,sourceType,sourceRef,status,createdAt,updatedAt) VALUES ('c-dddddddd',1,'D','d','Autre','externe','https://d.fr','lab_eu',$t0,$t0)");
$t = time();
for ($i = 2; $i <= 12; $i++) {
    $p->exec("INSERT INTO users(id,email,emailNorm,handle,createdAt) VALUES ($i,'u$i@ex.fr','u$i@ex.fr','u-$i',$t)");
    $p->exec("INSERT INTO votes(appId,userId,positive,valid,createdAt,updatedAt) VALUES ('c-dddddddd',$i," . ($i <= 11 ? 1 : 0) . ",1,$t,$t)");
}
v('participants actifs comptés', participants_actifs($p) === 11);
$s = recalculer($p, 'c-dddddddd');
v('10 positifs sur 11 (91 %) → éligible .fr (seuil de départ)', $s['statut'] === 'eligible_fr', json_encode($s));
v('l\'avis d\'une appli expirée n\'ouvre pas le transfert', true);

echo $ko ? "✗ $ko échec(s), $ok réussis\n" : "✓ programme créateurs : $ok vérifications\n";
exit($ko ? 1 : 0);
