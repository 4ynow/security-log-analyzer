<?php
header("Access-Control-Allow-Origin: *");
header('Content-Type: application/json');
require '../db.php';
require '../headers.php';

$month = $_GET['month'] ?? date('m');
$year = $_GET['year'] ?? date('Y');

$searchStr = sprintf('%04d-%02d', $year, $month);

$sql = "
    SELECT 
        strftime('%Y-%m-%d', timestamp) AS date,
        COUNT(*) AS total_events,
        CASE 
            WHEN MAX(CASE severity 
                WHEN 'critical' THEN 4 
                WHEN 'high' THEN 3 
                WHEN 'medium' THEN 2 
                WHEN 'low' THEN 1 
                ELSE 0 END) = 4 THEN 'critical'
            WHEN MAX(CASE severity 
                WHEN 'critical' THEN 4 
                WHEN 'high' THEN 3 
                WHEN 'medium' THEN 2 
                WHEN 'low' THEN 1 
                ELSE 0 END) = 3 THEN 'high'
            WHEN MAX(CASE severity 
                WHEN 'critical' THEN 4 
                WHEN 'high' THEN 3 
                WHEN 'medium' THEN 2 
                WHEN 'low' THEN 1 
                ELSE 0 END) = 2 THEN 'medium'
            WHEN MAX(CASE severity 
                WHEN 'critical' THEN 4 
                WHEN 'high' THEN 3 
                WHEN 'medium' THEN 2 
                WHEN 'low' THEN 1 
                ELSE 0 END) = 1 THEN 'low'
            ELSE 'info'
        END AS top_severity
    FROM logs
    WHERE strftime('%Y-%m', timestamp) = ?
    GROUP BY date
    ORDER BY date ASC
";

$stmt = $db->prepare($sql);

try {
    $stmt->execute([$searchStr]);
} catch (Throwable $e) {
    error_log($e->getMessage());
    http_response_code(500);
    echo json_encode(['error' => 'internal error']);
    exit;
}


$results = $stmt->fetchAll(PDO::FETCH_ASSOC);

echo json_encode($results);
