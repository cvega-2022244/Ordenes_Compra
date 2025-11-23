<?php

// ordenes_compra_back/api/register.php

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

require_once __DIR__ . '/../core/Validator.php';
require_once __DIR__ . '/../services/AuthService.php';

$data = json_decode(file_get_contents("php://input"));
$errors = [];

// 1. Recoger y Sanitizar Datos
$nombre_completo = htmlspecialchars(strip_tags($data->nombre_completo ?? ''));
$nombre_usuario = htmlspecialchars(strip_tags($data->nombre_de_usuario ?? ''));
$email = htmlspecialchars(strip_tags($data->email ?? ''));
$departamento = htmlspecialchars(strip_tags($data->departamento ?? ''));
$password = $data->password ?? '';
$confirm_password = $data->confirm_password ?? '';

// 2. Realizar Validaciones
if (!Validator::string($nombre_completo, 3)) {
    $errors['nombre_completo'] = 'El nombre es muy corto.';
}
if (!Validator::string($nombre_usuario, 4)) {
    $errors['nombre_de_usuario'] = 'El usuario debe tener al menos 4 caracteres.';
}
if (!Validator::email($email)) {
    $errors['email'] = 'El correo no es válido.';
}
if (!Validator::string($departamento)) {
    $errors['departamento'] = 'El departamento es obligatorio.';
}
if (!Validator::string($password, 8)) {
    $errors['password'] = 'La contraseña debe tener al menos 8 caracteres.';
}
if (!Validator::matches($password, $confirm_password)) {
    $errors['confirm_password'] = 'Las contraseñas no coinciden.';
}

// 3. Responder con Errores o Continuar
if (!empty($errors)) {
    // Código 422: Unprocessable Entity (Entidad no procesable) - estándar para errores de validación
    http_response_code(422);
    echo json_encode(["mensaje" => "Hay errores en los datos enviados.", "errores" => $errors]);
    exit();
}

// 4. Si todo está bien, procede a llamar al servicio para crear el usuario
try {
    $authService = new AuthService();
    
    $result = $authService->register(
        $nombre_completo,
        $nombre_usuario,
        $email,
        $password,
        $departamento
    );

    if (isset($result['error'])) {
        http_response_code(400);
        echo json_encode(["mensaje" => $result['error']]);
    } else {
        http_response_code(201); // 201 Created
        echo json_encode([
            "mensaje" => "Usuario registrado exitosamente.",
            "usuario" => $result
        ]);
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(["mensaje" => "Error del servidor: " . $e->getMessage()]);
}

?>
