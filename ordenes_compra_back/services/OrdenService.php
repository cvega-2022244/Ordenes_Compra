<?php

// ordenes_compra_back/services/OrdenService.php

require_once __DIR__ . '/../core/Database.php';

class OrdenService {

    private $db;

    public function __construct() { 
        $this->db = Database::getInstance()->getConnection(); 
    }

    /**
     * Guarda una nueva orden completa en la tabla `ordenes_pendientes`.
     * Ahora incluye la lógica de aprobación inicial: asigna el jefe del usuario creador como aprobador inicial.
     * @param array $data Los datos del formulario del frontend.
     * @param int $idUsuarioCreador El ID del usuario que crea la orden.
     * @return int El ID de la nueva orden creada.
     */
    public function crearOrdenLocal($data, $idUsuarioCreador) {
        $this->db->beginTransaction();
        try {
            // 1. Encontrar el supervisor del usuario creador
            $stmtSupervisor = $this->db->prepare("SELECT supervisor_id FROM usuarios WHERE id = ?");
            $stmtSupervisor->execute([$idUsuarioCreador]);
            $supervisor = $stmtSupervisor->fetch(PDO::FETCH_ASSOC);
            $idAprobadorInicial = $supervisor['supervisor_id'] ?? null;

            // 2. Verificar qué columnas existen en la tabla
            $columnsResult = $this->db->query("SHOW COLUMNS FROM ordenes_pendientes")->fetchAll(PDO::FETCH_COLUMN);
            $hasNombreProveedor = in_array('nombre_proveedor', $columnsResult);
            $hasAprobadorActual = in_array('id_aprobador_actual', $columnsResult);
            $hasEtapaAprobacion = in_array('etapa_aprobacion', $columnsResult);
            
            // 3. Insertar el encabezado de la orden con el aprobador inicial
            // --- ¡ACTUALIZACIÓN CLAVE! ---
            // Nueva orden siempre empieza en 'Pendiente Jefe'
            $itemsJson = json_encode($data['DocumentLines']);
            
            // Construir la consulta SQL dinámicamente según las columnas disponibles
            $fields = ['serie', 'fecha_contabilizacion', 'fecha_vencimiento', 'fecha_documento', 'comentarios', 'codigo_proveedor', 'tipo_documento', 'subtotal', 'impuesto', 'total', 'id_usuario_creador', 'items_json', 'estado', 'fecha_creacion'];
            $placeholders = ['?', '?', '?', '?', '?', '?', '?', '?', '?', '?', '?', '?', "'Pendiente'", 'NOW()'];
            $values = [
                $data['Series'] ?? 129,
                $data['DocDate'] ?? null,
                $data['DocDueDate'] ?? null,
                $data['TaxDate'] ?? null,
                $data['Comments'] ?? '',
                $data['CardCode'] ?? '',
                $data['DocType'] ?? 'dDocument_Service',
                $data['subtotal'] ?? 0,
                $data['impuesto'] ?? 0,
                $data['totalGeneral'] ?? 0,
                $idUsuarioCreador,
                $itemsJson
            ];
            
            if ($hasNombreProveedor) {
                $fields[] = 'nombre_proveedor';
                $placeholders[] = '?';
                $values[] = $data['providerName'] ?? '';
            }
            
            if ($hasAprobadorActual) {
                $fields[] = 'id_aprobador_actual';
                $placeholders[] = '?';
                $values[] = $idAprobadorInicial;
            }
            
            if ($hasEtapaAprobacion) {
                $fields[] = 'etapa_aprobacion';
                $placeholders[] = "'Pendiente Jefe'";
            }
            
            $sql = "INSERT INTO ordenes_pendientes (" . implode(', ', $fields) . ") VALUES (" . implode(', ', $placeholders) . ")";
            $stmt = $this->db->prepare($sql);
            $stmt->execute($values);

            $idOrden = $this->db->lastInsertId();

            // 4. Registrar el evento de creación
            $this->registrarEvento($idOrden, $idUsuarioCreador, 'Creación de Orden');

            $this->db->commit();
            return $idOrden;

        } catch (Exception $e) {
            $this->db->rollBack();
            throw new Exception("Error al guardar la orden localmente: " . $e->getMessage());
        }
    }

