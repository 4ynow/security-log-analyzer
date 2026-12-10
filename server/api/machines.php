<?php
require '../headers.php';
header("Access-Control-Allow-Origin: *");
header('Content-Type: application/json');
require '../db.php';

$stmt = $db->query("
    SELECT agent_id,
           MAX(os) AS os,
           MAX(timestamp) AS last_seen,
           COUNT(*) AS count
    FROM logs
    GROUP BY agent_id
    ORDER BY count DESC
");

echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
