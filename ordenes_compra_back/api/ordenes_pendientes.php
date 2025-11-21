<?php

// ordenes_compra_back/api/ordenes_pendientes.php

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
require_once __DIR__ . '/../core/Database.php';

try {
    // Obtener el ID del usuario desde el query string o del body
    $idUsuario = $_GET['user_id'] ?? $_GET['id_usuario'] ?? null;
    
    if (!$idUsuario) {
        http_response_code(400);
        throw new Exception("ID de usuario no proporcionado.");
    }
    
    $ordenService = new OrdenService();
    $ordenes = $ordenService->obtenerOrdenesParaAprobacion($idUsuario);

    // Si no hay órdenes, retornar array vacío (no es un error)
    if (empty($ordenes)) {
        $ordenes = [];
    }

    http_response_code(200);
    echo json_encode($ordenes);

} catch (Exception $e) {
    error_log("Error en ordenes_pendientes.php: " . $e->getMessage());
    error_log("Stack trace: " . $e->getTraceAsString());
    http_response_code(500);
    echo json_encode([
        "mensaje" => "Error al obtener órdenes pendientes.",
        "error" => $e->getMessage()
    ]);
}

?>

