// src/components/common/StatusFilter.jsx

import React from 'react';

const options = ['Todos', 'Pendiente', 'Aprobado', 'Rechazado'];

const StatusFilter = ({ activeFilter, onFilterChange }) => {
  return (
    <div className="flex items-center bg-background-light dark:bg-slate-900/50 p-1 rounded-lg border border-border-light dark:border-border-dark">
      {options.map(option => (
        <button
          key={option}
          onClick={() => onFilterChange(option)}
          className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors duration-300 ${
            activeFilter === option 
              ? 'bg-primary text-white shadow-lg shadow-primary/30' 
              : 'text-text-muted-light dark:text-text-muted-dark hover:bg-slate-200 dark:hover:bg-slate-700'
          }`}
        >
          {option}
        </button>
      ))}
    </div>
  );
};

export default StatusFilter;

