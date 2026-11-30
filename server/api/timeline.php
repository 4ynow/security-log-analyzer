<?php
require '../db.php';
require '../headers.php';
header('Content-Type: application/json');

$range = $_GET['range'] ?? '24h';

if ($range === '24h') {
    $sql = "SELECT strftime('%Y-%m-%d %H:00:00', timestamp) AS time, COUNT(*) as count 
            FROM logs 
            WHERE timestamp >= datetime('now', '-1 day') 
            GROUP BY strftime('%Y-%m-%d %H', timestamp) 
            ORDER BY time ASC";
} elseif ($range === '7d') {
    $sql = "SELECT strftime('%Y-%m-%d', timestamp) AS time, COUNT(*) as count 
            FROM logs 
            WHERE timestamp >= datetime('now', '-7 days') 
            GROUP BY time 
            ORDER BY time ASC";
} else {
    $sql = "SELECT strftime('%Y-%m-%d', timestamp) AS time, COUNT(*) as count 
            FROM logs 
            WHERE timestamp >= datetime('now', '-30 days') 
            GROUP BY time 
            ORDER BY time ASC";
}

$stmt = $db->query($sql);
echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
