// src/components/modals/NewUserModal.jsx

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm, Controller } from 'react-hook-form';
import * as yup from 'yup';
import { yupResolver } from '@hookform/resolvers/yup';
import { FiX, FiUser, FiMail, FiUsers, FiSave, FiShield } from 'react-icons/fi';
import { useNotifier } from '../../context/NotificationContext';
import LoadingButton from '../common/LoadingButton';
import CustomSelect from '../auth/CustomSelect';
import PasswordInput from '../auth/PasswordInput';

// --- ESQUEMA DE VALIDACIÓN ROBUSTO ---
const schema = yup.object().shape({
  nombre_completo: yup.string().required('El nombre es obligatorio.').matches(/^[a-zA-Z\s]+$/, 'Solo se permiten letras.'),
  nombre_usuario: yup.string().required('El nombre de usuario es obligatorio.').min(4, 'Mínimo 4 caracteres.'),
  email: yup.string().required('El correo es obligatorio.').email('Correo no válido.'),
  departamento: yup.string().required('Debes seleccionar un departamento.'),
  rol: yup.string().required('Debes asignar un rol.'),
  contrasena: yup.string().required('La contraseña es obligatoria.').min(8, 'Mínimo 8 caracteres.'),
});

// Opciones para los nuevos selectores - Array constante protegido
const departments = Object.freeze([
  'Administración', 'Auditoria Interna', 'Bajas', 'Comercialización PROQUIMA', 
  'Comercialización UNHESA', 'Compras', 'Contabilidad', 'Finanzas', 'Gerencias',
  'Gestión de Calidad', 'Investigación y Desarrollo', 'Limpieza', 'Logística',
  'Mantenimiento', 'Mercadeo', 'Planificación', 'Producción', 'Recursos Humanos', 'Sistemas'
]);

const roles = ['Usuario', 'Jefe', 'Compras', 'Finanzas', 'Admin'];

