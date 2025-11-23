// src/components/common/Portal.jsx

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

const Portal = ({ children, target }) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const portalRoot = document.getElementById('portal-root');
    if (!portalRoot) {
      const newPortalRoot = document.createElement('div');
      newPortalRoot.id = 'portal-root';
      document.body.appendChild(newPortalRoot);
    }
    return () => setMounted(false);
  }, []);

  if (!mounted) return null;

  return createPortal(children, document.getElementById('portal-root'));
};

export default Portal;

