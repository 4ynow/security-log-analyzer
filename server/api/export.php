<?php
require '../headers.php';
header('Content-Type: application/json');
require '../db.php';

$stmt = $db->query("SELECT id, agent_id, os, username, timestamp, source, event_type, source_ip, message, severity FROM logs ORDER BY timestamp DESC, id DESC");
echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
