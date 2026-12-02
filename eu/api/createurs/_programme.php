<?php
/**
 * _programme.php — Programme Créateurs : plans, contribution de 20 €/an, expiration J+365, agent vérificateur d'entrée,
 * seuil adaptatif de passage .eu → .fr. S'appuie sur _lib.php (même base SQLite, mêmes comptes, mêmes avis) : rien n'est recodé.
 * Jamais appelé seul (fichier « _ » refusé par .htaccess).
 *
 * ── Où changer quoi ────────────────────────────────────────────────────────────────────────────────────────────────
 *  • Lien de règlement des 20 €/an : data/programme-createurs.json → "CREATOR_DONATION_URL" (copié dans api/programme-createurs.json),
 *    ou variable d'environnement CREATOR_DONATION_URL sur le serveur (elle l'emporte). Lien de don aujourd'hui, lien Stripe Checkout demain.
 *  • Prix, durée (365 j), délai de grâce, alertes J-30 / J-7 : même fichier, bloc "hebergement".
 *  • Seuil adaptatif : constantes SEUIL_* ci-dessous (mêmes valeurs que data/labo/gouvernance.json, vérifiées par tests/programme).
 */
if (realpath((string) ($_SERVER['SCRIPT_FILENAME'] ?? '')) === __FILE__) { http_response_code(404); exit; }

/* ───────────────────────────── seuil adaptatif .eu → .fr ─────────────────────────────
 * avis positifs minimum = max(BASE, min(PLAFOND, ⌈BASE × (participants ÷ REFERENCE) ^ EXPOSANT⌉))
 * Sous REFERENCE participants actifs, le seuil reste à BASE (10) : une petite appli n'est jamais bloquée.
 * 100 → 10 · 400 → 20 · 900 → 30 · 2 500 → 50 (plafond). Le ratio positif (75 %) ne change pas. */
const SEUIL_BASE = 10;
const SEUIL_REFERENCE = 100;
const SEUIL_EXPOSANT = 0.5;
const SEUIL_PLAFOND = 50;
const SEUIL_FENETRE_JOURS = 90;

function seuil_avis_adaptatif(int $participants): int {
    if ($participants <= SEUIL_REFERENCE) return SEUIL_BASE;
    return (int) max(SEUIL_BASE, min(SEUIL_PLAFOND, (int) ceil(SEUIL_BASE * pow($participants / SEUIL_REFERENCE, SEUIL_EXPOSANT) - 1e-9)));
}

/** Personnes distinctes ayant donné au moins un avis valide ces SEUIL_FENETRE_JOURS derniers jours (tout l'écosystème). */
function participants_actifs(PDO $p, ?int $maintenant = null): int {
    $depuis = ($maintenant ?? time()) - SEUIL_FENETRE_JOURS * 86400;
    $s = $p->prepare('SELECT COUNT(DISTINCT userId) FROM votes WHERE valid = 1 AND updatedAt >= ?');
    $s->execute(array($depuis));
    return (int) $s->fetchColumn();
}

function seuil_avis_courant(PDO $p): int { return seuil_avis_adaptatif(participants_actifs($p)); }

/* ───────────────────────────── configuration ───────────────────────────── */

function programme_config(): array {
    static $c = null;
    if ($c !== null) return $c;
    $defaut = array(
        'CREATOR_DONATION_URL' => '',
        'hebergement' => array('prix_centimes' => 2000, 'duree_jours' => 365, 'grace_don_jours' => 14, 'alertes_jours_avant' => array(30, 7)),
    );
    $lu = array();
    foreach (array(dirname(__DIR__) . '/programme-createurs.json', __DIR__ . '/programme-createurs.json', dirname(__DIR__, 3) . '/data/programme-createurs.json') as $f) {
        if (is_file($f)) { $j = json_decode((string) file_get_contents($f), true); if (is_array($j)) { $lu = $j; break; } }
    }
    $c = array_replace_recursive($defaut, $lu);
    $env = env_reglage('CREATOR_DONATION_URL');
    if ($env !== '') $c['CREATOR_DONATION_URL'] = $env;
    return $c;
}

/** Lien de règlement (https uniquement) ou '' tant qu'il n'est pas renseigné. */
function lien_don_createur(): string {
    $u = trim((string) programme_config()['CREATOR_DONATION_URL']);
    return (preg_match('#^https://[^\s]+$#i', $u) && strlen($u) <= 300) ? $u : '';
}

