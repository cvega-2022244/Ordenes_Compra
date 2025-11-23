<?php

// ordenes_compra_back/services/SapService.php

require_once __DIR__ . '/../config/sap.php';

class SapService {

    private $baseUrl;

    private $credentials;

    private $sessionCookie = null;

    public function __construct() {

        $this->baseUrl = SAP_URL;

        $this->credentials = [

            "CompanyDB" => SAP_COMPANY_DB,

            "UserName" => SAP_USER,

            "Password" => SAP_PASS

        ];

    }

    /**
     *
     * Inicia sesión en SAP Service Layer y guarda la cookie de sesión.
     *
     * @return bool True si el login fue exitoso, false si no.
     *
     */

    public function login() {

        try {
            $ch = curl_init($this->baseUrl . '/Login');

            curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);

            curl_setopt($ch, CURLOPT_POST, true);

            curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($this->credentials));

            curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);

            curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false); // Quitar en producción si tienes un certificado SSL válido

            curl_setopt($ch, CURLOPT_SSL_VERIFYHOST, false);

            curl_setopt($ch, CURLOPT_HEADER, true); // Necesitamos las cabeceras para obtener la cookie

            curl_setopt($ch, CURLOPT_TIMEOUT, 30);

            $response = curl_exec($ch);

            $curlError = curl_error($ch);

            $httpcode = curl_getinfo($ch, CURLINFO_HTTP_CODE);

            curl_close($ch);

            if ($curlError) {

                error_log("Error cURL en login SAP: " . $curlError);

                return false;

            }

            if ($httpcode == 200) {

                // Extraer la cookie de la cabecera de respuesta

                preg_match_all('/^Set-Cookie:\s*([^;]*)/mi', $response, $matches);

                if (!empty($matches[1])) {

                    $this->sessionCookie = $matches[1][0];

                    return true;

                } else {

                    error_log("Login SAP exitoso pero no se encontró cookie de sesión.");

                }

            } else {

                error_log("Error en login SAP. Código HTTP: $httpcode");

            }

        } catch (Exception $e) {

            error_log("Excepción en login SAP: " . $e->getMessage());

        }

        return false;

    }

    /**
     *
     * Cierra la sesión en SAP Service Layer.
     *
     * @return bool True si el logout fue exitoso, false si no.
     *
     */

    public function logout() {

        if ($this->sessionCookie === null) {

            return true; // Ya está cerrada la sesión

        }

        $ch = curl_init($this->baseUrl . '/Logout');

        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);

        curl_setopt($ch, CURLOPT_POST, true);

        curl_setopt($ch, CURLOPT_HTTPHEADER, [

            'Content-Type: application/json',

            'Cookie: ' . $this->sessionCookie

        ]);

        curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);

        $response = curl_exec($ch);

        $httpcode = curl_getinfo($ch, CURLINFO_HTTP_CODE);

        curl_close($ch);

        if ($httpcode == 204 || $httpcode == 200) {

            $this->sessionCookie = null;

            return true;

        }

        return false;

    }

    /**
     *
     * Realiza una petición GET genérica al Service Layer.
     *
     * @param string $endpoint El endpoint a consultar (ej: /BusinessPartners).
     *
     * @return array La respuesta de SAP.
     *
     */

    private function performGetRequest($endpoint) {

        if ($this->sessionCookie === null) {

            if (!$this->login()) {

                throw new Exception("Fallo de autenticación con SAP Service Layer.");

            }

        }

        $ch = curl_init($this->baseUrl . $endpoint);

        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);

        curl_setopt($ch, CURLOPT_HTTPHEADER, [

            'Content-Type: application/json',

            'Cookie: ' . $this->sessionCookie

        ]);

        curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
        curl_setopt($ch, CURLOPT_SSL_VERIFYHOST, false);
        curl_setopt($ch, CURLOPT_TIMEOUT, 30);

        $response = curl_exec($ch);
        $curlError = curl_error($ch);
        $httpcode = curl_getinfo($ch, CURLINFO_HTTP_CODE);

        curl_close($ch);

        if ($curlError) {
            error_log("Error cURL en performGetRequest: " . $curlError);
            throw new Exception("Error de conexión con SAP: " . $curlError);
        }

        if ($httpcode != 200) {
            $errorData = json_decode($response, true);
            $errorMessage = isset($errorData['error']['message']['value']) 
                ? $errorData['error']['message']['value'] 
                : "Error al consultar SAP. Código: " . $httpcode;
            error_log("Error SAP HTTP $httpcode: " . $errorMessage);
            throw new Exception($errorMessage);
        }

        $decoded = json_decode($response, true);
        if (json_last_error() !== JSON_ERROR_NONE) {
            error_log("Error al decodificar JSON de SAP: " . json_last_error_msg());
            throw new Exception("Error al procesar respuesta de SAP.");
        }

        return $decoded;

    }

    /**
     *
     * Busca Socios de Negocio (Proveedores) en SAP por código o nombre.
     *
     * @param string $searchTerm El término de búsqueda.
     *
     * @return array Lista de proveedores encontrados.
     *
     */

    public function searchBusinessPartners($searchTerm) {

        try {
            // Limpiar y codificar el término de búsqueda
            $searchTerm = trim($searchTerm);
            if (empty($searchTerm)) {
                return [];
            }
            
            // Escapar comillas simples en el término de búsqueda para OData (doble comilla simple)
            $escapedTerm = str_replace("'", "''", $searchTerm);
            
            // Construir el endpoint con filtro OData
            // SAP B1 Service Layer usa 'substringof' para búsquedas
            // Sintaxis: substringof('texto', Campo) - retorna true/false
            // Codificar el filtro correctamente para la URL
            $filter = "CardType eq 'cSupplier' and (substringof('{$escapedTerm}', CardCode) or substringof('{$escapedTerm}', CardName))";
            $encodedFilter = urlencode($filter);
            $endpoint = "/BusinessPartners?\$select=CardCode,CardName&\$filter={$encodedFilter}&\$top=10";
            
            error_log("Buscando proveedores con término: '{$searchTerm}'");
            error_log("Endpoint construido: " . $endpoint);
            
            $response = $this->performGetRequest($endpoint);
            
            error_log("Respuesta de SAP recibida. Tiene 'value'? " . (isset($response['value']) ? 'Sí' : 'No'));
            if (isset($response['value'])) {
                error_log("Número de resultados: " . count($response['value']));
            }
            
            return $response['value'] ?? [];
        } catch (Exception $e) {
            error_log("Error en searchBusinessPartners: " . $e->getMessage());
            error_log("Stack trace: " . $e->getTraceAsString());
            return [];
        }
    }

    

    /**
     *
     * Busca Cuentas de Mayor en SAP por código o nombre.
     *
     * @param string $searchTerm El término de búsqueda.
     *
     * @return array Lista de cuentas encontradas.
     *
     */

    public function searchAccounts($searchTerm) {

        try {
            // Limpiar y codificar el término de búsqueda
            $searchTerm = trim($searchTerm);
            if (empty($searchTerm)) {
                return [];
            }
            
            // Construir el endpoint con filtro OData
            $encodedTerm = urlencode($searchTerm);
            $endpoint = "/ChartOfAccounts?\$select=Code,Name&\$filter=startswith(Code, '{$encodedTerm}') or startswith(Name, '{$encodedTerm}')&\$top=10";
            
            $response = $this->performGetRequest($endpoint);
            return $response['value'] ?? [];
        } catch (Exception $e) {
            error_log("Error en searchAccounts: " . $e->getMessage());
            return [];
        }
    }

    /**
     * Obtiene todas las Cuentas de Mayor filtradas por FormatCode que empieza con '6' y que estén activas.
     * Si se proporciona un término de búsqueda, también filtra por nombre de cuenta.
     * @param string|null $searchTerm Término de búsqueda opcional para filtrar por nombre.
     * @return array Lista de cuentas encontradas.
     */
    public function getMajorAccounts($searchTerm = null) {
        try {
            // Construir el filtro base: FormatCode que empieza con '6' y ActiveAccount = 'tYES'
            $baseFilter = "startswith(FormatCode, '6') and ActiveAccount eq 'tYES'";
            
            // Si hay un término de búsqueda, agregar filtro por nombre (usando startswith para buscar al inicio del nombre)
            if (!empty($searchTerm)) {
                $searchTerm = trim($searchTerm);
                // Escapar comillas simples para OData (duplicar comillas simples)
                $escapedTerm = str_replace("'", "''", $searchTerm);
                $baseFilter .= " and startswith(Name, '{$escapedTerm}')";
            }
            
            // Codificar el filtro para la URL
            $encodedFilter = urlencode($baseFilter);
            
            // Incluimos FormatCode en el select para mantener consistencia
            $endpoint = "/ChartOfAccounts?\$filter={$encodedFilter}&\$select=Code,Name,FormatCode&\$top=500";
            
            error_log("Buscando cuentas de mayor con filtro FormatCode like '6%' y ActiveAccount = 'tYES'" . (!empty($searchTerm) ? " y búsqueda por nombre: {$searchTerm}" : ""));
            error_log("Endpoint construido: " . $endpoint);
            
            $response = $this->performGetRequest($endpoint);
            
            error_log("Respuesta de SAP recibida para cuentas de mayor. Tiene 'value'? " . (isset($response['value']) ? 'Sí' : 'No'));
            if (isset($response['value'])) {
                error_log("Número de resultados de cuentas de mayor: " . count($response['value']));
                // Log del primer resultado para debugging
                if (count($response['value']) > 0) {
                    error_log("Primer resultado: " . json_encode($response['value'][0]));
                }
            }
            
            return $response['value'] ?? [];
        } catch (Exception $e) {
            error_log("Error en getMajorAccounts: " . $e->getMessage());
            error_log("Stack trace: " . $e->getTraceAsString());
            return [];
        }
    }

    /**
     * Busca Centros de Costo (Profit Centers) en SAP por código o nombre.
     * @param string $searchTerm El término de búsqueda.
     * @return array Lista de centros de costo encontrados.
     */
    public function searchCostCenters($searchTerm) {
        try {
            $searchTerm = trim($searchTerm);
            if (empty($searchTerm)) {
                return [];
            }
            
            // Escapamos las comillas para OData
            $escapedTerm = str_replace("'", "''", $searchTerm);
            
            // La consulta OData para "contiene" es 'substringof'
            // Usamos ProfitCenters con CenterCode y CenterName (no CostCenters)
            $filter = "Active eq 'tYES' and (substringof('{$escapedTerm}', CenterCode) or substringof('{$escapedTerm}', CenterName))";
            $encodedFilter = urlencode($filter);
            
            // Los campos que queremos seleccionar son CenterCode y CenterName de ProfitCenters
            $endpoint = "/ProfitCenters?\$select=CenterCode,CenterName&\$filter={$encodedFilter}&\$top=10";
            
            error_log("Buscando centros de costo con término: '{$searchTerm}'");
            error_log("Endpoint construido: " . $endpoint);
            
            $response = $this->performGetRequest($endpoint);
            
            error_log("Respuesta de SAP recibida para centros de costo. Tiene 'value'? " . (isset($response['value']) ? 'Sí' : 'No'));
            if (isset($response['value'])) {
                error_log("Número de resultados de centros de costo: " . count($response['value']));
            }
            
            return $response['value'] ?? [];
        } catch (Exception $e) {
            error_log("Error en searchCostCenters: " . $e->getMessage());
            error_log("Stack trace: " . $e->getTraceAsString());
            return [];
        }
    }

    /**
     * Busca en las Dimensiones de Centros de Costo usando DistributionRules.
     * @param int $dimCode El código de la dimensión (1 para Depto, 2 para Área, etc.).
     * @param string $searchTerm Término de búsqueda opcional para filtrar resultados.
     * @return array Lista de resultados.
     */
    public function searchCostingDimensions($dimCode, $searchTerm = '') {
        try {
            if (empty($dimCode)) {
                return [];
            }
            
            // Construir el filtro base
            $filter = "Active eq 'tYES' and InWhichDimension eq {$dimCode}";
            
            // Si hay término de búsqueda, agregarlo al filtro
            if (!empty($searchTerm)) {
                $searchTerm = trim($searchTerm);
                $escapedTerm = str_replace("'", "''", $searchTerm);
                // Buscar en FactorCode o FactorDescription
                $filter .= " and (substringof('{$escapedTerm}', FactorCode) or substringof('{$escapedTerm}', FactorDescription))";
            }
            
            $encodedFilter = urlencode($filter);
            
            $endpoint = "/DistributionRules?\$select=FactorCode,FactorDescription&\$filter={$encodedFilter}";
            
            error_log("Buscando dimensiones de costo con dimCode: '{$dimCode}', searchTerm: '{$searchTerm}'");
            error_log("Endpoint construido: " . $endpoint);
            
            $response = $this->performGetRequest($endpoint);
            
            error_log("Respuesta de SAP recibida para dimensiones. Tiene 'value'? " . (isset($response['value']) ? 'Sí' : 'No'));
            if (isset($response['value'])) {
                error_log("Número de resultados de dimensiones: " . count($response['value']));
            }
            
            // Mapear los campos de DistributionRules a los campos esperados por el frontend
            $mappedResults = [];
            if (isset($response['value']) && is_array($response['value'])) {
                foreach ($response['value'] as $item) {
                    $mappedResults[] = [
                        'CenterCode' => $item['FactorCode'] ?? '',
                        'CenterName' => $item['FactorDescription'] ?? ''
                    ];
                }
            }
            
            return $mappedResults;
        } catch (Exception $e) {
            error_log("Error en searchCostingDimensions: " . $e->getMessage());
            error_log("Stack trace: " . $e->getTraceAsString());
            return [];
        }
    }

    /**
     * Traduce mensajes de error comunes de SAP al español.
     * @param string $errorMessage El mensaje de error original de SAP.
     * @return string El mensaje traducido o el original si no hay traducción.
     */
    private function translateSapError($errorMessage) {
        $translations = [
            'Posting Date' => 'Fecha de Contabilización',
            'enter posting date that is equal to or earlier than system date' => 'ingrese una fecha de contabilización que sea igual o anterior a la fecha del sistema',
            'posting date' => 'fecha de contabilización',
            'system date' => 'fecha del sistema',
            'equal to or earlier than' => 'igual o anterior a',
        ];
        
        // Reemplazar términos comunes
        $translated = $errorMessage;
        foreach ($translations as $english => $spanish) {
            $translated = str_ireplace($english, $spanish, $translated);
        }
        
        // Mensajes específicos de error
        if (strpos($errorMessage, '10000104') !== false && strpos($errorMessage, 'Posting Date') !== false) {
            return 'La fecha de contabilización (DocDate) debe ser igual o anterior a la fecha del sistema en SAP. Por favor, verifica que la fecha no sea futura.';
        }
        
        return $translated;
    }

    /**
     *
     * Crea una Orden de Servicio en SAP.
     *
     * @param array $orderData Datos de la orden desde el frontend.
     *
     * @return array Respuesta de SAP decodificada.
     *
     */

    public function createPurchaseOrder($orderData) {

        if ($this->sessionCookie === null) {

            throw new Exception("No se ha iniciado sesión en SAP.");

        }

        // Log del payload que se enviará a SAP
        error_log("Payload enviado a SAP: " . json_encode($orderData, JSON_PRETTY_PRINT));

        $ch = curl_init($this->baseUrl . '/PurchaseOrders');

        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);

        curl_setopt($ch, CURLOPT_POST, true);

        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($orderData));

        curl_setopt($ch, CURLOPT_HTTPHEADER, [

            'Content-Type: application/json',

            'Cookie: ' . $this->sessionCookie // ¡Usamos la cookie de sesión!

        ]);

        curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
        curl_setopt($ch, CURLOPT_SSL_VERIFYHOST, false);
        curl_setopt($ch, CURLOPT_TIMEOUT, 30);

        $response = curl_exec($ch);
        $curlError = curl_error($ch);
        $httpcode = curl_getinfo($ch, CURLINFO_HTTP_CODE);

        curl_close($ch);

        // Log de la respuesta de SAP
        error_log("Respuesta HTTP de SAP: " . $httpcode);
        error_log("Respuesta completa de SAP: " . $response);

        if ($curlError) {
            error_log("Error cURL en createPurchaseOrder: " . $curlError);
            throw new Exception("Error de conexión con SAP: " . $curlError);
        }

        $responseData = json_decode($response, true);

        // SAP devuelve 201 Created si es exitoso

        if ($httpcode != 201) {

            // Intentar extraer el mensaje de error de diferentes formas
            $errorMessage = 'Error desconocido al crear la orden en SAP.';
            
            if (isset($responseData['error']['message']['value'])) {
                $errorMessage = $responseData['error']['message']['value'];
            } elseif (isset($responseData['error']['message'])) {
                $errorMessage = is_string($responseData['error']['message']) 
                    ? $responseData['error']['message'] 
                    : json_encode($responseData['error']['message']);
            } elseif (isset($responseData['error'])) {
                $errorMessage = is_string($responseData['error']) 
                    ? $responseData['error'] 
                    : json_encode($responseData['error']);
            } elseif (!empty($response)) {
                $errorMessage = "Error HTTP $httpcode: " . substr($response, 0, 200);
            }

            // Traducir mensajes comunes de SAP al español
            $errorMessage = $this->translateSapError($errorMessage);

            error_log("Error al crear orden en SAP: " . $errorMessage);
            throw new Exception($errorMessage);

        }

        return $responseData;

    }

}

?>
