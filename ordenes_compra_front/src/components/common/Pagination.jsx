// src/components/common/Pagination.jsx

import React from 'react';
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';

const pageSizeOptions = [5, 10, 20, 50];

const Pagination = ({ currentPage, totalItems, itemsPerPage, onPageChange, onItemsPerPageChange }) => {
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const indexOfFirstItem = totalItems > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0;
  const indexOfLastItem = Math.min(currentPage * itemsPerPage, totalItems);

  const handleItemsPerPageChange = (e) => {
    if (onItemsPerPageChange) {
      onItemsPerPageChange(Number(e.target.value));
    }
  };

  if (totalItems === 0) return null; // No mostrar si no hay ítems

  return (
    <div className="p-4 flex flex-col sm:flex-row justify-between items-center text-sm text-text-muted-light dark:text-text-muted-dark">
      {/* --- ¡NUEVO SELECTOR! --- */}
      {onItemsPerPageChange && (
        <div className="flex items-center gap-2 mb-4 sm:mb-0">
          <span>Mostrar</span>
          <select
            value={itemsPerPage}
            onChange={handleItemsPerPageChange}
            className="bg-background-light dark:bg-background-dark border border-border-light dark:border-border-dark rounded-md px-2 py-1 text-text-light dark:text-text-dark focus:outline-none focus:ring-2 focus:ring-primary/50"
          >
            {pageSizeOptions.map(size => (
              <option key={size} value={size}>{size}</option>
            ))}
          </select>
          <span>registros</span>
        </div>
      )}
      <div className="flex items-center gap-4">
        <span className="text-text-light dark:text-text-dark">
          Mostrando {indexOfFirstItem}-{indexOfLastItem} de {totalItems}
        </span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className="p-2 rounded-md hover:bg-slate-200 dark:hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed text-text-light dark:text-text-dark transition-colors"
          >
            <FiChevronLeft/>
          </button>
          <span className="font-semibold text-text-light dark:text-text-dark">
            Página {currentPage} de {totalPages}
          </span>
          <button
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="p-2 rounded-md hover:bg-slate-200 dark:hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed text-text-light dark:text-text-dark transition-colors"
          >
            <FiChevronRight/>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Pagination;