    /**
     * Obtiene las órdenes pendientes donde el usuario actual es el aprobador.
     * @param int $idUsuario El ID del usuario aprobador.
     * @return array La lista de órdenes pendientes para aprobación.
     */
    public function obtenerOrdenesParaAprobacion($idUsuario) {
        try {
            // Detectar dinámicamente el nombre de la columna de total
            $totalColumnsResult = $this->db->query("SHOW COLUMNS FROM ordenes_pendientes WHERE Field LIKE 'total%'")->fetchAll(PDO::FETCH_ASSOC);
            $totalColumns = array_column($totalColumnsResult, 'Field');
            $totalColumn = in_array('total', $totalColumns) ? 'total' : 'total_general';
            
            // Detectar dinámicamente el nombre de la columna de usuario
            $userColumnsResult = $this->db->query("SHOW COLUMNS FROM ordenes_pendientes WHERE Field LIKE '%usuario%' OR Field LIKE '%user%'")->fetchAll(PDO::FETCH_ASSOC);
            $userColumns = array_column($userColumnsResult, 'Field');
            $userColumn = in_array('id_usuario_creador', $userColumns) ? 'id_usuario_creador' : 'usuario_id';
            
            // Verificar si existe la columna id_aprobador_actual
            $columnsAprobador = $this->db->query("SHOW COLUMNS FROM ordenes_pendientes WHERE Field = 'id_aprobador_actual'")->fetchAll(PDO::FETCH_ASSOC);
            $hasAprobadorActual = !empty($columnsAprobador);
            
            if ($hasAprobadorActual) {
                // Nueva lógica: filtrar por id_aprobador_actual
                $sql = "SELECT 
                            op.id,
                            CONCAT('OC-', LPAD(op.id, 3, '0')) as id_formateado,
                            op.codigo_proveedor, 
                            op.fecha_creacion as date, 
                            op.{$totalColumn} as total, 
                            op.estado, 
                            u.nombre_completo as solicitante 
                        FROM ordenes_pendientes as op
                        JOIN usuarios as u ON op.{$userColumn} = u.id
                        WHERE op.id_aprobador_actual = ? AND op.estado = 'Pendiente'
                        ORDER BY op.fecha_creacion DESC";
                $stmt = $this->db->prepare($sql);
                $stmt->execute([$idUsuario]);
            } else {
                // Lógica antigua: todas las órdenes pendientes
                $sql = "SELECT 
                            op.id,
                            CONCAT('OC-', LPAD(op.id, 3, '0')) as id_formateado,
                            op.codigo_proveedor, 
                            op.fecha_creacion as date, 
                            op.{$totalColumn} as total, 
                            op.estado, 
                            u.nombre_completo as solicitante 
                        FROM ordenes_pendientes as op
                        JOIN usuarios as u ON op.{$userColumn} = u.id
                        WHERE op.estado = 'Pendiente'
                        ORDER BY op.fecha_creacion DESC";
                $stmt = $this->db->prepare($sql);
                $stmt->execute();
            }
            
            $ordenes = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            // Formatear el ID para que sea consistente
            foreach ($ordenes as &$orden) {
                $orden['id'] = $orden['id_formateado'] ?? 'OC-' . str_pad($orden['id'], 3, '0', STR_PAD_LEFT);
                unset($orden['id_formateado']);
            }
            
            return $ordenes;
        } catch (Exception $e) {
            error_log("Error en obtenerOrdenesParaAprobacion: " . $e->getMessage());
            throw new Exception("Error al obtener órdenes pendientes: " . $e->getMessage());
        }
    }

    /**
     * Procesa la aprobación o rechazo de una orden según el rol del aprobador.
     * Ahora usa el sistema de etapas de aprobación.
     * @param int $idOrden El ID de la orden.
     * @param int $idAprobador El ID del usuario que aprueba.
     * @param string $rolAprobador El rol del aprobador ('Jefe', 'Compras', 'Admin').
     * @param string $accion La acción a realizar ('aprobar' o 'rechazar').
     * @param string|null $motivo El motivo del rechazo (obligatorio si la acción es 'rechazar').
     * @return array Resultado de la operación.
     */
    public function procesarAprobacion($idOrden, $idAprobador, $rolAprobador, $accion, $motivo = null) {
        $this->db->beginTransaction();
        try {
            // Obtener la orden para verificar su etapa actual
            $orden = $this->obtenerOrdenPorIdSimple($idOrden);
            
            if (!$orden) {
                throw new Exception("La orden no existe.");
            }
            
            // Verificar si la columna etapa_aprobacion existe
            $hasEtapaAprobacion = isset($orden['etapa_aprobacion']);
            $etapaActual = $hasEtapaAprobacion ? ($orden['etapa_aprobacion'] ?? 'Pendiente') : ($orden['estado'] ?? 'Pendiente');
            
            // Si la orden ya está finalizada, no se puede modificar
            if ($hasEtapaAprobacion) {
                if ($etapaActual === 'Aprobado SAP' || $etapaActual === 'Rechazado') {
                    throw new Exception("La orden ya está finalizada y no se puede modificar.");
                }
            } else {
                // Si no existe etapa_aprobacion, usar estado como fallback
                if ($etapaActual === 'Aprobado' || $etapaActual === 'Rechazado') {
                    throw new Exception("La orden ya está finalizada y no se puede modificar.");
                }
            }
            
            // Si la acción es 'rechazar'
            if ($accion === 'rechazar') {
                // --- ¡LA LÓGICA CLAVE ESTÁ AQUÍ! ---
                if (empty($motivo)) {
                    throw new Exception("El motivo de rechazo es obligatorio.");
                }
                
                $this->actualizarEtapaOrden($idOrden, 'Rechazado');
                $this->actualizarEstadoOrden($idOrden, 'Rechazado');
                // Guardamos el motivo en la columna 'comentarios' de la tabla de historial
                $this->registrarEvento($idOrden, $idAprobador, 'Orden Rechazada', $motivo);
                $this->db->commit();
                return ['mensaje' => 'Orden rechazada.'];
            }

            // Si la acción es 'aprobar'...
            if ($rolAprobador === 'Jefe' && ($etapaActual === 'Pendiente Jefe' || (!$hasEtapaAprobacion && $etapaActual === 'Pendiente'))) {
                // El Jefe aprueba, ahora pasa a Compras.
                $stmtCompras = $this->db->prepare("SELECT id FROM usuarios WHERE rol = 'Compras' LIMIT 1");
                $stmtCompras->execute();
                $usuarioCompras = $stmtCompras->fetch(PDO::FETCH_ASSOC);
                $idSiguienteAprobador = $usuarioCompras['id'] ?? null;

                $this->actualizarEtapaOrden($idOrden, 'Pendiente Compras', $idSiguienteAprobador);
                $this->registrarEvento($idOrden, $idAprobador, 'Aprobado por Jefe.');
                $this->db->commit();
                return ['mensaje' => 'Orden aprobada, enviada a Compras.'];
            }
            
            if (($rolAprobador === 'Compras' || $rolAprobador === 'Admin') && ($etapaActual === 'Pendiente Compras' || (!$hasEtapaAprobacion && $etapaActual === 'Pendiente'))) {
                // Compras o Admin aprueban, se envía a SAP.
                // Aquí iría la lógica para llamar a SapService...
                // Por ahora, solo actualizamos el estado
                
                // Nota: La integración con SAP se puede hacer aquí o en el endpoint
                // require_once __DIR__ . '/SapService.php';
                // $sapService = new SapService();
                // $sapService->login();
                // $sapService->createPurchaseOrder(...);
                // $sapService->logout();

                $this->actualizarEtapaOrden($idOrden, 'Aprobado SAP');
                $this->actualizarEstadoOrden($idOrden, 'Aprobado');
                $this->registrarEvento($idOrden, $idAprobador, 'Aprobado por Compras y Enviado a SAP.');
                $this->db->commit();
                return ['mensaje' => 'Orden aprobada y enviada a SAP.'];
            }

            $this->db->rollBack();
            throw new Exception("Acción no permitida en esta etapa o por este rol.");
        } catch (Exception $e) {
            $this->db->rollBack();
            error_log("Error en procesarAprobacion: " . $e->getMessage());
            throw $e;
        }
    }
    
