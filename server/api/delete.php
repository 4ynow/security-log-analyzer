<?php
require '../db.php';
require '../headers.php';
header('Content-Type: application/json');

$key = $_SERVER['HTTP_X_API_KEY'] ?? '';
if ($key !== 'key123') {
    http_response_code(401);
    echo json_encode(['error' => 'invalid api key']);
    exit;
}

$raw = file_get_contents('php://input');
$data = json_decode($raw, TRUE);

if (!is_array($data) || empty($data)) {
    http_response_code(400);
    echo json_encode(['error' => 'invalid payload']);
    exit;
}

$db->beginTransaction();
try {
    $stmt = $db->prepare("DELETE FROM logs WHERE event_type = ? AND severity = ? AND source_ip IS ? AND agent_id = ?");
    $deleted = 0;
    foreach ($data as $e) {
        if (!isset($e['event_type'], $e['severity'], $e['agent_id'])) {
            continue;
        }
        $stmt->execute([
            $e['event_type'],
            $e['severity'],
            $e['source_ip'] ?? null,
            $e['agent_id'],
        ]);
        $deleted += $stmt->rowCount();
    }
    $db->commit();
    echo json_encode(['status' => 'ok', 'deleted' => $deleted]);
} catch (Throwable $ex) {
    $db->rollBack();
    http_response_code(500);
    echo json_encode(['error' => 'delete failed']);
}
