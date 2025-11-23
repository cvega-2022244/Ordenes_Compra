<?php

// ordenes_compra_back/api/aprobar_orden_sap.php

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
require_once __DIR__ . '/../services/SapService.php';

try {
    $rawInput = file_get_contents("php://input");
    error_log("=== DATOS RECIBIDOS EN aprobar_orden_sap.php ===");
    error_log("Payload completo: " . $rawInput);
    
    $data = json_decode($rawInput, true);
    
    // Extraer el ID de la orden (puede venir como orderId o id)
    $orderId = $data['orderId'] ?? $data['id'] ?? null;
    
    // Si viene en formato OC-001, extraer solo el número
    if ($orderId && is_string($orderId) && strpos($orderId, 'OC-') === 0) {
        $orderId = (int)str_replace('OC-', '', $orderId);
    }

    if (!$orderId) {
        http_response_code(400);
        throw new Exception("ID de orden no proporcionado.");
    }

    $ordenService = new OrdenService();
    $sapService = new SapService();

    // 1. Obtener los datos de la orden completa desde la BD local
    error_log("Obteniendo orden local con ID: " . $orderId);
    $ordenLocal = $ordenService->obtenerOrdenCompletaPorId($orderId);
    
    error_log("Orden local obtenida: " . json_encode($ordenLocal));

    // 2. Transformar los datos de la BD local al formato JSON que SAP espera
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

    // Validar que la orden tenga items
    if (empty($ordenLocal['items'])) {
        throw new Exception("La orden no tiene líneas de detalle para enviar a SAP.");
    }

    // Los items vienen mapeados desde obtenerOrdenCompletaPorId, así que usamos esos nombres
    foreach ($ordenLocal['items'] as $item) {
        // Log del item completo para debugging
        error_log("=== ITEM COMPLETO ANTES DE MAPEAR ===");
        error_log(json_encode($item, JSON_PRETTY_PRINT));
        
        // --- ¡LA CORRECCIÓN CLAVE ESTÁ AQUÍ! ---
        // Usar ItemDescription en lugar de LineDescription para SAP Service Layer
        
        // Función auxiliar para obtener valor con múltiples fallbacks
        $getValue = function($keys, $default = '') use ($item) {
            foreach ($keys as $key) {
                if (isset($item[$key]) && $item[$key] !== '' && $item[$key] !== null) {
                    return $item[$key];
                }
            }
            return $default;
        };
        
        // Mapear AccountCode con múltiples fallbacks - DEBE estar presente
        $accountCode = $getValue(['AccountCode', 'codigo_cuenta', 'cuentaMayor'], '');
        if (empty($accountCode)) {
            error_log("⚠️ ADVERTENCIA: AccountCode está vacío para el item: " . json_encode($item));
        }
        
        // Mapear UnitPrice con múltiples fallbacks y asegurar que sea numérico
        $unitPriceValue = $getValue(['UnitPrice', 'precio_unitario', 'precioUnitario'], 0);
        $unitPrice = is_numeric($unitPriceValue) ? (float)$unitPriceValue : 0;
        if ($unitPrice == 0) {
            error_log("⚠️ ADVERTENCIA: UnitPrice es 0 para el item: " . json_encode($item));
        }
        
        // Mapear Quantity con múltiples fallbacks
        $quantityValue = $getValue(['Quantity', 'cantidad'], 1);
        $quantity = is_numeric($quantityValue) ? (float)$quantityValue : 1;
        
        // Mapear ItemDescription
        $itemDescription = $getValue(['ItemDescription', 'descripcion_linea', 'LineDescription', 'descripcion'], '');
        
        // Mapear TaxCode
        $taxCode = $getValue(['TaxCode', 'codigo_impuesto'], 'IVA');
        
        // Construir la línea del documento - TODOS los campos requeridos
        // Para órdenes de servicio (dDocument_Service), SAP requiere campos específicos
        // IMPORTANTE: El orden y formato de los campos es crítico para SAP Business One
        // Asegurar que los valores numéricos sean números, no strings
        
        // NOTA: Para órdenes de servicio, algunos campos pueden requerir formato específico
        // AccountCode debe ser un string válido de cuenta de mayor
        // UnitPrice debe ser un número positivo
        
        // Construir la línea del documento EXACTAMENTE como funciona en Postman
        // IMPORTANTE: Usar el formato exacto que funciona en Postman para evitar problemas de visualización
        // Formato probado y funcional desde Postman:
        // - Solo UnitPrice (NO Price)
        // - Solo TaxCode (NO VatGroup)
        // - NO LineTotal
        // - NO UseBaseUnits
        $documentLine = [
            // 1. Descripción del servicio (obligatorio)
            "ItemDescription" => (string)$itemDescription,
            // 2. Código de cuenta de mayor (OBLIGATORIO)
            "AccountCode" => trim((string)$accountCode),
            // 3. Cantidad (obligatorio)
            "Quantity" => (float)$quantity,
            // 4. Precio unitario (OBLIGATORIO - solo UnitPrice, NO Price)
            "UnitPrice" => (float)$unitPrice,
            // 5. Código de impuesto (solo TaxCode, NO VatGroup)
            "TaxCode" => trim((string)$taxCode),
            // 6. Campo de usuario personalizado
            "U_TipoA" => (string)$getValue(['U_TipoA'], 'S'),
        ];
        
        // WarehouseCode puede ser necesario en algunos casos (dejar null para servicios)
        // $documentLine["WarehouseCode"] = null; // No necesario para servicios
        
        // Mapear TODOS los centros de costo - agregar solo si tienen valor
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
        
        // Validar que los campos críticos no estén vacíos
        if (empty($documentLine["AccountCode"])) {
            error_log("❌ ERROR: AccountCode está vacío - no se puede enviar a SAP");
            throw new Exception("AccountCode es obligatorio en la línea del documento. Por favor, verifica que la cuenta de mayor esté configurada.");
        }
        
        if ($documentLine["UnitPrice"] == 0) {
            error_log("⚠️ ADVERTENCIA: UnitPrice es 0 - la orden se creará pero sin precio");
        }
        
        // Log de la línea construida
        error_log("=== LÍNEA CONSTRUIDA PARA SAP ===");
        error_log(json_encode($documentLine, JSON_PRETTY_PRINT));
        
        $sapPayload['DocumentLines'][] = $documentLine;
    }
    

    error_log("=== PAYLOAD QUE SE ENVIARÁ A SAP ===");
    error_log(json_encode($sapPayload, JSON_PRETTY_PRINT));

    // 3. Iniciar sesión en SAP y enviar la orden
    if (!$sapService->login()) {
        throw new Exception("Fallo de autenticación con SAP Service Layer.");
    }
    
    $sapResponse = $sapService->createPurchaseOrder($sapPayload);
    
    error_log("Respuesta de SAP: " . json_encode($sapResponse));
    
    // Log detallado de DocumentLines en la respuesta para verificar qué devolvió SAP
    if (isset($sapResponse['DocumentLines']) && is_array($sapResponse['DocumentLines'])) {
        error_log("=== DOCUMENTLINES EN RESPUESTA DE SAP ===");
        foreach ($sapResponse['DocumentLines'] as $index => $line) {
            error_log("Línea $index: " . json_encode($line, JSON_PRETTY_PRINT));
        }
    }

    // 4. Si SAP tuvo éxito, actualizar el estado en la BD local a 'Aprobado'
    $ordenService->actualizarEstadoOrden($orderId, 'Aprobado');
    
    // Obtener el ID del usuario aprobador desde los datos enviados
    $idAprobador = $data['usuario_id'] ?? null;
    if ($idAprobador) {
        // Registrar el evento de aprobación en el historial
        $ordenService->registrarEvento($orderId, $idAprobador, 'Orden Aprobada y Enviada a SAP');
    }

    // 5. Cerrar sesión en SAP
    $sapService->logout();

    // 6. Responder al frontend con éxito
    http_response_code(200);
    echo json_encode([
        "mensaje" => "Orden aprobada y creada en SAP con éxito.",
        "sap_doc_entry" => $sapResponse['DocEntry'] ?? null,
        "sap_doc_num" => $sapResponse['DocNum'] ?? null,
        "orden_id" => "OC-" . str_pad($orderId, 3, '0', STR_PAD_LEFT)
    ]);

} catch (Exception $e) {
    error_log("Error en aprobar_orden_sap.php: " . $e->getMessage());
    error_log("Stack trace: " . $e->getTraceAsString());
    http_response_code(500);
    echo json_encode([
        "mensaje" => "Error al aprobar la orden.",
        "error" => $e->getMessage()
    ]);
}

?>
