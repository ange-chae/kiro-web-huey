<?php
/**
 * Database Migration Script
 * Reads schema.sql and executes it against the SQLite database.
 */

$dbPath = __DIR__ . '/huey.sqlite';
$schemaPath = __DIR__ . '/schema.sql';

if (!file_exists($schemaPath)) {
    fwrite(STDERR, "Error: schema.sql not found at $schemaPath\n");
    exit(1);
}

$schema = file_get_contents($schemaPath);

if ($schema === false) {
    fwrite(STDERR, "Error: Unable to read schema.sql\n");
    exit(1);
}

try {
    $pdo = new PDO("sqlite:$dbPath");
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    // Enable WAL mode for better concurrent access
    $pdo->exec("PRAGMA journal_mode=WAL");

    // Enable foreign key support
    $pdo->exec("PRAGMA foreign_keys=ON");

    // Execute the schema
    $pdo->exec($schema);

    echo "Migration completed successfully. Database: $dbPath\n";
} catch (PDOException $e) {
    fwrite(STDERR, "Migration failed: " . $e->getMessage() . "\n");
    exit(1);
}
