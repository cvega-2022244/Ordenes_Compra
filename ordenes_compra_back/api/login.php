<?php

// ordenes_compra_back/api/login.php

// Manejar peticiones preflight (OPTIONS)
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    header("Access-Control-Allow-Origin: *");
    header("Access-Control-Allow-Methods: POST, OPTIONS");
    header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");
    header("Access-Control-Max-Age: 3600");
    http_response_code(200);
    exit();
}

// Headers CORS para peticiones normales
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

require_once __DIR__ . '/../services/AuthService.php';

$data = json_decode(file_get_contents("php://input"));

if (!empty($data->identifier) && !empty($data->password)) {

    $authService = new AuthService();

    $user = $authService->login($data->identifier, $data->password);

    if ($user) {

        http_response_code(200);

        echo json_encode([

            "mensaje" => "Login exitoso.",

            "usuario" => $user

        ]);

    } else {

        http_response_code(401);

        echo json_encode(["mensaje" => "Credenciales incorrectas."]);

    }

} else {

    http_response_code(400);

    echo json_encode(["mensaje" => "Datos incompletos."]);

}

?>