const PLANS = array('external_free', 'hosted_creator_20');
const STATUTS_PAIEMENT = array('pending_donation', 'active', 'expired');
const IA_PERMISES = array('sans', 'gratuite', 'byok');
const EMOJIS_MAX = 8;

/* ───────────────────────────── stockage ───────────────────────────── */

function programme_base(PDO $p): void {
    $p->exec(<<<'SQL'
CREATE TABLE IF NOT EXISTS programme (
  id TEXT PRIMARY KEY,                       -- c-xxxxxxxx (application) ou i-xxxxxxxx (idée à réaliser)
  kind TEXT NOT NULL,                        -- app | idee
  userId INTEGER NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Autre',
  planType TEXT NOT NULL,                    -- external_free | hosted_creator_20
  paymentStatus TEXT NOT NULL,               -- pending_donation | active | expired  (external_free : active, rien à payer)
  activatedAt INTEGER,
  expiresAt INTEGER,                         -- activatedAt + 365 jours (hébergé) ; avant activation : fin du délai de grâce
  statusBeforeExpiry TEXT,                   -- statut de l'appli juste avant l'expiration (réactivation sans perte)
  accent TEXT NOT NULL DEFAULT '',           -- couleur d'identité (#rrggbb) : alimente la double barre de l'application
  emoji TEXT NOT NULL DEFAULT '',
  iaMode TEXT NOT NULL DEFAULT 'sans',       -- sans | gratuite | byok
  publicCible TEXT NOT NULL DEFAULT '',
  fonctionnalites TEXT NOT NULL DEFAULT '',
  iaPrevu TEXT NOT NULL DEFAULT '',
  lienCreateur TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL DEFAULT '',
  depot TEXT NOT NULL DEFAULT '',
  domaine TEXT NOT NULL DEFAULT 'alphabette.eu',
  rapport TEXT NOT NULL DEFAULT '',          -- rapport JSON de l'agent vérificateur d'entrée
  alerte30 INTEGER NOT NULL DEFAULT 0,
  alerte7 INTEGER NOT NULL DEFAULT 0,
  createdAt INTEGER NOT NULL,
  updatedAt INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_prog_user ON programme(userId);
CREATE INDEX IF NOT EXISTS idx_prog_expire ON programme(paymentStatus, expiresAt);
SQL);
}

/* ───────────────────────────── l'agent vérificateur d'entrée ─────────────────────────────
 * Contrôle, sans aucune intervention humaine, qu'une application peut entrer dans le Laboratoire :
 *   1. https valide et adresse publique ;  2. accessible (réponse 2xx) ;  3. affichable dans un cadre (X-Frame-Options, frame-ancestors) ;
 *   4. responsive (<meta viewport>) ;  5. aucun traceur ni script publicitaire connu ;  6. aucune ressource non chiffrée (http://) ;
 *   7. métadonnées cohérentes (titre).  Chaque contrôle renvoie un diagnostic actionnable. 1 à 6 bloquent ; 7 prévient seulement. */

/** Hôtes de traceurs et de régies publicitaires connus (sous-chaînes d'adresses de scripts, d'images ou de cadres). */
const TRACEURS_CONNUS = array(
    'doubleclick.net', 'googlesyndication.com', 'googleadservices.com', 'adservice.google', 'google-analytics.com', 'googletagmanager.com',
    'facebook.net', 'connect.facebook', 'facebook.com/tr', 'hotjar.com', 'criteo.com', 'taboola.com', 'outbrain.com', 'adnxs.com',
    'scorecardresearch.com', 'quantserve.com', 'mixpanel.com', 'segment.com/analytics', 'clarity.ms', 'tiktok.com/i18n/pixel', 'ads-twitter.com',
    'amazon-adsystem.com', 'adsbygoogle', 'pubmatic.com', 'rubiconproject.com', 'yandex.ru/metrika', 'matomo.cloud', 'fullstory.com',
);

/** Adresses d'Alphabette autorisées à afficher l'application dans un cadre. */
const ANCETRES_ALPHABETTE = array('https://alphabette.eu', 'https://alphabette.fr', 'https://www.alphabette.fr');

function adresse_publique(string $hote): bool {
    if ($hote === '' || strcasecmp($hote, 'localhost') === 0 || substr($hote, -6) === '.local' || substr($hote, -9) === '.internal') return false;
    $ips = filter_var($hote, FILTER_VALIDATE_IP) ? array($hote) : (array) @gethostbynamel($hote);
    if (!$ips) return false;
    foreach ($ips as $ip) {
        if (filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) === false) return false;
    }
    return true;
}

