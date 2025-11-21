// src/pages/Login.jsx
import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AuthLayout from '../components/auth/AuthLayout';
import FloatingLabelInput from '../components/auth/FloatingLabelInput';
import PasswordInput from '../components/auth/PasswordInput';
import { FiUser } from 'react-icons/fi'; // Cambiamos el icono a uno más genérico

const Login = () => {
  const { login } = useAuth();

  const handleSubmit = (e) => {
    e.preventDefault();
    // Pasamos el identificador y la contraseña a nuestra función de login
    login({ 
      identifier: e.target.identifier.value, 
      password: e.target.password.value 
    });
  };

  return (
    <AuthLayout title="Bienvenido de Nuevo" subtitle="Inicia sesión para acceder a tu dashboard.">
      <form onSubmit={handleSubmit} className="space-y-8">
        <FloatingLabelInput 
          name="identifier" 
          type="text" 
          label="Nombre de Usuario o Correo" 
          icon={<FiUser />} 
        />
        <PasswordInput name="password" label="Contraseña" />
        
        <button type="submit" className="w-full py-3 text-sm font-semibold text-white bg-primary rounded-xl hover:bg-primary-dark transition shadow-lg shadow-primary/30 transform hover:scale-105">
          Iniciar Sesión
        </button>
        <p className="text-center text-sm text-text-muted-light dark:text-text-muted-dark">
          ¿No tienes una cuenta?{' '}
          <Link to="/register" className="font-semibold text-primary hover:underline">Regístrate</Link>
        </p>
      </form>
    </AuthLayout>
  );
};

export default Login;
