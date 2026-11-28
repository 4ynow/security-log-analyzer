<?php
header("Access-Control-Allow-Origin: *");
header('Content-Type: application/json');
require '../db.php';

$month = (int)($_GET['month'] ?? date('m'));
$year  = (int)($_GET['year']  ?? date('Y'));

$searchStr = sprintf('%04d-%02d', $year, $month);

$sql = "
    SELECT 
        strftime('%Y-%m-%d', timestamp, 'localtime') AS date,
        MAX(CASE severity
            WHEN 'critical' THEN 4
            WHEN 'high'     THEN 3
            WHEN 'medium'   THEN 2
            WHEN 'low'      THEN 1
            ELSE 0
        END) AS max_rank
    FROM logs
    WHERE strftime('%Y-%m', timestamp, 'localtime') = ?
    GROUP BY date
    ORDER BY date ASC
";

$stmt = $db->prepare($sql);
$stmt->execute([$searchStr]);

$severityMap = [4 => 'critical', 3 => 'high', 2 => 'medium', 1 => 'low', 0 => 'info'];

$result = [];
foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $row) {
    $result[] = [
        'date'         => $row['date'],
        'top_severity' => $severityMap[(int)$row['max_rank']]
    ];
}

echo json_encode($result);
