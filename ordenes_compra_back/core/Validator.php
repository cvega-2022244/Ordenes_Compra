<?php

// ordenes_compra_back/core/Validator.php

class Validator {

    public static function string($value, $min = 1, $max = 255) {
        $value = trim($value);
        return strlen($value) >= $min && strlen($value) <= $max;
    }

    public static function email($value) {
        return filter_var(trim($value), FILTER_VALIDATE_EMAIL);
    }

    public static function matches($value1, $value2) {
        return trim($value1) === trim($value2);
    }
}

?>

