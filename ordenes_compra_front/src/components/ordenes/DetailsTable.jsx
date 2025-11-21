// src/components/ordenes/DetailsTable.jsx
import React from 'react';
import { FiPlus, FiTrash2 } from 'react-icons/fi';

const DetailsTable = ({ items, onRowChange, onAddRow, onDeleteRow }) => {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <thead>
          <tr className="border-b-2 border-border-light dark:border-border-dark bg-background-light dark:bg-slate-900/50">
            <th className="p-3 text-sm font-semibold">#</th>
            <th className="p-3 text-sm font-semibold">Descripción</th>
            <th className="p-3 text-sm font-semibold">Cuenta de Mayor</th>
            <th className="p-3 text-sm font-semibold text-right">Total (QTZ)</th>
            <th className="p-3 text-sm font-semibold text-center">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, index) => (
            <tr key={item.id} className="border-b border-border-light dark:border-border-dark">
              <td className="p-2">{index + 1}</td>
              <td className="p-2">
                <input 
                  type="text" 
                  name="descripcion" 
                  value={item.descripcion} 
                  onChange={(e) => onRowChange(item.id, e)} 
                  className="w-full bg-transparent p-1 rounded-md focus:outline-none focus:ring-1 focus:ring-primary text-text-light dark:text-text-dark"
                />
              </td>
              <td className="p-2">
                <input 
                  type="text" 
                  name="cuentaMayor" 
                  value={item.cuentaMayor} 
                  onChange={(e) => onRowChange(item.id, e)} 
                  className="w-full bg-transparent p-1 rounded-md focus:outline-none focus:ring-1 focus:ring-primary text-text-light dark:text-text-dark"
                />
              </td>
              <td className="p-2">
                <input 
                  type="number" 
                  name="total" 
                  value={item.total} 
                  onChange={(e) => onRowChange(item.id, e)} 
                  className="w-full bg-transparent p-1 rounded-md text-right focus:outline-none focus:ring-1 focus:ring-primary text-text-light dark:text-text-dark"
                />
              </td>
              <td className="p-2 text-center">
                <button type="button" onClick={() => onDeleteRow(item.id)} className="p-2 rounded-md text-danger hover:bg-danger/10"><FiTrash2 /></button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <button type="button" onClick={onAddRow} className="mt-4 flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary-dark transition-colors">
        <FiPlus /> Añadir Nueva Línea
      </button>
    </div>
  );
};

export default DetailsTable;

