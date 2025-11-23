<?php

// ordenes_compra_back/api/guardar_orden_local.php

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
    error_log("=== DATOS RECIBIDOS EN guardar_orden_local.php ===");
    error_log("Payload completo: " . $rawInput);
    
    $data = json_decode($rawInput, true);
    
    if (empty($data)) {
        throw new Exception("No se recibieron datos o el JSON es inválido.");
    }
    
    // Obtener el ID del usuario desde los datos enviados
    $idUsuarioCreador = $data['usuario_id'] ?? null;
    
    if (!$idUsuarioCreador) {
        throw new Exception("Usuario ID requerido.");
    }
    
    // Validaciones básicas
    if (empty($data['CardCode'])) {
        throw new Exception("El código de proveedor (CardCode) es obligatorio.");
    }
    
    if (empty($data['DocumentLines']) || !is_array($data['DocumentLines']) || count($data['DocumentLines']) === 0) {
        throw new Exception("Debe haber al menos una línea en el documento.");
    }
    
    // Validar que cada línea tenga los campos requeridos
    foreach ($data['DocumentLines'] as $index => $line) {
        if (empty($line['AccountCode'])) {
            throw new Exception("AccountCode es obligatorio en la línea " . ($index + 1) . " del documento.");
        }
    }
    
    $ordenService = new OrdenService();
    $nuevaOrdenId = $ordenService->crearOrdenLocal($data, $idUsuarioCreador);
    
    // Nota: El evento de creación ya se registra dentro de crearOrdenLocal(),
    // no es necesario registrarlo nuevamente aquí para evitar duplicados.

    http_response_code(201); // 201 Created
    echo json_encode([
        "mensaje" => "Orden guardada localmente con éxito.",
        "id_orden" => $nuevaOrdenId,
        "orden_id" => "OC-" . str_pad($nuevaOrdenId, 3, '0', STR_PAD_LEFT)
    ]);

} catch (Exception $e) {
    error_log("Error en guardar_orden_local.php: " . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        "mensaje" => "Error al guardar la orden.",
        "error" => $e->getMessage()
    ]);
}

?>

