<?php

// ordenes_compra_back/api/ordenes.php

// Manejar peticiones preflight (OPTIONS)
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    header("Access-Control-Allow-Origin: *");
    header("Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS");
    header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");
    header("Access-Control-Max-Age: 3600");
    http_response_code(200);
    exit();
}

// Headers CORS
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

require_once __DIR__ . '/../services/OrderService.php';

$orderService = new OrderService();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    // Obtener órdenes del usuario
    $userId = $_GET['usuario_id'] ?? null;
    
    if (!$userId) {
        http_response_code(400);
        echo json_encode(["mensaje" => "Usuario ID requerido."]);
        exit();
    }

    $orders = $orderService->getOrdersByUser($userId);
    
    if (isset($orders['error'])) {
        http_response_code(500);
        echo json_encode(["mensaje" => $orders['error']]);
    } else {
        // Formatear órdenes para el frontend
        $formattedOrders = array_map(function($order) {
            return [
                'id' => $order['orden_id'],
                'provider' => $order['proveedor'],
                'date' => $order['fecha'],
                'total' => $order['total'],
                'status' => $order['estado'],
                'items' => array_map(function($item) {
                    return [
                        'desc' => $item['descripcion'],
                        'cuenta' => $item['cuentaMayor'],
                        'total' => $item['total']
                    ];
                }, $order['items'] ?? [])
            ];
        }, $orders);

        http_response_code(200);
        echo json_encode($formattedOrders);
    }

} elseif ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // Crear nueva orden
    $data = json_decode(file_get_contents("php://input"), true);
    $userId = $data['usuario_id'] ?? null;
    
    if (!$userId) {
        http_response_code(400);
        echo json_encode(["mensaje" => "Usuario ID requerido."]);
        exit();
    }

    $result = $orderService->createOrder($userId, $data);

    if (isset($result['error'])) {
        http_response_code(400);
        echo json_encode(["mensaje" => $result['error']]);
    } else {
        http_response_code(201);
        echo json_encode([
            "mensaje" => "Orden creada exitosamente.",
            "orden" => [
                'id' => $result['orden_id'],
                'provider' => $result['proveedor'],
                'date' => $result['fecha'],
                'total' => $result['total'],
                'status' => $result['estado']
            ]
        ]);
    }

} elseif ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    // Eliminar orden
    $data = json_decode(file_get_contents("php://input"), true);
    $userId = $data['usuario_id'] ?? null;
    
    if (!$userId || !isset($data['orden_id'])) {
        http_response_code(400);
        echo json_encode(["mensaje" => "Usuario ID y Orden ID requeridos."]);
        exit();
    }

    // Extraer el ID numérico del formato OC-001
    $ordenId = preg_replace('/[^0-9]/', '', $data['orden_id']);

    $result = $orderService->deleteOrder($ordenId, $userId);

    if (isset($result['error'])) {
        http_response_code(400);
        echo json_encode(["mensaje" => $result['error']]);
    } else {
        http_response_code(200);
        echo json_encode(["mensaje" => "Orden eliminada exitosamente."]);
    }
}

?>

