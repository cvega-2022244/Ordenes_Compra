<?php

// ordenes_compra_back/api/editar_orden.php

// Manejar peticiones preflight (OPTIONS)
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    header("Access-Control-Allow-Origin: *");
    header("Access-Control-Allow-Methods: PUT, OPTIONS");
    header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");
    header("Access-Control-Max-Age: 3600");
    http_response_code(200);
    exit();
}

// Headers CORS
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: PUT, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

require_once __DIR__ . '/../services/OrdenService.php';

try {
    $rawInput = file_get_contents("php://input");
    error_log("=== DATOS RECIBIDOS EN editar_orden.php ===");
    error_log("Payload completo: " . $rawInput);
    
    $data = json_decode($rawInput, true);
    
    if (empty($data)) {
        throw new Exception("No se recibieron datos o el JSON es inválido.");
    }
    
    // Obtener el ID de la orden y del usuario desde los datos enviados
    $idOrden = $data['id_orden'] ?? $data['orden_id'] ?? null;
    $idUsuarioEditor = $data['usuario_id'] ?? null;
    
    if (!$idOrden) {
        throw new Exception("ID de orden requerido.");
    }
    
    if (!$idUsuarioEditor) {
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
    $resultado = $ordenService->editarOrdenLocal($idOrden, $data, $idUsuarioEditor);
    
    if ($resultado) {
        http_response_code(200); // 200 OK
        echo json_encode([
            "mensaje" => "Orden actualizada correctamente. Requiere re-aprobación.",
            "success" => true,
            "id_orden" => $idOrden
        ]);
    } else {
        throw new Exception("No se pudo actualizar la orden.");
    }

} catch (Exception $e) {
    error_log("Error en editar_orden.php: " . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        "mensaje" => "Error al editar la orden.",
        "error" => $e->getMessage(),
        "success" => false
    ]);
}

?>

