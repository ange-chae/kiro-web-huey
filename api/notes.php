<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once __DIR__ . '/../includes/db.php';

$method = $_SERVER['REQUEST_METHOD'];
$db = get_db();

switch ($method) {
    case 'GET':
        handleGet($db);
        break;
    case 'POST':
        handlePost($db);
        break;
    case 'PUT':
        handlePut($db);
        break;
    case 'DELETE':
        handleDelete($db);
        break;
    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}

function handleGet(PDO $db): void
{
    if (isset($_GET['id'])) {
        $id = (int) $_GET['id'];
        $stmt = $db->prepare('SELECT * FROM notes WHERE id = :id');
        $stmt->execute([':id' => $id]);
        $note = $stmt->fetch();

        if (!$note) {
            http_response_code(404);
            echo json_encode(['error' => 'Note not found']);
            return;
        }

        echo json_encode($note);
    } else {
        $stmt = $db->query('SELECT * FROM notes ORDER BY updated_at DESC');
        $notes = $stmt->fetchAll();
        echo json_encode($notes);
    }
}

function handlePost(PDO $db): void
{
    $input = json_decode(file_get_contents('php://input'), true);

    if (!$input || empty($input['title'])) {
        http_response_code(400);
        echo json_encode(['error' => 'Title is required']);
        return;
    }

    $title = $input['title'];
    $content = $input['content'] ?? null;
    $deadline = $input['deadline'] ?? null;
    $updatedAt = date('Y-m-d H:i:s');

    $stmt = $db->prepare('INSERT INTO notes (title, content, deadline, updated_at) VALUES (:title, :content, :deadline, :updated_at)');
    $stmt->execute([
        ':title' => $title,
        ':content' => $content,
        ':deadline' => $deadline,
        ':updated_at' => $updatedAt,
    ]);

    $id = (int) $db->lastInsertId();

    $stmt = $db->prepare('SELECT * FROM notes WHERE id = :id');
    $stmt->execute([':id' => $id]);
    $note = $stmt->fetch();

    http_response_code(201);
    echo json_encode($note);
}

function handlePut(PDO $db): void
{
    $input = json_decode(file_get_contents('php://input'), true);

    if (!$input || empty($input['id'])) {
        http_response_code(400);
        echo json_encode(['error' => 'ID is required']);
        return;
    }

    $id = (int) $input['id'];

    // Check if note exists
    $stmt = $db->prepare('SELECT * FROM notes WHERE id = :id');
    $stmt->execute([':id' => $id]);
    $existing = $stmt->fetch();

    if (!$existing) {
        http_response_code(404);
        echo json_encode(['error' => 'Note not found']);
        return;
    }

    $title = $input['title'] ?? $existing['title'];
    $content = array_key_exists('content', $input) ? $input['content'] : $existing['content'];
    $deadline = array_key_exists('deadline', $input) ? $input['deadline'] : $existing['deadline'];
    $updatedAt = date('Y-m-d H:i:s');

    $stmt = $db->prepare('UPDATE notes SET title = :title, content = :content, deadline = :deadline, updated_at = :updated_at WHERE id = :id');
    $stmt->execute([
        ':title' => $title,
        ':content' => $content,
        ':deadline' => $deadline,
        ':updated_at' => $updatedAt,
        ':id' => $id,
    ]);

    $stmt = $db->prepare('SELECT * FROM notes WHERE id = :id');
    $stmt->execute([':id' => $id]);
    $note = $stmt->fetch();

    echo json_encode($note);
}

function handleDelete(PDO $db): void
{
    $input = json_decode(file_get_contents('php://input'), true);

    if (!$input || empty($input['id'])) {
        http_response_code(400);
        echo json_encode(['error' => 'ID is required']);
        return;
    }

    $id = (int) $input['id'];

    $stmt = $db->prepare('SELECT * FROM notes WHERE id = :id');
    $stmt->execute([':id' => $id]);
    $existing = $stmt->fetch();

    if (!$existing) {
        http_response_code(404);
        echo json_encode(['error' => 'Note not found']);
        return;
    }

    $stmt = $db->prepare('DELETE FROM notes WHERE id = :id');
    $stmt->execute([':id' => $id]);

    echo json_encode(['message' => 'Note deleted successfully']);
}
