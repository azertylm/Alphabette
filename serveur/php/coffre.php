<?php
/**
 * coffre.php — « Passeport Alphabette » : coffre de réglages chiffré, synchronisé entre appareils (zero-knowledge).
 *
 * Ce service ne voit JAMAIS le contenu : le navigateur chiffre (AES-GCM) avant l'envoi avec une clé dérivée d'un code
 * qui reste sur l'appareil. Il reçoit un bloc illisible, une adresse de coffre (dérivée du code, inutilisable seule) et un
 * jeton d'accès dont il ne garde que l'empreinte SHA-256. Ni thème, ni taille de texte, ni clé API n'est lisible ici.
 *
 *   POST { action:"lire",      id, jeton }                         → 200 { version, bloc, maj } · 404 pas de coffre · 403 jeton refusé
 *   POST { action:"ecrire",    id, jeton, si_version, bloc }       → 201 (création, si_version = 0) · 200 (mise à jour) · 409 { version } si un autre appareil a écrit
 *   POST { action:"supprimer", id, jeton }                         → 200 (droit à l'effacement)
 *
 * Protection : taille limitée (32 Ko), débit limité par visiteur (empreinte HMAC, adresse IP jamais écrite), nombre de
 * coffres plafonné, jeton comparé à temps constant, coffres inactifs depuis 13 mois effacés. Stockage : un fichier par
 * coffre dans <privé>/coffres/ (nom = SHA-256 de l'adresse), jamais servi par le web.
 */
declare(strict_types=1);

require_once __DIR__ . '/lot6-commun.php';

const COFFRE_TAILLE_MAX = 32768;
const COFFRE_MAX_TOTAL = 20000;          // plafond de coffres : jamais de remplissage du disque
const COFFRE_INACTIF_SECONDES = 400 * 86400;
const COFFRE_LECTURES_MAX = 60;          // par visiteur et par 10 minutes
const COFFRE_ECRITURES_MAX = 40;         // par visiteur et par 10 minutes
const COFFRE_CREATIONS_MAX = 5;          // par visiteur et par jour
const COFFRE_REFUS_MAX = 8;              // jetons faux par visiteur et par 10 minutes

l6_entetes();
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') l6_erreur(405, 'Utilisez POST.');

$prive = l6_dossier_prive();
if ($prive === null) l6_erreur(503, "Le service n'est pas disponible pour le moment.");
$dossier = $prive . '/coffres';
if (!is_dir($dossier)) @mkdir($dossier, 0700, true);
if (!is_dir($dossier) || !is_writable($dossier)) l6_erreur(503, "Le service n'est pas disponible pour le moment.");

/** Efface les coffres inactifs (une requête sur 50 : aucune tâche planifiée nécessaire). */
function coffre_purger(string $dossier): void {
    if (random_int(1, 50) !== 1) return;
    foreach (glob($dossier . '/*.coffre') ?: array() as $f) {
        $c = json_decode((string) @file_get_contents($f), true);
        if (!is_array($c) || (int) ($c['maj'] ?? 0) < time() - COFFRE_INACTIF_SECONDES) { @unlink($f); @unlink($f . '.lock'); }
    }
}
coffre_purger($dossier);

$e = l6_corps_json(COFFRE_TAILLE_MAX + 1024);
$action = (string) ($e['action'] ?? '');
$id = (string) ($e['id'] ?? '');
$jeton = (string) ($e['jeton'] ?? '');
if (!preg_match('/^[A-Za-z0-9_-]{24}$/', $id) || !preg_match('/^[A-Za-z0-9_-]{43}$/', $jeton)) l6_erreur(400, 'Demande invalide.');
$fichier = $dossier . '/' . hash('sha256', $id) . '.coffre';
$empreinte = hash('sha256', $jeton);

