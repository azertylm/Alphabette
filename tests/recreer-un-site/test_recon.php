<?php
/** Règles robots.txt, réseau privé et empreintes du service « Recréer un site ». Lancer : php tests/recreer-un-site/test_recon.php */
define('RECREER_TEST', true);
require __DIR__ . '/../../serveur/php/recreer-recon.php';
$n = 0;
function v(bool $ok, string $quoi): void { global $n; $n++; if (!$ok) { fwrite(STDERR, "✘ $quoi\n"); exit(1); } }
$r = regles_robots("User-agent: *\nDisallow: /prive\nAllow: /prive/ouvert\nDisallow: /*.pdf$\n\nUser-agent: Autre\nDisallow: /\n");
v(robots_autorise($r, '/'), 'accueil permis');
v(!robots_autorise($r, '/prive/x'), 'dossier interdit');
v(robots_autorise($r, '/prive/ouvert/a'), 'la règle la plus longue gagne');
v(!robots_autorise($r, '/a/b.pdf') && robots_autorise($r, '/a/b.pdf?x'), 'joker et fin de ligne');
v(!robots_autorise(regles_robots("User-agent: Alphabette-Recreer\nDisallow: /\n\nUser-agent: *\nDisallow:\n"), '/'), 'notre nom passe avant *');
v(!robots_autorise(regles_robots("User-agent: a\nUser-agent: *\nDisallow: /"), '/'), 'agents groupés');
foreach (array('127.0.0.1', '10.0.0.4', '192.168.1.1', '169.254.169.254', '[::1]', 'localhost', '0.0.0.0', '100.64.0.1') as $ip) v(ip_publique($ip) === null, "réseau privé refusé : $ip");
v(mots("L'été à Noël : cœur") === array('l', 'ete', 'a', 'noel', 'coeur'), 'mots');
v(fnv('le pain du matin') === 2441299260, 'même empreinte que src/controles.ts');
v(absolue('b.html', 'https://x.fr/a/c.html') === 'https://x.fr/a/b.html', 'adresse relative');
$x = document('<html><head><meta name="tdm-reservation" content="1"></head><body></body></html>');
v(reserve_droits(array('entetes' => array()), $x), 'réserve de droits');
v(protegee(array('code' => 403, 'corps' => ''), $x) !== null, '403 respecté');
v(protegee(array('code' => 200, 'corps' => ''), document('<body><form><input type="password"></form></body>')) !== null, 'page de connexion refusée');
echo "recon : $n contrôles réussis"  . "\n";
