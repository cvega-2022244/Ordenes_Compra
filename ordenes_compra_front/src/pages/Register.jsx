// src/pages/Register.jsx

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { useAuth } from '../context/AuthContext';
import AuthLayout from '../components/auth/AuthLayout';
import CustomSelect from '../components/auth/CustomSelect';
import PasswordInput from '../components/auth/PasswordInput';
import { FiUser, FiMail, FiUsers } from 'react-icons/fi';

// --- ¡AQUÍ DEFINIMOS NUESTRAS REGLAS! ---
const validationSchema = yup.object().shape({
  nombre_completo: yup.string()
    .required('El nombre completo es obligatorio.')
    .matches(/^[a-zA-Z\s]+$/, 'El nombre solo puede contener letras y espacios.'),
  nombre_de_usuario: yup.string()
    .required('El nombre de usuario es obligatorio.')
    .min(4, 'Debe tener al menos 4 caracteres.'),
  email: yup.string()
    .required('El correo electrónico es obligatorio.')
    .email('Debe ser un correo electrónico válido.'),
  departamento: yup.string()
    .required('Debes seleccionar un departamento.'),
  password: yup.string()
    .required('La contraseña es obligatoria.')
    .min(8, 'La contraseña debe tener al menos 8 caracteres.'),
  confirm_password: yup.string()
    .required('Debes confirmar la contraseña.')
    .test('passwords-match', 'Las contraseñas deben coincidir.', function(value) {
      const { password } = this.parent;
      if (!password || !value) return true; // Permitir que otros validadores manejen campos vacíos
      return password === value;
    }),
});

const departments = [
  'Administración', 'Auditoria Interna', 'Bajas', 'Comercialización PROQUIMA', 
  'Comercialización UNHESA', 'Compras', 'Contabilidad', 'Finanzas', 'Gerencias',
  'Gestión de Calidad', 'Investigación y Desarrollo', 'Limpieza', 'Logística',
  'Mantenimiento', 'Mercadeo', 'Planificación', 'Producción', 'Recursos Humanos', 'Sistemas'
];

