<?php
require '../headers.php';
header("Access-Control-Allow-Origin: *");
header('Content-Type: application/json');
require '../db.php';

$months = (int)$db->query(
    "SELECT COUNT(DISTINCT strftime('%Y-%m', timestamp, 'localtime')) FROM logs"
)->fetchColumn();
$months = max(1, $months);

$total = (int)$db->query("SELECT COUNT(*) FROM logs")->fetchColumn();

$stmt = $db->query("
    SELECT severity, COUNT(*) AS count
    FROM logs
    WHERE severity IN ('medium','high','critical')
    GROUP BY severity
");
$bySev = [];
foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $row) {
    $bySev[$row['severity']] = (int)$row['count'];
}

echo json_encode([
    'avg'      => (int)round($total / $months),
    'medium'   => (int)round(($bySev['medium'] ?? 0) / $months),
    'high'     => (int)round(($bySev['high'] ?? 0) / $months),
    'critical' => (int)round(($bySev['critical'] ?? 0) / $months)
]);
