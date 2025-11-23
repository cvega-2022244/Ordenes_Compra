// src/components/SummarySection.jsx
import React from 'react';

const SummarySection = () => {
  return (
    <div className="bg-slate-800 text-white rounded-xl shadow-md p-6 flex flex-col justify-between">
      <h3 className="font-semibold mb-4">Resumen de Totales</h3>
      <div className="space-y-3 text-sm">
        <div className="flex justify-between items-center">
          <span className="text-slate-300">Total antes de descuento</span>
          <span className="font-mono font-medium">QTZ 350.00</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-slate-300">Impuesto (IVA)</span>
          <span className="font-mono font-medium">QTZ 42.00</span>
        </div>
      </div>
      <div className="border-t border-slate-600 mt-4 pt-4">
        <div className="flex justify-between items-center text-lg font-bold">
          <span>Total a Pagar</span>
          <span className="font-mono text-primary-light">QTZ 392.00</span>
        </div>
      </div>
    </div>
  );
};

export default SummarySection;

