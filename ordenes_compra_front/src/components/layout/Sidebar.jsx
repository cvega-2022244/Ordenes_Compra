// src/components/layout/Sidebar.jsx

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useClickOutside } from '../../hooks/useClickOutside';
import ThemeToggle from '../ThemeToggle';
import { FiGrid, FiFilePlus, FiList, FiSettings, FiUser, FiLogOut, FiChevronsLeft, FiChevronsRight, FiSun, FiMoon, FiShield, FiUsers, FiCheckSquare, FiDatabase } from 'react-icons/fi';

const sidebarVariants = {
  open: { width: '16rem' },
  closed: { width: '5rem' },
};

const mobileSidebarVariants = {
  open: { x: 0 },
  closed: { x: '-100%' },
};

const itemVariants = {
  open: { opacity: 1, x: 0, transition: { type: 'spring', stiffness: 300, damping: 30 } },
  closed: { opacity: 0, x: -10, transition: { duration: 0.1 } },
};

const Sidebar = ({ isOpen, setIsOpen }) => {
  const location = useLocation();
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [isUserMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef();

  useClickOutside(userMenuRef, () => setUserMenuOpen(false));

  const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' && window.innerWidth < 1024);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 1024);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // --- ¡LÓGICA DE PERMISOS POR ROL! ---
  const navItems = [
    { icon: <FiGrid size={20}/>, name: 'Dashboard', to: '/', roles: ['Usuario', 'Jefe', 'Compras', 'Finanzas', 'Admin'] },
    { icon: <FiFilePlus size={20}/>, name: 'Nueva Orden', to: '/crear-orden', roles: ['Usuario', 'Jefe', 'Compras', 'Finanzas', 'Admin'] },
    { icon: <FiList size={20}/>, name: 'Mis Órdenes', to: '/ordenes', roles: ['Usuario', 'Jefe', 'Compras', 'Finanzas', 'Admin'] },
    { icon: <FiShield size={20}/>, name: 'Aprobaciones', to: '/aprobaciones', roles: ['Jefe', 'Compras', 'Admin'] },
    // --- ¡LA LÍNEA ACTUALIZADA! ---
    { icon: <FiCheckSquare size={20}/>, name: 'Mi Historial', to: '/historial-aprobaciones', roles: ['Jefe', 'Admin', 'Compras'] },
    { icon: <FiDatabase size={20}/>, name: 'Todas las Órdenes', to: '/todas-las-ordenes', roles: ['Finanzas', 'Admin'] },
    { icon: <FiUsers size={20}/>, name: 'Usuarios', to: '/gestion-usuarios', roles: ['Admin'] },
    { icon: <FiSettings size={20}/>, name: 'Configuración', to: '/configuracion', roles: ['Usuario', 'Jefe', 'Compras', 'Finanzas', 'Admin'] },
  ];

  return (
    <>
      {isOpen && isMobile && <div onClick={() => setIsOpen(false)} className="fixed inset-0 bg-black/50 z-20"></div>}

      <motion.aside
        variants={isMobile ? mobileSidebarVariants : sidebarVariants}
        initial={false}
        animate={isOpen ? 'open' : 'closed'}
        transition={{ type: 'spring', stiffness: 400, damping: 40 }}
        // --- ¡LA CORRECCIÓN CLAVE! ---
        // 'fixed' para móvil, 'lg:relative' para escritorio. 'flex-shrink-0' es crucial.
        className="bg-surface-light dark:bg-surface-dark border-r border-border-light dark:border-border-dark flex flex-col shadow-2xl z-30 fixed h-full lg:relative flex-shrink-0"
      >
      {/* Contenedor principal para permitir que el pie de página se quede abajo */}
      <div className="flex flex-col flex-1">
        {/* ... (Cabecera con logo) ... */}
        <div className="flex items-center h-20 p-4 border-b border-border-light dark:border-border-dark overflow-hidden justify-between lg:justify-start">
          <div className="flex items-center">
            <motion.img 
              src="/icono.png" 
              alt="Logo" 
              className="w-10 h-10 flex-shrink-0"
              initial={{ rotate: -90, scale: 0 }}
              animate={{ rotate: 0, scale: 1 }}
              transition={{ type: 'spring', stiffness: 200, damping: 20 }}
            />
            <AnimatePresence>
              {isOpen && <motion.h1 variants={itemVariants} className="text-xl font-bold ml-3 text-text-light dark:text-text-dark whitespace-nowrap">OrdenesApp</motion.h1>}
            </AnimatePresence>
          </div>
          <button onClick={() => setIsOpen(false)} className="lg:hidden p-2 text-text-muted-light dark:text-text-muted-dark hover:bg-slate-100 dark:hover:bg-slate-700/50 rounded-lg">
            <FiChevronsLeft size={20} />
          </button>
        </div>

        <nav className="flex-1 px-3 py-6">
          <ul>
            {navItems.map((item) => (
              // La lógica de renderizado condicional ya estaba aquí, ahora funciona con los nuevos roles
              (user?.rol || user?.role) && item.roles.includes(user?.rol || user?.role) && (
                <li key={item.name}>
                  <NavLink 
                    to={item.to} 
                    end 
                    className={({ isActive }) => `relative flex items-center p-3 my-1 rounded-lg cursor-pointer transition-colors duration-200 group ${isActive ? 'bg-primary/10 text-primary font-bold' : 'text-text-muted-light dark:text-text-muted-dark hover:bg-slate-100 dark:hover:bg-slate-700/50'}`}
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && <motion.div layoutId="active-pill" className="absolute left-0 w-1 h-6 bg-primary rounded-r-full" />}
                        <span className="ml-3">{item.icon}</span>
                        <AnimatePresence>
                          {isOpen && <motion.span variants={itemVariants} className="ml-4 whitespace-nowrap">{item.name}</motion.span>}
                        </AnimatePresence>
                        {!isOpen && (
                          <div className="absolute left-full rounded-md px-2 py-1 ml-6 bg-primary text-white text-sm invisible opacity-20 -translate-x-3 transition-all group-hover:visible group-hover:opacity-100 group-hover:translate-x-0 whitespace-nowrap">
                            {item.name}
                          </div>
                        )}
                      </>
                    )}
                  </NavLink>
                </li>
              )
            ))}
          </ul>
        </nav>
      </div>
      
        {/* --- PIE DE PÁGINA CON ANIMACIÓN --- */}
        <div className="mt-auto">
          <div className="p-3 border-t border-border-light dark:border-border-dark">
            <button 
              onClick={() => setIsOpen(!isOpen)} 
              className="group flex items-center w-full p-3 rounded-lg cursor-pointer transition-colors duration-300 text-text-muted-light dark:text-text-muted-dark hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-primary dark:hover:text-primary-light relative"
            >
              <span className="text-xl">{isOpen ? <FiChevronsLeft /> : <FiChevronsRight />}</span>
              <AnimatePresence>
                {isOpen && <motion.span variants={itemVariants} className="ml-4 font-semibold whitespace-nowrap">Ocultar Menú</motion.span>}
              </AnimatePresence>
              {!isOpen && (
                <div className="absolute left-full rounded-md px-2 py-1 ml-6 bg-primary text-white text-sm invisible opacity-20 -translate-x-3 transition-all group-hover:visible group-hover:opacity-100 group-hover:translate-x-0 whitespace-nowrap">
                  Expandir Menú
                </div>
              )}
            </button>
          </div>

        <div ref={userMenuRef} className="p-3 border-t border-border-light dark:border-border-dark relative">
          <button
            onClick={() => setUserMenuOpen(!isUserMenuOpen)}
            className="w-full flex items-center p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700/50 transition-colors"
          >
            <div className="flex-shrink-0 w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-600 flex items-center justify-center ring-2 ring-primary/50">
              <FiUser className="text-secondary dark:text-slate-300" />
            </div>
            <AnimatePresence>
              {isOpen && (
                <motion.div variants={itemVariants} className="ml-3 text-left">
                  <p className="font-semibold text-sm whitespace-nowrap text-text-light dark:text-text-dark">{user?.nombre_completo || user?.name || 'Usuario'}</p>
                  {/* --- ¡CORRECCIÓN CLAVE! --- */}
                  {/* Mostramos el rol real del usuario */}
                  <p className="text-xs text-text-muted-light dark:text-text-muted-dark whitespace-nowrap">{user?.rol || user?.role || 'Usuario'}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </button>
          
          <AnimatePresence>
            {isUserMenuOpen && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                // --- ¡MEJORA DE POSICIONAMIENTO! ---
                // Cambiamos la posición del menú dependiendo de si la barra está abierta o cerrada
                className={`absolute p-2 bg-surface-light dark:bg-surface-dark rounded-xl shadow-2xl border border-border-light dark:border-border-dark 
                  ${isOpen 
                    ? 'bottom-full mb-2 left-3 right-3' 
                    : 'left-full ml-2 bottom-2 w-48'
                  }`
                }
              >
                <NavLink to="/configuracion" className="flex items-center gap-3 w-full p-2 rounded-md text-sm text-text-muted-light dark:text-text-muted-dark hover:bg-slate-100 dark:hover:bg-slate-700/50">
                    <FiUser /> Perfil
                </NavLink>
                <div className="flex items-center justify-between w-full p-2 rounded-md text-sm text-text-muted-light dark:text-text-muted-dark">
                    <div className="flex items-center gap-3">
                        {theme === 'light' ? <FiSun /> : <FiMoon />} Modo
                    </div>
                    <ThemeToggle />
                </div>
                <hr className="my-1 border-border-light dark:border-border-dark"/>
                <button onClick={logout} className="flex items-center gap-3 w-full p-2 rounded-md text-sm text-danger hover:bg-danger/10">
                    <FiLogOut /> Cerrar Sesión
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      </motion.aside>
    </>
  );
};

export default Sidebar;
