<?php
require '../headers.php';
header("Access-Control-Allow-Origin: *");
header('Content-Type: application/json');
require '../db.php';

$q = trim($_GET['entity'] ?? '');
$year = (int)($_GET['year'] ?? gmdate('Y'));
$month = (int)($_GET['month'] ?? gmdate('n'));
$page = max(1, (int)($_GET['page'] ?? 1));
$perPage = 100;

if ($q === '' || $year < 2000 || $year > 2100 || $month < 0 || $month > 12) {
    echo json_encode(['total' => 0, 'page' => 1, 'pages' => 1, 'logs' => []]);
    exit;
}

if ($month == 0) {
    $start = gmmktime(0, 0, 0, 1, 1, $year);
    $end = gmmktime(0, 0, 0, 1, 1, $year + 1);
} else {
    $start = gmmktime(0, 0, 0, $month, 1, $year);
    $end = gmmktime(0, 0, 0, $month + 1, 1, $year);
}

$from = gmdate('Y-m-d H:i:s', $start);
$to = gmdate('Y-m-d H:i:s', $end);
$like = '%' . $q . '%';

$where = "(source_ip LIKE ? OR username LIKE ? OR agent_id LIKE ?) AND timestamp >= ? AND timestamp < ?";
$params = [$like, $like, $like, $from, $to];

$stmt = $db->prepare("SELECT COUNT(*) FROM logs WHERE $where");
$stmt->execute($params);
$total = (int)$stmt->fetchColumn();

$pages = max(1, (int)ceil($total / $perPage));
$page = min($page, $pages);
$offset = ($page - 1) * $perPage;

$stmt = $db->prepare("
    SELECT id, agent_id, os, username, timestamp, source, event_type, source_ip, message, severity
    FROM logs
    WHERE $where
    ORDER BY timestamp DESC, id DESC
    LIMIT $perPage OFFSET $offset
");
$stmt->execute($params);

echo json_encode([
    'total' => $total,
    'page' => $page,
    'pages' => $pages,
    'logs' => $stmt->fetchAll(PDO::FETCH_ASSOC)
]);
