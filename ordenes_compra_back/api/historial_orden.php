<?php

// ordenes_compra_back/api/historial_orden.php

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

$orderId = $_GET['id'] ?? null;

if (!$orderId) {
    http_response_code(400);
    echo json_encode(["mensaje" => "Se requiere el parámetro 'id' de la orden."]);
    exit();
}

// Si viene en formato OC-001, extraer solo el número
if (is_string($orderId) && strpos($orderId, 'OC-') === 0) {
    $orderId = (int)str_replace('OC-', '', $orderId);
}

try {
    $ordenService = new OrdenService();
    $historial = $ordenService->obtenerHistorialOrden($orderId);
    
    http_response_code(200);
    echo json_encode($historial);
} catch (Exception $e) {
    error_log("Error en historial_orden.php: " . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        "mensaje" => "Error al obtener el historial de la orden.",
        "error" => $e->getMessage()
    ]);
}

?>

