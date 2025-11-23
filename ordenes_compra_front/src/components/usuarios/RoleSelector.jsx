// src/components/usuarios/RoleSelector.jsx

import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Listbox, Transition } from '@headlessui/react';
import { FiChevronDown, FiCheck, FiUser, FiShield, FiUserCheck, FiShoppingCart, FiDollarSign } from 'react-icons/fi';

// Objeto de configuración para cada rol: color, icono y texto
const roleConfig = {
  Usuario: { 
    colors: 'bg-primary/10 text-primary', 
    icon: <FiUser /> 
  },
  Jefe: { 
    colors: 'bg-warning/10 text-warning', 
    icon: <FiUserCheck /> 
  },
  Compras: { 
    colors: 'bg-green-500/10 text-green-500', 
    icon: <FiShoppingCart /> 
  },
  Finanzas: { 
    colors: 'bg-blue-500/10 text-blue-500', 
    icon: <FiDollarSign /> 
  },
  Admin: { 
    colors: 'bg-danger/10 text-danger', 
    icon: <FiShield /> 
  },
};

const OptionsPortal = ({ children, rect }) => {
  const [portalElement, setPortalElement] = useState(null);
  const [position, setPosition] = useState({ top: 0, left: 0, width: 0 });

  useEffect(() => {
    // Crear el elemento del portal
    const el = document.createElement('div');
    setPortalElement(el);

    // Obtener o crear el portal-root
    let portalRoot = document.getElementById('portal-root');
    if (!portalRoot) {
      portalRoot = document.createElement('div');
      portalRoot.id = 'portal-root';
      document.body.appendChild(portalRoot);
    }

    portalRoot.appendChild(el);

    return () => {
      if (portalRoot && portalRoot.contains(el)) {
        portalRoot.removeChild(el);
      }
    };
  }, []);

  useEffect(() => {
    if (!rect) return;

    // Siempre abrir hacia abajo, sin importar la posición
    // El scroll permitirá ver todas las opciones si es necesario
    const topPosition = rect.bottom + window.scrollY + 4;

    setPosition({
      top: topPosition,
      left: rect.left + window.scrollX,
      width: rect.width,
    });
  }, [rect]);

  if (!rect || !portalElement) return null;

  return createPortal(
    <div 
      className="fixed z-50"
      style={{
        top: position.top || (rect.bottom + window.scrollY + 4),
        left: position.left || (rect.left + window.scrollX),
        width: position.width || rect.width,
      }}
    >
      {children}
    </div>,
    portalElement
  );
};

const RoleSelector = ({ currentRole, onRoleChange }) => {
  // Normalizar el rol para asegurar que coincida con las claves del objeto roleConfig
  // Maneja variaciones de mayúsculas/minúsculas y valores null/undefined
  const normalizeRole = (role) => {
    if (!role) return 'Usuario';
    // Buscar coincidencia exacta primero
    if (roleConfig[role]) return role;
    // Buscar coincidencia insensible a mayúsculas
    const roleKeys = Object.keys(roleConfig);
    const matchedRole = roleKeys.find(key => key.toLowerCase() === role.toLowerCase());
    return matchedRole || 'Usuario';
  };
  
  const normalizedRole = normalizeRole(currentRole);
  const selectedConfig = roleConfig[normalizedRole];
  const buttonRef = useRef(null);
  const [buttonRect, setButtonRect] = useState(null);

  const handleOpen = () => {
    if (buttonRef.current) {
      setButtonRect(buttonRef.current.getBoundingClientRect());
    }
  };

  // Actualizar posición cuando se hace scroll
  useEffect(() => {
    const updatePosition = () => {
      if (buttonRef.current) {
        setButtonRect(buttonRef.current.getBoundingClientRect());
      }
    };

    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);

    return () => {
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, []);

  return (
    <Listbox value={normalizedRole} onChange={onRoleChange}>
      {({ open }) => (
        <>
          <Listbox.Button 
            ref={buttonRef}
            onClick={handleOpen}
            className="relative w-40 cursor-default rounded-lg py-2 pl-3 pr-10 text-left bg-background-light dark:bg-slate-700/50 border border-border-light dark:border-border-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="flex items-center gap-2">
              {selectedConfig && (
                <>
                  <span className={selectedConfig.colors}>
                    {selectedConfig.icon}
                  </span>
                </>
              )}
              <span className="block truncate font-semibold text-sm text-text-light dark:text-text-dark">{normalizedRole}</span>
            </span>
            <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2">
              <FiChevronDown className="h-5 w-5 text-gray-400" aria-hidden="true" />
            </span>
          </Listbox.Button>
          
          {open && (
            <OptionsPortal rect={buttonRect}>
              <Transition
                as={React.Fragment}
                show={open}
                enter="transition ease-out duration-100"
                enterFrom="transform opacity-0 scale-95"
                enterTo="transform opacity-100 scale-100"
                leave="transition ease-in duration-75"
                leaveFrom="transform opacity-100 scale-100"
                leaveTo="transform opacity-0 scale-95"
              >
                <Listbox.Options static className="mt-1 w-full rounded-xl bg-surface-light dark:bg-surface-dark shadow-xl ring-1 ring-black/10 dark:ring-white/10 focus:outline-none sm:text-sm border border-border-light dark:border-border-dark overflow-hidden">
                  <div className="max-h-[400px] overflow-y-auto" style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(156, 163, 175, 0.5) transparent' }}>
                    <div className="py-2">
                      {Object.keys(roleConfig).map((role, index) => (
                        <Listbox.Option
                          key={role}
                          className={({ active }) => `relative cursor-pointer select-none py-3 pl-10 pr-4 min-h-[52px] flex items-center transition-colors ${
                            active ? 'bg-primary/10 text-primary' : 'text-text-light dark:text-text-dark'
                          } ${index === Object.keys(roleConfig).length - 1 ? 'mb-1' : ''}`}
                          value={role}
                        >
                          {({ selected }) => (
                            <>
                              <span className={`flex items-center gap-3 truncate flex-1 ${ selected ? 'font-semibold' : 'font-normal' }`}>
                                <span className={`${roleConfig[role].colors} p-1.5 rounded-md`}>
                                  {roleConfig[role].icon}
                                </span>
                                <span>{role}</span>
                              </span>
                              {selected && (
                                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-primary">
                                  <FiCheck className="h-5 w-5" aria-hidden="true" />
                                </span>
                              )}
                            </>
                          )}
                        </Listbox.Option>
                      ))}
                    </div>
                    {/* Espacio adicional al final para asegurar que el último elemento sea completamente visible */}
                    <div className="h-3"></div>
                  </div>
                </Listbox.Options>
              </Transition>
            </OptionsPortal>
          )}
        </>
      )}
    </Listbox>
  );
};

export default RoleSelector;
