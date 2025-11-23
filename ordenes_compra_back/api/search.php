<?php

// ordenes_compra_back/api/search.php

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

require_once __DIR__ . '/../services/SapService.php';

// Obtenemos los parámetros de la URL (ej: search.php?type=providers&query=P00)
$type = $_GET['type'] ?? '';
$query = $_GET['query'] ?? '';

// Para 'major_accounts' y 'costing_dimensions' no se requiere query obligatoriamente
if (empty($type)) {
    http_response_code(400);
    echo json_encode(["mensaje" => "Se requiere el parámetro 'type'."]);
    exit();
}

// Para otros tipos (excepto major_accounts y costing_dimensions), se requiere query
if ($type !== 'major_accounts' && $type !== 'costing_dimensions' && empty($query)) {
    http_response_code(400);
    echo json_encode(["mensaje" => "Se requieren los parámetros 'type' y 'query'."]);
    exit();
}

try {
    $sapService = new SapService();
    
    $results = [];
    
    switch ($type) {
        case 'providers':
            $results = $sapService->searchBusinessPartners($query);
            break;
        case 'accounts':
            $results = $sapService->searchAccounts($query);
            break;
        case 'major_accounts':
            // Traer cuentas de mayor filtradas por FormatCode que empieza con '6' y ActiveAccount = 'tYES'
            // Si hay un query, también filtrar por nombre de cuenta
            $results = $sapService->getMajorAccounts($query);
            break;
        case 'cost_centers':
            $results = $sapService->searchCostCenters($query);
            break;
        case 'costing_dimensions':
            $dimCode = $_GET['dimCode'] ?? 0;
            $searchTerm = $_GET['query'] ?? '';
            $results = $sapService->searchCostingDimensions((int)$dimCode, $searchTerm);
            break;
        default:
            throw new Exception("Tipo de búsqueda no válido. Use 'providers', 'accounts', 'major_accounts', 'cost_centers' o 'costing_dimensions'.");
    }
    
    // Siempre devolver un array, incluso si está vacío
    if (!is_array($results)) {
        $results = [];
    }
    
    http_response_code(200);
    echo json_encode($results);
} catch (Exception $e) {
    error_log("Error en search.php: " . $e->getMessage());
    error_log("Stack trace: " . $e->getTraceAsString());
    
    // En caso de error, devolver un array vacío en lugar de un error 500
    // para que el frontend no muestre errores
    http_response_code(200);
    echo json_encode([]);
}

?>

