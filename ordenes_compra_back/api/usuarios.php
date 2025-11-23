<?php

// ordenes_compra_back/api/usuarios.php

// Manejar peticiones preflight (OPTIONS)
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    header("Access-Control-Allow-Origin: *");
    header("Access-Control-Allow-Methods: GET, OPTIONS");
    header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");
    header("Access-Control-Max-Age: 3600");
    http_response_code(200);
    exit();
}

// Headers CORS
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

try {
    require_once __DIR__ . '/../services/UserService.php';

    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $userService = new UserService();
        $users = $userService->getAllUsers();

        http_response_code(200);
        echo json_encode($users);
    } else {
        http_response_code(405); // Método no permitido
        echo json_encode(["mensaje" => "Método no permitido."]);
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(["mensaje" => "Error del servidor: " . $e->getMessage()]);
}

?>

