<?php
require '../headers.php';
header("Access-Control-Allow-Origin: *");
header('Content-Type: application/json');
require '../db.php';

$stmt = $db->query("
    SELECT strftime('%Y-%m-%d', timestamp, 'localtime') AS time, COUNT(*) AS count
    FROM logs
    GROUP BY time
    ORDER BY time ASC
");

echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
