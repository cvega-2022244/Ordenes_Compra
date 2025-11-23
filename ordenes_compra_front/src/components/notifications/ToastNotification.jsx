// src/components/notifications/ToastNotification.jsx

import React from 'react';

import { motion } from 'framer-motion';

import toast from 'react-hot-toast';

import { FiCheckCircle, FiAlertCircle, FiX } from 'react-icons/fi';

const icons = {

  success: <FiCheckCircle size={20} />,

  error: <FiAlertCircle size={20} />,

};

const colors = {

  success: 'bg-success',

  error: 'bg-danger',

};

const iconColors = {

  success: 'text-success',

  error: 'text-danger',

};

const ToastNotification = ({ t, type, title, message }) => {

  const icon = icons[type];

  const colorClass = colors[type];

  const iconColorClass = iconColors[type];

  return (

    <motion.div

      initial={{ opacity: 0, x: 50 }}

      animate={{ opacity: 1, x: 0 }}

      exit={{ opacity: 0, x: 50 }}

      transition={{ type: 'spring', stiffness: 300, damping: 30 }}

      className="relative flex items-center w-full max-w-sm p-4 bg-surface-light dark:bg-surface-dark rounded-xl shadow-2xl border border-border-light dark:border-border-dark overflow-hidden"

    >

      {/* Barra de color lateral */}

      <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${colorClass}`}></div>

      {/* Icono */}

      <div className={`flex-shrink-0 p-2 rounded-full ${colorClass}/10 ${iconColorClass}`}>

        {icon}

      </div>

      {/* Contenido */}

      <div className="ml-4 flex-1">

        <p className="font-bold text-text-light dark:text-text-dark">{title}</p>

        <p className="text-sm text-text-muted-light dark:text-text-muted-dark">{message}</p>

      </div>

      

      {/* Botón de cerrar */}

      <button

        onClick={() => toast.dismiss(t.id)}

        className="ml-4 p-1 rounded-full text-text-muted-light dark:text-text-muted-dark hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"

      >

        <FiX size={18} />

      </button>

    </motion.div>

  );

};

export default ToastNotification;

