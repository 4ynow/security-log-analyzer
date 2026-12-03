<?php
require '../headers.php';
header("Access-Control-Allow-Origin: *");
header('Content-Type: application/json');
require '../db.php';

$q = trim($_GET['q'] ?? '');

if ($q === '') {
    echo json_encode([]);
    exit;
}

$like = '%' . $q . '%';

$stmt = $db->prepare("
    SELECT id, agent_id, os, username, timestamp, source, event_type, source_ip, message, severity
    FROM logs
    WHERE source_ip LIKE ? OR username LIKE ? OR event_type LIKE ? OR message LIKE ? OR source LIKE ?
    ORDER BY timestamp DESC
    LIMIT 20
");
$stmt->execute([$like, $like, $like, $like, $like]);

echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
