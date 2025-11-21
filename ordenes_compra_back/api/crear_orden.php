<?php

// ordenes_compra_back/api/crear_orden.php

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

require_once __DIR__ . '/../services/SapService.php';
require_once __DIR__ . '/../services/OrderService.php';
require_once __DIR__ . '/../config/sap.php';

try {
    $rawInput = file_get_contents("php://input");
    error_log("=== DATOS RECIBIDOS EN crear_orden.php ===");
    error_log("Payload completo: " . $rawInput);
    
    $data = json_decode($rawInput, true);
    
    error_log("=== ESTRUCTURA DEL PAYLOAD ===");
    error_log("Series: " . ($data['Series'] ?? 'NO ENVIADO'));
    error_log("DocDate: " . ($data['DocDate'] ?? 'NO ENVIADO'));
    error_log("DocDueDate: " . ($data['DocDueDate'] ?? 'NO ENVIADO'));
    error_log("TaxDate: " . ($data['TaxDate'] ?? 'NO ENVIADO'));
    error_log("Comments: " . ($data['Comments'] ?? 'NO ENVIADO'));
    error_log("CardCode: " . ($data['CardCode'] ?? 'NO ENVIADO'));
    error_log("DocType: " . ($data['DocType'] ?? 'NO ENVIADO'));
    error_log("Número de líneas: " . (isset($data['DocumentLines']) ? count($data['DocumentLines']) : 0));
    
    if (isset($data['DocumentLines']) && count($data['DocumentLines']) > 0) {
        error_log("=== PRIMERA LÍNEA ===");
        $firstLine = $data['DocumentLines'][0];
        error_log("ItemDescription: " . ($firstLine['ItemDescription'] ?? $firstLine['LineDescription'] ?? 'NO ENVIADO'));
        error_log("AccountCode: " . ($firstLine['AccountCode'] ?? 'NO ENVIADO'));
        error_log("Quantity: " . ($firstLine['Quantity'] ?? 'NO ENVIADO'));
        error_log("UnitPrice: " . ($firstLine['UnitPrice'] ?? 'NO ENVIADO'));
        error_log("TaxCode: " . ($firstLine['TaxCode'] ?? 'NO ENVIADO'));
        error_log("CostingCode: " . ($firstLine['CostingCode'] ?? 'NO ENVIADO'));
        error_log("U_TipoA: " . ($firstLine['U_TipoA'] ?? 'NO ENVIADO'));
    }
    
    // Validar que se recibieron datos
    if (empty($data)) {
        error_log("Error: No se recibieron datos o el JSON es inválido.");
        throw new Exception("No se recibieron datos para crear la orden.");
    }
    
    // Validar campos requeridos
    if (empty($data['CardCode'])) {
        throw new Exception("El código de proveedor (CardCode) es obligatorio.");
    }
    
    if (empty($data['DocDate'])) {
        throw new Exception("La fecha de documento (DocDate) es obligatoria.");
    }
    
    if (empty($data['DocumentLines']) || !is_array($data['DocumentLines']) || count($data['DocumentLines']) === 0) {
        throw new Exception("Debe haber al menos una línea en el documento.");
    }
    
    // Ajustar las líneas del documento para SAP
    // Con DocType: "dDocument_Service", NO necesitamos ItemCode
    // Solo necesitamos AccountCode, que es lo que ya tenemos
    foreach ($data['DocumentLines'] as &$line) {
        // Eliminar ItemCode si existe (no es necesario con DocType: "dDocument_Service")
        if (isset($line['ItemCode'])) {
            unset($line['ItemCode']);
        }
        
        // Asegurar que todos los campos requeridos estén presentes
        if (empty($line['Quantity'])) {
            $line['Quantity'] = 1;
        }
        
        // Validar que AccountCode esté presente (requerido para servicios)
        if (empty($line['AccountCode'])) {
            throw new Exception(
                "AccountCode es obligatorio en la línea del documento para órdenes de servicio."
            );
        }
        
        // Asegurar que UnitPrice esté presente (no Price)
        if (!isset($line['UnitPrice']) && isset($line['Price'])) {
            $line['UnitPrice'] = $line['Price'];
            unset($line['Price']);
        }
    }
    unset($line); // Liberar la referencia
    
    // Asegurar que DocType esté configurado como "dDocument_Service"
    if (empty($data['DocType'])) {
        $data['DocType'] = 'dDocument_Service';
        error_log("DocType no estaba configurado, se estableció como 'dDocument_Service'");
    }
    
    // Asegurar que todos los campos principales estén presentes
    if (empty($data['Series'])) {
        $data['Series'] = 15; // Valor por defecto
        error_log("Series no estaba configurado, se estableció como 15");
    }
    
    // Validar que los campos requeridos no estén vacíos
    if (empty($data['CardCode'])) {
        throw new Exception("CardCode es obligatorio.");
    }
    
    if (empty($data['DocDate'])) {
        throw new Exception("DocDate es obligatorio.");
    }
    
    // Separar datos para SAP de datos para BD
    $userId = $data['usuario_id'] ?? null;
    $providerName = $data['providerName'] ?? null;
    $subtotal = $data['subtotal'] ?? null;
    $impuesto = $data['impuesto'] ?? null;
    $totalGeneral = $data['totalGeneral'] ?? null;
    
    // Crear payload solo con campos que SAP necesita
    $sapPayload = [
        'Series' => $data['Series'] ?? 15,
        'DocDate' => $data['DocDate'] ?? null,
        'DocDueDate' => $data['DocDueDate'] ?? null,
        'TaxDate' => $data['TaxDate'] ?? null,
        'Comments' => $data['Comments'] ?? '',
        'CardCode' => $data['CardCode'] ?? '',
        'DocType' => $data['DocType'] ?? 'dDocument_Service',
        'DocumentLines' => $data['DocumentLines'] ?? []
    ];
    
    error_log("=== PAYLOAD FINAL QUE SE ENVIARÁ A SAP ===");
    error_log(json_encode($sapPayload, JSON_PRETTY_PRINT));
    
    $sapService = new SapService();
    
    // 1. Iniciar sesión en SAP
    if (!$sapService->login()) {
        throw new Exception("Fallo de autenticación con SAP Service Layer.");
    }
    
    // 2. Crear la orden de compra en SAP
    $sapResponse = $sapService->createPurchaseOrder($sapPayload);
    
    // 3. Guardar la orden en la base de datos local
    $orderService = new OrderService();
    
    if ($userId && isset($sapResponse['DocNum'])) {
        // Preparar datos para guardar en BD
        $orderData = [
            'proveedor' => $providerName ?? $sapResponse['CardName'] ?? '',
            'nombre' => $providerName ?? $sapResponse['CardName'] ?? '',
            'refAcreedor' => $sapResponse['CardCode'] ?? $sapPayload['CardCode'] ?? '',
            'fechaContabilizacion' => $sapPayload['DocDate'] ?? $sapResponse['DocDate'] ?? null,
            'fechaEntrega' => $sapPayload['DocDueDate'] ?? $sapResponse['DocDueDate'] ?? null,
            'fechaDocumento' => $sapPayload['TaxDate'] ?? $sapResponse['TaxDate'] ?? null,
            'comentarios' => $sapPayload['Comments'] ?? $sapResponse['Comments'] ?? '',
            'subtotal' => $subtotal ?? 0,
            'impuesto' => $impuesto ?? 0,
            'totalGeneral' => $totalGeneral ?? ($sapResponse['DocTotal'] ?? 0),
            'items' => []
        ];
        
        // Mapear DocumentLines a items para BD
        if (isset($sapPayload['DocumentLines']) && is_array($sapPayload['DocumentLines'])) {
            foreach ($sapPayload['DocumentLines'] as $line) {
                // Priorizar ItemDescription, pero mantener compatibilidad con LineDescription
                $descripcion = $line['ItemDescription'] ?? $line['LineDescription'] ?? '';
                $orderData['items'][] = [
                    'descripcion' => $descripcion,
                    'cuentaMayor' => $line['AccountCode'] ?? '',
                    'cantidad' => $line['Quantity'] ?? 1,
                    'precioUnitario' => $line['UnitPrice'] ?? 0,
                    'codigoImpuesto' => $line['TaxCode'] ?? 'IVA',
                    'centroCosto' => $line['CostingCode'] ?? '',
                    'campoUsuarioTipoA' => $line['U_TipoA'] ?? 'S',
                    'total' => ($line['UnitPrice'] ?? 0) * ($line['Quantity'] ?? 1)
                ];
            }
        }
        
        // Agregar serie y tipo_documento
        $orderData['serie'] = $sapPayload['Series'] ?? 129;
        $orderData['tipoDocumento'] = $sapPayload['DocType'] ?? 'dDocument_Service';
        
        // Guardar en BD
        try {
            $dbResult = $orderService->createOrder($userId, $orderData);
            error_log("Orden guardada en BD: " . json_encode($dbResult));
        } catch (Exception $dbError) {
            // Log el error pero no fallar la respuesta, ya que SAP sí creó la orden
            error_log("Error al guardar orden en BD (pero SAP sí la creó): " . $dbError->getMessage());
        }
    }
    
    // 4. Cerrar sesión en SAP (buena práctica)
    $sapService->logout();
    
    // 5. Responder al frontend con éxito
    http_response_code(201); // 201 Created
    echo json_encode([
        "mensaje" => "Orden creada exitosamente en SAP.",
        "sap_response" => $sapResponse,
        "doc_num" => $sapResponse['DocNum'] ?? null,
        "doc_entry" => $sapResponse['DocEntry'] ?? null
    ]);
    
} catch (Exception $e) {
    error_log("Excepción en crear_orden.php: " . $e->getMessage());
    error_log("Stack trace: " . $e->getTraceAsString());
    
    http_response_code(500); // Error del servidor
    echo json_encode([
        "mensaje" => "Error al procesar la solicitud.",
        "error" => $e->getMessage()
    ]);
}

?>