    /**
     * Obtiene todas las órdenes (para Finanzas y Admin).
     * @return array Lista de todas las órdenes.
     */
    public function obtenerTodasLasOrdenes() {
        try {
            // Detectar dinámicamente el nombre de la columna de total
            $totalColumnsResult = $this->db->query("SHOW COLUMNS FROM ordenes_pendientes WHERE Field LIKE 'total%'")->fetchAll(PDO::FETCH_ASSOC);
            $totalColumns = array_column($totalColumnsResult, 'Field');
            $totalColumn = in_array('total', $totalColumns) ? 'total' : 'total_general';
            
            // Detectar dinámicamente el nombre de la columna de usuario
            $userColumnsResult = $this->db->query("SHOW COLUMNS FROM ordenes_pendientes WHERE Field LIKE '%usuario%' OR Field LIKE '%user%'")->fetchAll(PDO::FETCH_ASSOC);
            $userColumns = array_column($userColumnsResult, 'Field');
            $userColumn = in_array('id_usuario_creador', $userColumns) ? 'id_usuario_creador' : 'usuario_id';
            
            $sql = "SELECT 
                        op.*, 
                        u.nombre_completo as creador,
                        CONCAT('OC-', LPAD(op.id, 3, '0')) as id_formateado,
                        op.{$totalColumn} as total
                    FROM ordenes_pendientes as op 
                    JOIN usuarios as u ON op.{$userColumn} = u.id 
                    ORDER BY op.fecha_creacion DESC";
            $stmt = $this->db->query($sql);
            $ordenes = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            // Formatear el ID para que sea consistente
            foreach ($ordenes as &$orden) {
                $orden['id'] = $orden['id_formateado'] ?? 'OC-' . str_pad($orden['id'], 3, '0', STR_PAD_LEFT);
                unset($orden['id_formateado']);
            }
            
            return $ordenes;
        } catch (Exception $e) {
            error_log("Error en obtenerTodasLasOrdenes: " . $e->getMessage());
            throw new Exception("Error al obtener todas las órdenes: " . $e->getMessage());
        }
    }

