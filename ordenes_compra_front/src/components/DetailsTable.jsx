// src/components/DetailsTable.jsx
import React from 'react';
import { FiPlus, FiTrash2 } from 'react-icons/fi';

const DetailsTable = () => {
  const items = [{ desc: 'ENTREGA-PEDIDO', cuenta: '61116003-01-01', total: '350.00' }];

  return (
    <div>
      <table className="w-full text-left">
        <thead>
          <tr className="border-b-2 border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-500 dark:text-slate-400">
            <th className="p-3">#</th>
            <th className="p-3">Descripción</th>
            <th className="p-3">Cuenta de Mayor</th>
            <th className="p-3 text-right">Total (QTZ)</th>
            <th className="p-3 text-center">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, index) => (
            <tr key={index} className="border-b border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50">
              <td className="p-3 font-medium text-slate-600 dark:text-slate-300">{index + 1}</td>
              <td className="p-3 text-slate-800 dark:text-slate-200">{item.desc}</td>
              <td className="p-3 text-slate-500 dark:text-slate-400">{item.cuenta}</td>
              <td className="p-3 text-right font-mono text-slate-800 dark:text-slate-200">{item.total}</td>
              <td className="p-3 text-center">
                <button className="text-danger hover:text-danger/70 p-1 rounded-full transition-colors"><FiTrash2 /></button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <button className="mt-4 flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary-dark transition-colors"><FiPlus />Añadir Nueva Línea</button>
    </div>
  );
};

export default DetailsTable;
