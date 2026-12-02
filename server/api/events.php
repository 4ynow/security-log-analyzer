<?php
require '../headers.php';
header("Access-Control-Allow-Origin: *");
header('Content-Type: application/json');
require '../db.php';

$month = $_GET['month'] ?? null;
$year = $_GET['year'] ?? null;

$whereClause = "WHERE 1=1";
$params = [];

if ($month && $year) {
    $whereClause .= " AND strftime('%Y-%m', timestamp, 'localtime') = ?";
    $params[] = sprintf('%04d-%02d', $year, $month);
}

$sql = "
    SELECT 
        event_type,
        severity,
        source_ip,
        agent_id,
        MAX(os) AS os,
        MAX(message) AS message,
        COUNT(*) AS count,
        MAX(timestamp) AS last_seen
    FROM logs
    $whereClause
    GROUP BY event_type, severity, source_ip, agent_id
    ORDER BY last_seen DESC
    LIMIT 100
";


$stmt = $db->prepare($sql);
$stmt->execute($params);
echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
