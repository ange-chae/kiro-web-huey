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
        $stmt = $db->prepare('SELECT * FROM moodboard_items WHERE id = :id');
        $stmt->execute([':id' => $id]);
        $item = $stmt->fetch();

        if (!$item) {
            http_response_code(404);
            echo json_encode(['error' => 'Moodboard item not found']);
            return;
        }

        echo json_encode($item);
    } elseif (isset($_GET['note_id'])) {
        $noteId = (int) $_GET['note_id'];
        $stmt = $db->prepare('SELECT * FROM moodboard_items WHERE note_id = :note_id');
        $stmt->execute([':note_id' => $noteId]);
        $items = $stmt->fetchAll();
        echo json_encode($items);
    } else {
        $stmt = $db->query('SELECT * FROM moodboard_items');
        $items = $stmt->fetchAll();
        echo json_encode($items);
    }
}

function handlePost(PDO $db): void
{
    $input = json_decode(file_get_contents('php://input'), true);

    if (!$input) {
        http_response_code(400);
        echo json_encode(['error' => 'Invalid JSON body']);
        return;
    }

    if (empty($input['note_id'])) {
        http_response_code(400);
        echo json_encode(['error' => 'note_id is required']);
        return;
    }

    if (empty($input['item_type'])) {
        http_response_code(400);
        echo json_encode(['error' => 'item_type is required']);
        return;
    }

    if (!in_array($input['item_type'], ['image', 'color_palette'], true)) {
        http_response_code(400);
        echo json_encode(['error' => 'item_type must be "image" or "color_palette"']);
        return;
    }

    if (empty($input['asset_path_or_value'])) {
        http_response_code(400);
        echo json_encode(['error' => 'asset_path_or_value is required']);
        return;
    }

    $noteId = (int) $input['note_id'];
    $itemType = $input['item_type'];
    $assetPathOrValue = $input['asset_path_or_value'];
    $posX = (int) ($input['pos_x'] ?? 0);
    $posY = (int) ($input['pos_y'] ?? 0);
    $width = (int) ($input['width'] ?? 200);
    $height = (int) ($input['height'] ?? 200);

    $stmt = $db->prepare('INSERT INTO moodboard_items (note_id, item_type, asset_path_or_value, pos_x, pos_y, width, height) VALUES (:note_id, :item_type, :asset_path_or_value, :pos_x, :pos_y, :width, :height)');
    $stmt->execute([
        ':note_id' => $noteId,
        ':item_type' => $itemType,
        ':asset_path_or_value' => $assetPathOrValue,
        ':pos_x' => $posX,
        ':pos_y' => $posY,
        ':width' => $width,
        ':height' => $height,
    ]);

    $id = (int) $db->lastInsertId();

    $stmt = $db->prepare('SELECT * FROM moodboard_items WHERE id = :id');
    $stmt->execute([':id' => $id]);
    $item = $stmt->fetch();

    http_response_code(201);
    echo json_encode($item);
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

    // Check if item exists
    $stmt = $db->prepare('SELECT * FROM moodboard_items WHERE id = :id');
    $stmt->execute([':id' => $id]);
    $existing = $stmt->fetch();

    if (!$existing) {
        http_response_code(404);
        echo json_encode(['error' => 'Moodboard item not found']);
        return;
    }

    // Support partial updates
    $posX = array_key_exists('pos_x', $input) ? (int) $input['pos_x'] : (int) $existing['pos_x'];
    $posY = array_key_exists('pos_y', $input) ? (int) $input['pos_y'] : (int) $existing['pos_y'];
    $width = array_key_exists('width', $input) ? (int) $input['width'] : (int) $existing['width'];
    $height = array_key_exists('height', $input) ? (int) $input['height'] : (int) $existing['height'];
    $assetPathOrValue = array_key_exists('asset_path_or_value', $input) ? $input['asset_path_or_value'] : $existing['asset_path_or_value'];

    $stmt = $db->prepare('UPDATE moodboard_items SET pos_x = :pos_x, pos_y = :pos_y, width = :width, height = :height, asset_path_or_value = :asset_path_or_value WHERE id = :id');
    $stmt->execute([
        ':pos_x' => $posX,
        ':pos_y' => $posY,
        ':width' => $width,
        ':height' => $height,
        ':asset_path_or_value' => $assetPathOrValue,
        ':id' => $id,
    ]);

    $stmt = $db->prepare('SELECT * FROM moodboard_items WHERE id = :id');
    $stmt->execute([':id' => $id]);
    $item = $stmt->fetch();

    echo json_encode($item);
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

    $stmt = $db->prepare('SELECT * FROM moodboard_items WHERE id = :id');
    $stmt->execute([':id' => $id]);
    $existing = $stmt->fetch();

    if (!$existing) {
        http_response_code(404);
        echo json_encode(['error' => 'Moodboard item not found']);
        return;
    }

    $stmt = $db->prepare('DELETE FROM moodboard_items WHERE id = :id');
    $stmt->execute([':id' => $id]);

    echo json_encode(['message' => 'Moodboard item deleted successfully']);
}
