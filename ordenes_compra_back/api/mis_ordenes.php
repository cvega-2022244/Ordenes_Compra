<?php

// ordenes_compra_back/api/mis_ordenes.php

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
header("Access-Control-Allow-Headers: Content-Type, Authorization");

require_once __DIR__ . '/../services/OrdenService.php';

try {
    // Obtener el ID del usuario desde el query parameter
    $userId = $_GET['user_id'] ?? $_GET['usuario_id'] ?? null;
    
    if (!$userId) {
        http_response_code(400);
        echo json_encode([
            "mensaje" => "Usuario ID requerido.",
            "error" => "Se requiere el parámetro user_id o usuario_id"
        ]);
        exit();
    }

    $ordenService = new OrdenService();
    $ordenes = $ordenService->obtenerOrdenesPorUsuarioSimplificado($userId);

    http_response_code(200);
    echo json_encode($ordenes);

} catch (Exception $e) {
    error_log("Error en mis_ordenes.php: " . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        "mensaje" => "Error al obtener las órdenes.",
        "error" => $e->getMessage()
    ]);
}

?>

