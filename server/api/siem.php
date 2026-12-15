<?php
require '../headers.php';
header('Content-Type: application/json');
require '../db.php';

$months = $db->query("
    SELECT substr(timestamp, 1, 7) AS month, COUNT(*) AS count
    FROM logs
    GROUP BY month
    ORDER BY month ASC
")->fetchAll(PDO::FETCH_ASSOC);

$stmt = $db->prepare("
    SELECT COUNT(*) AS total,
           SUM(timestamp >= ?) AS today,
           SUM(timestamp >= ?) AS week,
           SUM(timestamp >= ?) AS month,
           SUM(timestamp >= ?) AS year,
           SUM(severity = 'critical') AS critical,
           SUM(severity = 'high') AS high,
           SUM(severity = 'medium') AS medium,
           COUNT(DISTINCT agent_id) AS agents
    FROM logs
");
$stmt->execute([
    gmdate('Y-m-d 00:00:00'),
    gmdate('Y-m-d 00:00:00', time() - 6 * 86400),
    gmdate('Y-m-01 00:00:00'),
    gmdate('Y-01-01 00:00:00')
]);
$counts = $stmt->fetch(PDO::FETCH_ASSOC);

$types = $db->query("
    SELECT event_type, COUNT(*) AS count
    FROM logs
    GROUP BY event_type
    ORDER BY COUNT(*) DESC
    LIMIT 5
")->fetchAll(PDO::FETCH_ASSOC);

$recent = $db->query("
    SELECT event_type, severity, source_ip, username, timestamp
    FROM logs
    ORDER BY timestamp DESC, id DESC
    LIMIT 10
")->fetchAll(PDO::FETCH_ASSOC);

echo json_encode([
    'months' => $months,
    'total' => (int)$counts['total'],
    'today' => (int)$counts['today'],
    'week' => (int)$counts['week'],
    'month' => (int)$counts['month'],
    'year' => (int)$counts['year'],
    'critical' => (int)$counts['critical'],
    'high' => (int)$counts['high'],
    'medium' => (int)$counts['medium'],
    'agents' => (int)$counts['agents'],
    'types' => $types,
    'recent' => $recent
]);
