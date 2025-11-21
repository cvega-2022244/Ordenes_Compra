<?php

// ordenes_compra_back/api/eliminar_usuario.php

// Manejar peticiones preflight (OPTIONS)
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    header("Access-Control-Allow-Origin: *");
    header("Access-Control-Allow-Methods: POST, OPTIONS");
    header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");
    header("Access-Control-Max-Age: 3600");
    http_response_code(200);
    exit();
}

// Headers CORS
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

require_once __DIR__ . '/../services/UserService.php';

$data = json_decode(file_get_contents("php://input"), true);
$userId = $data['id'] ?? null;

if (!$userId) {
    http_response_code(400);
    echo json_encode(["mensaje" => "No se proporcionó un ID de usuario."]);
    exit();
}

try {
    $userService = new UserService();
    
    if ($userService->deleteUser($userId)) {
        http_response_code(200);
        echo json_encode(["mensaje" => "Usuario eliminado con éxito."]);
    } else {
        throw new Exception("No se pudo eliminar el usuario.");
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(["mensaje" => "Error al eliminar el usuario.", "error" => $e->getMessage()]);
}

?>