/** Analyse des en-têtes : peut-on afficher cette page dans un cadre d'Alphabette ? Renvoie array(ok, detail). */
function analyser_cadre(array $entetes): array {
    $xfo = strtolower(trim((string) ($entetes['x-frame-options'] ?? '')));
    if ($xfo !== '') {
        if (strpos($xfo, 'deny') !== false || strpos($xfo, 'sameorigin') !== false) return array(false, "L'en-tête X-Frame-Options: " . strtoupper(trim(explode(',', $xfo)[0])) . " interdit l'affichage dans un cadre.");
        if (strpos($xfo, 'allow-from') !== false) return array(false, "X-Frame-Options: ALLOW-FROM n'est plus pris en charge par les navigateurs : utilisez Content-Security-Policy: frame-ancestors.");
    }
    $csp = strtolower((string) ($entetes['content-security-policy'] ?? ''));
    if ($csp !== '' && preg_match('/(?:^|;)\s*frame-ancestors\s+([^;]*)/', $csp, $m)) {
        $sources = preg_split('/\s+/', trim($m[1])) ?: array();
        if (in_array("'none'", $sources, true) || in_array("'self'", $sources, true) && count($sources) === 1) return array(false, "Content-Security-Policy: frame-ancestors " . trim($m[1]) . " interdit l'affichage dans un cadre.");
        $large = in_array('*', $sources, true) || in_array('https:', $sources, true);
        if (!$large) {
            $manque = array();
            foreach (ANCETRES_ALPHABETTE as $a) {
                $ok = false;
                foreach ($sources as $s) { if ($s === $a || ($s === 'https://*.alphabette.fr' || $s === 'https://*.alphabette.eu') && strpos($a, substr($s, 10)) !== false) $ok = true; }
                if (!$ok && $a !== 'https://www.alphabette.fr') $manque[] = $a;
            }
            if ($manque) return array(false, "frame-ancestors n'autorise pas " . implode(' ni ', $manque) . ' : ajoutez-les (Content-Security-Policy: frame-ancestors https://alphabette.eu https://alphabette.fr).');
        }
    }
    return array(true, "Aucune interdiction d'affichage dans un cadre détectée.");
}

function trouver_traceurs(string $html): array {
    $bas = strtolower($html);
    $trouves = array();
    foreach (TRACEURS_CONNUS as $t) if (strpos($bas, $t) !== false) $trouves[] = $t;
    return $trouves;
}

/** Ressources chargées en clair (http://) dans la page : bloquées par les navigateurs dans une page https. */
function ressources_non_chiffrees(string $html): array {
    preg_match_all('#<(?:script|link|img|iframe|source|audio|video)\b[^>]*?\b(?:src|href)\s*=\s*["\']?(http://[^"\'\s>]+)#i', $html, $m);
    return array_values(array_unique($m[1] ?? array()));
}