const Register = () => {
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { register, handleSubmit, formState: { errors }, control, watch, trigger } = useForm({
    resolver: yupResolver(validationSchema),
    mode: 'onChange' // Validar en tiempo real mientras el usuario escribe
  });

  // Observar el valor de password para revalidar confirm_password cuando cambie
  const password = watch('password');
  const confirmPassword = watch('confirm_password');

  // Revalidar confirm_password cuando cambia password
  useEffect(() => {
    if (confirmPassword) {
      trigger('confirm_password');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [password]);

  const onSubmit = async (data) => {
    setError('');
    setLoading(true);

    try {
      // Registrar el usuario
      const response = await fetch('http://localhost:80/Proyecto_ordenes_compra/ordenes_compra_back/api/register.php', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          nombre_completo: data.nombre_completo,
          nombre_de_usuario: data.nombre_de_usuario,
          email: data.email,
          password: data.password,
          confirm_password: data.confirm_password,
          departamento: data.departamento
        }),
      });

      // Obtener el texto de la respuesta primero
      const responseText = await response.text();
      
      // Verificar si la respuesta es JSON válido
      let result;
      try {
        result = JSON.parse(responseText);
      } catch (parseError) {
        console.error("Error al parsear respuesta:", parseError);
        console.error("Respuesta del servidor:", responseText);
        setError(`Error del servidor: ${response.status} ${response.statusText}. Verifica que el servidor esté ejecutándose correctamente.`);
        setLoading(false);
        return;
      }

      if (response.ok) {
        // Si el registro fue exitoso, hacer login automático
        await login({
          identifier: data.nombre_de_usuario,
          password: data.password
        });
      } else {
        // Manejar errores de validación del backend
        if (result.errores) {
          setError('Hay errores en los datos enviados. Por favor revisa el formulario.');
        } else {
          setError(result.mensaje || 'Error al registrar el usuario');
        }
        setLoading(false);
      }
    } catch (error) {
      console.error("Error de conexión:", error);
      setError('Error de conexión con el servidor. Verifica que el servidor esté ejecutándose.');
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Crea tu Cuenta" subtitle="Únete a OrdenesApp y gestiona todo fácilmente">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* --- INPUTS MODIFICADOS --- */}
        <div>
          <div className="relative">
            <FiUser className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted-light dark:text-text-muted-dark z-10" />
            <input 
              {...register('nombre_completo')} 
              placeholder="Nombre Completo" 
              className="w-full pl-12 pr-4 py-3 text-base text-text-light dark:text-text-dark bg-transparent border-2 border-border-light dark:border-border-dark rounded-xl appearance-none focus:outline-none focus:ring-0 focus:border-primary transition"
            />
          </div>
          {errors.nombre_completo && <p className="text-xs text-danger mt-1">{errors.nombre_completo.message}</p>}
        </div>

        <div>
          <div className="relative">
            <FiUser className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted-light dark:text-text-muted-dark z-10" />
            <input 
              {...register('nombre_de_usuario')} 
              placeholder="Nombre de Usuario" 
              className="w-full pl-12 pr-4 py-3 text-base text-text-light dark:text-text-dark bg-transparent border-2 border-border-light dark:border-border-dark rounded-xl appearance-none focus:outline-none focus:ring-0 focus:border-primary transition"
            />
          </div>
          {errors.nombre_de_usuario && <p className="text-xs text-danger mt-1">{errors.nombre_de_usuario.message}</p>}
        </div>

        <div>
          <div className="relative">
            <FiMail className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted-light dark:text-text-muted-dark z-10" />
            <input 
              {...register('email')} 
              placeholder="Correo Electrónico" 
              type="email"
              className="w-full pl-12 pr-4 py-3 text-base text-text-light dark:text-text-dark bg-transparent border-2 border-border-light dark:border-border-dark rounded-xl appearance-none focus:outline-none focus:ring-0 focus:border-primary transition"
            />
          </div>
          {errors.email && <p className="text-xs text-danger mt-1">{errors.email.message}</p>}
        </div>

        <div>
          <Controller
            name="departamento"
            control={control}
            render={({ field }) => (
              <CustomSelect 
                options={departments} 
                icon={<FiUsers />}
                value={field.value}
                onChange={field.onChange}
                placeholder="Selecciona un departamento"
              />
            )}
          />
          {errors.departamento && <p className="text-xs text-danger mt-1">{errors.departamento.message}</p>}
        </div>

        <div>
          <PasswordInput 
            name="password" 
            label="Contraseña" 
            {...register('password', {
              onChange: async () => {
                // Forzar revalidación de confirm_password cuando cambia password
                await trigger('confirm_password');
              }
            })} 
          />
          {errors.password && <p className="text-xs text-danger mt-1">{errors.password.message}</p>}
        </div>

        <div>
          <PasswordInput 
            name="confirm_password" 
            label="Confirmar Contraseña" 
            {...register('confirm_password')} 
          />
          {errors.confirm_password && <p className="text-xs text-danger mt-1">{errors.confirm_password.message}</p>}
        </div>

        {error && <p className="text-sm text-danger text-center">{error}</p>}
        
        <button 
          type="submit" 
          disabled={loading}
          className="w-full py-3 text-sm font-semibold text-white bg-primary rounded-xl hover:bg-primary-dark transition shadow-lg shadow-primary/30 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'Creando cuenta...' : 'Crear Cuenta'}
        </button>
        
        <p className="text-center text-sm text-text-muted-light dark:text-text-muted-dark">
          ¿Ya tienes una cuenta?{' '}
          <Link to="/login" className="font-semibold text-primary hover:underline">Inicia Sesión</Link>
        </p>
      </form>
    </AuthLayout>
  );
};

export default Register;