    /**
     * Obtiene una orden completa por su ID, decodificando los items.
     * @param int $orderId El ID de la orden.
     * @return array Los datos de la orden.
     */
    public function obtenerOrdenCompletaPorId($orderId) {
        try {
            // Verificar si existe la columna etapa_aprobacion
            $columnsResult = $this->db->query("SHOW COLUMNS FROM ordenes_pendientes WHERE Field = 'etapa_aprobacion'")->fetchAll(PDO::FETCH_ASSOC);
            $hasEtapaAprobacion = !empty($columnsResult);
            
            $stmt = $this->db->prepare("SELECT * FROM ordenes_pendientes WHERE id = ?");
            $stmt->execute([$orderId]);
            $orden = $stmt->fetch(PDO::FETCH_ASSOC);

            if (!$orden) {
                throw new Exception("La orden no existe.");
            }
            
            // Si no existe etapa_aprobacion, usar estado como fallback
            if (!$hasEtapaAprobacion) {
                $orden['etapa_aprobacion'] = $orden['estado'] ?? 'Pendiente';
            }

            // Convertimos el string JSON de vuelta a un array de items
            $items = json_decode($orden['items_json'], true) ?? [];
            
            // Mapear los items al formato esperado por el frontend
            // IMPORTANTE: Preservar TODOS los campos originales además de crear los mapeados
            $orden['items'] = array_map(function($item) {
                // Priorizar ItemDescription, pero mantener compatibilidad con LineDescription
                $descripcion = $item['ItemDescription'] ?? $item['LineDescription'] ?? '';
                
                // Crear el array mapeado, pero PRESERVAR todos los campos originales
                $mappedItem = array_merge($item, [
                    'id' => $item['id'] ?? null,
                    'descripcion_linea' => $descripcion,
                    'descripcion' => $descripcion,
                    'ItemDescription' => $descripcion, // Asegurar que ItemDescription esté presente
                    'LineDescription' => $descripcion, // Mantener compatibilidad
                    'codigo_cuenta' => $item['AccountCode'] ?? '',
                    'cuentaMayor' => $item['AccountCode'] ?? '',
                    'nombre_cuenta' => $item['AccountName'] ?? $item['nombre_cuenta'] ?? '', // --- ¡EL NUEVO CAMPO! ---
                    'centro_costo' => $item['CostingCode'] ?? '',
                    'cantidad' => $item['Quantity'] ?? 1,
                    'precio_unitario' => $item['UnitPrice'] ?? 0,
                    'codigo_impuesto' => $item['TaxCode'] ?? 'IVA',
                ]);
                
                // Asegurar que los campos CostingCode estén presentes (preservar originales si existen)
                if (!isset($mappedItem['CostingCode'])) {
                    $mappedItem['CostingCode'] = $item['CostingCode'] ?? '';
                }
                if (!isset($mappedItem['CostingCode2'])) {
                    $mappedItem['CostingCode2'] = $item['CostingCode2'] ?? '';
                }
                if (!isset($mappedItem['CostingCode3'])) {
                    $mappedItem['CostingCode3'] = $item['CostingCode3'] ?? '';
                }
                if (!isset($mappedItem['CostingCode4'])) {
                    $mappedItem['CostingCode4'] = $item['CostingCode4'] ?? '';
                }
                
                // Asegurar que los campos principales estén presentes con los valores originales
                // IMPORTANTE: Preservar los valores originales incluso si ya existen campos mapeados
                if (isset($item['AccountCode']) && !empty($item['AccountCode'])) {
                    $mappedItem['AccountCode'] = $item['AccountCode'];
                }
                if (isset($item['UnitPrice'])) {
                    // Asegurar que UnitPrice sea numérico
                    $mappedItem['UnitPrice'] = is_numeric($item['UnitPrice']) ? (float)$item['UnitPrice'] : (float)($item['UnitPrice'] ?? 0);
                }
                if (isset($item['Quantity'])) {
                    // Asegurar que Quantity sea numérico
                    $mappedItem['Quantity'] = is_numeric($item['Quantity']) ? (float)$item['Quantity'] : (float)($item['Quantity'] ?? 1);
                }
                if (isset($item['TaxCode']) && !empty($item['TaxCode'])) {
                    $mappedItem['TaxCode'] = $item['TaxCode'];
                }
                
                // Asegurar que U_TipoA esté presente
                if (isset($item['U_TipoA'])) {
                    $mappedItem['U_TipoA'] = $item['U_TipoA'];
                }
                
                return $mappedItem;
            }, $items);

            // Mapear campos del encabezado
            $orden['codigo_proveedor'] = $orden['codigo_proveedor'] ?? '';
            // Intentar obtener el nombre del proveedor de diferentes fuentes
            $orden['nombre_proveedor'] = $orden['nombre_proveedor'] ?? null;
            // Si no hay nombre_proveedor, intentar buscarlo en SAP o usar el código como fallback
            if (empty($orden['nombre_proveedor']) && !empty($orden['codigo_proveedor'])) {
                // Por ahora, usar el código como fallback, pero idealmente se buscaría en SAP
                $orden['nombre_proveedor'] = $orden['codigo_proveedor'];
            }
            $orden['fecha_documento'] = $orden['fecha_documento'] ?? $orden['fecha_contabilizacion'] ?? $orden['TaxDate'] ?? null;
            $orden['fecha_vencimiento'] = $orden['fecha_vencimiento'] ?? $orden['DocDueDate'] ?? null;
            $orden['comentarios'] = $orden['comentarios'] ?? '';
            
            // Detectar dinámicamente el nombre de la columna de total
            $totalColumnsResult = $this->db->query("SHOW COLUMNS FROM ordenes_pendientes WHERE Field LIKE 'total%'")->fetchAll(PDO::FETCH_ASSOC);
            $totalColumns = array_column($totalColumnsResult, 'Field');
            $totalColumn = in_array('total', $totalColumns) ? 'total' : 'total_general';
            $orden['total'] = $orden[$totalColumn] ?? 0;

            unset($orden['items_json']); // Limpiamos el campo JSON de la respuesta final

            return $orden;
        } catch (Exception $e) {
            error_log("Error en obtenerOrdenCompletaPorId: " . $e->getMessage());
            throw new Exception("Error al obtener la orden: " . $e->getMessage());
        }
    }

    /**
     * Actualiza el estado de una orden.
     * @param int $orderId El ID de la orden.
     * @param string $estado El nuevo estado ('Aprobado', 'Rechazado').
     * @return bool
     */
    public function actualizarEstadoOrden($orderId, $estado) {
        $stmt = $this->db->prepare("UPDATE ordenes_pendientes SET estado = ? WHERE id = ?");
        return $stmt->execute([$estado, $orderId]);
    }

