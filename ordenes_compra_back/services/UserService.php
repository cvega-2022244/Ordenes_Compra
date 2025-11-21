<?php

// ordenes_compra_back/services/UserService.php

require_once __DIR__ . '/../core/Database.php';

class UserService {

    private $db;

    public function __construct() {
        try {
            $this->db = Database::getInstance()->getConnection();
        } catch (Exception $e) {
            throw new Exception('Error al conectar con la base de datos: ' . $e->getMessage());
        }
    }

    // Obtiene todos los usuarios excepto la contraseña
    public function getAllUsers() {
        $stmt = $this->db->prepare("SELECT u.id, u.nombre_completo, u.nombre_usuario, u.email, u.departamento, u.rol, u.supervisor_id, s.nombre_completo as supervisor_nombre FROM usuarios u LEFT JOIN usuarios s ON u.supervisor_id = s.id");
        $stmt->execute();
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    // Actualiza el rol de un usuario específico
    public function updateUserRole($userId, $newRole) {
        // Validación para asegurar que el rol sea uno de los permitidos
        $allowedRoles = ['Usuario', 'Jefe', 'Compras', 'Finanzas', 'Admin'];
        if (!in_array($newRole, $allowedRoles)) {
            error_log("Rol no válido: " . $newRole);
            return false; // Rol no válido
        }

        try {
            // Asegurar que el userId sea un entero
            $userId = (int)$userId;
            
            // Primero, verificar que el usuario existe y obtener su rol actual
            $checkStmt = $this->db->prepare("SELECT id, rol FROM usuarios WHERE id = :id");
            $checkStmt->bindParam(':id', $userId, PDO::PARAM_INT);
            $checkStmt->execute();
            $userBefore = $checkStmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$userBefore) {
                error_log("Usuario no encontrado con ID: " . $userId);
                return false;
            }
            
            error_log("Antes de actualizar - Usuario ID: $userId, Rol actual: " . $userBefore['rol'] . ", Rol nuevo: $newRole");
            
            // Realizar la actualización
            $stmt = $this->db->prepare("UPDATE usuarios SET rol = :rol WHERE id = :id");
            $stmt->bindParam(':rol', $newRole);
            $stmt->bindParam(':id', $userId, PDO::PARAM_INT);
            
            $result = $stmt->execute();
            $rowsAffected = $stmt->rowCount();
            
            error_log("Resultado execute: " . ($result ? 'true' : 'false') . ", Filas afectadas: $rowsAffected");
            
            // Verificar el resultado después de la actualización
            $verifyStmt = $this->db->prepare("SELECT rol FROM usuarios WHERE id = :id");
            $verifyStmt->bindParam(':id', $userId, PDO::PARAM_INT);
            $verifyStmt->execute();
            $userAfter = $verifyStmt->fetch(PDO::FETCH_ASSOC);
            
            error_log("Después de actualizar - Usuario ID: $userId, Rol en BD: " . ($userAfter['rol'] ?? 'null'));
            
            // Verificar si realmente se actualizó
            if ($result && $rowsAffected > 0 && $userAfter && $userAfter['rol'] === $newRole) {
                error_log("Actualización exitosa confirmada");
                return true;
            } else {
                error_log("Actualización falló - Result: $result, Rows: $rowsAffected, Rol esperado: $newRole, Rol actual: " . ($userAfter['rol'] ?? 'null'));
                return false;
            }
        } catch (PDOException $e) {
            error_log("Error al actualizar rol: " . $e->getMessage());
            error_log("Stack trace: " . $e->getTraceAsString());
            return false;
        }
    }

    /**
     * Crea un nuevo usuario en la base de datos.
     * @param array $data Los datos del nuevo usuario.
     * @return mixed El ID del nuevo usuario o false si falla.
     */
    public function createUser($data) {
        $sql = "INSERT INTO usuarios (nombre_completo, nombre_usuario, email, departamento, contrasena, rol) VALUES (?, ?, ?, ?, ?, ?)";
        
        // ¡CRÍTICO! Hashear siempre la contraseña.
        $hashedPassword = password_hash($data['contrasena'], PASSWORD_DEFAULT);
        $stmt = $this->db->prepare($sql);
        $success = $stmt->execute([
            $data['nombre_completo'],
            $data['nombre_usuario'],
            $data['email'],
            $data['departamento'],
            $hashedPassword,
            $data['rol']
        ]);
        return $success ? $this->db->lastInsertId() : false;
    }

    /**
     * Actualiza el supervisor de un usuario específico.
     * @param int $userId El ID del usuario.
     * @param int|null $supervisorId El ID del supervisor (null para eliminar la asignación).
     * @return bool True si fue exitoso, false si no.
     */
    public function updateUserSupervisor($userId, $supervisorId) {
        try {
            $userId = (int)$userId;
            
            // Validar que el usuario existe
            $checkStmt = $this->db->prepare("SELECT id FROM usuarios WHERE id = :id");
            $checkStmt->bindParam(':id', $userId, PDO::PARAM_INT);
            $checkStmt->execute();
            if (!$checkStmt->fetch()) {
                error_log("Usuario no encontrado con ID: " . $userId);
                return false;
            }
            
            // Si se asigna un supervisor, validar que existe y no es el mismo usuario
            if ($supervisorId !== null) {
                $supervisorId = (int)$supervisorId;
                if ($supervisorId === $userId) {
                    error_log("Un usuario no puede ser su propio supervisor");
                    return false;
                }
                
                $checkSupervisor = $this->db->prepare("SELECT id FROM usuarios WHERE id = :id");
                $checkSupervisor->bindParam(':id', $supervisorId, PDO::PARAM_INT);
                $checkSupervisor->execute();
                if (!$checkSupervisor->fetch()) {
                    error_log("Supervisor no encontrado con ID: " . $supervisorId);
                    return false;
                }
            }
            
            // Actualizar el supervisor
            $stmt = $this->db->prepare("UPDATE usuarios SET supervisor_id = :supervisor_id WHERE id = :id");
            $stmt->bindParam(':supervisor_id', $supervisorId, $supervisorId === null ? PDO::PARAM_NULL : PDO::PARAM_INT);
            $stmt->bindParam(':id', $userId, PDO::PARAM_INT);
            
            $result = $stmt->execute();
            return $result && $stmt->rowCount() > 0;
        } catch (PDOException $e) {
            error_log("Error al actualizar supervisor: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Elimina un usuario de la base de datos por su ID.
     * @param int $userId El ID del usuario a eliminar.
     * @return bool True si fue exitoso, false si no.
     */
    public function deleteUser($userId) {
        $sql = "DELETE FROM usuarios WHERE id = ?";
        $stmt = $this->db->prepare($sql);
        return $stmt->execute([$userId]);
    }
}

?>