const NewUserModal = ({ isOpen, onClose, onUserCreated }) => {
  const { addToast } = useNotifier();
  const { control, register, handleSubmit, formState: { errors, isValid }, reset } = useForm({
    resolver: yupResolver(schema),
    mode: 'onChange',
    // --- ¡LA CORRECCIÓN CLAVE ESTÁ AQUÍ! ---
    // Proporcionamos valores por defecto para todos los campos.
    defaultValues: {
      nombre_completo: '',
      nombre_usuario: '',
      email: '',
      departamento: '',
      rol: 'Usuario', // ¡Establecemos 'Usuario' como el rol por defecto!
      contrasena: ''
    }
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const onSubmit = async (data) => {
    setIsSubmitting(true);
    try {
      const response = await fetch('http://localhost:81/Proyecto_ordenes_compra/ordenes_compra_back/api/crear_usuario.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });

      const responseText = await response.text();
      let result;
      try {
        result = JSON.parse(responseText);
      } catch (parseError) {
        throw new Error(`Error del servidor: ${response.status} ${response.statusText}`);
      }

      if (!response.ok) {
        throw new Error(result.mensaje || 'Error al crear usuario.');
      }
      
      // Pasa el nuevo usuario al padre (sin la contraseña)
      const newUser = {
        id: result.id,
        nombre_completo: data.nombre_completo,
        nombre_usuario: data.nombre_usuario,
        email: data.email,
        departamento: data.departamento,
        rol: data.rol
      };
      
      onUserCreated(newUser);
      reset();
      addToast({ title: 'Éxito', message: 'El nuevo usuario ha sido creado correctamente.' }, 'success');
    } catch (error) {
      addToast({ title: 'Error', message: error.message || 'Error al crear el usuario.' }, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    reset(); // Limpia el formulario al cerrar
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={handleClose}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-surface-light dark:bg-surface-dark rounded-2xl shadow-2xl w-full max-w-2xl border border-border-light dark:border-border-dark flex flex-col max-h-[90vh]"
          >
            <header className="flex justify-between items-center p-6 border-b border-border-light dark:border-border-dark flex-shrink-0">
              <h2 className="text-2xl font-bold text-text-light dark:text-text-dark">Crear Nuevo Usuario</h2>
              <button 
                onClick={handleClose}
                className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 text-text-muted-light dark:text-text-muted-dark transition"
              >
                <FiX size={20}/>
              </button>
            </header>
            
            <form onSubmit={handleSubmit(onSubmit)} className="flex-grow overflow-y-auto">
              <div className="p-8 space-y-8">
                {/* --- SECCIÓN DE IDENTIDAD --- */}
                <div>
                  <h3 className="text-lg font-semibold mb-4 text-text-light dark:text-text-dark">Información de Identidad</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="mb-2 font-semibold text-text-muted-light dark:text-text-muted-dark text-sm block">
                        Nombre Completo
                      </label>
                      <div className="relative mt-1">
                        <FiUser className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted-light dark:text-text-muted-dark z-10" />
                        <input 
                          {...register('nombre_completo')} 
                          placeholder="Nombre y Apellido" 
                          className="w-full pl-12 pr-4 py-3 text-base text-text-light dark:text-text-dark bg-background-light dark:bg-background-dark border-2 border-border-light dark:border-border-dark rounded-xl appearance-none focus:outline-none focus:ring-0 focus:border-primary transition"
                        />
                      </div>
                      {errors.nombre_completo && <p className="text-xs text-danger mt-1">{errors.nombre_completo.message}</p>}
                    </div>

                    <div>
                      <label className="mb-2 font-semibold text-text-muted-light dark:text-text-muted-dark text-sm block">
                        Nombre de Usuario
                      </label>
                      <div className="relative mt-1">
                        <FiUser className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted-light dark:text-text-muted-dark z-10" />
                        <input 
                          {...register('nombre_usuario')} 
                          placeholder="ej. javier.vega" 
                          className="w-full pl-12 pr-4 py-3 text-base text-text-light dark:text-text-dark bg-background-light dark:bg-background-dark border-2 border-border-light dark:border-border-dark rounded-xl appearance-none focus:outline-none focus:ring-0 focus:border-primary transition"
                        />
                      </div>
                      {errors.nombre_usuario && <p className="text-xs text-danger mt-1">{errors.nombre_usuario.message}</p>}
                    </div>

                    <div className="md:col-span-2">
                      <label className="mb-2 font-semibold text-text-muted-light dark:text-text-muted-dark text-sm block">
                        Correo Electrónico
                      </label>
                      <div className="relative mt-1">
                        <FiMail className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted-light dark:text-text-muted-dark z-10" />
                        <input 
                          {...register('email')} 
                          placeholder="usuario@email.com" 
                          type="email"
                          className="w-full pl-12 pr-4 py-3 text-base text-text-light dark:text-text-dark bg-background-light dark:bg-background-dark border-2 border-border-light dark:border-border-dark rounded-xl appearance-none focus:outline-none focus:ring-0 focus:border-primary transition"
                        />
                      </div>
                      {errors.email && <p className="text-xs text-danger mt-1">{errors.email.message}</p>}
                    </div>
                  </div>
                </div>

                {/* --- SECCIÓN DE PERMISOS --- */}
                <div>
                  <h3 className="text-lg font-semibold mb-4 text-text-light dark:text-text-dark">Permisos y Asignación</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="mb-2 font-semibold text-text-muted-light dark:text-text-muted-dark text-sm block">
                        Departamento
                      </label>
                      <Controller 
                        name="departamento" 
                        control={control} 
                        render={({ field }) => {
                          // Asegurar que solo pasamos el array de departments, no otros valores
                          const safeOptions = Array.isArray(departments) ? [...departments] : [];
                          return (
                            <CustomSelect 
                              options={safeOptions} 
                              icon={<FiUsers />} 
                              value={field.value}
                              onChange={field.onChange}
                              placeholder="Selecciona un departamento"
                            />
                          );
                        }}
                      />
                      {errors.departamento && <p className="text-xs text-danger mt-1">{errors.departamento.message}</p>}
                    </div>

                    <div>
                      <label className="mb-2 font-semibold text-text-muted-light dark:text-text-muted-dark text-sm block">
                        Rol
                      </label>
                      <Controller 
                        name="rol" 
                        control={control} 
                        render={({ field }) => (
                          <CustomSelect 
                            options={roles} 
                            icon={<FiShield />}
                            value={field.value}
                            onChange={field.onChange}
                            placeholder="Selecciona un rol"
                          />
                        )}
                      />
                      {errors.rol && <p className="text-xs text-danger mt-1">{errors.rol.message}</p>}
                    </div>
                  </div>
                </div>

                {/* --- SECCIÓN DE SEGURIDAD --- */}
                <div>
                  <h3 className="text-lg font-semibold mb-4 text-text-light dark:text-text-dark">Seguridad</h3>
                  <div>
                    <PasswordInput 
                      name="contrasena" 
                      label="Contraseña"
                      placeholder="••••••••"
                      {...register('contrasena')} 
                    />
                    {errors.contrasena && <p className="text-xs text-danger mt-1">{errors.contrasena.message}</p>}
                  </div>
                </div>
              </div>
              
              {/* --- PIE DE PÁGINA DE ACCIONES --- */}
              <footer className="p-6 bg-background-light dark:bg-slate-900/50 border-t border-border-light dark:border-border-dark flex justify-end gap-4 flex-shrink-0">
                <button 
                  type="button" 
                  onClick={handleClose}
                  disabled={isSubmitting}
                  className="px-6 py-2.5 text-sm font-semibold text-text-muted-light dark:text-text-muted-dark bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancelar
                </button>
                <LoadingButton 
                  type="submit" 
                  isLoading={isSubmitting} 
                  disabled={!isValid}
                  className="px-6 py-2.5 text-sm font-semibold text-white bg-primary rounded-xl shadow-lg shadow-primary/30 hover:bg-primary-dark transition flex items-center gap-2"
                >
                  <FiSave/> Guardar Usuario
                </LoadingButton>
              </footer>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default NewUserModal;
