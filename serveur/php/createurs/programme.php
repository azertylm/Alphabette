<?php
/**
 * programme.php — Portail du Programme Créateurs (alphabette.fr et alphabette.eu).
 *   GET  ?config                       → { don_url, prix_centimes, duree_jours, seuil_avis, participants, ratio, … }   (public)
 *   POST { action:"verifier", url }    → rapport de l'agent vérificateur d'entrée (https, cadre, responsive, traceurs…)
 *   POST { action:"inscrire", plan, onglet, nom, description, categorie, emoji, accent, ia, createur, email, lien, url, depot,
 *          public_cible, fonctionnalites, ia_prevue, charte:[true,true,true], site_web (piège) }
 *        → application « external_free » ou « hosted_creator_20 » : vérification automatique puis publication sur alphabette.eu
 *          (ou diagnostic précis). Onglet « idée » (sans URL) : projet enregistré, réalisé et hébergé pour le créateur.
 *   POST { action:"activer", id }  + en-tête X-Programme-Secret → confirme la contribution de 20 €/an (webhook Stripe plus tard, ou main de Valentin).
 * Ne modifie jamais le code d'une appli externe : « external_free » = simple référencement dans un cadre.
 */
require __DIR__ . '/_lib.php';
header_remove('Cache-Control'); header('Cache-Control: no-store');
header('Access-Control-Allow-Origin: ' . (preg_match('#^https://(www\.)?alphabette\.(eu|fr)$#', (string) ($_SERVER['HTTP_ORIGIN'] ?? '')) ? $_SERVER['HTTP_ORIGIN'] : 'https://alphabette.eu'));
header('Access-Control-Allow-Headers: Content-Type, X-Alphabette'); header('Access-Control-Allow-Methods: GET, POST, OPTIONS'); header('Vary: Origin');
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') { http_response_code(204); exit; }

$pdo = db();
programme_base($pdo);

if (isset($_GET['config'])) {
    $cfg = programme_config();
    repondre(200, array('don_url' => lien_don_createur(), 'prix_centimes' => (int) $cfg['hebergement']['prix_centimes'], 'duree_jours' => programme_duree(),
        'seuil_avis' => seuil_avis_courant($pdo), 'participants' => participants_actifs($pdo), 'ratio' => SEUIL_RATIO, 'seuil_depart' => SEUIL_BASE, 'plafond' => SEUIL_PLAFOND));
}

exiger_post();
$e = corps_json();
$action = (string) ($e['action'] ?? '');

if ($action === 'activer') {
    $secret = env_reglage('PROGRAMME_ACTIVATION_SECRET');
    if ($secret === '' || !hash_equals($secret, (string) ($_SERVER['HTTP_X_PROGRAMME_SECRET'] ?? ''))) erreur(403, 'Activation réservée.');
    $id = (string) ($e['id'] ?? '');
    $r = transaction(function (PDO $p) use ($id) { return programme_activer($p, $id); });
    repondre($r['ok'] ? 200 : 404, $r);
}

if (!limite('programme-ip:' . empreinte_ip(), 20, 3600)) erreur(429, 'Trop de demandes : réessayez dans une heure.');

if ($action === 'verifier') {
    $url = trim((string) ($e['url'] ?? ''));
    if (strlen($url) > 300 || !preg_match('#^https://[^\s]+$#i', $url)) repondre(200, array('ok' => false, 'controles' => array(), 'diagnostic' => "L'adresse doit commencer par https:// (exemple : https://mon-appli.fr)."));
    repondre(200, verifier_entree($url));
}

