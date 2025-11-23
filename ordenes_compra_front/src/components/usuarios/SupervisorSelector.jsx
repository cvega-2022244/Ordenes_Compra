// src/components/usuarios/SupervisorSelector.jsx

import React from 'react';
import { FiUser } from 'react-icons/fi';

const SupervisorSelector = ({ currentSupervisorId, supervisorNombre, allUsers, currentUserId, onSupervisorChange }) => {
  // Filtrar usuarios para excluir al usuario actual (no puede ser su propio supervisor)
  const availableUsers = allUsers.filter(user => user.id !== currentUserId);

  return (
    <select
      value={currentSupervisorId || ''}
      onChange={(e) => {
        const newSupervisorId = e.target.value === '' ? null : parseInt(e.target.value);
        onSupervisorChange(newSupervisorId);
      }}
      className="w-full px-3 py-2 bg-background-light dark:bg-background-dark border border-border-light dark:border-border-dark rounded-lg text-sm text-text-light dark:text-text-dark focus:outline-none focus:ring-2 focus:ring-primary/50"
    >
      <option value="">Sin supervisor</option>
      {availableUsers.map((user) => (
        <option key={user.id} value={user.id}>
          {user.nombre_completo}
        </option>
      ))}
    </select>
  );
};

export default SupervisorSelector;

