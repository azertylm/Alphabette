<?php
/**
 * expiration.php — contrôle d'échéance quotidien du Programme Créateurs (J-30, J-7, J+365). À lancer chaque jour par la tâche
 * planifiée OVH (php -d variables_order=EGPCS expiration.php) ; refusé en HTTP (CLI uniquement). Idempotent, non destructif.
 */
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require __DIR__ . '/_lib.php';
$p = db(); programme_base($p);
$r = programme_expirer($p);
echo json_encode($r, JSON_UNESCAPED_UNICODE), "\n";