if ($action === 'inscrire') {
    if ((string) ($e['site_web'] ?? '') !== '') repondre(200, array('ok' => true));   // piège à robots : on fait semblant
    $charte = (array) ($e['charte'] ?? array());
    if (count($charte) !== 3 || in_array(false, array_map(function ($x) { return $x === true; }, $charte), true)) erreur(400, 'Cochez les trois engagements de la charte pour continuer.');
    $onglet = (string) ($e['onglet'] ?? 'app') === 'idee' ? 'idee' : 'app';
    $plan = $onglet === 'idee' ? 'hosted_creator_20' : (string) ($e['plan'] ?? 'external_free');
    if (!in_array($plan, PLANS, true)) erreur(400, 'Formule inconnue.');
    $nom = texte((string) ($e['nom'] ?? ''), 60);
    $desc = texte((string) ($e['description'] ?? ''), 600);
    if (mb_strlen($nom, 'UTF-8') < 2) erreur(400, "Donnez un nom à votre application (2 caractères au moins).");
    if (mb_strlen($desc, 'UTF-8') < 10) erreur(400, "Décrivez-la en une ou deux phrases (10 caractères au moins).");
    $cat = in_array((string) ($e['categorie'] ?? ''), CATEGORIES, true) ? (string) $e['categorie'] : 'Autre';
    $accent = preg_match('/^#[0-9a-fA-F]{6}$/', (string) ($e['accent'] ?? '')) ? strtolower((string) $e['accent']) : '#2563eb';
    $emoji = mb_substr(preg_replace('/[<>"\'&\x00-\x1f]/u', '', (string) ($e['emoji'] ?? '')) ?? '', 0, EMOJIS_MAX, 'UTF-8');
    $ia = in_array((string) ($e['ia'] ?? 'sans'), IA_PERMISES, true) ? (string) $e['ia'] : 'sans';
    $createur = texte((string) ($e['createur'] ?? ''), 60);
    $email = trim((string) ($e['email'] ?? ''));
    $norm = email_normalise($email);
    if ($createur === '') erreur(400, 'Indiquez votre nom ou pseudo.');
    if ($norm === '' || strlen($email) > 120) erreur(400, "Cette adresse e-mail n'a pas l'air valide.");
    if (!limite('programme-mail:' . hash('sha256', $norm), 5, 86400)) erreur(429, 'Trop de demandes pour cette adresse aujourd\'hui.');
    $lien = trim((string) ($e['lien'] ?? ''));
    if ($lien !== '' && !preg_match('#^https://[^\s]{3,250}$#i', $lien)) erreur(400, 'Le lien personnel doit commencer par https://');
    $url = trim((string) ($e['url'] ?? ''));
    $rapport = null;
    if ($onglet === 'app') {
        if (!preg_match('#^https://[^\s]{3,290}$#i', $url)) erreur(400, "L'adresse de l'application doit commencer par https://");
        $rapport = verifier_entree($url);
        if (!$rapport['ok']) repondre(422, array('ok' => false, 'publiee' => false, 'diagnostic' => $rapport['diagnostic'], 'controles' => $rapport['controles']));
    }
    $maintenant = time();
    $res = transaction(function (PDO $p) use ($e, $onglet, $plan, $nom, $desc, $cat, $accent, $emoji, $ia, $createur, $email, $norm, $lien, $url, $rapport, $maintenant) {
        $s = $p->prepare('SELECT id FROM users WHERE emailNorm = ?'); $s->execute(array($norm)); $uid = $s->fetchColumn();
        if ($uid === false) {
            $base = trim(substr(preg_replace('/[^a-z0-9]+/', '-', strtolower($createur)) ?? '', 0, 20), '-') ?: 'createur';
            do { $handle = $base . '-' . bin2hex(random_bytes(2)); $t = $p->prepare('SELECT 1 FROM users WHERE handle = ?'); $t->execute(array($handle)); } while ($t->fetchColumn());
            $p->prepare('INSERT INTO users(email, emailNorm, handle, createdAt) VALUES (?, ?, ?, ?)')->execute(array($email, $norm, $handle, $maintenant));
            $uid = (int) $p->lastInsertId();
        }
        $uid = (int) $uid;
        if ($onglet === 'app') {
            $id = nouvel_identifiant_app();
            $n = (int) $p->query('SELECT COUNT(*) FROM submissions WHERE isPioneer = 1')->fetchColumn();
            $pionnier = $n < PIONNIERS_MAX ? 1 : 0;
            $p->prepare("INSERT INTO submissions(id, userId, name, description, category, sourceType, sourceRef, sourceFetched, status, isPioneer, collabAccepted, createdAt, updatedAt, validatedAt)
                         VALUES (?, ?, ?, ?, ?, 'externe', ?, 1, 'lab_eu', ?, ?, ?, ?, ?)")
                ->execute(array($id, $uid, $nom, $desc, $cat, $url, $pionnier, $plan === 'hosted_creator_20' ? 1 : 0, $maintenant, $maintenant, $maintenant));
        } else {
            $id = 'i-' . bin2hex(random_bytes(4));
        }
        $paiement = $plan === 'external_free' ? 'active' : 'pending_donation';
        $expire = $plan === 'external_free' ? null : $maintenant + programme_grace() * 86400;
        $p->prepare('INSERT INTO programme(id, kind, userId, name, description, category, planType, paymentStatus, activatedAt, expiresAt, accent, emoji, iaMode, publicCible, fonctionnalites, iaPrevu, lienCreateur, url, depot, rapport, createdAt, updatedAt)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
            ->execute(array($id, $onglet, $uid, $nom, $desc, $cat, $plan, $paiement, $plan === 'external_free' ? $maintenant : null, $expire, $accent, $emoji, $ia,
                texte((string) ($e['public_cible'] ?? ''), 300), texte((string) ($e['fonctionnalites'] ?? ''), 800), texte((string) ($e['ia_prevue'] ?? ''), 600), $lien, $url,
                preg_match('#^https://github\.com/[\w.-]+/[\w.-]+$#', (string) ($e['depot'] ?? '')) ? (string) $e['depot'] : '', $rapport ? json_encode($rapport, JSON_UNESCAPED_UNICODE) : '', $maintenant, $maintenant));
        return array('id' => $id, 'plan' => $plan, 'paiement' => $paiement);
    });
    $don = lien_don_createur();
    $texte = $onglet === 'app'
        ? "Bonjour,\n\n« $nom » a passé les contrôles automatiques : elle est en ligne sur le Laboratoire alphabette.eu (" . origine_publique() . '/c/' . $res['id'] . "/). Les visiteurs peuvent la noter ; dès que la communauté l'approuve, elle passe automatiquement sur alphabette.fr.\n"
        : "Bonjour,\n\nVotre idée « $nom » est bien enregistrée : Alphabette la réalise et l'héberge pour vous (forfait 20 €/an).\n";
    if ($plan === 'hosted_creator_20') $texte .= "\nContribution d'hébergement et d'amélioration par IA : 20 € pour 365 jours (" . ($don !== '' ? $don : "lien de règlement bientôt communiqué") . ").\nSans règlement sous " . programme_grace() . " jours (et sans renouvellement à l'échéance), l'hébergement s'arrête automatiquement ; rien n'est supprimé.\n";
    envoyer_mail($email, "Programme Créateurs : « $nom » est bien reçue", $texte . "\nAlphabette");
    repondre(200, array('ok' => true, 'publiee' => $onglet === 'app', 'id' => $res['id'], 'plan' => $res['plan'], 'paiement' => $res['paiement'],
        'url' => $onglet === 'app' ? '/c/' . $res['id'] . '/' : '', 'don_url' => $plan === 'hosted_creator_20' ? $don : '',
        'diagnostic' => $onglet === 'app' ? "Tous les contrôles sont passés : votre application est en ligne sur alphabette.eu." : 'Idée enregistrée. Nous la réalisons pour vous.',
        'controles' => $rapport ? $rapport['controles'] : array()));
}
erreur(400, 'Action inconnue.');
