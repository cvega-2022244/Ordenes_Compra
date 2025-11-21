<?php

// ordenes_compra_back/core/Database.php

require_once __DIR__ . '/../config/database.php';

class Database {

    private static $instance = null;

    private $conn;

    private function __construct() {

        $dsn = 'mysql:host=' . DB_HOST . ';port=' . DB_PORT . ';dbname=' . DB_NAME;

        try {

            $this->conn = new PDO($dsn, DB_USER, DB_PASS);

            $this->conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
            // Asegurar que el autocommit esté activado
            $this->conn->setAttribute(PDO::ATTR_AUTOCOMMIT, true);
            // Configurar para que rowCount() funcione correctamente
            $this->conn->setAttribute(PDO::MYSQL_ATTR_USE_BUFFERED_QUERY, true);

        } catch (PDOException $e) {

            // Lanzar excepción en lugar de die() para que pueda ser manejada por los servicios
            throw new Exception('Error de conexión a la base de datos: ' . $e->getMessage());

        }

    }

    public static function getInstance() {

        if (!self::$instance) {

            self::$instance = new Database();

        }

        return self::$instance;

    }

    public function getConnection() {

        return $this->conn;

    }

}

?>

