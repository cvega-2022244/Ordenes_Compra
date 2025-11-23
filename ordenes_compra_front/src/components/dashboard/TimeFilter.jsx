// src/components/dashboard/TimeFilter.jsx
import React from 'react';

const filters = ['Hoy', 'Esta Semana', 'Este Mes', 'Todos'];

const TimeFilter = ({ activeFilter, onFilterChange }) => {
  return (
    <div className="flex items-center bg-background-light dark:bg-slate-900/50 p-1 rounded-lg">
      {filters.map((filter) => (
        <button
          key={filter}
          onClick={() => onFilterChange(filter)}
          className={`px-4 py-1.5 text-sm font-semibold rounded-md transition-colors duration-300
            ${activeFilter === filter
              ? 'bg-primary text-white shadow'
              : 'text-text-muted-light dark:text-text-muted-dark hover:text-text-light dark:hover:text-text-dark'
            }`
          }
        >
          {filter}
        </button>
      ))}
    </div>
  );
};

export default TimeFilter;
