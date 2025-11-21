// src/components/InputField.jsx

import React from 'react';
import DatePicker from 'react-datepicker';
import "react-datepicker/dist/react-datepicker.css";
import '../styles/DatePicker.css';

const InputField = ({ label, id, icon, type = 'text', value, onChange, className = '', readOnly = false }) => {
  // --- LÓGICA FINAL Y SIMPLIFICADA PARA EL DATEPICKER ---
  if (type === 'date') {
    // Validar que el valor sea una fecha válida o null
    const isValidDate = value instanceof Date && !isNaN(value.getTime());
    const selectedDate = isValidDate ? value : null;
    
    // Fechas límite para evitar problemas con el dropdown
    const minDate = new Date(1900, 0, 1);
    const maxDate = new Date(2100, 11, 31);
    
    return (
      <div className={`flex flex-col ${className}`}>
        <label className="mb-2 font-semibold text-text-muted-light dark:text-text-muted-dark text-sm">{label}</label>
        <div className="relative">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted-light dark:text-text-muted-dark z-10">{icon}</span>
          <DatePicker
            selected={selectedDate}
            onChange={(date) => onChange(id, date)}
            dateFormat="dd/MM/yyyy"
            placeholderText="dd/mm/aaaa"
            className="w-full pl-12 pr-4 py-3 bg-background-light dark:bg-background-dark border-2 border-border-light dark:border-border-dark rounded-xl focus:ring-2 focus:ring-primary/50 focus:border-primary transition"
            showYearDropdown
            showMonthDropdown
            dropdownMode="select"
            isClearable
            minDate={minDate}
            maxDate={maxDate}
            openToDate={selectedDate || new Date()}
            strictParsing={false}
          />
        </div>
      </div>
    );
  }

  // --- LÓGICA PARA TODOS LOS DEMÁS INPUTS (SIN CAMBIOS) ---
  return (
    <div className={`flex flex-col ${className}`}>
      <label htmlFor={id} className="mb-2 font-semibold text-text-muted-light dark:text-text-muted-dark text-sm">{label}</label>
      <div className="relative">
        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted-light dark:text-text-muted-dark">{icon}</span>
        <input
          type={type} 
          id={id} 
          name={id} 
          value={value || ''} // || '' previene el warning de React sobre componentes no controlados
          onChange={onChange}
          readOnly={readOnly}
          className={`w-full pl-12 pr-4 py-3 bg-background-light dark:bg-background-dark border-2 border-border-light dark:border-border-dark rounded-xl focus:ring-2 focus:ring-primary/50 focus:border-primary transition text-text-light dark:text-text-dark ${readOnly ? 'bg-slate-100 dark:bg-slate-800 cursor-not-allowed' : ''}`}
        />
      </div>
    </div>
  );
};

export default InputField;