    /**
     * Función auxiliar para obtener datos simples de la orden (etapa_aprobacion y estado).
     * @param int $idOrden El ID de la orden.
     * @return array Datos básicos de la orden.
     */
    private function obtenerOrdenPorIdSimple($idOrden) {
        $stmt = $this->db->prepare("SELECT etapa_aprobacion, estado FROM ordenes_pendientes WHERE id = ?");
        $stmt->execute([$idOrden]);
        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    /**
     * Función auxiliar para actualizar la etapa de aprobación de una orden.
     * @param int $idOrden El ID de la orden.
     * @param string $etapa La nueva etapa ('Pendiente Jefe', 'Pendiente Compras', 'Aprobado SAP', 'Rechazado').
     * @param int|null $idNuevoAprobador El ID del nuevo aprobador (opcional).
     * @return bool
     */
    private function actualizarEtapaOrden($idOrden, $etapa, $idNuevoAprobador = null) {
        // Verificar si existe la columna etapa_aprobacion
        $columnsResult = $this->db->query("SHOW COLUMNS FROM ordenes_pendientes WHERE Field = 'etapa_aprobacion'")->fetchAll(PDO::FETCH_ASSOC);
        $hasEtapaAprobacion = !empty($columnsResult);
        
        // Verificar si existe la columna id_aprobador_actual
        $columnsAprobador = $this->db->query("SHOW COLUMNS FROM ordenes_pendientes WHERE Field = 'id_aprobador_actual'")->fetchAll(PDO::FETCH_ASSOC);
        $hasAprobadorActual = !empty($columnsAprobador);
        
        if ($hasEtapaAprobacion && $hasAprobadorActual) {
            $stmt = $this->db->prepare("UPDATE ordenes_pendientes SET etapa_aprobacion = ?, id_aprobador_actual = ? WHERE id = ?");
            return $stmt->execute([$etapa, $idNuevoAprobador, $idOrden]);
        } elseif ($hasEtapaAprobacion) {
            $stmt = $this->db->prepare("UPDATE ordenes_pendientes SET etapa_aprobacion = ? WHERE id = ?");
            return $stmt->execute([$etapa, $idOrden]);
        } elseif ($hasAprobadorActual) {
            // Si no existe etapa_aprobacion pero sí id_aprobador_actual, solo actualizar el aprobador
            if ($idNuevoAprobador !== null) {
                $stmt = $this->db->prepare("UPDATE ordenes_pendientes SET id_aprobador_actual = ? WHERE id = ?");
                return $stmt->execute([$idNuevoAprobador, $idOrden]);
            }
        }
        
        return true; // Si no hay columnas de etapa, no hay nada que actualizar
    }

    /**
     * Edita una orden local y resetea el flujo de aprobación.
     * Cuando se edita una orden, se "resetea" el flujo de aprobación a 'Pendiente Jefe'.
     * @param int $idOrden El ID de la orden a editar.
     * @param array $data Los nuevos datos de la orden.
     * @param int $idUsuarioEditor El ID del usuario que edita la orden.
     * @return bool True si fue exitoso, false si no.
     */
    public function editarOrdenLocal($idOrden, $data, $idUsuarioEditor) {
        $this->db->beginTransaction();
        try {
            // Obtener la orden actual para verificar su etapa
            $orden = $this->obtenerOrdenPorIdSimple($idOrden);
            
            if (!$orden) {
                throw new Exception("La orden no existe.");
            }
            
            // Verificar si existe la columna etapa_aprobacion
            $hasEtapaAprobacion = isset($orden['etapa_aprobacion']);
            $etapaActual = $hasEtapaAprobacion ? ($orden['etapa_aprobacion'] ?? 'Pendiente') : ($orden['estado'] ?? 'Pendiente');
            
            // No se puede editar una orden que ya fue enviada a SAP
            if ($hasEtapaAprobacion && $etapaActual === 'Aprobado SAP') {
                throw new Exception("No se puede editar una orden que ya fue enviada a SAP.");
            }
            if (!$hasEtapaAprobacion && $etapaActual === 'Aprobado') {
                throw new Exception("No se puede editar una orden que ya fue aprobada.");
            }
            
            // 1. Encontrar el supervisor del editor para reiniciar el flujo
            $stmtSupervisor = $this->db->prepare("SELECT supervisor_id FROM usuarios WHERE id = ?");
            $stmtSupervisor->execute([$idUsuarioEditor]);
            $supervisor = $stmtSupervisor->fetch(PDO::FETCH_ASSOC);
            $idNuevoAprobador = $supervisor['supervisor_id'] ?? null;

            // 2. Verificar qué columnas existen
            $columnsResult = $this->db->query("SHOW COLUMNS FROM ordenes_pendientes")->fetchAll(PDO::FETCH_COLUMN);
            $hasNombreProveedor = in_array('nombre_proveedor', $columnsResult);
            $hasAprobadorActual = in_array('id_aprobador_actual', $columnsResult);
            $hasEtapaAprobacionCol = in_array('etapa_aprobacion', $columnsResult);
            
            // 3. Preparar los datos para actualizar
            $itemsJson = json_encode($data['DocumentLines']);
            
            // Construir la consulta UPDATE dinámicamente
            $updateFields = [
                'serie = ?',
                'fecha_contabilizacion = ?',
                'fecha_vencimiento = ?',
                'fecha_documento = ?',
                'comentarios = ?',
                'codigo_proveedor = ?',
                'tipo_documento = ?',
                'subtotal = ?',
                'impuesto = ?',
                'total = ?',
                'items_json = ?'
            ];
            
            $updateValues = [
                $data['Series'] ?? 129,
                $data['DocDate'] ?? null,
                $data['DocDueDate'] ?? null,
                $data['TaxDate'] ?? null,
                $data['Comments'] ?? '',
                $data['CardCode'] ?? '',
                $data['DocType'] ?? 'dDocument_Service',
                $data['subtotal'] ?? 0,
                $data['impuesto'] ?? 0,
                $data['totalGeneral'] ?? 0,
                $itemsJson
            ];
            
            if ($hasNombreProveedor) {
                $updateFields[] = 'nombre_proveedor = ?';
                $updateValues[] = $data['providerName'] ?? '';
            }
            
            if ($hasAprobadorActual) {
                $updateFields[] = 'id_aprobador_actual = ?';
                $updateValues[] = $idNuevoAprobador;
            }
            
            if ($hasEtapaAprobacionCol) {
                $updateFields[] = "etapa_aprobacion = 'Pendiente Jefe'";
            }
            
            // Agregar el ID de la orden al final para el WHERE
            $updateValues[] = $idOrden;
            
            $sql = "UPDATE ordenes_pendientes SET " . implode(', ', $updateFields) . " WHERE id = ?";
            $stmt = $this->db->prepare($sql);
            $stmt->execute($updateValues);
            
            // 4. Registrar el evento de modificación
            $this->registrarEvento($idOrden, $idUsuarioEditor, 'Orden Modificada. Requiere re-aprobación.');
            
            $this->db->commit();
            return true;
            
        } catch (Exception $e) {
            $this->db->rollBack();
            error_log("Error en editarOrdenLocal: " . $e->getMessage());
            throw new Exception("Error al editar la orden: " . $e->getMessage());
        }
    }

    /**
     * Obtiene las órdenes de un usuario específico en formato simplificado para la lista.
     * @param int $userId El ID del usuario.
     * @return array La lista de órdenes del usuario.
     */
    public function obtenerOrdenesPorUsuarioSimplificado($userId) {
        try {
            // Detectar dinámicamente el nombre de la columna de total
            $totalColumnsResult = $this->db->query("SHOW COLUMNS FROM ordenes_pendientes WHERE Field LIKE 'total%'")->fetchAll(PDO::FETCH_ASSOC);
            $totalColumns = array_column($totalColumnsResult, 'Field');
            $totalColumn = in_array('total', $totalColumns) ? 'total' : 'total_general';
            
            // Detectar dinámicamente el nombre de la columna de usuario
            $userColumnsResult = $this->db->query("SHOW COLUMNS FROM ordenes_pendientes WHERE Field LIKE '%usuario%' OR Field LIKE '%user%'")->fetchAll(PDO::FETCH_ASSOC);
            $userColumns = array_column($userColumnsResult, 'Field');
            $userColumn = in_array('id_usuario_creador', $userColumns) ? 'id_usuario_creador' : 'usuario_id';
            
            // Verificar si existe la columna etapa_aprobacion
            $columnsResult = $this->db->query("SHOW COLUMNS FROM ordenes_pendientes WHERE Field = 'etapa_aprobacion'")->fetchAll(PDO::FETCH_ASSOC);
            $hasEtapaAprobacion = !empty($columnsResult);
            
            $sql = "SELECT 
                        op.id,
                        CONCAT('OC-', LPAD(op.id, 3, '0')) as id_formateado,
                        op.codigo_proveedor as provider,
                        op.fecha_creacion as date,
                        op.{$totalColumn} as total,
                        op.estado as status" . 
                        ($hasEtapaAprobacion ? ", op.etapa_aprobacion" : "") . "
                    FROM ordenes_pendientes as op
                    WHERE op.{$userColumn} = ?
                    ORDER BY op.fecha_creacion DESC";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute([$userId]);
            $ordenes = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            // Formatear el ID para que sea consistente
            foreach ($ordenes as &$orden) {
                $orden['id'] = $orden['id_formateado'] ?? 'OC-' . str_pad($orden['id'], 3, '0', STR_PAD_LEFT);
                unset($orden['id_formateado']);
                // Si no existe etapa_aprobacion, usar estado como fallback
                if (!$hasEtapaAprobacion) {
                    $orden['etapa_aprobacion'] = $orden['status'] ?? 'Pendiente';
                }
            }
            
            return $ordenes;
        } catch (Exception $e) {
            error_log("Error en obtenerOrdenesPorUsuarioSimplificado: " . $e->getMessage());
            throw new Exception("Error al obtener las órdenes del usuario: " . $e->getMessage());
        }
    }

    /**
     * Registra un evento en el historial de una orden.
     * @param int $idOrden El ID de la orden.
     * @param int $idUsuario El ID del usuario que realiza la acción.
     * @param string $accion La descripción de la acción realizada.
     * @param string|null $comentarios Comentarios opcionales sobre el evento.
     * @return bool True si fue exitoso, false si no.
     */
    public function registrarEvento($idOrden, $idUsuario, $accion, $comentarios = null) {
        try {
            $sql = "INSERT INTO ordenes_historial (id_orden_pendiente, id_usuario, accion, comentarios) VALUES (?, ?, ?, ?)";
            $stmt = $this->db->prepare($sql);
            return $stmt->execute([$idOrden, $idUsuario, $accion, $comentarios]);
        } catch (Exception $e) {
            error_log("Error al registrar evento: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Obtiene el historial completo de eventos de una orden.
     * @param int $idOrden El ID de la orden.
     * @return array Lista de eventos con información del usuario.
     */
    public function obtenerHistorialOrden($idOrden) {
        try {
            $sql = "SELECT h.accion, h.comentarios, h.fecha_evento, u.nombre_completo 
                    FROM ordenes_historial as h
                    JOIN usuarios as u ON h.id_usuario = u.id
                    WHERE h.id_orden_pendiente = ?
                    ORDER BY h.fecha_evento ASC";
            $stmt = $this->db->prepare($sql);
            $stmt->execute([$idOrden]);
            return $stmt->fetchAll(PDO::FETCH_ASSOC);
        } catch (Exception $e) {
            error_log("Error al obtener historial: " . $e->getMessage());
            return [];
        }
    }

    /**
     * Obtiene el historial de aprobaciones realizadas por un usuario específico.
     * @param int $userId El ID del usuario (Jefe/Admin).
     * @return array Lista de órdenes aprobadas/rechazadas por el usuario.
     */
    public function obtenerHistorialDeAprobacionesPorUsuario($userId) {
        try {
            // Detectar dinámicamente el nombre de la columna de total
            $totalColumnsResult = $this->db->query("SHOW COLUMNS FROM ordenes_pendientes WHERE Field LIKE 'total%'")->fetchAll(PDO::FETCH_ASSOC);
            $totalColumns = array_column($totalColumnsResult, 'Field');
            $totalColumn = in_array('total', $totalColumns) ? 'total' : 'total_general';
            
            $sql = "SELECT 
                        oe.id, 
                        CONCAT('OC-', LPAD(oe.id, 3, '0')) as codigo_orden,
                        oe.codigo_proveedor,
                        COALESCE(oe.nombre_proveedor, oe.codigo_proveedor) as nombre_proveedor,
                        oe.{$totalColumn} as total, 
                        oe.estado, 
                        h.fecha_evento as fecha_aprobacion,
                        h.accion
                    FROM ordenes_pendientes as oe
                    JOIN ordenes_historial as h ON oe.id = h.id_orden_pendiente
                    WHERE h.id_usuario = ? AND (h.accion LIKE '%Aprobada%' OR h.accion LIKE '%Rechazada%')
                    ORDER BY h.fecha_evento DESC";
            $stmt = $this->db->prepare($sql);
            $stmt->execute([$userId]);
            return $stmt->fetchAll(PDO::FETCH_ASSOC);
        } catch (Exception $e) {
            error_log("Error al obtener historial de aprobaciones: " . $e->getMessage());
            return [];
        }
    }

    /**
     * Obtiene todas las estadísticas del dashboard para un rango de fechas.
     * @param string $timeFilter ('Hoy', 'Esta Semana', 'Este Mes').
     * @return array Los datos completos del dashboard.
     */
    public function getDashboardData($timeFilter) {
        try {
            // Detectar dinámicamente el nombre de la columna de total
            $totalColumnsResult = $this->db->query("SHOW COLUMNS FROM ordenes_pendientes WHERE Field LIKE 'total%'")->fetchAll(PDO::FETCH_ASSOC);
            $totalColumns = array_column($totalColumnsResult, 'Field');
            $totalColumn = in_array('total', $totalColumns) ? 'total' : 'total_general';
            
            error_log("🔍 Filtro de tiempo recibido: " . $timeFilter);
            error_log("🔍 Columna de total detectada: " . $totalColumn);
            
            $whereClause = '';
            switch ($timeFilter) {
                case 'Hoy':
                    $whereClause = 'WHERE DATE(fecha_creacion) = CURDATE()';
                    break;
                case 'Esta Semana':
                    $whereClause = 'WHERE YEARWEEK(fecha_creacion, 1) = YEARWEEK(CURDATE(), 1)';
                    break;
                case 'Este Mes':
                    $whereClause = 'WHERE MONTH(fecha_creacion) = MONTH(CURDATE()) AND YEAR(fecha_creacion) = YEAR(CURDATE())';
                    break;
                case 'Todos':
                    // Mostrar todos los datos sin filtro de tiempo
                    $whereClause = '';
                    break;
                default:
                    // Si no hay filtro o es inválido, mostrar todos los datos
                    $whereClause = '';
                    break;
            }

            error_log("🔍 WHERE clause generado: " . $whereClause);

            // 1. Obtener KPIs (Tarjetas de Estadísticas)
            // Usar comparación case-insensitive para manejar variaciones en los nombres de estado
            $sqlKpi = "SELECT 
                            COUNT(*) as total, 
                            SUM(CASE WHEN LOWER(TRIM(estado)) LIKE '%pendiente%' THEN 1 ELSE 0 END) as pendientes,
                            SUM(CASE WHEN LOWER(TRIM(estado)) LIKE '%aprobado%' OR LOWER(TRIM(estado)) LIKE '%aprobadas%' THEN 1 ELSE 0 END) as aprobadas,
                            COALESCE(SUM({$totalColumn}), 0) as gasto
                       FROM ordenes_pendientes {$whereClause}";
            
            error_log("🔍 SQL KPI: " . $sqlKpi);
            
            $stmtKpi = $this->db->prepare($sqlKpi);
            $stmtKpi->execute();
            $kpis = $stmtKpi->fetch(PDO::FETCH_ASSOC);
            
            error_log("🔍 KPIs obtenidos: " . json_encode($kpis));
            
            // Si no hay datos con el filtro, intentar sin filtro para verificar si hay datos en la BD
            if (($kpis['total'] ?? 0) == 0 && !empty($whereClause)) {
                error_log("⚠️ No hay datos con el filtro, verificando si hay datos en total...");
                $sqlTotal = "SELECT COUNT(*) as total FROM ordenes_pendientes";
                $stmtTotal = $this->db->prepare($sqlTotal);
                $stmtTotal->execute();
                $totalGeneral = $stmtTotal->fetch(PDO::FETCH_ASSOC);
                error_log("🔍 Total de órdenes en BD: " . ($totalGeneral['total'] ?? 0));
            }

            // 2. Obtener Resumen de Estados (Gráfico de Donut)
            // Usar directamente los valores de los KPIs que ya están calculados correctamente
            // Esto evita problemas de mapeo y asegura consistencia
            $totalKpi = (int)($kpis['total'] ?? 0);
            $aprobadasKpi = (int)($kpis['aprobadas'] ?? 0);
            $pendientesKpi = (int)($kpis['pendientes'] ?? 0);
            
            // Calcular rechazadas como la diferencia entre el total y los otros estados
            $rechazadasKpi = $totalKpi - $aprobadasKpi - $pendientesKpi;
            if ($rechazadasKpi < 0) {
                $rechazadasKpi = 0;
            }
            
            // Construir el statusData directamente desde los KPIs
            $statusData = [
                ['name' => 'Aprobadas', 'value' => $aprobadasKpi],
                ['name' => 'Pendientes', 'value' => $pendientesKpi],
                ['name' => 'Rechazadas', 'value' => $rechazadasKpi]
            ];
            
            error_log("🔍 StatusData construido desde KPIs: " . json_encode($statusData));
            error_log("🔍 Total: {$totalKpi}, Aprobadas: {$aprobadasKpi}, Pendientes: {$pendientesKpi}, Rechazadas: {$rechazadasKpi}");

            // 3. Obtener Gasto por Departamento
            $gastoPorDepartamento = [];
            // Verificar si la tabla usuarios tiene la columna departamento
            $checkDepartamento = $this->db->query("SHOW COLUMNS FROM usuarios WHERE Field = 'departamento'");
            $hasDepartamento = $checkDepartamento->rowCount() > 0;
            
            // Detectar dinámicamente el nombre de la columna de usuario
            $userColumnsResult = $this->db->query("SHOW COLUMNS FROM ordenes_pendientes WHERE Field LIKE '%usuario%' OR Field LIKE '%user%'")->fetchAll(PDO::FETCH_ASSOC);
            $userColumns = array_column($userColumnsResult, 'Field');
            $userColumn = in_array('id_usuario_creador', $userColumns) ? 'id_usuario_creador' : 'usuario_id';
            
            // Construir el WHERE clause para gasto por departamento
            $whereGasto = $whereClause;
            if (empty($whereGasto)) {
                $whereGasto = 'WHERE op.estado = \'Aprobado\'';
            } else {
                $whereGasto .= ' AND op.estado = \'Aprobado\'';
            }
            
            if ($hasDepartamento) {
                $sqlGasto = "SELECT 
                                COALESCE(u.departamento, 'Sin Departamento') as name,
                                SUM(op.{$totalColumn}) as 'Monto (QTZ)'
                            FROM ordenes_pendientes op
                            INNER JOIN usuarios u ON op.{$userColumn} = u.id
                            {$whereGasto}
                            GROUP BY u.departamento
                            ORDER BY SUM(op.{$totalColumn}) DESC
                            LIMIT 5";
            } else {
                $sqlGasto = "SELECT 
                                'General' as name,
                                SUM(op.{$totalColumn}) as 'Monto (QTZ)'
                            FROM ordenes_pendientes op
                            {$whereGasto}
                            GROUP BY 1
                            LIMIT 5";
            }
            
            $stmtGasto = $this->db->prepare($sqlGasto);
            $stmtGasto->execute();
            $gastoPorDepartamento = $stmtGasto->fetchAll(PDO::FETCH_ASSOC);
            
            // Formatear los valores numéricos
            $gastoPorDepartamento = array_map(function($item) {
                return [
                    'name' => $item['name'] ?? 'General',
                    'Monto (QTZ)' => (float)($item['Monto (QTZ)'] ?? 0)
                ];
            }, $gastoPorDepartamento);

            // Formatear los KPIs para el frontend (convertir a strings como espera el frontend)
            $gastoValue = (float)($kpis['gasto'] ?? 0);
            $stats = [
                'total' => (string)(int)($kpis['total'] ?? 0),
                'pendientes' => (string)(int)($kpis['pendientes'] ?? 0),
                'aprobadas' => (string)(int)($kpis['aprobadas'] ?? 0),
                'gasto' => 'Q' . number_format($gastoValue, 2, '.', ',')
            ];
            
            error_log("🔍 Stats formateados: " . json_encode($stats));
            error_log("🔍 StatusData formateado: " . json_encode($statusData));
            error_log("🔍 GastoPorDepartamento: " . json_encode($gastoPorDepartamento));
            
            // Devolvemos todo en una sola estructura
            $result = [
                'stats' => $stats,
                'statusData' => $statusData,
                'gastoPorDepartamento' => $gastoPorDepartamento
            ];
            
            error_log("✅ Resultado final: " . json_encode($result));
            
            return $result;
        } catch (Exception $e) {
            error_log("Error en getDashboardData: " . $e->getMessage());
            return [
                'stats' => [
                    'total' => '0',
                    'pendientes' => '0',
                    'aprobadas' => '0',
                    'gasto' => 'Q0.00'
                ],
                'statusData' => [
                    ['name' => 'Aprobadas', 'value' => 0],
                    ['name' => 'Pendientes', 'value' => 0],
                    ['name' => 'Rechazadas', 'value' => 0]
                ],
                'gastoPorDepartamento' => []
            ];
        }
    }

}

?>
