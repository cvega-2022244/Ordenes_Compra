<?php

// ordenes_compra_back/api/procesar_aprobacion.php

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
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

require_once __DIR__ . '/../services/OrdenService.php';
require_once __DIR__ . '/../core/Database.php';

try {
    $rawInput = file_get_contents("php://input");
    $data = json_decode($rawInput, true);
    
    // Extraer datos del request
    $idOrden = $data['id_orden'] ?? $data['orderId'] ?? null;
    $idAprobador = $data['id_aprobador'] ?? null;
    $rolAprobador = $data['rol_aprobador'] ?? $data['rol'] ?? null;
    $accion = $data['accion'] ?? null;
    // --- ¡NUEVO CAMPO! ---
    $motivo = $data['motivo'] ?? null; // Obtenemos el motivo del rechazo
    
    // Si viene en formato OC-001, extraer solo el número
    if ($idOrden && is_string($idOrden) && strpos($idOrden, 'OC-') === 0) {
        $idOrden = (int)str_replace('OC-', '', $idOrden);
    }
    
    // Validar datos requeridos
    if (!$idOrden) {
        http_response_code(400);
        throw new Exception("ID de orden no proporcionado.");
    }
    
    if (!$idAprobador) {
        http_response_code(400);
        throw new Exception("ID de aprobador no proporcionado.");
    }
    
    if (!$rolAprobador) {
        http_response_code(400);
        throw new Exception("Rol de aprobador no proporcionado.");
    }
    
    if (!$accion || !in_array($accion, ['aprobar', 'rechazar', 'approve', 'reject'])) {
        http_response_code(400);
        throw new Exception("Acción no válida. Debe ser 'aprobar' o 'rechazar'.");
    }
    
    // Normalizar la acción
    if ($accion === 'approve') {
        $accion = 'aprobar';
    } elseif ($accion === 'reject') {
        $accion = 'rechazar';
    }
    
    $ordenService = new OrdenService();
    
    // Si la acción es aprobar y el rol es Compras o Admin, también enviar a SAP
    if ($accion === 'aprobar' && ($rolAprobador === 'Compras' || $rolAprobador === 'Admin')) {
        // Obtener la orden completa
        $ordenLocal = $ordenService->obtenerOrdenCompletaPorId($idOrden);
        
        // Enviar a SAP
        require_once __DIR__ . '/../services/SapService.php';
        $sapService = new SapService();
        
        if (!$sapService->login()) {
            throw new Exception("Fallo de autenticación con SAP Service Layer.");
        }
        
        // Transformar los datos al formato SAP
        $sapPayload = [
            "Series" => (int)($ordenLocal['serie'] ?? 129),
            "CardCode" => $ordenLocal['codigo_proveedor'] ?? '',
            "DocDate" => $ordenLocal['fecha_contabilizacion'] ?? date('Y-m-d'),
            "DocDueDate" => $ordenLocal['fecha_vencimiento'] ?? null,
            "TaxDate" => $ordenLocal['fecha_documento'] ?? $ordenLocal['fecha_contabilizacion'] ?? null,
            "Comments" => $ordenLocal['comentarios'] ?? '',
            "DocType" => $ordenLocal['tipo_documento'] ?? "dDocument_Service",
            "DocumentLines" => []
        ];
        
        // Mapear los items
        foreach ($ordenLocal['items'] as $item) {
            $getValue = function($keys, $default = '') use ($item) {
                foreach ($keys as $key) {
                    if (isset($item[$key]) && $item[$key] !== '' && $item[$key] !== null) {
                        return $item[$key];
                    }
                }
                return $default;
            };
            
            $documentLine = [
                "ItemDescription" => (string)$getValue(['ItemDescription', 'descripcion_linea', 'LineDescription', 'descripcion'], ''),
                "AccountCode" => trim((string)$getValue(['AccountCode', 'codigo_cuenta', 'cuentaMayor'], '')),
                "Quantity" => (float)$getValue(['Quantity', 'cantidad'], 1),
                "UnitPrice" => (float)$getValue(['UnitPrice', 'precio_unitario', 'precioUnitario'], 0),
                "TaxCode" => trim((string)$getValue(['TaxCode', 'codigo_impuesto'], 'IVA')),
                "U_TipoA" => (string)$getValue(['U_TipoA'], 'S'),
            ];
            
            // Agregar centros de costo si existen
            $costingCode = $getValue(['CostingCode', 'centro_costo'], '');
            if (!empty($costingCode)) {
                $documentLine["CostingCode"] = $costingCode;
            }
            
            $costingCode2 = $getValue(['CostingCode2'], '');
            if (!empty($costingCode2)) {
                $documentLine["CostingCode2"] = $costingCode2;
            }
            
            $costingCode3 = $getValue(['CostingCode3'], '');
            if (!empty($costingCode3)) {
                $documentLine["CostingCode3"] = $costingCode3;
            }
            
            $costingCode4 = $getValue(['CostingCode4'], '');
            if (!empty($costingCode4)) {
                $documentLine["CostingCode4"] = $costingCode4;
            }
            
            $sapPayload['DocumentLines'][] = $documentLine;
        }
        
        $sapResponse = $sapService->createPurchaseOrder($sapPayload);
        $sapService->logout();
    }
    
    // Procesar la aprobación
    // Pasamos el motivo al servicio
    $resultado = $ordenService->procesarAprobacion($idOrden, $idAprobador, $rolAprobador, $accion, $motivo);
    
    http_response_code(200);
    echo json_encode($resultado);
    
} catch (Exception $e) {
    error_log("Error en procesar_aprobacion.php: " . $e->getMessage());
    error_log("Stack trace: " . $e->getTraceAsString());
    http_response_code(500);
    echo json_encode([
        "mensaje" => "Error al procesar la aprobación.",
        "error" => $e->getMessage()
    ]);
}

?>

