<?php

// ordenes_compra_back/api/dashboard.php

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

$timeFilter = $_GET['filter'] ?? 'Todos';

error_log("📥 Dashboard API llamado con filter: " . $timeFilter);

try {
    $ordenService = new OrdenService();
    $dashboardData = $ordenService->getDashboardData($timeFilter);
    
    error_log("📤 Dashboard API devolviendo: " . json_encode($dashboardData));
    
    http_response_code(200);
    echo json_encode($dashboardData);
} catch (Exception $e) {
    error_log("❌ Error en dashboard.php: " . $e->getMessage());
    error_log("❌ Stack trace: " . $e->getTraceAsString());
    http_response_code(500);
    echo json_encode([
        "mensaje" => "Error al obtener datos del dashboard.",
        "error" => $e->getMessage()
    ]);
}

?>
