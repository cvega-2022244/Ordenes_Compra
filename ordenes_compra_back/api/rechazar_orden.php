<?php

// ordenes_compra_back/api/rechazar_orden.php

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
header("Access-Control-Allow-Methods: POST");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

require_once __DIR__ . '/../services/OrdenService.php';

try {
    $rawInput = file_get_contents("php://input");
    $data = json_decode($rawInput, true);
    
    // Extraer el ID de la orden
    $orderId = $data['orderId'] ?? $data['id'] ?? null;
    
    // Si viene en formato OC-001, extraer solo el número
    if ($orderId && is_string($orderId) && strpos($orderId, 'OC-') === 0) {
        $orderId = (int)str_replace('OC-', '', $orderId);
    }

    if (!$orderId) {
        throw new Exception("ID de orden no proporcionado.");
    }

    $ordenService = new OrdenService();
    
    // Actualizar el estado a Rechazado
    $ordenService->actualizarEstadoOrden($orderId, 'Rechazado');
    
    // Obtener el ID del usuario que rechaza desde los datos enviados
    $idUsuarioRechazo = $data['usuario_id'] ?? null;
    if ($idUsuarioRechazo) {
        // Registrar el evento de rechazo en el historial
        $comentariosRechazo = $data['comentarios'] ?? null;
        $ordenService->registrarEvento($orderId, $idUsuarioRechazo, 'Orden Rechazada', $comentariosRechazo);
    }

    http_response_code(200);
    echo json_encode([
        "mensaje" => "Orden rechazada exitosamente.",
        "orden_id" => "OC-" . str_pad($orderId, 3, '0', STR_PAD_LEFT)
    ]);

} catch (Exception $e) {
    error_log("Error en rechazar_orden.php: " . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        "mensaje" => "Error al rechazar la orden.",
        "error" => $e->getMessage()
    ]);
}

?>

