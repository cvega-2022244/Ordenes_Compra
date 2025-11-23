// src/components/auth/CustomSelect.jsx

import React from 'react';
import { Listbox, Transition } from '@headlessui/react';
import { FiChevronDown, FiCheck } from 'react-icons/fi';

const CustomSelect = ({ options, icon, value, onChange, placeholder = "Selecciona una opción" }) => {
  // Filtrar opciones para asegurar que solo sean strings válidos y no incluyan etiquetas de otros campos
  const validOptions = React.useMemo(() => {
    if (!Array.isArray(options)) {
      console.warn('CustomSelect: options debe ser un array, recibido:', typeof options);
      return [];
    }
    
    // Crear una copia del array para no modificar el original
    const optionsCopy = [...options];
    
    // Filtrar opciones inválidas: eliminar "Contraseña", "Confirmar Contraseña" y otros valores no deseados
    const invalidValues = [
      'Contraseña', 
      'Confirmar Contraseña', 
      'Password', 
      'Confirm Password',
      'password',
      'confirm_password',
      'contrasena',
      'confirmar contraseña'
    ];
    
    const filtered = optionsCopy.filter(option => {
      // Asegurar que sea un string válido
      if (typeof option !== 'string') {
        console.warn('CustomSelect: opción no es string:', option, typeof option);
        return false;
      }
      
      const trimmedOption = option.trim();
      
      // Eliminar strings vacíos
      if (trimmedOption === '') return false;
      
      // Eliminar valores inválidos (comparación case-insensitive)
      const lowerOption = trimmedOption.toLowerCase();
      const isInvalid = invalidValues.some(invalid => 
        lowerOption === invalid.toLowerCase() || 
        lowerOption.includes('contraseña') && (lowerOption.includes('confirmar') || lowerOption.includes('confirm'))
      );
      
      if (isInvalid) {
        console.warn('CustomSelect: opción inválida filtrada:', option);
        return false;
      }
      
      return true;
    });
    
    // Log para debugging (solo en desarrollo)
    if (process.env.NODE_ENV === 'development' && filtered.length !== optionsCopy.length) {
      console.log('CustomSelect: Opciones filtradas. Original:', optionsCopy.length, 'Filtrado:', filtered.length);
    }
    
    return filtered;
  }, [options]);

  // Verificar si el valor actual es válido
  const isValidValue = validOptions.includes(value);

  return (
    <Listbox value={isValidValue ? value : ''} onChange={onChange}>
      <div className="relative">
        <Listbox.Button className="relative w-full cursor-default rounded-lg py-3 pl-12 pr-10 text-left bg-background-light dark:bg-background-dark border-2 border-border-light dark:border-border-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:border-primary transition">
          <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-text-muted-light dark:text-text-muted-dark">{icon}</span>
          {/* Muestra el valor o el placeholder si el valor es nulo/vacío o inválido */}
          <span className={`block truncate ${isValidValue ? 'text-text-light dark:text-text-dark' : 'text-text-muted-light dark:text-text-muted-dark'}`}>
            {isValidValue ? value : placeholder}
          </span>
          <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2">
            <FiChevronDown className="h-5 w-5 text-gray-400" aria-hidden="true" />
          </span>
        </Listbox.Button>
        <Transition 
          as={React.Fragment} 
          leave="transition ease-in duration-100" 
          leaveFrom="opacity-100" 
          leaveTo="opacity-0"
        >
          <Listbox.Options className="absolute mt-1 max-h-60 w-full overflow-auto rounded-xl bg-surface-light dark:bg-surface-dark py-1 text-base shadow-lg ring-1 ring-black/5 focus:outline-none z-50">
            {validOptions.length === 0 ? (
              <div className="relative cursor-default select-none py-2 px-4 text-text-muted-light dark:text-text-muted-dark">
                No hay opciones disponibles
              </div>
            ) : (
              validOptions.map((option, optionIdx) => (
                <Listbox.Option
                  key={optionIdx}
                  value={option}
                  className={({ active }) =>
                    `relative cursor-default select-none py-2 pl-10 pr-4 ${
                      active ? 'bg-primary/10 text-primary' : 'text-text-light dark:text-text-dark'
                    }`
                  }
                >
                  {({ selected }) => (
                    <>
                      <span className={`block truncate ${selected ? 'font-medium' : 'font-normal'}`}>
                        {option}
                      </span>
                      {selected ? (
                        <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-primary">
                          <FiCheck className="h-5 w-5" aria-hidden="true" />
                        </span>
                      ) : null}
                    </>
                  )}
                </Listbox.Option>
              ))
            )}
          </Listbox.Options>
        </Transition>
      </div>
    </Listbox>
  );
};

export default CustomSelect;
