<?php

// ordenes_compra_back/api/historial_aprobaciones.php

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

require_once __DIR__ . '/../services/OrdenService.php';

$userId = $_GET['user_id'] ?? null;

if (!$userId) {
    http_response_code(400);
    echo json_encode(["mensaje" => "Se requiere el parámetro 'user_id'."]);
    exit();
}

try {
    $ordenService = new OrdenService();
    $historial = $ordenService->obtenerHistorialDeAprobacionesPorUsuario($userId);
    
    http_response_code(200);
    echo json_encode($historial);
} catch (Exception $e) {
    error_log("Error en historial_aprobaciones.php: " . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        "mensaje" => "Error al obtener el historial de aprobaciones.",
        "error" => $e->getMessage()
    ]);
}

?>

