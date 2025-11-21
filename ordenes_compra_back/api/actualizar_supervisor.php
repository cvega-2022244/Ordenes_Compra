<?php

// ordenes_compra_back/api/actualizar_supervisor.php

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

try {
    require_once __DIR__ . '/../services/UserService.php';

    $data = json_decode(file_get_contents("php://input"));

    // Debug: Log de los datos recibidos
    error_log("Datos recibidos: userId=" . ($data->userId ?? 'null') . ", supervisorId=" . ($data->supervisorId ?? 'null'));

    if (!empty($data->userId)) {
        $userService = new UserService();
        
        $supervisorId = isset($data->supervisorId) && $data->supervisorId !== '' ? (int)$data->supervisorId : null;
        $result = $userService->updateUserSupervisor($data->userId, $supervisorId);
        
        if ($result) {
            http_response_code(200);
            echo json_encode([
                "mensaje" => "Supervisor actualizado correctamente.",
                "success" => true
            ]);
        } else {
            http_response_code(400);
            echo json_encode([
                "mensaje" => "No se pudo actualizar el supervisor. Verifica que el usuario y supervisor existan.",
                "success" => false
            ]);
        }
    } else {
        http_response_code(400);
        echo json_encode([
            "mensaje" => "Datos incompletos. Se requiere userId.",
            "success" => false
        ]);
    }
} catch (Exception $e) {
    error_log("Excepción en actualizar_supervisor.php: " . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        "mensaje" => "Error del servidor: " . $e->getMessage(),
        "success" => false
    ]);
}

?>

