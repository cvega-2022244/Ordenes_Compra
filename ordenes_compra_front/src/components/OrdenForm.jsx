// src/components/OrdenForm.jsx
import React from 'react';
import { motion } from 'framer-motion';
import InputField from './InputField';
import DetailsTable from './DetailsTable';
import SummarySection from './SummarySection';
import ActionButtons from './ActionButtons';
import { FiTruck, FiUser, FiHash, FiCalendar } from 'react-icons/fi';

// Acepta una nueva prop `existingOrder` y `onSave`
const OrdenForm = ({ existingOrder, onSave }) => {
  const sectionVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: i => ({
      opacity: 1,
      y: 0,
      transition: {
        delay: i * 0.15,
        duration: 0.5
      },
    }),
  };

  return (
    <form onSubmit={onSave} className="space-y-8">
      {/* ---- SECCIÓN DE DATOS GENERALES ---- */}
      <motion.div
        custom={0}
        variants={sectionVariants}
        initial="hidden"
        animate="visible"
        className="bg-surface dark:bg-slate-800 rounded-xl shadow-lg p-6 md:p-8"
      >
        <h2 className="text-xl font-semibold text-slate-700 dark:text-slate-200 mb-6 border-b border-slate-200 dark:border-slate-700 pb-4">
          Información General
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <InputField label="Proveedor" id="proveedor" icon={<FiTruck />} placeholder="P00776" defaultValue={existingOrder?.provider} />
          <InputField label="Nombre" id="nombre" icon={<FiUser />} placeholder="SERGIO ANTONIO HUERTAS V" className="md:col-span-2" defaultValue={existingOrder?.provider} />
          <InputField label="No. Ref del acreedor" id="ref_acreedor" icon={<FiHash />} placeholder="Introduce la referencia" />
          <InputField label="Fecha de Contabilización" id="fecha_contabilizacion" icon={<FiCalendar />} type="date" defaultValue={existingOrder?.date} />
          <InputField label="Fecha de Entrega" id="fecha_entrega" icon={<FiCalendar />} type="date" />
          <InputField label="Fecha de Documento" id="fecha_documento" icon={<FiCalendar />} type="date" />
        </div>
      </motion.div>

      {/* ---- SECCIÓN DE DETALLES DEL SERVICIO ---- */}
      <motion.div
        custom={1}
        variants={sectionVariants}
        initial="hidden"
        animate="visible"
        className="bg-surface dark:bg-slate-800 rounded-xl shadow-lg p-6 md:p-8"
      >
        <h2 className="text-xl font-semibold text-slate-700 dark:text-slate-200 mb-6 border-b border-slate-200 dark:border-slate-700 pb-4">
          Contenido del Servicio
        </h2>
        <DetailsTable />
      </motion.div>

      {/* ---- SECCIÓN DE RESUMEN Y TOTALES ---- */}
      <motion.div
        custom={2}
        variants={sectionVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 lg:grid-cols-3 gap-8"
      >
        <div className="lg:col-span-2 bg-surface dark:bg-slate-800 rounded-xl shadow-lg p-6">
            <h3 className="font-semibold text-slate-700 dark:text-slate-200 mb-2">Comentarios</h3>
            <textarea
                placeholder="Añade comentarios..."
                rows="5"
                className="w-full p-3 bg-slate-50 dark:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-primary/50 focus:border-primary transition duration-200"
            ></textarea>
        </div>
        <SummarySection />
      </motion.div>

       {/* ---- BOTONES DE ACCIÓN ---- */}
       <motion.div
         custom={3}
         variants={sectionVariants}
         initial="hidden"
         animate="visible"
       >
        <ActionButtons onSave={onSave} />
       </motion.div>
    </form>
  );
};

export default OrdenForm;
