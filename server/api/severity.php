<?php
require '../db.php';
require '../headers.php';
header('Content-Type: application/json');

$range = $_GET['range'] ?? '24h';

if ($range === '24h') {
    $where = "WHERE timestamp >= datetime('now', '-1 day')";
} elseif ($range === '7d') {
    $where = "WHERE timestamp >= datetime('now', '-7 days')";
} else {
    $where = "WHERE timestamp >= datetime('now', '-30 days')";
}

$stmt = $db->query("SELECT severity, COUNT(*) as count FROM logs $where GROUP BY severity");
echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