/** Analyse pure (sans réseau) d'une réponse déjà obtenue : array(controles[], ok, diagnostic). Testable. */
function analyser_reponse(string $url, int $statut, array $entetes, string $html): array {
    $c = array();
    $ajoute = function (string $id, string $libelle, bool $ok, string $detail, string $conseil = '', bool $bloquant = true) use (&$c) {
        $c[] = array('id' => $id, 'libelle' => $libelle, 'ok' => $ok, 'bloquant' => $bloquant, 'detail' => $detail, 'conseil' => $ok ? '' : $conseil);
    };
    $p = parse_url($url) ?: array();
    $ajoute('https', 'Adresse https', ($p['scheme'] ?? '') === 'https' && !isset($p['user']) && !isset($p['pass']), ($p['scheme'] ?? '') === 'https' ? 'Connexion chiffrée.' : "L'adresse doit commencer par https://", "Mettez votre site en https (certificat gratuit : Let's Encrypt).");
    $ajoute('accessible', 'Page accessible', $statut >= 200 && $statut < 300, $statut >= 200 && $statut < 300 ? "La page répond (code $statut)." : "La page répond avec le code $statut.", "Vérifiez l'adresse et que le site est en ligne sans connexion obligatoire.");
    [$okCadre, $detailCadre] = analyser_cadre($entetes);
    $ajoute('cadre', "Affichage dans le cadre Alphabette", $okCadre, $detailCadre, "Retirez X-Frame-Options et autorisez alphabette.eu et alphabette.fr dans frame-ancestors : votre application s'affiche sous la double barre.");
    $viewport = (bool) preg_match('#<meta[^>]+name\s*=\s*["\']viewport["\'][^>]*>#i', $html);
    $ajoute('responsive', 'Adaptée au téléphone', $viewport, $viewport ? 'Balise viewport présente.' : 'Aucune balise <meta name="viewport"> : la page ne s\'adaptera pas aux petits écrans.', 'Ajoutez <meta name="viewport" content="width=device-width, initial-scale=1"> dans <head> et vérifiez l\'affichage à 360 px.');
    $trac = trouver_traceurs($html);
    $ajoute('traceurs', 'Zéro traceur, zéro publicité', !$trac, !$trac ? 'Aucun traceur ni script publicitaire connu.' : 'Traceurs ou régies publicitaires détectés : ' . implode(', ', array_slice($trac, 0, 5)) . '.', 'Retirez ces scripts : Alphabette est sans publicité et sans traçage (charte des créateurs).');
    $clair = ressources_non_chiffrees($html);
    $ajoute('contenu_mixte', 'Aucune ressource non chiffrée', !$clair, !$clair ? 'Toutes les ressources sont en https.' : 'Ressources en http:// : ' . implode(', ', array_slice($clair, 0, 3)) . '.', 'Passez ces adresses en https:// : les navigateurs les bloquent dans une page sécurisée.');
    $titre = (bool) preg_match('#<title[^>]*>\s*\S[^<]*</title>#i', $html);
    $ajoute('metadonnees', 'Titre de page renseigné', $titre, $titre ? 'Titre présent.' : 'Aucun <title> : la fiche sera moins claire.', 'Ajoutez un <title> court et explicite.', false);
    $bloque = array_values(array_filter($c, function ($x) { return $x['bloquant'] && !$x['ok']; }));
    $ok = !$bloque;
    $diag = $ok ? "Tous les contrôles sont passés : l'application peut entrer sur alphabette.eu."
        : count($bloque) . ' point(s) à corriger avant publication : ' . implode(' · ', array_map(function ($x) { return $x['libelle'] . ' — ' . $x['detail'] . ' ' . $x['conseil']; }, $bloque));
    return array('ok' => $ok, 'controles' => $c, 'diagnostic' => $diag);
}

/** Récupération réelle (https, redirections limitées, 600 Ko au plus). Renvoie array(statut, entetes, corps, url, erreur). */
function recuperer_page(string $url): array {
    $suivre = 0;
    $cur = $url;
    while ($suivre++ < 4) {
        $p = parse_url($cur);
        if (!$p || ($p['scheme'] ?? '') !== 'https' || empty($p['host'])) return array('statut' => 0, 'entetes' => array(), 'corps' => '', 'url' => $cur, 'erreur' => "L'adresse doit commencer par https://");
        if (!adresse_publique((string) $p['host'])) return array('statut' => 0, 'entetes' => array(), 'corps' => '', 'url' => $cur, 'erreur' => "Adresse non publique ou introuvable : " . $p['host']);
        if (!function_exists('curl_init')) return array('statut' => 0, 'entetes' => array(), 'corps' => '', 'url' => $cur, 'erreur' => 'Contrôle réseau indisponible sur ce serveur.');
        $ent = array(); $corps = '';
        $ch = curl_init($cur);
        curl_setopt_array($ch, array(
            CURLOPT_RETURNTRANSFER => false, CURLOPT_FOLLOWLOCATION => false, CURLOPT_TIMEOUT => 8, CURLOPT_CONNECTTIMEOUT => 5,
            CURLOPT_USERAGENT => 'AlphabetteVerificateur/1.0 (+https://alphabette.eu/proposer/)', CURLOPT_PROTOCOLS => CURLPROTO_HTTPS,
            CURLOPT_HTTPHEADER => array('Accept: text/html,application/xhtml+xml'),
            CURLOPT_HEADERFUNCTION => function ($ch, $l) use (&$ent) { $q = explode(':', $l, 2); if (count($q) === 2) { $k = strtolower(trim($q[0])); $ent[$k] = isset($ent[$k]) ? $ent[$k] . ', ' . trim($q[1]) : trim($q[1]); } return strlen($l); },
            CURLOPT_WRITEFUNCTION => function ($ch, $d) use (&$corps) { $corps .= $d; return strlen($corps) > 600000 ? 0 : strlen($d); },
        ));
        curl_exec($ch);
        $statut = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        $err = curl_errno($ch) !== 0 && curl_errno($ch) !== 23 ? curl_error($ch) : '';   // 23 = coupé volontairement à 600 Ko
        curl_close($ch);
        if ($err !== '') return array('statut' => 0, 'entetes' => array(), 'corps' => '', 'url' => $cur, 'erreur' => "Le site ne répond pas : $err");
        if ($statut >= 300 && $statut < 400 && !empty($ent['location'])) { $cur = (string) (parse_url($ent['location'], PHP_URL_SCHEME) ? $ent['location'] : (($p['scheme']) . '://' . $p['host'] . '/' . ltrim($ent['location'], '/'))); $ent = array(); continue; }
        return array('statut' => $statut, 'entetes' => $ent, 'corps' => $corps, 'url' => $cur, 'erreur' => '');
    }
    return array('statut' => 0, 'entetes' => array(), 'corps' => '', 'url' => $cur, 'erreur' => 'Trop de redirections.');
}

