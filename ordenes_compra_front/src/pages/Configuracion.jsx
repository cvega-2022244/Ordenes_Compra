// src/pages/Configuracion.jsx
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from '../components/ThemeToggle'; // Reutilizamos el toggle de tema
import SettingsInput from '../components/settings/SettingsInput';
import { FiUser, FiEye, FiBell, FiMail } from 'react-icons/fi';

const tabs = [
  { id: 'profile', label: 'Perfil de Usuario', icon: <FiUser /> },
  { id: 'appearance', label: 'Apariencia', icon: <FiEye /> },
  { id: 'notifications', label: 'Notificaciones', icon: <FiBell /> },
];

const Configuracion = () => {
  const [activeTab, setActiveTab] = useState(tabs[0].id);
  const { user } = useAuth();

  const tabContentVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -10 },
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
      {/* --- CABECERA --- */}
      <header className="mb-10">
        <h1 className="text-4xl md:text-5xl font-bold text-text-light dark:text-text-dark">Configuración</h1>
        <p className="text-text-muted-light dark:text-text-muted-dark mt-2">
          Ajusta tus preferencias de perfil y aplicación.
        </p>
      </header>

      <div className="flex flex-col lg:flex-row gap-8 lg:gap-12">
        {/* --- NAVEGACIÓN DE PESTAÑAS RESPONSIVE --- */}
        <aside className="lg:w-1/4">
          {/* flex-row en móvil, flex-col en escritorio */}
          <nav className="flex flex-row lg:flex-col gap-2 overflow-x-auto pb-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-3 w-full p-4 rounded-xl text-left font-semibold transition-colors relative ${
                  activeTab === tab.id
                    ? 'bg-primary/10 text-primary'
                    : 'text-text-muted-light dark:text-text-muted-dark hover:bg-slate-100 dark:hover:bg-slate-700/50'
                }`}
              >
                {tab.icon}
                <span className="hidden sm:inline">{tab.label}</span>
                {activeTab === tab.id && (
                  <motion.div
                    layoutId="activeSettingsTab"
                    className="absolute left-0 top-0 h-full w-1 bg-primary rounded-l-xl"
                    transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                  />
                )}
              </button>
            ))}
          </nav>
        </aside>

        {/* --- CONTENIDO DE LA PESTAÑA ACTIVA --- */}
        <main className="flex-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              variants={tabContentVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              transition={{ duration: 0.2 }}
            >
              {activeTab === 'profile' && (
                <div className="bg-surface-light dark:bg-surface-dark p-8 rounded-2xl shadow-lg border border-border-light dark:border-border-dark">
                  <h3 className="text-2xl font-bold mb-6">Información Personal</h3>
                  <form className="space-y-6">
                    <SettingsInput label="Nombre Completo" name="fullName" type="text" value={user?.nombre_completo || user?.name || 'Usuario'} icon={<FiUser />} />
                    <SettingsInput label="Correo Electrónico" name="email" type="email" value={user?.email || 'usuario@ejemplo.com'} icon={<FiMail />} />
                    <div className="pt-4 flex justify-end">
                       <button type="submit" className="px-6 py-3 text-sm font-semibold text-white bg-primary rounded-xl hover:bg-primary-dark transition shadow-lg shadow-primary/30">
                        Guardar Cambios
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {activeTab === 'appearance' && (
                <div className="bg-surface-light dark:bg-surface-dark p-8 rounded-2xl shadow-lg border border-border-light dark:border-border-dark">
                   <h3 className="text-2xl font-bold mb-6">Apariencia</h3>
                   <div className="flex justify-between items-center p-4 bg-background-light dark:bg-background-dark rounded-lg">
                      <div>
                        <h4 className="font-semibold text-text-light dark:text-text-dark">Modo Oscuro</h4>
                        <p className="text-sm text-text-muted-light dark:text-text-muted-dark">Activa o desactiva el tema oscuro.</p>
                      </div>
                      <ThemeToggle />
                   </div>
                </div>
              )}

               {activeTab === 'notifications' && (
                <div className="bg-surface-light dark:bg-surface-dark p-8 rounded-2xl shadow-lg border border-border-light dark:border-border-dark">
                   <h3 className="text-2xl font-bold mb-6">Notificaciones</h3>
                   <p className="text-text-muted-light dark:text-text-muted-dark">Próximamente podrás configurar tus notificaciones aquí.</p>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </motion.div>
  );
};

export default Configuracion;
