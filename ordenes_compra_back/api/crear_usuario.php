<?php

// ordenes_compra_back/api/crear_usuario.php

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
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

require_once __DIR__ . '/../core/Validator.php';
require_once __DIR__ . '/../services/UserService.php';

$data = json_decode(file_get_contents("php://input"), true);

// Validación básica
if (empty($data['nombre_usuario']) || empty($data['contrasena'])) {
    http_response_code(422);
    echo json_encode(["mensaje" => "Nombre de usuario y contraseña son obligatorios."]);
    exit();
}

// Validaciones adicionales
$errors = [];
$nombre_completo = htmlspecialchars(strip_tags($data['nombre_completo'] ?? ''));
$nombre_usuario = htmlspecialchars(strip_tags($data['nombre_usuario'] ?? ''));
$email = htmlspecialchars(strip_tags($data['email'] ?? ''));
$departamento = htmlspecialchars(strip_tags($data['departamento'] ?? ''));
$contrasena = $data['contrasena'] ?? '';
$rol = htmlspecialchars(strip_tags($data['rol'] ?? 'Usuario'));

if (!Validator::string($nombre_completo, 3)) {
    $errors['nombre_completo'] = 'El nombre es muy corto.';
}
if (!Validator::string($nombre_usuario, 4)) {
    $errors['nombre_usuario'] = 'El usuario debe tener al menos 4 caracteres.';
}
if (!Validator::email($email)) {
    $errors['email'] = 'El correo no es válido.';
}
if (!Validator::string($departamento)) {
    $errors['departamento'] = 'El departamento es obligatorio.';
}
if (!Validator::string($contrasena, 8)) {
    $errors['contrasena'] = 'La contraseña debe tener al menos 8 caracteres.';
}

// Validar rol
$allowedRoles = ['Usuario', 'Jefe', 'Compras', 'Finanzas', 'Admin'];
if (!in_array($rol, $allowedRoles)) {
    $rol = 'Usuario'; // Valor por defecto
}

if (!empty($errors)) {
    http_response_code(422);
    echo json_encode(["mensaje" => "Hay errores en los datos enviados.", "errores" => $errors]);
    exit();
}

try {
    $userService = new UserService();
    
    $userData = [
        'nombre_completo' => $nombre_completo,
        'nombre_usuario' => $nombre_usuario,
        'email' => $email,
        'departamento' => $departamento,
        'contrasena' => $contrasena,
        'rol' => $rol
    ];
    
    $newUserId = $userService->createUser($userData);
    
    if ($newUserId) {
        http_response_code(201); // Created
        echo json_encode(["mensaje" => "Usuario creado con éxito.", "id" => $newUserId]);
    } else {
        throw new Exception("No se pudo crear el usuario.");
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(["mensaje" => "Error al crear el usuario.", "error" => $e->getMessage()]);
}

?>

