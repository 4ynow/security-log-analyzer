<?php
header("Access-Control-Allow-Origin: *");
header('Content-Type: application/json');
require '../db.php';
require '../headers.php';

$range = $_GET['range'] ?? '24h';

$timeCondition = "";
if ($range === '24h') {
    $timeCondition = "WHERE timestamp >= datetime('now', '-1 day')";
} elseif ($range === '7d') {
    $timeCondition = "WHERE timestamp >= datetime('now', '-7 days')";
} else {
    $timeCondition = "WHERE timestamp >= datetime('now', '-30 days')";
}

$sql = "
    SELECT 
        message AS rule,
        severity,
        COUNT(*) AS count
    FROM logs
    $timeCondition
    GROUP BY message, severity
    ORDER BY count DESC
    LIMIT 10
";

$stmt = $db->query($sql);
echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
