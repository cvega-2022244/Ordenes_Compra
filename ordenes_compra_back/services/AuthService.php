<?php

// ordenes_compra_back/services/AuthService.php

require_once __DIR__ . '/../core/Database.php';

class AuthService {

    private $db;

    public function __construct() {

        try {
            $this->db = Database::getInstance()->getConnection();
        } catch (Exception $e) {
            throw new Exception('Error al conectar con la base de datos: ' . $e->getMessage());
        }

    }

    public function login($identifier, $password) {

        // --- ACTUALIZADO para usar nombres en español ---

        $stmt = $this->db->prepare("SELECT * FROM usuarios WHERE nombre_usuario = :identifier OR email = :identifier");

        $stmt->execute(['identifier' => $identifier]);

        $user = $stmt->fetch(PDO::FETCH_ASSOC);

        // --- ACTUALIZADO para usar el campo 'contrasena' ---

        if ($user && password_verify($password, $user['contrasena'])) {

            unset($user['contrasena']); // No enviar el hash al frontend

            return $user;

        }

        return false;

    }

    public function register($nombreCompleto, $nombreUsuario, $email, $password, $departamento) {

        // Verificar si el nombre de usuario ya existe
        $stmt = $this->db->prepare("SELECT id FROM usuarios WHERE nombre_usuario = :nombre_usuario");
        $stmt->execute(['nombre_usuario' => $nombreUsuario]);
        if ($stmt->fetch()) {
            return ['error' => 'El nombre de usuario ya está en uso.'];
        }

        // Verificar si el email ya existe
        $stmt = $this->db->prepare("SELECT id FROM usuarios WHERE email = :email");
        $stmt->execute(['email' => $email]);
        if ($stmt->fetch()) {
            return ['error' => 'El correo electrónico ya está registrado.'];
        }

        // Hash de la contraseña
        $passwordHash = password_hash($password, PASSWORD_DEFAULT);

        // Insertar nuevo usuario (con rol por defecto "Usuario")
        $stmt = $this->db->prepare("INSERT INTO usuarios (nombre_completo, nombre_usuario, email, contrasena, departamento, rol) VALUES (:nombre_completo, :nombre_usuario, :email, :contrasena, :departamento, 'Usuario')");
        
        try {
            $stmt->execute([
                'nombre_completo' => $nombreCompleto,
                'nombre_usuario' => $nombreUsuario,
                'email' => $email,
                'contrasena' => $passwordHash,
                'departamento' => $departamento
            ]);

            // Obtener el usuario recién creado (sin la contraseña)
            $userId = $this->db->lastInsertId();
            $stmt = $this->db->prepare("SELECT id, nombre_completo, nombre_usuario, email, departamento, rol FROM usuarios WHERE id = :id");
            $stmt->execute(['id' => $userId]);
            $user = $stmt->fetch(PDO::FETCH_ASSOC);

            return $user;

        } catch (PDOException $e) {
            return ['error' => 'Error al registrar el usuario: ' . $e->getMessage()];
        }

    }

}

?>

