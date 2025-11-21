<?php

// ordenes_compra_back/api/todas_las_ordenes.php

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
    $ordenService = new OrdenService();
    $ordenes = $ordenService->obtenerTodasLasOrdenes();

    // Si no hay órdenes, retornar array vacío (no es un error)
    if (empty($ordenes)) {
        $ordenes = [];
    }

    http_response_code(200);
    echo json_encode($ordenes);

} catch (Exception $e) {
    error_log("Error en todas_las_ordenes.php: " . $e->getMessage());
    error_log("Stack trace: " . $e->getTraceAsString());
    http_response_code(500);
    echo json_encode([
        "mensaje" => "Error al obtener todas las órdenes.",
        "error" => $e->getMessage()
    ]);
}

?>

