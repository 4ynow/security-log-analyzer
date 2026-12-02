<?php

$db = new PDO('sqlite:' . __DIR__ . '/db/siem.db');
$db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

$db->exec("
    CREATE TABLE IF NOT EXISTS logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        agent_id TEXT NOT NULL,
        os TEXT DEFAULT 'unknown',
        username TEXT,
        timestamp TEXT NOT NULL,
        source TEXT NOT NULL,
        event_type TEXT NOT NULL,
        source_ip TEXT,
        message TEXT NOT NULL,
        severity TEXT DEFAULT 'info'
    )
");

$cols = $db->query("PRAGMA table_info(logs)")->fetchAll(PDO::FETCH_ASSOC);
$hasOs = false;
foreach ($cols as $col) {
    if ($col['name'] === 'os') {
        $hasOs = true;
        break;
    }
}
if (!$hasOs) {
    $db->exec("ALTER TABLE logs ADD COLUMN os TEXT DEFAULT 'unknown'");
}
