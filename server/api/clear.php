<?php
require '../headers.php';
header('Content-Type: application/json');
require '../db.php';

if (($_SERVER['HTTP_X_API_KEY'] ?? '') !== 'key123') {
    http_response_code(401);
    echo json_encode(['ok' => false, 'error' => 'unauthorized']);
    exit;
}

$db->exec('DELETE FROM logs');
echo json_encode(['ok' => true]);
