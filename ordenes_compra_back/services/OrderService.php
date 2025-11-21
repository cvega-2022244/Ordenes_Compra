<?php

// ordenes_compra_back/services/OrderService.php

require_once __DIR__ . '/../core/Database.php';

class OrderService {

    private $db;

    public function __construct() {
        $this->db = Database::getInstance()->getConnection();
    }

    public function createOrder($userId, $orderData) {
        try {
            $this->db->beginTransaction();

            // Verificar si existe la columna nombre antes de insertar
            $columnsStmt = $this->db->query("SHOW COLUMNS FROM ordenes_encabezado");
            $columns = $columnsStmt->fetchAll(PDO::FETCH_COLUMN);
            $hasNombre = in_array('nombre', $columns);
            
            // Construir la consulta INSERT dinámicamente
            $insertFields = ['id_usuario_creador', 'serie', 'fecha_contabilizacion', 'fecha_vencimiento', 'fecha_documento', 'comentarios', 'codigo_proveedor', 'tipo_documento', 'subtotal', 'impuesto', 'total', 'estado', 'fecha_creacion'];
            $insertValues = [':id_usuario_creador', ':serie', ':fecha_contabilizacion', ':fecha_vencimiento', ':fecha_documento', ':comentarios', ':codigo_proveedor', ':tipo_documento', ':subtotal', ':impuesto', ':total', "'Pendiente'", 'NOW()'];
            
            if ($hasNombre) {
                $insertFields[] = 'nombre';
                $insertValues[] = ':nombre';
            }
            
            $stmt = $this->db->prepare("
                INSERT INTO ordenes_encabezado 
                (" . implode(', ', $insertFields) . ") 
                VALUES 
                (" . implode(', ', $insertValues) . ")
            ");

            $params = [
                'id_usuario_creador' => $userId,
                'serie' => $orderData['serie'] ?? 129,
                'fecha_contabilizacion' => $orderData['fechaContabilizacion'] ? date('Y-m-d', strtotime($orderData['fechaContabilizacion'])) : null,
                'fecha_vencimiento' => $orderData['fechaEntrega'] ? date('Y-m-d', strtotime($orderData['fechaEntrega'])) : null,
                'fecha_documento' => $orderData['fechaDocumento'] ? date('Y-m-d', strtotime($orderData['fechaDocumento'])) : null,
                'comentarios' => $orderData['comentarios'] ?? '',
                'codigo_proveedor' => $orderData['refAcreedor'] ?? '',
                'tipo_documento' => $orderData['tipoDocumento'] ?? 'dDocument_Service',
                'subtotal' => $orderData['subtotal'] ?? 0,
                'impuesto' => $orderData['impuesto'] ?? 0,
                'total' => $orderData['totalGeneral'] ?? 0
            ];
            
            if ($hasNombre) {
                $params['nombre'] = $orderData['nombre'] ?? $orderData['proveedor'] ?? '';
            }
            
            $stmt->execute($params);

            $ordenId = $this->db->lastInsertId();

            // Insertar items de la orden usando los nombres correctos de columnas del esquema
            if (!empty($orderData['items'])) {
                $stmt = $this->db->prepare("
                    INSERT INTO ordenes_items 
                    (id_orden_encabezado, descripcion_linea, codigo_cuenta, cantidad, precio_unitario, codigo_impuesto, centro_costo, campo_usuario_tipo_a) 
                    VALUES 
                    (:id_orden_encabezado, :descripcion_linea, :codigo_cuenta, :cantidad, :precio_unitario, :codigo_impuesto, :centro_costo, :campo_usuario_tipo_a)
                ");

                foreach ($orderData['items'] as $item) {
                    $stmt->execute([
                        'id_orden_encabezado' => $ordenId,
                        'descripcion_linea' => $item['descripcion'] ?? '',
                        'codigo_cuenta' => $item['cuentaMayor'] ?? '',
                        'cantidad' => $item['cantidad'] ?? 1,
                        'precio_unitario' => $item['precioUnitario'] ?? ($item['total'] ?? 0),
                        'codigo_impuesto' => $item['codigoImpuesto'] ?? 'IVA',
                        'centro_costo' => $item['centroCosto'] ?? '',
                        'campo_usuario_tipo_a' => $item['campoUsuarioTipoA'] ?? 'S'
                    ]);
                }
            }

            $this->db->commit();

            // Obtener la orden completa creada
            return $this->getOrderById($ordenId);

        } catch (PDOException $e) {
            $this->db->rollBack();
            return ['error' => 'Error al crear la orden: ' . $e->getMessage()];
        }
    }

    public function getOrdersByUser($userId) {
        try {
            // Obtener todas las columnas de la tabla
            $columnsStmt = $this->db->query("SHOW COLUMNS FROM ordenes_encabezado");
            $columns = $columnsStmt->fetchAll(PDO::FETCH_COLUMN);
            $columnMap = array_flip($columns);
            
            // Construir SELECT dinámicamente solo con columnas que existen
            $selectFields = ['o.id', "CONCAT('OC-', LPAD(o.id, 3, '0')) as orden_id"];
            
            // Agregar campos solo si existen
            if (isset($columnMap['nombre'])) {
                $selectFields[] = 'o.nombre as proveedor';
                $selectFields[] = 'o.nombre';
            } elseif (isset($columnMap['codigo_proveedor'])) {
                // Si no hay columna nombre, usar el código del proveedor como fallback
                $selectFields[] = "COALESCE(o.nombre, o.codigo_proveedor, 'N/A') as proveedor";
                $selectFields[] = "COALESCE(o.nombre, o.codigo_proveedor, 'N/A') as nombre";
            } else {
                $selectFields[] = "'N/A' as proveedor";
                $selectFields[] = "'N/A' as nombre";
            }
            
            $selectFields[] = 'o.fecha_creacion as fecha';
            
            // Buscar columna total o total_general
            if (isset($columnMap['total'])) {
                $selectFields[] = 'o.total';
            } elseif (isset($columnMap['total_general'])) {
                $selectFields[] = 'o.total_general as total';
            } else {
                $selectFields[] = '0 as total';
            }
            
            if (isset($columnMap['estado'])) {
                $selectFields[] = 'o.estado';
            } else {
                $selectFields[] = "'Pendiente' as estado";
            }
            
            if (isset($columnMap['ref_acreedor'])) {
                $selectFields[] = 'o.ref_acreedor';
            } else {
                $selectFields[] = "'' as ref_acreedor";
            }
            
            if (isset($columnMap['fecha_contabilizacion'])) {
                $selectFields[] = 'o.fecha_contabilizacion';
            }
            
            if (isset($columnMap['fecha_entrega'])) {
                $selectFields[] = 'o.fecha_entrega';
            }
            
            if (isset($columnMap['fecha_documento'])) {
                $selectFields[] = 'o.fecha_documento';
            }
            
            if (isset($columnMap['comentarios'])) {
                $selectFields[] = 'o.comentarios';
            } else {
                $selectFields[] = "'' as comentarios";
            }
            
            if (isset($columnMap['subtotal'])) {
                $selectFields[] = 'o.subtotal';
            } else {
                $selectFields[] = '0 as subtotal';
            }
            
            if (isset($columnMap['impuesto'])) {
                $selectFields[] = 'o.impuesto';
            } else {
                $selectFields[] = '0 as impuesto';
            }
            
            // Verificar si existe la columna id_usuario_creador o usuario_id
            $checkUserId = $this->db->query("SHOW COLUMNS FROM ordenes_encabezado LIKE 'id_usuario_creador'");
            $hasIdUsuarioCreador = $checkUserId->rowCount() > 0;
            
            if (!$hasIdUsuarioCreador) {
                // Intentar con usuario_id como fallback
                $checkUserId = $this->db->query("SHOW COLUMNS FROM ordenes_encabezado LIKE 'usuario_id'");
                $hasUsuarioId = $checkUserId->rowCount() > 0;
            } else {
                $hasUsuarioId = false;
            }
            
            $sql = "SELECT " . implode(', ', $selectFields) . "
                    FROM ordenes_encabezado o";
            
            // Solo agregar WHERE si existe alguna columna de usuario
            if ($hasIdUsuarioCreador) {
                $sql .= " WHERE o.id_usuario_creador = :usuario_id";
            } elseif ($hasUsuarioId) {
                $sql .= " WHERE o.usuario_id = :usuario_id";
            }
            
            $sql .= " ORDER BY o.fecha_creacion DESC";
            
            $stmt = $this->db->prepare($sql);

            if ($hasIdUsuarioCreador || $hasUsuarioId) {
                $stmt->execute(['usuario_id' => $userId]);
            } else {
                $stmt->execute();
            }
            $orders = $stmt->fetchAll(PDO::FETCH_ASSOC);

            // Obtener items para cada orden
            // Verificar nombres de columnas en ordenes_items una sola vez
            $itemsColumnsStmt = $this->db->query("SHOW COLUMNS FROM ordenes_items");
            $itemsColumns = $itemsColumnsStmt->fetchAll(PDO::FETCH_COLUMN);
            $itemsColumnMap = array_flip($itemsColumns);
            
            $itemsSelect = [];
            if (isset($itemsColumnMap['descripcion_linea'])) {
                $itemsSelect[] = 'descripcion_linea as descripcion';
            } elseif (isset($itemsColumnMap['descripcion'])) {
                $itemsSelect[] = 'descripcion';
            }
            
            if (isset($itemsColumnMap['codigo_cuenta'])) {
                $itemsSelect[] = 'codigo_cuenta as cuentaMayor';
            } elseif (isset($itemsColumnMap['cuenta_mayor'])) {
                $itemsSelect[] = 'cuenta_mayor as cuentaMayor';
            }
            
            // Calcular el total del item (cantidad * precio_unitario)
            if (isset($itemsColumnMap['cantidad']) && isset($itemsColumnMap['precio_unitario'])) {
                $itemsSelect[] = '(cantidad * precio_unitario) as total';
            } elseif (isset($itemsColumnMap['total'])) {
                $itemsSelect[] = 'total';
            }
            
            // Usar id_orden_encabezado o orden_id
            $itemsWhere = isset($itemsColumnMap['id_orden_encabezado']) 
                ? 'id_orden_encabezado' 
                : 'orden_id';
            
            foreach ($orders as &$order) {
                if (!empty($itemsSelect)) {
                    $stmt = $this->db->prepare("
                        SELECT " . implode(', ', $itemsSelect) . "
                        FROM ordenes_items
                        WHERE {$itemsWhere} = :orden_id
                    ");
                    $stmt->execute(['orden_id' => $order['id']]);
                    $order['items'] = $stmt->fetchAll(PDO::FETCH_ASSOC);
                } else {
                    $order['items'] = [];
                }
            }

            return $orders;

        } catch (PDOException $e) {
            return ['error' => 'Error al obtener las órdenes: ' . $e->getMessage()];
        }
    }

    public function getOrderById($ordenId) {
        try {
            // Obtener todas las columnas de la tabla
            $columnsStmt = $this->db->query("SHOW COLUMNS FROM ordenes_encabezado");
            $columns = $columnsStmt->fetchAll(PDO::FETCH_COLUMN);
            $columnMap = array_flip($columns);
            
            // Construir SELECT dinámicamente solo con columnas que existen
            $selectFields = ['o.id', "CONCAT('OC-', LPAD(o.id, 3, '0')) as orden_id"];
            
            // Agregar campos solo si existen
            if (isset($columnMap['nombre'])) {
                $selectFields[] = 'o.nombre as proveedor';
                $selectFields[] = 'o.nombre';
            } elseif (isset($columnMap['codigo_proveedor'])) {
                // Si no hay columna nombre, usar el código del proveedor como fallback
                $selectFields[] = "COALESCE(o.nombre, o.codigo_proveedor, 'N/A') as proveedor";
                $selectFields[] = "COALESCE(o.nombre, o.codigo_proveedor, 'N/A') as nombre";
            } else {
                $selectFields[] = "'N/A' as proveedor";
                $selectFields[] = "'N/A' as nombre";
            }
            
            $selectFields[] = 'o.fecha_creacion as fecha';
            
            // Verificar total o total_general
            if (isset($columnMap['total'])) {
                $selectFields[] = 'o.total';
            } elseif (isset($columnMap['total_general'])) {
                $selectFields[] = 'o.total_general as total';
            } else {
                $selectFields[] = '0 as total';
            }
            
            if (isset($columnMap['estado'])) {
                $selectFields[] = 'o.estado';
            } else {
                $selectFields[] = "'Pendiente' as estado";
            }
            
            // Verificar codigo_proveedor o ref_acreedor
            if (isset($columnMap['codigo_proveedor'])) {
                $selectFields[] = 'o.codigo_proveedor as ref_acreedor';
            } elseif (isset($columnMap['ref_acreedor'])) {
                $selectFields[] = 'o.ref_acreedor';
            } else {
                $selectFields[] = "'' as ref_acreedor";
            }
            
            if (isset($columnMap['fecha_contabilizacion'])) {
                $selectFields[] = 'o.fecha_contabilizacion';
            }
            
            // Verificar fecha_vencimiento o fecha_entrega
            if (isset($columnMap['fecha_vencimiento'])) {
                $selectFields[] = 'o.fecha_vencimiento as fecha_entrega';
            } elseif (isset($columnMap['fecha_entrega'])) {
                $selectFields[] = 'o.fecha_entrega';
            }
            
            if (isset($columnMap['fecha_documento'])) {
                $selectFields[] = 'o.fecha_documento';
            }
            
            if (isset($columnMap['comentarios'])) {
                $selectFields[] = 'o.comentarios';
            } else {
                $selectFields[] = "'' as comentarios";
            }
            
            if (isset($columnMap['subtotal'])) {
                $selectFields[] = 'o.subtotal';
            } else {
                $selectFields[] = '0 as subtotal';
            }
            
            if (isset($columnMap['impuesto'])) {
                $selectFields[] = 'o.impuesto';
            } else {
                $selectFields[] = '0 as impuesto';
            }
            
            $sql = "SELECT " . implode(', ', $selectFields) . "
                    FROM ordenes_encabezado o
                    WHERE o.id = :orden_id";
            
            $stmt = $this->db->prepare($sql);

            $stmt->execute(['orden_id' => $ordenId]);
            $order = $stmt->fetch(PDO::FETCH_ASSOC);

            if ($order) {
                // Verificar nombres de columnas en ordenes_items
                $itemsColumnsStmt = $this->db->query("SHOW COLUMNS FROM ordenes_items");
                $itemsColumns = $itemsColumnsStmt->fetchAll(PDO::FETCH_COLUMN);
                $itemsColumnMap = array_flip($itemsColumns);
                
                $itemsSelect = [];
                if (isset($itemsColumnMap['descripcion_linea'])) {
                    $itemsSelect[] = 'descripcion_linea as descripcion';
                } elseif (isset($itemsColumnMap['descripcion'])) {
                    $itemsSelect[] = 'descripcion';
                }
                
                if (isset($itemsColumnMap['codigo_cuenta'])) {
                    $itemsSelect[] = 'codigo_cuenta as cuentaMayor';
                } elseif (isset($itemsColumnMap['cuenta_mayor'])) {
                    $itemsSelect[] = 'cuenta_mayor as cuentaMayor';
                }
                
                // Calcular el total del item (cantidad * precio_unitario)
                if (isset($itemsColumnMap['cantidad']) && isset($itemsColumnMap['precio_unitario'])) {
                    $itemsSelect[] = '(cantidad * precio_unitario) as total';
                } elseif (isset($itemsColumnMap['total'])) {
                    $itemsSelect[] = 'total';
                }
                
                // Usar id_orden_encabezado o orden_id
                $itemsWhere = isset($itemsColumnMap['id_orden_encabezado']) 
                    ? 'id_orden_encabezado' 
                    : 'orden_id';
                
                if (!empty($itemsSelect)) {
                    $stmt = $this->db->prepare("
                        SELECT " . implode(', ', $itemsSelect) . "
                        FROM ordenes_items
                        WHERE {$itemsWhere} = :orden_id
                    ");
                    $stmt->execute(['orden_id' => $ordenId]);
                    $order['items'] = $stmt->fetchAll(PDO::FETCH_ASSOC);
                } else {
                    $order['items'] = [];
                }
            }

            return $order;

        } catch (PDOException $e) {
            return ['error' => 'Error al obtener la orden: ' . $e->getMessage()];
        }
    }

    public function deleteOrder($ordenId, $userId) {
        try {
            // Verificar que la orden pertenece al usuario
            // Verificar qué columna de usuario existe
            $checkUserId = $this->db->query("SHOW COLUMNS FROM ordenes_encabezado LIKE 'id_usuario_creador'");
            $hasIdUsuarioCreador = $checkUserId->rowCount() > 0;
            
            if ($hasIdUsuarioCreador) {
                $stmt = $this->db->prepare("SELECT id FROM ordenes_encabezado WHERE id = :orden_id AND id_usuario_creador = :usuario_id");
            } else {
                $stmt = $this->db->prepare("SELECT id FROM ordenes_encabezado WHERE id = :orden_id AND usuario_id = :usuario_id");
            }
            $stmt->execute(['orden_id' => $ordenId, 'usuario_id' => $userId]);
            
            if (!$stmt->fetch()) {
                return ['error' => 'Orden no encontrada o no tienes permisos para eliminarla.'];
            }

            $this->db->beginTransaction();

            // Verificar nombre de columna en ordenes_items
            $itemsColumnsStmt = $this->db->query("SHOW COLUMNS FROM ordenes_items");
            $itemsColumns = $itemsColumnsStmt->fetchAll(PDO::FETCH_COLUMN);
            $itemsColumnMap = array_flip($itemsColumns);
            $itemsWhere = isset($itemsColumnMap['id_orden_encabezado']) 
                ? 'id_orden_encabezado' 
                : 'orden_id';
            
            // Eliminar items
            $stmt = $this->db->prepare("DELETE FROM ordenes_items WHERE {$itemsWhere} = :orden_id");
            $stmt->execute(['orden_id' => $ordenId]);

            // Eliminar encabezado
            $stmt = $this->db->prepare("DELETE FROM ordenes_encabezado WHERE id = :orden_id");
            $stmt->execute(['orden_id' => $ordenId]);

            $this->db->commit();

            return ['success' => true];

        } catch (PDOException $e) {
            $this->db->rollBack();
            return ['error' => 'Error al eliminar la orden: ' . $e->getMessage()];
        }
    }

    public function getDashboardStats($userId) {
        try {
            // Verificar qué columna de usuario y total existe
            $checkUserId = $this->db->query("SHOW COLUMNS FROM ordenes_encabezado LIKE 'id_usuario_creador'");
            $hasIdUsuarioCreador = $checkUserId->rowCount() > 0;
            
            $checkTotal = $this->db->query("SHOW COLUMNS FROM ordenes_encabezado LIKE 'total'");
            $hasTotal = $checkTotal->rowCount() > 0;
            
            $userColumn = $hasIdUsuarioCreador ? 'id_usuario_creador' : 'usuario_id';
            $totalColumn = $hasTotal ? 'total' : 'total_general';
            
            $stmt = $this->db->prepare("
                SELECT 
                    COUNT(*) as total,
                    SUM(CASE WHEN estado = 'Pendiente' THEN 1 ELSE 0 END) as pendientes,
                    SUM(CASE WHEN estado = 'Aprobado' THEN 1 ELSE 0 END) as aprobadas,
                    SUM(CASE WHEN estado = 'Rechazado' THEN 1 ELSE 0 END) as rechazadas,
                    SUM({$totalColumn}) as gasto_total
                FROM ordenes_encabezado
                WHERE {$userColumn} = :usuario_id
            ");

            $stmt->execute(['usuario_id' => $userId]);
            return $stmt->fetch(PDO::FETCH_ASSOC);

        } catch (PDOException $e) {
            return ['error' => 'Error al obtener estadísticas: ' . $e->getMessage()];
        }
    }

}

?>

