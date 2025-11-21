// src/components/common/AutocompleteCell.jsx

import React, { useState, useEffect, useRef } from 'react';
import { useClickOutside } from '../../hooks/useClickOutside';
import { FiLoader } from 'react-icons/fi';
import Portal from './Portal';

const AutocompleteCell = ({ value, onRowChange, onRowUpdate, rowId, fieldName, searchType, codeField, nameField, staticOptions = null, displayOnSelect = 'name', queryParams = {} }) => {
  const [suggestions, setSuggestions] = useState(() => {
    // Inicializar con staticOptions si existen, sino array vacío
    return staticOptions && Array.isArray(staticOptions) ? staticOptions : [];
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState(() => {
    // Inicializar inputValue con el valor si existe
    if (staticOptions && Array.isArray(staticOptions) && staticOptions.length > 0 && value) {
      const selectedOption = staticOptions.find(opt => opt && opt[codeField] === value);
      if (selectedOption) {
        return displayOnSelect === 'name' ? selectedOption[nameField] : selectedOption[codeField];
      }
    }
    return value || '';
  });
  const [isMouseOverDropdown, setIsMouseOverDropdown] = useState(false);
  const wrapperRef = useRef(null);
  const dropdownRef = useRef(null);
  const [inputRect, setInputRect] = useState(null);
  const isFocused = useRef(false);
  // Usar useRef para almacenar queryParams y evitar loops infinitos
  const queryParamsRef = useRef(queryParams);
  const staticOptionsRef = useRef(staticOptions);
  const prevValueRef = useRef(value);
  const prevInputValueRef = useRef(null);
  
  // Actualizar refs en cada render (sin causar re-renders adicionales)
  queryParamsRef.current = queryParams;
  staticOptionsRef.current = staticOptions;

  useClickOutside(wrapperRef, () => setIsOpen(false));
  
  // Cerrar el dropdown cuando se hace scroll en la página principal
  useEffect(() => {
    if (!isOpen) return;

    const handleWindowScroll = () => {
      // Solo cerrar si el mouse NO está sobre el dropdown
      // Esto permite hacer scroll dentro del dropdown sin cerrarlo
      if (!isMouseOverDropdown) {
        setIsOpen(false);
      }
    };

    // Escuchar scroll en window (página principal)
    window.addEventListener('scroll', handleWindowScroll, true);
    document.addEventListener('scroll', handleWindowScroll, true);

    return () => {
      window.removeEventListener('scroll', handleWindowScroll, true);
      document.removeEventListener('scroll', handleWindowScroll, true);
    };
  }, [isOpen, isMouseOverDropdown]);
  
  // Sincroniza el valor externo con el input, pero solo si el input no está enfocado
  // IMPORTANTE: Solo actualizar cuando value cambia realmente
  useEffect(() => {
    // Solo actualizar si el valor externo cambió y el input no está enfocado
    if (!isFocused.current && prevValueRef.current !== value) {
      prevValueRef.current = value;
      
      // Si hay staticOptions, buscar ahí primero
      const currentStaticOptions = staticOptionsRef.current;
      if (currentStaticOptions && Array.isArray(currentStaticOptions) && currentStaticOptions.length > 0) {
        const selectedOption = currentStaticOptions.find(opt => opt && opt[codeField] === value);
        if (selectedOption) {
          const newValue = displayOnSelect === 'name' ? selectedOption[nameField] : selectedOption[codeField];
          setInputValue(newValue || '');
          return;
        }
      }
      // Si no hay staticOptions o no se encontró, usar el valor directamente
      setInputValue(value || '');
    }
  }, [value, codeField, nameField, displayOnSelect]);

  // Lógica de búsqueda (API o estática)
  useEffect(() => {
    // Evitar ejecutar si inputValue no cambió realmente (solo después de la primera ejecución)
    if (prevInputValueRef.current !== null && prevInputValueRef.current === inputValue) {
      return;
    }
    prevInputValueRef.current = inputValue;
    
    // Usar el ref para evitar loops infinitos
    const currentStaticOptions = staticOptionsRef.current;
    if (currentStaticOptions) {
      // Para opciones estáticas, siempre mostrar todas las opciones disponibles
      const staticArray = Array.isArray(currentStaticOptions) ? currentStaticOptions : [];
      setSuggestions(staticArray);
      return;
    }
    
    // Todos los tipos requieren al menos 1 carácter para buscar
    // No hay carga automática, el usuario debe escribir
    if (!inputValue || inputValue.length < 1) {
      setSuggestions([]);
      return;
    }

    // Solo buscar si hay un searchType válido
    if (!searchType) {
      return;
    }

    const handler = setTimeout(async () => {
        setIsLoading(true);
        try {
            // Construimos los parámetros de la URL dinámicamente usando el ref
            const currentQueryParams = queryParamsRef.current || {};
            const params = new URLSearchParams({
                type: searchType,
                ...currentQueryParams // Añadimos los parámetros extra desde el ref
            });
            
            // Agregar query si existe
            if (inputValue) {
              params.append('query', inputValue);
            }
            
            const response = await fetch(`http://localhost:81/Proyecto_ordenes_compra/ordenes_compra_back/api/search.php?${params.toString()}`);
            const responseText = await response.text();
            let data;
            try {
              data = JSON.parse(responseText);
            } catch (parseError) {
              data = [];
            }
            setSuggestions(Array.isArray(data) ? data : []);
        } catch (error) {
            setSuggestions([]);
        }
        setIsLoading(false);
    }, 500);

    return () => clearTimeout(handler);
  }, [inputValue, searchType]);

  const handleSelect = (suggestion, event) => {
    // Prevenir el comportamiento por defecto y la propagación
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    
    // --- ¡LA CORRECCIÓN CLAVE! ---
    // Si es AccountCode y tenemos onRowUpdate, actualizar ambos campos
    if (fieldName === 'AccountCode' && onRowUpdate) {
      onRowUpdate(rowId, {
        AccountCode: suggestion[codeField],
        AccountName: suggestion[nameField] || ''
      });
    } else {
      // Comportamiento normal para otros campos
      const syntheticEvent = { target: { name: fieldName, value: suggestion[codeField] } };
      onRowChange(rowId, syntheticEvent);
    }
    
    setInputValue(displayOnSelect === 'name' ? suggestion[nameField] : suggestion[codeField]);
    setIsMouseOverDropdown(false); // Resetear el estado del mouse
    setIsOpen(false);
    // Asegurar que el input pierda el foco después de seleccionar
    setTimeout(() => {
      if (wrapperRef.current) {
        const input = wrapperRef.current.querySelector('input');
        if (input) {
          input.blur();
          isFocused.current = false;
        }
      }
    }, 100);
  };

  return (
    <div className="relative" ref={wrapperRef}>
      <div className="relative">
        <input
          type="text" 
          name={fieldName} 
          value={inputValue}
          onFocus={() => { 
            isFocused.current = true; 
            setIsOpen(true); 
            if (wrapperRef.current) {
              setInputRect(wrapperRef.current.getBoundingClientRect());
            }
            // No cargar automáticamente, el usuario debe escribir
          }}
          onBlur={(e) => {
            // No cerrar inmediatamente en blur para permitir que el clic en la opción se procese
            // Usar un pequeño delay para permitir que el onMouseDown se ejecute primero
            setTimeout(() => {
              if (!isMouseOverDropdown) {
                isFocused.current = false;
              }
            }, 200);
          }}
          onChange={(e) => setInputValue(e.target.value)}
          className="w-full bg-transparent p-1 rounded-md focus:outline-none focus:ring-1 focus:ring-primary text-text-light dark:text-text-dark"
          autoComplete="off"
        />
        {isLoading && (
          <FiLoader className="absolute right-1 top-1/2 -translate-y-1/2 animate-spin text-primary text-xs" />
        )}
      </div>
      <Portal>
        {isOpen && inputRect && (
          <div 
            ref={dropdownRef}
            className="fixed z-50"
            style={{ 
              top: inputRect.bottom + window.scrollY + 4, 
              left: inputRect.left + window.scrollX, 
              width: inputRect.width 
            }}
            onMouseEnter={() => setIsMouseOverDropdown(true)}
            onMouseLeave={() => setIsMouseOverDropdown(false)}
          >
            <ul 
              className="mt-1 max-h-60 w-full overflow-y-auto rounded-xl bg-surface-light dark:bg-surface-dark shadow-lg border border-border-light dark:border-border-dark"
              onWheel={(e) => {
                // Prevenir que el scroll de la rueda del mouse dentro del dropdown se propague a window
                e.stopPropagation();
              }}
              onScroll={(e) => {
                // Prevenir que el scroll dentro del dropdown se propague a window
                e.stopPropagation();
              }}
            >
              {isLoading ? (
                  <li className="px-4 py-3 text-center text-text-muted-light dark:text-text-muted-dark">Buscando...</li>
              ) : suggestions.length > 0 ? (
                suggestions.map((s, index) => (
                  <li 
                    key={index} 
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelect(s, e);
                    }}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                    }}
                    className="px-4 py-3 hover:bg-primary/10 dark:hover:bg-primary/20 cursor-pointer transition border-b border-border-light dark:border-border-dark last:border-b-0"
                  >
                    <p className="font-semibold text-text-light dark:text-text-dark">{s[nameField] || ''}</p>
                    <p className="text-sm text-text-muted-light dark:text-text-muted-dark">{s[codeField] || ''}</p>
                  </li>
                ))
              ) : (
                <li className="px-4 py-3 text-center text-text-muted-light dark:text-text-muted-dark">No se encontraron resultados</li>
              )}
            </ul>
          </div>
        )}
      </Portal>
    </div>
  );
};

export default AutocompleteCell;
