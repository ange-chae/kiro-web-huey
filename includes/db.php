<?php
/**
 * Database Connection Utility
 * Returns a singleton PDO connection to the SQLite database.
 */

function get_db(): PDO
{
    static $pdo = null;

    if ($pdo === null) {
        $dbPath = __DIR__ . '/../db/huey.sqlite';

        $pdo = new PDO("sqlite:$dbPath");
        $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);

        // Enable WAL mode for better concurrent access
        $pdo->exec("PRAGMA journal_mode=WAL");

        // Enable foreign key support
        $pdo->exec("PRAGMA foreign_keys=ON");
    }

    return $pdo;
}