/** Refus d'accès : compté, pour freiner toute devinette (un visiteur ne peut pas essayer en masse). */
function coffre_refuser(string $prive): void {
    if (!l6_limite($prive, 'coffre-refus', COFFRE_REFUS_MAX, 600)) l6_erreur(429, "Trop d'essais : patientez quelques minutes.");
    l6_erreur(403, "Ce code Passeport ne correspond à aucun coffre.");
}

if ($action === 'lire') {
    if (!l6_limite($prive, 'coffre-lecture', COFFRE_LECTURES_MAX, 600)) l6_erreur(429, "Trop d'essais : patientez quelques minutes.");
    if (!is_file($fichier)) l6_erreur(404, 'Pas encore de coffre pour ce code.');
    $c = l6_lire_json($fichier);
    if (!hash_equals((string) ($c['auth'] ?? ''), $empreinte)) coffre_refuser($prive);
    l6_repondre(200, array('version' => (int) $c['version'], 'bloc' => (string) $c['bloc'], 'maj' => (int) $c['maj']));
}

if ($action === 'ecrire') {
    $bloc = (string) ($e['bloc'] ?? '');
    $attendue = (int) ($e['si_version'] ?? -1);
    if ($bloc === '' || strlen($bloc) > COFFRE_TAILLE_MAX || !preg_match('/^[A-Za-z0-9_-]+$/', $bloc)) l6_erreur(400, 'Bloc chiffré invalide.');
    if ($attendue < 0) l6_erreur(400, 'Demande invalide.');
    if (!l6_limite($prive, 'coffre-ecriture', COFFRE_ECRITURES_MAX, 600)) l6_erreur(429, "Trop d'écritures à la suite : patientez quelques minutes.");

    if (!is_file($fichier)) {
        if ($attendue !== 0) l6_erreur(409, 'Le coffre a changé : relisez-le.');
        if (count(glob($dossier . '/*.coffre') ?: array()) >= COFFRE_MAX_TOTAL) l6_erreur(503, "Le service est complet pour le moment.");
        if (!l6_limite($prive, 'coffre-creation', COFFRE_CREATIONS_MAX, 86400)) l6_erreur(429, "Trop de créations aujourd'hui : réessayez demain.");
        $h = @fopen($fichier, 'x'); // création exclusive : deux créations simultanées ne s'écrasent pas
        if ($h === false) l6_erreur(409, 'Le coffre a changé : relisez-le.');
        fwrite($h, json_encode(array('auth' => $empreinte, 'version' => 1, 'bloc' => $bloc, 'maj' => time())));
        fclose($h);
        @chmod($fichier, 0600);
        l6_repondre(201, array('version' => 1));
    }

    $resultat = l6_modifier($fichier, function (&$c) use ($empreinte, $attendue, $bloc) {
        if (!$c) return array(404, null); // supprimé entre-temps
        if (!hash_equals((string) ($c['auth'] ?? ''), $empreinte)) return array(403, null);
        if ((int) ($c['version'] ?? 0) !== $attendue) return array(409, (int) $c['version']);
        $c['version'] = $attendue + 1;
        $c['bloc'] = $bloc;
        $c['maj'] = time();
        return array(200, (int) $c['version']);
    });
    if ($resultat[0] === 404) { @unlink($fichier); l6_erreur(409, 'Le coffre a changé : relisez-le.'); }
    if ($resultat[0] === 403) coffre_refuser($prive);
    if ($resultat[0] === 409) l6_repondre(409, array('erreur' => 'Un autre appareil vient d’écrire : relisez le coffre.', 'version' => $resultat[1]));
    l6_repondre(200, array('version' => $resultat[1]));
}

if ($action === 'supprimer') {
    if (!is_file($fichier)) l6_repondre(404, array('erreur' => 'Aucun coffre à supprimer.'));
    $c = l6_lire_json($fichier);
    if (!hash_equals((string) ($c['auth'] ?? ''), $empreinte)) coffre_refuser($prive);
    @unlink($fichier);
    @unlink($fichier . '.lock');
    l6_repondre(200, array('supprime' => true));
}

l6_erreur(400, 'Action inconnue.');
