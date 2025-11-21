// src/components/ordenes/DetailsTableSAP.jsx

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiPlus, FiTrash2, FiChevronDown, FiChevronRight } from 'react-icons/fi';
import AutocompleteCell from '../common/AutocompleteCell';
import AccountCombobox from './AccountCombobox';

const DetailsTableSAP = ({ items, onRowChange, onRowUpdate, onAddRow, onDeleteRow, expandedRowId, onToggleExpand }) => {
  const taxOptions = [
    { TaxCode: 'IVA', Name: 'Impuesto al Valor Agregado' },
    { TaxCode: 'EXE', Name: 'Exento' }
  ];

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left min-w-[900px]">
        {/* --- CABECERA DE LA TABLA REFINADA --- */}
        <thead className="border-b-2 border-border-light dark:border-border-dark">
          <tr>
            <th className="w-12 p-3 text-sm font-semibold text-text-muted-light dark:text-text-muted-dark"></th>
            <th className="p-3 text-sm font-semibold text-text-muted-light dark:text-text-muted-dark">Descripción (ItemDescription)</th>
            <th className="p-3 text-sm font-semibold text-text-muted-light dark:text-text-muted-dark">Cuenta de Mayor</th>
            <th className="p-3 text-sm font-semibold text-text-muted-light dark:text-text-muted-dark">Impuesto</th>
            <th className="p-3 text-sm font-semibold text-text-muted-light dark:text-text-muted-dark text-right">Precio Unitario</th>
            <th className="p-3 text-sm font-semibold text-text-muted-light dark:text-text-muted-dark text-center">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <React.Fragment key={item.id}>
              {/* --- FILA PRINCIPAL --- */}
              <tr className="border-b border-border-light dark:border-border-dark hover:bg-slate-50 dark:hover:bg-slate-700/30">
                <td className="text-center p-2">
                  <button 
                    type="button" 
                    onClick={() => onToggleExpand(item.id)} 
                    className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                  >
                    {expandedRowId === item.id ? <FiChevronDown className="text-text-light dark:text-text-dark"/> : <FiChevronRight className="text-text-light dark:text-text-dark"/>}
                  </button>
                </td>
                <td className="p-2">
                  <input 
                    type="text" 
                    name="ItemDescription" 
                    value={item.ItemDescription || ''} 
                    onChange={(e) => onRowChange(item.id, e)} 
                    className="w-full bg-transparent p-1 rounded-md focus:outline-none focus:ring-1 focus:ring-primary text-text-light dark:text-text-dark" 
                  />
                </td>
                <td className="p-2">
                  <AccountCombobox 
                    value={item.AccountCode || ''} 
                    onRowUpdate={onRowUpdate} 
                    rowId={item.id} 
                    fieldName="AccountCode" 
                  />
                </td>
                <td className="p-2 w-40">
                  <AutocompleteCell 
                    value={item.TaxCode || 'IVA'} 
                    onRowChange={onRowChange} 
                    rowId={item.id} 
                    fieldName="TaxCode" 
                    staticOptions={taxOptions}
                    codeField="TaxCode" 
                    nameField="Name"
                    displayOnSelect="code"
                  />
                </td>
                <td className="p-2 w-40">
                  <input 
                    type="number" 
                    name="UnitPrice" 
                    value={item.UnitPrice || ''} 
                    onChange={(e) => onRowChange(item.id, e)} 
                    className="w-full bg-transparent p-1 rounded-md text-right focus:outline-none focus:ring-1 focus:ring-primary text-text-light dark:text-text-dark" 
                  />
                </td>
                <td className="p-2 w-20 text-center">
                  <button 
                    type="button" 
                    onClick={() => onDeleteRow(item.id)} 
                    className="p-2 rounded-md text-danger hover:bg-danger/10 transition"
                  >
                    <FiTrash2 />
                  </button>
                </td>
              </tr>
              
              {/* --- FILA EXPANDIBLE CON TODOS LOS CENTROS DE COSTO --- */}
              <AnimatePresence>
                {expandedRowId === item.id && (
                  <motion.tr 
                    initial={{ opacity: 0, height: 0 }} 
                    animate={{ opacity: 1, height: 'auto' }} 
                    exit={{ opacity: 0, height: 0 }}
                    className="border-b border-border-light dark:border-border-dark"
                  >
                    <td></td>
                    <td colSpan="5" className="p-0">
                      <div className="p-4 bg-background-light dark:bg-slate-900/50 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-text-muted-light dark:text-text-muted-dark mb-2">
                            Departamento (CostingCode)
                          </label>
                          <AutocompleteCell 
                            value={item.CostingCode || ''} 
                            onRowChange={onRowChange} 
                            rowId={item.id} 
                            fieldName="CostingCode" 
                            searchType="costing_dimensions" 
                            queryParams={{ dimCode: 1 }} 
                            codeField="CenterCode" 
                            nameField="CenterName"
                            displayOnSelect="name"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-text-muted-light dark:text-text-muted-dark mb-2">
                            Área (CostingCode2)
                          </label>
                          <AutocompleteCell 
                            value={item.CostingCode2 || ''} 
                            onRowChange={onRowChange} 
                            rowId={item.id} 
                            fieldName="CostingCode2" 
                            searchType="costing_dimensions" 
                            queryParams={{ dimCode: 2 }} 
                            codeField="CenterCode" 
                            nameField="CenterName"
                            displayOnSelect="name"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-text-muted-light dark:text-text-muted-dark mb-2">
                            División (CostingCode3)
                          </label>
                          <AutocompleteCell 
                            value={item.CostingCode3 || ''} 
                            onRowChange={onRowChange} 
                            rowId={item.id} 
                            fieldName="CostingCode3" 
                            searchType="costing_dimensions" 
                            queryParams={{ dimCode: 3 }} 
                            codeField="CenterCode" 
                            nameField="CenterName"
                            displayOnSelect="name"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-text-muted-light dark:text-text-muted-dark mb-2">
                            Sub-División (CostingCode4)
                          </label>
                          <AutocompleteCell 
                            value={item.CostingCode4 || ''} 
                            onRowChange={onRowChange} 
                            rowId={item.id} 
                            fieldName="CostingCode4" 
                            searchType="costing_dimensions" 
                            queryParams={{ dimCode: 4 }} 
                            codeField="CenterCode" 
                            nameField="CenterName"
                            displayOnSelect="name"
                          />
                        </div>
                      </div>
                    </td>
                  </motion.tr>
                )}
              </AnimatePresence>
            </React.Fragment>
          ))}
        </tbody>
      </table>
      <button 
        type="button" 
        onClick={onAddRow} 
        className="mt-4 flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary-dark transition-colors"
      >
        <FiPlus /> Añadir Línea
      </button>
    </div>
  );
};

export default DetailsTableSAP;
