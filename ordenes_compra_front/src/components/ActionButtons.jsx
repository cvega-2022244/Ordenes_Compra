// src/components/ActionButtons.jsx
import React from 'react';
import { FiSave, FiSend, FiXCircle } from 'react-icons/fi';

const ActionButtons = ({ onSave }) => {
    return (
        <div className="flex justify-end items-center gap-4">
            <button type="button" className="px-5 py-2.5 text-sm font-medium text-secondary dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition">
                Cancelar
            </button>
            <button type="button" className="flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-primary bg-primary/10 dark:bg-primary/20 rounded-lg hover:bg-primary/20 dark:hover:bg-primary/30 transition">
                <FiSave />
                Guardar Borrador
            </button>
            <button type="submit" onClick={onSave} className="flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-primary rounded-lg shadow-md hover:bg-primary-dark transition-all duration-300 transform hover:scale-105">
                <FiSend />
                Enviar para Aprobación
            </button>
        </div>
    )
}

export default ActionButtons;
