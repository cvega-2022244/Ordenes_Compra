<?php

// ordenes_compra_back/api/obtener_orden.php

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
    // Obtener el ID de la orden desde el query parameter
    $orderId = $_GET['id'] ?? null;
    
    // Si viene en formato OC-001, extraer solo el número
    if ($orderId && is_string($orderId) && strpos($orderId, 'OC-') === 0) {
        $orderId = (int)str_replace('OC-', '', $orderId);
    }
    
    if (!$orderId) {
        http_response_code(400);
        echo json_encode(["mensaje" => "No se proporcionó un ID de orden."]);
        exit();
    }

    $ordenService = new OrdenService();
    $orden = $ordenService->obtenerOrdenCompletaPorId($orderId);

    if ($orden) {
        http_response_code(200);
        echo json_encode($orden);
    } else {
        http_response_code(404); // No encontrado
        echo json_encode(["mensaje" => "Orden no encontrada."]);
    }

} catch (Exception $e) {
    error_log("Error en obtener_orden.php: " . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        "mensaje" => "Error al obtener la orden.",
        "error" => $e->getMessage()
    ]);
}

?>

