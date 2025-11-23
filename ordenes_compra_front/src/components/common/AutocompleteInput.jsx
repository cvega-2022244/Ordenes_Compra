// src/components/common/AutocompleteInput.jsx

import React, { useState, useEffect, useRef } from 'react';
import { useClickOutside } from '../../hooks/useClickOutside';
import { FiLoader } from 'react-icons/fi';

const AutocompleteInput = ({ label, id, icon, value, onInputChange, onSuggestionSelect, searchType }) => {
  const [suggestions, setSuggestions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef(null);
  
  useClickOutside(wrapperRef, () => setIsOpen(false));

  // Debounce para evitar llamadas a la API en cada tecleo
  useEffect(() => {
    // Limpiar sugerencias si el valor es muy corto
    if (!value || value.length < 2) {
      setSuggestions([]);
      setIsOpen(false);
      setIsLoading(false);
      return;
    }

    const handler = setTimeout(async () => {
      setIsLoading(true);
      try {
        const response = await fetch(`http://localhost:80/Proyecto_ordenes_compra/ordenes_compra_back/api/search.php?type=${searchType}&query=${encodeURIComponent(value)}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        });
        
        if (response.ok) {
          const responseText = await response.text();
          let data;
          try {
            data = JSON.parse(responseText);
          } catch (parseError) {
            // Si no es JSON válido, asumir que es un array vacío
            data = [];
          }
          
          // Asegurar que data sea un array
          const suggestionsArray = Array.isArray(data) ? data : (data.results || []);
          setSuggestions(suggestionsArray);
          // Abrir el dropdown si hay sugerencias o si no hay pero el usuario está escribiendo
          setIsOpen(true);
        } else {
          // Si hay error HTTP, simplemente no mostrar sugerencias
          setSuggestions([]);
          setIsOpen(false);
        }
      } catch (error) {
        // Silenciar errores de red - no mostrar errores en consola
        setSuggestions([]);
        setIsOpen(false);
      } finally {
        setIsLoading(false);
      }
    }, 500); // Aumentado a 500ms para reducir llamadas

    return () => clearTimeout(handler);
  }, [value, searchType]);

  const handleSelect = (suggestion) => {
    onSuggestionSelect(suggestion);
    setIsOpen(false);
  };

  const handleInputChange = (e) => {
    onInputChange(e);
    // No cerrar las sugerencias aquí, se abrirán automáticamente cuando lleguen los resultados
  };

  return (
    <div className="flex flex-col relative" ref={wrapperRef}>
      {label && (
        <label htmlFor={id} className="mb-2 font-semibold text-text-muted-light dark:text-text-muted-dark text-sm">{label}</label>
      )}
      <div className="relative">
        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted-light dark:text-text-muted-dark z-10">{icon}</span>
        <input
          type="text" 
          id={id} 
          name={id} 
          value={value || ''} 
          onChange={handleInputChange}
          className="w-full pl-12 pr-12 py-3 bg-background-light dark:bg-background-dark border-2 border-border-light dark:border-border-dark rounded-xl focus:ring-2 focus:ring-primary/50 focus:border-primary transition text-text-light dark:text-text-dark"
          autoComplete="off"
        />
        {isLoading && (
          <FiLoader className="absolute right-4 top-1/2 -translate-y-1/2 animate-spin text-primary" />
        )}
      </div>
      
      {isOpen && suggestions.length > 0 && (
        <ul className="absolute top-full mt-1 w-full bg-surface-light dark:bg-surface-dark rounded-xl shadow-lg border border-border-light dark:border-border-dark z-50 max-h-60 overflow-y-auto">
          {suggestions.map((s, index) => (
            <li 
              key={index} 
              onClick={() => handleSelect(s)}
              className="px-4 py-3 hover:bg-primary/10 dark:hover:bg-primary/20 cursor-pointer transition border-b border-border-light dark:border-border-dark last:border-b-0"
            >
              <p className="font-semibold text-text-light dark:text-text-dark">{s.CardCode || s.Code}</p>
              <p className="text-sm text-text-muted-light dark:text-text-muted-dark">{s.CardName || s.Name}</p>
            </li>
          ))}
        </ul>
      )}
      
      {isOpen && !isLoading && suggestions.length === 0 && value.length >= 2 && (
        <div className="absolute top-full mt-1 w-full bg-surface-light dark:bg-surface-dark rounded-xl shadow-lg border border-border-light dark:border-border-dark z-50 p-4">
          <p className="text-sm text-text-muted-light dark:text-text-muted-dark text-center">No se encontraron resultados</p>
        </div>
      )}
    </div>
  );
};

export default AutocompleteInput;