/** Pipeline complet pour une adresse. `$recuperer` : injectable (tests) ; par défaut recuperer_page(). */
function verifier_entree(string $url, ?callable $recuperer = null): array {
    $r = ($recuperer ?? 'recuperer_page')($url);
    if (($r['erreur'] ?? '') !== '') {
        return array('ok' => false, 'controles' => array(array('id' => 'accessible', 'libelle' => 'Page accessible', 'ok' => false, 'bloquant' => true, 'detail' => $r['erreur'], 'conseil' => "Vérifiez l'adresse et que le site est en ligne.")), 'diagnostic' => $r['erreur'], 'url' => $url);
    }
    $a = analyser_reponse((string) ($r['url'] ?? $url), (int) $r['statut'], (array) $r['entetes'], (string) $r['corps']);
    $a['url'] = (string) ($r['url'] ?? $url);
    return $a;
}

/* ───────────────────────────── plans, activation, expiration J+365 ───────────────────────────── */

function jours(int $n): int { return $n * 86400; }

function programme_duree(): int { return (int) programme_config()['hebergement']['duree_jours']; }
function programme_grace(): int { return (int) programme_config()['hebergement']['grace_don_jours']; }

/** Active (ou renouvelle) l'hébergement : paymentStatus = active, activatedAt = maintenant, expiresAt = + 365 jours ; réactive l'appli expirée. */
function programme_activer(PDO $p, string $id, ?int $maintenant = null): array {
    $t = $maintenant ?? time();
    $s = $p->prepare('SELECT * FROM programme WHERE id = ?'); $s->execute(array($id)); $l = $s->fetch();
    if (!$l) return array('ok' => false, 'erreur' => 'Inscription inconnue.');
    if ($l['planType'] !== 'hosted_creator_20') return array('ok' => false, 'erreur' => "Ce plan n'a rien à régler.");
    // Renouvellement avant l'échéance : la nouvelle année s'ajoute à la fin de l'année en cours (aucun jour perdu).
    $depart = ($l['paymentStatus'] === 'active' && (int) $l['expiresAt'] > $t) ? (int) $l['expiresAt'] : $t;
    $fin = $depart + jours(programme_duree());
    $p->prepare("UPDATE programme SET paymentStatus = 'active', activatedAt = ?, expiresAt = ?, alerte30 = 0, alerte7 = 0, updatedAt = ? WHERE id = ?")->execute(array($t, $fin, $t, $id));
    if ($l['kind'] === 'app') {
        $s = $p->prepare('SELECT status FROM submissions WHERE id = ?'); $s->execute(array($id)); $st = $s->fetchColumn();
        if ($st === 'expired') {
            $retour = (string) ($l['statusBeforeExpiry'] ?: 'lab_eu');
            $p->prepare('UPDATE submissions SET status = ?, updatedAt = ? WHERE id = ?')->execute(array($retour, $t, $id));
        }
    }
    return array('ok' => true, 'activatedAt' => $t, 'expiresAt' => $fin);
}

