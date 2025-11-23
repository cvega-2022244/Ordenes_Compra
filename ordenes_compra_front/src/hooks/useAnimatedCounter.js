// src/hooks/useAnimatedCounter.js

import { useEffect, useRef, useState } from 'react';
import { animate } from 'framer-motion';

const useAnimatedCounter = (to) => {
  const ref = useRef(null);
  const [displayValue, setDisplayValue] = useState(0);
  const from = 0;

  useEffect(() => {
    // La animación se dispara cada vez que el valor 'to' cambia.
    // Esto asegura que cuando los datos lleguen de la API o cambien el filtro,
    // la animación se ejecutará con los nuevos valores.
    const controls = animate(from, to, {
      duration: 1.5,
      ease: 'easeOut',
      onUpdate(value) {
        // Actualizar el estado para que el componente se re-renderice
        setDisplayValue(Math.floor(value));
        // También actualizar directamente el ref si existe (para compatibilidad)
        if (ref.current) {
          ref.current.textContent = Math.floor(value);
        }
      },
    });

    // Función de limpieza: detiene la animación si el componente se desmonta
    // o si el valor 'to' cambia antes de que termine la animación anterior
    return () => controls.stop();
    
  }, [to]); // --- ¡LA CORRECCIÓN CLAVE! --- El efecto ahora solo depende de 'to'.

  return { ref, displayValue };
};

export default useAnimatedCounter;

