// src/pages/GestionUsuarios.jsx

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNotifier } from '../context/NotificationContext';
import { useHeader } from '../context/HeaderContext';
import { FiSave, FiUserPlus, FiSearch, FiLoader, FiTrash2 } from 'react-icons/fi';
import RoleSelector from '../components/usuarios/RoleSelector';
import SupervisorSelector from '../components/usuarios/SupervisorSelector';
import Pagination from '../components/common/Pagination';
import NewUserModal from '../components/modals/NewUserModal';
import ConfirmationModal from '../components/modals/ConfirmationModal';

const GestionUsuarios = () => {
  const [users, setUsers] = useState([]);
  const [initialRoles, setInitialRoles] = useState({});
  const [initialSupervisors, setInitialSupervisors] = useState({});
  const [loading, setLoading] = useState(true); // Estado para controlar la carga inicial
  const [error, setError] = useState(null); // Estado para manejar errores de la API
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);
  const [searchTerm, setSearchTerm] = useState('');
  const [isCreateModalOpen, setCreateModalOpen] = useState(false);
  const [userToInteract, setUserToInteract] = useState(null);
  const { addToast } = useNotifier();
  const { setHeaderContent } = useHeader();

  useEffect(() => {
    setHeaderContent(null);
    return () => setHeaderContent(null);
  }, [setHeaderContent]);

  // useEffect para cargar los datos de la API cuando el componente se monta
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setLoading(true);
        setError(null);
        // Asegúrate de que la URL sea la correcta para tu configuración de XAMPP
        const response = await fetch('http://localhost:81/Proyecto_ordenes_compra/ordenes_compra_back/api/usuarios.php');
        
        if (!response.ok) {
          throw new Error('No se pudo obtener la lista de usuarios.');
        }
        
        const data = await response.json();
        setUsers(data);
        
        // Guardamos los roles originales para saber si han cambiado
        const rolesMap = data.reduce((acc, user) => {
          acc[user.id] = user.rol;
          return acc;
        }, {});
        setInitialRoles(rolesMap);
        
        // Guardamos los supervisores originales para saber si han cambiado
        const supervisorsMap = data.reduce((acc, user) => {
          acc[user.id] = user.supervisor_id || null;
          return acc;
        }, {});
        setInitialSupervisors(supervisorsMap);
      } catch (err) {
        setError(err.message);
        addToast({ title: 'Error', message: err.message }, 'error');
      } finally {
        setLoading(false);
      }
    };
    
    fetchUsers();
  }, [addToast]); // addToast se añade como dependencia estable

  const handleRoleChange = (userId, newRole) => {
    setUsers(users.map(user => user.id === userId ? { ...user, rol: newRole } : user));
  };

  const handleSupervisorChange = (userId, newSupervisorId) => {
    const supervisor = newSupervisorId ? users.find(u => u.id === newSupervisorId) : null;
    setUsers(users.map(user => 
      user.id === userId 
        ? { ...user, supervisor_id: newSupervisorId, supervisor_nombre: supervisor?.nombre_completo || null }
        : user
    ));
  };

  // Función para guardar el rol en el backend
  const handleSaveRole = async (user) => {
    try {
      const response = await fetch('http://localhost:81/Proyecto_ordenes_compra/ordenes_compra_back/api/actualizar_rol.php', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId: user.id, newRole: user.rol }),
      });

      // Verificar si la respuesta es JSON válido
      const responseText = await response.text();
      let result;
      try {
        result = JSON.parse(responseText);
      } catch (parseError) {
        throw new Error(`Error del servidor: ${response.status} ${response.statusText}`);
      }
      
      if (!response.ok || !result.success) {
        throw new Error(result.mensaje || 'Error al actualizar el rol.');
      }
      
      // Recargar los usuarios INMEDIATAMENTE después de actualizar para asegurar que la UI esté sincronizada
      const refreshResponse = await fetch('http://localhost:81/Proyecto_ordenes_compra/ordenes_compra_back/api/usuarios.php');
      if (refreshResponse.ok) {
        const refreshedData = await refreshResponse.json();
        setUsers(refreshedData);
        const rolesMap = refreshedData.reduce((acc, u) => {
          acc[u.id] = u.rol;
          return acc;
        }, {});
        setInitialRoles(rolesMap);
        
        const supervisorsMap = refreshedData.reduce((acc, u) => {
          acc[u.id] = u.supervisor_id || null;
          return acc;
        }, {});
        setInitialSupervisors(supervisorsMap);
        
        // Verificar que el cambio se aplicó
        const updatedUser = refreshedData.find(u => u.id === user.id);
        if (updatedUser && updatedUser.rol === user.rol) {
          addToast({ 
            title: 'Rol Actualizado', 
            message: `El rol de ${user.nombre_completo} ahora es ${user.rol}.` 
          }, 'success');
        } else {
          addToast({ 
            title: 'Advertencia', 
            message: `El servidor reportó éxito, pero el cambio no se reflejó. Por favor, recarga la página.` 
          }, 'error');
        }
      } else {
        addToast({ 
          title: 'Rol Actualizado', 
          message: `El rol de ${user.nombre_completo} ahora es ${user.rol}.` 
        }, 'success');
        setInitialRoles(prev => ({ ...prev, [user.id]: user.rol }));
      }
    } catch (err) {
      addToast({ title: 'Error al Guardar', message: err.message }, 'error');
      // Revertir el cambio en la UI si la API falla
      setUsers(users.map(u => u.id === user.id ? { ...u, rol: initialRoles[user.id] } : u));
    }
  };

  // Función para guardar el supervisor en el backend
  const handleSaveSupervisor = async (user) => {
    try {
      const response = await fetch('http://localhost:81/Proyecto_ordenes_compra/ordenes_compra_back/api/actualizar_supervisor.php', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId: user.id, supervisorId: user.supervisor_id || null }),
      });

      const responseText = await response.text();
      let result;
      try {
        result = JSON.parse(responseText);
      } catch (parseError) {
        throw new Error(`Error del servidor: ${response.status} ${response.statusText}`);
      }
      
      if (!response.ok || !result.success) {
        throw new Error(result.mensaje || 'Error al actualizar el supervisor.');
      }
      
      // Recargar los usuarios después de actualizar
      const refreshResponse = await fetch('http://localhost:81/Proyecto_ordenes_compra/ordenes_compra_back/api/usuarios.php');
      if (refreshResponse.ok) {
        const refreshedData = await refreshResponse.json();
        setUsers(refreshedData);
        const supervisorsMap = refreshedData.reduce((acc, u) => {
          acc[u.id] = u.supervisor_id || null;
          return acc;
        }, {});
        setInitialSupervisors(supervisorsMap);
        
        addToast({ 
          title: 'Supervisor Actualizado', 
          message: `El supervisor de ${user.nombre_completo} ha sido actualizado.` 
        }, 'success');
      }
    } catch (err) {
      addToast({ title: 'Error al Guardar', message: err.message }, 'error');
      // Revertir el cambio en la UI si la API falla
      const originalSupervisor = users.find(u => u.id === initialSupervisors[user.id])?.nombre_completo || null;
      setUsers(users.map(u => 
        u.id === user.id 
          ? { ...u, supervisor_id: initialSupervisors[user.id], supervisor_nombre: originalSupervisor }
          : u
      ));
    }
  };

  // --- Lógica de filtrado y paginación ---
  const filteredUsers = users.filter(user =>
    user.nombre_completo.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const indexOfLastUser = currentPage * itemsPerPage;
  const indexOfFirstUser = indexOfLastUser - itemsPerPage;
  const currentUsers = filteredUsers.slice(indexOfFirstUser, indexOfLastUser);

  // --- ¡NUEVA FUNCIÓN! ---
  const handleItemsPerPageChange = (number) => {
    setItemsPerPage(number);
    setCurrentPage(1); // Resetear a la primera página para evitar errores
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1); // Resetear a la primera página al buscar
  };

  const openDeleteConfirm = (user) => {
    setUserToInteract(user);
  };

  const handleConfirmDelete = async () => {
    if (!userToInteract) return;

    try {
      const response = await fetch('http://localhost:81/Proyecto_ordenes_compra/ordenes_compra_back/api/eliminar_usuario.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: userToInteract.id })
      });

      const responseText = await response.text();
      let result;
      try {
        result = JSON.parse(responseText);
      } catch (parseError) {
        throw new Error(`Error del servidor: ${response.status} ${response.statusText}`);
      }

      if (!response.ok) {
        throw new Error(result.mensaje || 'Error al eliminar el usuario.');
      }

      setUsers(current => current.filter(u => u.id !== userToInteract.id));
      addToast({ title: 'Usuario Eliminado', message: 'El usuario ha sido eliminado correctamente.' }, 'success');
    } catch (error) {
      addToast({ title: 'Error', message: error.message || 'Error al eliminar el usuario.' }, 'error');
    } finally {
      setUserToInteract(null);
    }
  };

  const handleUserCreated = (newUser) => {
    setUsers(current => [newUser, ...current]);
    // Actualizar initialRoles también
    setInitialRoles(prev => ({ ...prev, [newUser.id]: newUser.rol }));
    addToast({ title: 'Éxito', message: 'El nuevo usuario ha sido creado.' }, 'success');
    setCreateModalOpen(false);
  };

  // --- RENDERIZADO CONDICIONAL PARA CARGA Y ERRORES ---
  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <FiLoader className="animate-spin text-4xl text-primary" />
      </div>
    );
  }
  
  if (error) {
    return (
      <div className="text-center text-danger p-8">
        <p className="text-lg font-semibold mb-2">Error al cargar usuarios</p>
        <p className="text-sm text-text-muted-light dark:text-text-muted-dark">{error}</p>
      </div>
    );
  }

  return (
    <>
      <NewUserModal 
        isOpen={isCreateModalOpen} 
        onClose={() => setCreateModalOpen(false)} 
        onUserCreated={handleUserCreated} 
      />
      <ConfirmationModal
        isOpen={!!userToInteract}
        onClose={() => setUserToInteract(null)}
        onConfirm={handleConfirmDelete}
        title="Confirmar Eliminación"
        type="danger"
      >
        <p>¿Estás seguro de que quieres eliminar al usuario <strong className="text-slate-700 dark:text-white">{userToInteract?.nombre_completo}</strong>? Esta acción no se puede deshacer.</p>
      </ConfirmationModal>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
      <header className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
        <div>
          <h1 className="text-4xl md:text-5xl font-bold text-text-light dark:text-text-dark">Gestión de Usuarios</h1>
          <p className="text-text-muted-light dark:text-text-muted-dark mt-2">Administra los roles y permisos de los usuarios del sistema.</p>
        </div>
        <div className="flex items-center gap-4 w-full md:w-auto">
          <div className="relative w-full md:w-auto">
            <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted-light dark:text-text-muted-dark"/>
            <input 
              type="text" 
              placeholder="Buscar usuario..." 
              value={searchTerm}
              onChange={handleSearchChange}
              className="w-full md:w-64 pl-11 pr-4 py-2.5 bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark rounded-lg text-text-light dark:text-text-dark focus:ring-2 focus:ring-primary/50 focus:outline-none"
            />
          </div>
          <button 
            onClick={() => setCreateModalOpen(true)}
            className="flex-shrink-0 flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-primary rounded-lg shadow-md hover:bg-primary-dark transition"
          >
            <FiUserPlus/> Nuevo Usuario
          </button>
        </div>
      </header>
      
      {users.length === 0 ? (
        <div className="bg-surface-light dark:bg-surface-dark rounded-xl shadow-lg border border-border-light dark:border-border-dark p-8 text-center">
          <p className="text-text-muted-light dark:text-text-muted-dark">No hay usuarios registrados.</p>
        </div>
      ) : (
        <div className="bg-surface-light dark:bg-surface-dark rounded-xl shadow-lg border border-border-light dark:border-border-dark overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[1000px]">
              <thead className="border-b-2 border-border-light dark:border-border-dark">
                <tr>
                  <th className="p-5 text-sm font-semibold text-text-muted-light dark:text-text-muted-dark">Usuario</th>
                  <th className="p-5 text-sm font-semibold text-text-muted-light dark:text-text-muted-dark">Departamento</th>
                  <th className="p-5 text-sm font-semibold text-text-muted-light dark:text-text-muted-dark">Rol Asignado</th>
                  <th className="p-5 text-sm font-semibold text-text-muted-light dark:text-text-muted-dark">Reporta a</th>
                  <th className="p-5 text-sm font-semibold text-text-muted-light dark:text-text-muted-dark text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {currentUsers.map((user) => (
                  <tr key={user.id} className="border-b border-border-light dark:border-border-dark hover:bg-slate-50 dark:hover:bg-slate-700/30">
                    <td className="p-5">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center font-bold text-primary">
                          {user.nombre_completo.charAt(0)}
                        </div>
                        <div>
                          <p className="font-bold text-text-light dark:text-text-dark">{user.nombre_completo}</p>
                          <p className="text-xs text-text-muted-light dark:text-text-muted-dark">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-5 text-sm text-text-muted-light dark:text-text-muted-dark">{user.departamento || 'N/A'}</td>
                    <td className="p-5">
                      <RoleSelector currentRole={user.rol} onRoleChange={(newRole) => handleRoleChange(user.id, newRole)} />
                    </td>
                    <td className="p-5">
                      <SupervisorSelector
                        currentSupervisorId={user.supervisor_id || null}
                        supervisorNombre={user.supervisor_nombre || null}
                        allUsers={users}
                        currentUserId={user.id}
                        onSupervisorChange={(newSupervisorId) => handleSupervisorChange(user.id, newSupervisorId)}
                      />
                    </td>
                    <td className="p-5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => {
                            const roleChanged = user.rol !== initialRoles[user.id];
                            const supervisorChanged = (user.supervisor_id || null) !== (initialSupervisors[user.id] || null);
                            
                            if (roleChanged && supervisorChanged) {
                              // Guardar ambos
                              handleSaveRole(user).then(() => handleSaveSupervisor(user));
                            } else if (roleChanged) {
                              handleSaveRole(user);
                            } else if (supervisorChanged) {
                              handleSaveSupervisor(user);
                            }
                          }}
                          disabled={
                            user.rol === initialRoles[user.id] && 
                            (user.supervisor_id || null) === (initialSupervisors[user.id] || null)
                          }
                          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-primary rounded-lg shadow-md hover:bg-primary-dark transition disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:shadow-none disabled:cursor-not-allowed"
                        >
                          <FiSave/> Guardar
                        </button>
                        <button 
                          onClick={() => openDeleteConfirm(user)} 
                          className="p-2 rounded-md text-danger hover:bg-danger/10 transition-colors"
                          title="Eliminar usuario"
                        >
                          <FiTrash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination 
            currentPage={currentPage} 
            totalItems={filteredUsers.length} 
            itemsPerPage={itemsPerPage}
            onPageChange={setCurrentPage}
            onItemsPerPageChange={handleItemsPerPageChange}
          />
        </div>
      )}
      </motion.div>
    </>
  );
};

export default GestionUsuarios;