/**
 * Contrôle d'échéance (à lancer chaque jour : tâche planifiée OVH → expiration.php, et paresseusement depuis le catalogue) :
 *   • J-30 et J-7 avant expiresAt : e-mail d'alerte au créateur (une seule fois chacun) ;
 *   • expiresAt dépassé sans renouvellement (ou délai de grâce de la contribution passé sans règlement) : paymentStatus = expired,
 *     l'application passe en « expired » (retirée de l'affichage public, agents IA en pause) SANS suppression : fichiers, avis, compte intacts.
 * Idempotent : refaire l'appel ne change rien. Renvoie le détail pour le journal.
 */
function programme_expirer(PDO $p, ?int $maintenant = null): array {
    $t = $maintenant ?? time();
    $alertes = array(); $expirees = array();
    $liste = $p->query("SELECT pr.*, u.email AS email FROM programme pr JOIN users u ON u.id = pr.userId WHERE pr.planType = 'hosted_creator_20' AND pr.paymentStatus != 'expired' AND pr.expiresAt IS NOT NULL")->fetchAll();
    foreach ($liste as $l) {
        $reste = (int) $l['expiresAt'] - $t;
        $nom = $l['kind'] === 'app' ? (string) $p->query('SELECT name FROM submissions WHERE id = ' . $p->quote($l['id']))->fetchColumn() : 'votre projet';
        if ($reste <= 0) {
            $p->prepare("UPDATE programme SET paymentStatus = 'expired', updatedAt = ? WHERE id = ?")->execute(array($t, $l['id']));
            if ($l['kind'] === 'app') {
                $s = $p->prepare('SELECT status FROM submissions WHERE id = ?'); $s->execute(array($l['id'])); $st = (string) $s->fetchColumn();
                if ($st !== '' && $st !== 'expired') {
                    $p->prepare('UPDATE programme SET statusBeforeExpiry = ? WHERE id = ?')->execute(array($st, $l['id']));
                    $p->prepare("UPDATE submissions SET status = 'expired', updatedAt = ? WHERE id = ?")->execute(array($t, $l['id']));
                }
            }
            envoyer_mail((string) $l['email'], "L'hébergement de « $nom » s'est arrêté", "Bonjour,\n\nL'année d'hébergement de « $nom » est terminée sans renouvellement : l'application n'est plus affichée publiquement et l'amélioration par les agents IA est en pause.\nRien n'est supprimé : vos fichiers, vos avis et votre compte sont conservés. Pour la remettre en ligne, renouvelez la contribution de 20 € : " . (lien_don_createur() ?: origine_publique() . '/proposer/') . "\n\nAlphabette");
            $expirees[] = $l['id'];
            continue;
        }
        if ($l['paymentStatus'] === 'active') {
            foreach (array(30 => 'alerte30', 7 => 'alerte7') as $j => $col) {
                if ($reste <= jours($j) && (int) $l[$col] === 0) {
                    $p->prepare("UPDATE programme SET $col = 1, updatedAt = ? WHERE id = ?")->execute(array($t, $l['id']));
                    envoyer_mail((string) $l['email'], "« $nom » : plus que $j jours d'hébergement", "Bonjour,\n\nL'hébergement de « $nom » se termine le " . gmdate('d/m/Y', (int) $l['expiresAt']) . " (dans $j jours au plus). Sans renouvellement de la contribution de 20 €, l'application sera retirée de l'affichage et les agents IA mis en pause (rien n'est supprimé).\nRenouveler : " . (lien_don_createur() ?: origine_publique() . '/proposer/') . "\n\nAlphabette");
                    $alertes[] = array('id' => $l['id'], 'jours' => $j);
                }
            }
        }
    }
    return array('alertes' => $alertes, 'expirees' => $expirees);
}

/** Statuts qui rendent une appli publique : une appli « expired » n'y figure pas. */
function programme_visible(string $statut): bool { return in_array($statut, array('lab_eu', 'eligible_fr', 'published_fr'), true); }

/** Contrôle d'échéance au plus une fois par heure, appelé en douceur depuis le catalogue public (en plus de la tâche planifiée). */
function programme_expirer_paresseux(): void {
    try {
        $p = db(); programme_base($p);
        if ((int) reglage('derniereExpiration', '0') > time() - 3600) return;
        $p->prepare("INSERT INTO admin_settings(key, value) VALUES ('derniereExpiration', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value")->execute(array((string) time()));
        programme_expirer($p);
    } catch (Throwable $e) { error_log('[alphabette programme] ' . $e->getMessage()); }
}
