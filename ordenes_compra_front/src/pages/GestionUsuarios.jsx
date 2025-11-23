// src/pages/GestionUsuarios.jsx

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNotifier } from '../context/NotificationContext';
import { useHeader } from '../context/HeaderContext';
import { FiSave, FiUserPlus, FiSearch, FiLoader, FiTrash2, FiEdit2 } from 'react-icons/fi';
import RoleSelector from '../components/usuarios/RoleSelector';
import SupervisorSelector from '../components/usuarios/SupervisorSelector';
import Pagination from '../components/common/Pagination';
import NewUserModal from '../components/modals/NewUserModal';
import ConfirmationModal from '../components/modals/ConfirmationModal';

const GestionUsuarios = () => {
  const [users, setUsers] = useState([]);
  const [initialRoles, setInitialRoles] = useState({});
  const [initialSupervisors, setInitialSupervisors] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);
  const [searchTerm, setSearchTerm] = useState('');
  const [isCreateModalOpen, setCreateModalOpen] = useState(false);
  const [userToInteract, setUserToInteract] = useState(null);
  const [savingUsers, setSavingUsers] = useState(new Set());
  const { addToast } = useNotifier();
  const { setHeaderContent } = useHeader();

  useEffect(() => {
    setHeaderContent(null);
    return () => setHeaderContent(null);
  }, [setHeaderContent]);

  // Cargar usuarios
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await fetch('http://localhost:80/Proyecto_ordenes_compra/ordenes_compra_back/api/usuarios.php');
        
        if (!response.ok) {
          throw new Error('No se pudo obtener la lista de usuarios.');
        }
        
        const data = await response.json();
        setUsers(data);
        
        const rolesMap = data.reduce((acc, user) => {
          acc[user.id] = user.rol;
          return acc;
        }, {});
        setInitialRoles(rolesMap);
        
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
  }, [addToast]);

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

  const handleSaveRole = async (user) => {
    setSavingUsers(prev => new Set(prev).add(user.id));
    try {
      const response = await fetch('http://localhost:80/Proyecto_ordenes_compra/ordenes_compra_back/api/actualizar_rol.php', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, newRole: user.rol }),
      });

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
      
      const refreshResponse = await fetch('http://localhost:80/Proyecto_ordenes_compra/ordenes_compra_back/api/usuarios.php');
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
        
        const updatedUser = refreshedData.find(u => u.id === user.id);
        if (updatedUser && updatedUser.rol === user.rol) {
          addToast({ 
            title: 'Rol Actualizado', 
            message: `El rol de ${user.nombre_completo} ahora es ${user.rol}.` 
          }, 'success');
        }
      }
    } catch (err) {
      addToast({ title: 'Error al Guardar', message: err.message }, 'error');
      setUsers(users.map(u => u.id === user.id ? { ...u, rol: initialRoles[user.id] } : u));
    } finally {
      setSavingUsers(prev => {
        const next = new Set(prev);
        next.delete(user.id);
        return next;
      });
    }
  };

  const handleSaveSupervisor = async (user) => {
    setSavingUsers(prev => new Set(prev).add(user.id));
    try {
      const response = await fetch('http://localhost:80/Proyecto_ordenes_compra/ordenes_compra_back/api/actualizar_supervisor.php', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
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
      
      const refreshResponse = await fetch('http://localhost:80/Proyecto_ordenes_compra/ordenes_compra_back/api/usuarios.php');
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
      const originalSupervisor = users.find(u => u.id === initialSupervisors[user.id])?.nombre_completo || null;
      setUsers(users.map(u => 
        u.id === user.id 
          ? { ...u, supervisor_id: initialSupervisors[user.id], supervisor_nombre: originalSupervisor }
          : u
      ));
    } finally {
      setSavingUsers(prev => {
        const next = new Set(prev);
        next.delete(user.id);
        return next;
      });
    }
  };

  const handleSaveChanges = async (user) => {
    const roleChanged = user.rol !== initialRoles[user.id];
    const supervisorChanged = (user.supervisor_id || null) !== (initialSupervisors[user.id] || null);
    
    if (roleChanged && supervisorChanged) {
      await handleSaveRole(user);
      await handleSaveSupervisor(user);
    } else if (roleChanged) {
      await handleSaveRole(user);
    } else if (supervisorChanged) {
      await handleSaveSupervisor(user);
    }
  };

  const filteredUsers = users.filter(user =>
    user.nombre_completo.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (user.departamento && user.departamento.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const indexOfLastUser = currentPage * itemsPerPage;
  const indexOfFirstUser = indexOfLastUser - itemsPerPage;
  const currentUsers = filteredUsers.slice(indexOfFirstUser, indexOfLastUser);

  const handleItemsPerPageChange = (number) => {
    setItemsPerPage(number);
    setCurrentPage(1);
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };

  const openDeleteConfirm = (user) => {
    setUserToInteract(user);
  };

  const handleConfirmDelete = async () => {
    if (!userToInteract) return;

    try {
      const response = await fetch('http://localhost:80/Proyecto_ordenes_compra/ordenes_compra_back/api/eliminar_usuario.php', {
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
    setInitialRoles(prev => ({ ...prev, [newUser.id]: newUser.rol }));
    addToast({ title: 'Éxito', message: 'El nuevo usuario ha sido creado.' }, 'success');
    setCreateModalOpen(false);
  };

  const hasChanges = (user) => {
    return user.rol !== initialRoles[user.id] || 
           (user.supervisor_id || null) !== (initialSupervisors[user.id] || null);
  };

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

      <motion.div 
        initial={{ opacity: 0, y: 20 }} 
        animate={{ opacity: 1, y: 0 }}
        className="space-y-6"
      >
        {/* Header mejorado */}
        <header className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
          <div className="flex-1">
            <h1 className="text-3xl md:text-4xl font-bold text-text-light dark:text-text-dark mb-2">
              Gestión de Usuarios
            </h1>
            <p className="text-text-muted-light dark:text-text-muted-dark">
              Administra los roles y permisos de los usuarios del sistema.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
            <div className="relative flex-1 sm:flex-initial sm:w-64">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted-light dark:text-text-muted-dark z-10"/>
              <input 
                type="text" 
                placeholder="Buscar usuario..." 
                value={searchTerm}
                onChange={handleSearchChange}
                className="w-full pl-10 pr-4 py-2.5 bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark rounded-lg text-text-light dark:text-text-dark focus:ring-2 focus:ring-primary/50 focus:outline-none transition"
              />
            </div>
            <button 
              onClick={() => setCreateModalOpen(true)}
              className="flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-primary rounded-lg shadow-md hover:bg-primary-dark transition transform hover:scale-105"
            >
              <FiUserPlus className="w-5 h-5"/> 
              <span className="hidden sm:inline">Nuevo Usuario</span>
              <span className="sm:hidden">Nuevo</span>
            </button>
          </div>
        </header>
        
        {/* Tabla mejorada */}
        {users.length === 0 ? (
          <div className="bg-surface-light dark:bg-surface-dark rounded-xl shadow-lg border border-border-light dark:border-border-dark p-12 text-center">
            <FiUserPlus className="w-16 h-16 mx-auto mb-4 text-text-muted-light dark:text-text-muted-dark"/>
            <p className="text-lg font-semibold text-text-light dark:text-text-dark mb-2">No hay usuarios registrados</p>
            <p className="text-sm text-text-muted-light dark:text-text-muted-dark mb-4">Comienza creando tu primer usuario</p>
            <button 
              onClick={() => setCreateModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-primary rounded-lg hover:bg-primary-dark transition"
            >
              <FiUserPlus/> Crear Usuario
            </button>
          </div>
        ) : (
          <div className="bg-surface-light dark:bg-surface-dark rounded-xl shadow-lg border border-border-light dark:border-border-dark overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 dark:bg-slate-800/50 border-b-2 border-border-light dark:border-border-dark">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-text-muted-light dark:text-text-muted-dark uppercase tracking-wider">
                      Usuario
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-text-muted-light dark:text-text-muted-dark uppercase tracking-wider">
                      Departamento
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-text-muted-light dark:text-text-muted-dark uppercase tracking-wider">
                      Rol Asignado
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-text-muted-light dark:text-text-muted-dark uppercase tracking-wider">
                      Reporta a
                    </th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-text-muted-light dark:text-text-muted-dark uppercase tracking-wider">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-light dark:divide-border-dark">
                  {currentUsers.map((user) => {
                    const isSaving = savingUsers.has(user.id);
                    const hasUnsavedChanges = hasChanges(user);
                    
                    return (
                      <tr 
                        key={user.id} 
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors"
                      >
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary/20 to-primary/40 dark:from-primary/30 dark:to-primary/50 flex items-center justify-center font-bold text-primary text-lg shadow-sm">
                              {user.nombre_completo.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="font-semibold text-text-light dark:text-text-dark">
                                {user.nombre_completo}
                              </p>
                              <p className="text-xs text-text-muted-light dark:text-text-muted-dark mt-0.5">
                                {user.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-700 text-text-light dark:text-text-dark">
                            {user.departamento || 'N/A'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="relative">
                            <RoleSelector 
                              currentRole={user.rol} 
                              onRoleChange={(newRole) => handleRoleChange(user.id, newRole)} 
                            />
                            {hasUnsavedChanges && (
                              <span className="absolute -top-1 -right-1 w-2 h-2 bg-warning rounded-full animate-pulse"></span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <SupervisorSelector
                            currentSupervisorId={user.supervisor_id || null}
                            supervisorNombre={user.supervisor_nombre || null}
                            allUsers={users}
                            currentUserId={user.id}
                            onSupervisorChange={(newSupervisorId) => handleSupervisorChange(user.id, newSupervisorId)}
                          />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleSaveChanges(user)}
                              disabled={!hasUnsavedChanges || isSaving}
                              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-primary rounded-lg shadow-sm hover:bg-primary-dark transition disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:shadow-none disabled:cursor-not-allowed disabled:opacity-50"
                              title={hasUnsavedChanges ? 'Guardar cambios' : 'Sin cambios'}
                            >
                              {isSaving ? (
                                <>
                                  <FiLoader className="animate-spin w-4 h-4"/> Guardando...
                                </>
                              ) : (
                                <>
                                  <FiSave className="w-4 h-4"/> Guardar
                                </>
                              )}
                            </button>
                            <button 
                              onClick={() => openDeleteConfirm(user)} 
                              className="p-2 rounded-lg text-danger hover:bg-danger/10 transition-colors"
                              title="Eliminar usuario"
                            >
                              <FiTrash2 className="w-5 h-5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            
            {filteredUsers.length > 0 && (
              <Pagination 
                currentPage={currentPage} 
                totalItems={filteredUsers.length} 
                itemsPerPage={itemsPerPage}
                onPageChange={setCurrentPage}
                onItemsPerPageChange={handleItemsPerPageChange}
              />
            )}
          </div>
        )}
      </motion.div>
    </>
  );
};

export default GestionUsuarios;
