<?php

// ordenes_compra_back/api/actualizar_rol.php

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
    error_log("Datos recibidos: userId=" . ($data->userId ?? 'null') . ", newRole=" . ($data->newRole ?? 'null'));

    if (!empty($data->userId) && !empty($data->newRole)) {
        $userService = new UserService();
        
        $result = $userService->updateUserRole($data->userId, $data->newRole);
        
        if ($result) {
            http_response_code(200);
            echo json_encode([
                "mensaje" => "Rol de usuario actualizado correctamente.",
                "success" => true
            ]);
        } else {
            http_response_code(400); // Cambiado a 400 porque puede ser que el ID no exista o el rol no sea válido
            echo json_encode([
                "mensaje" => "No se pudo actualizar el rol del usuario. Verifica que el usuario exista y que el rol sea válido (Usuario, Jefe, Compras, Finanzas, Admin).",
                "success" => false
            ]);
        }
    } else {
        http_response_code(400); // Petición incorrecta
        echo json_encode([
            "mensaje" => "Datos incompletos. Se requiere userId y newRole.",
            "success" => false
        ]);
    }
} catch (Exception $e) {
    error_log("Excepción en actualizar_rol.php: " . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        "mensaje" => "Error del servidor: " . $e->getMessage(),
        "success" => false
    ]);
}

?>

