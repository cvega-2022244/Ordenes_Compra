// src/components/ordenes/AccountCombobox.jsx
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Combobox, Transition } from '@headlessui/react';
import { FiChevronDown, FiCheck } from 'react-icons/fi';

const DROPDOWN_MAX_HEIGHT = 384; // 96 * 4 = 384px (Tailwind max-h-96)

const AccountCombobox = ({ value, onRowUpdate, rowId, fieldName }) => {
  const [accounts, setAccounts] = useState([]);
  const [selected, setSelected] = useState(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  // Portal positioning state
  const [portalStyle, setPortalStyle] = useState({
    top: 0,
    left: 0,
    width: 300,
    maxHeight: DROPDOWN_MAX_HEIGHT,
    transformOrigin: 'top',
  });

  const wrapperRef = useRef(null); // ref to the combobox wrapper (for coords)

  // Fetch accounts once
  useEffect(() => {
    const fetchAccounts = async () => {
      try {
        const response = await fetch('http://localhost:81/Proyecto_ordenes_compra/ordenes_compra_back/api/search.php?type=major_accounts');
        if (response.ok) {
          const data = await response.json();
          const accountsArray = Array.isArray(data) ? data : [];
          setAccounts(accountsArray);
          if (value && accountsArray.length > 0) {
            const initialAccount = accountsArray.find(acc => acc.Code === value);
            if (initialAccount) {
              setSelected(initialAccount);
              setQuery('');
            }
          }
        } else {
          console.error("Error en la respuesta:", response.status, response.statusText);
        }
      } catch (err) {
        console.error("Error fetching accounts:", err);
        setAccounts([]);
      }
    };

    fetchAccounts();
  }, [value]);

  // Filter logic (sin cambios importantes)
  const filteredAccounts = React.useMemo(() => {
    if (query === '') return accounts;
    const normalizedQuery = query.toLowerCase().replace(/\s+/g, '');
    return accounts.filter((account) => {
      const code = (account.Code || '').toLowerCase().replace(/\s+/g, '');
      const name = (account.Name || '').toLowerCase().replace(/\s+/g, '');
      return code.includes(normalizedQuery) || name.includes(normalizedQuery);
    });
  }, [accounts, query]);

  // Update parent on selection
  const handleChange = (account) => {
    setSelected(account);
    setQuery('');
    if (onRowUpdate && account) {
      onRowUpdate(rowId, {
        [fieldName]: account.Code,
        AccountName: account.Name,
      });
    }
    setOpen(false);
  };

  const updatePortalPosition = useCallback((preferToggleOpen) => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    const rect = wrapper.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const viewportWidth = window.innerWidth;

    // Default width same as wrapper
    const width = Math.min(rect.width, viewportWidth - 16);

    // Space below and above
    const spaceBelow = viewportHeight - rect.bottom;
    const spaceAbove = rect.top;

    // Decide open direction
    const openDown = spaceBelow >= 200 || spaceBelow >= spaceAbove; // prefer down if enough space or larger than above
    const maxHeight = openDown ? Math.min(DROPDOWN_MAX_HEIGHT, spaceBelow - 16) : Math.min(DROPDOWN_MAX_HEIGHT, spaceAbove - 16);

    // top position relative to document (include scroll)
    const scrollY = window.scrollY || window.pageYOffset;
    const top = openDown ? (rect.bottom + scrollY) : (rect.top + scrollY - maxHeight);

    // left relative to document (include scrollX)
    const scrollX = window.scrollX || window.pageXOffset;
    const left = Math.min(rect.left + scrollX, viewportWidth - width - 8);

    setPortalStyle({
      top,
      left,
      width,
      maxHeight,
      transformOrigin: openDown ? 'top' : 'bottom',
    });

    // optionally set open state if preferToggleOpen param is true
    if (typeof preferToggleOpen === 'boolean') setOpen(preferToggleOpen);
  }, []);

  // Recalculate on open, resize, scroll
  useEffect(() => {
    if (!open) return;

    updatePortalPosition(true);

    const onResize = () => updatePortalPosition(true);
    const onScroll = () => updatePortalPosition(true);

    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
    };
  }, [open, updatePortalPosition]);

  // When input gets focus, open and position
  const handleFocus = () => {
    updatePortalPosition(true);
  };

  // input displayed value
  const inputValue = query !== '' ? query : (selected ? selected.Name || '' : '');

  // Render dropdown into portal
  const DropdownPortal = () => {
    if (typeof document === 'undefined') return null;

    const options = filteredAccounts.length === 0
      ? (<div className="py-3 px-4 text-gray-400 dark:text-gray-300">No se encontró nada.</div>)
      : filteredAccounts.map(account => (
        <Combobox.Option
          key={account.Code}
          value={account}
          className={({ active }) =>
            `relative cursor-pointer select-none py-3 pl-12 pr-4 text-lg rounded-md mx-1 transform transition-all duration-150 ${
              active ? 'bg-primary/20 text-primary scale-[1.02]' : 'text-gray-700 dark:text-gray-200'
            }`
          }
        >
          {({ selected }) => (
            <>
              <div className="flex flex-col">
                <span className="font-medium">{account.Name}</span>
                <span className="text-sm opacity-70">{account.Code}</span>
              </div>
              {selected && (
                <span className="absolute inset-y-0 left-3 flex items-center text-primary">
                  <FiCheck className="h-6 w-6" />
                </span>
              )}
            </>
          )}
        </Combobox.Option>
      ));

    return createPortal(
      <div
        style={{
          position: 'absolute',
          top: `${portalStyle.top}px`,
          left: `${portalStyle.left}px`,
          width: `${portalStyle.width}px`,
          maxHeight: `${portalStyle.maxHeight}px`,
          zIndex: 99999,
          transformOrigin: portalStyle.transformOrigin,
        }}
      >
        <Transition
          show={open}
          enter="transition-all duration-200 ease-out"
          enterFrom="opacity-0 scale-95 -translate-y-1"
          enterTo="opacity-100 scale-100 translate-y-0"
          leave="transition-all duration-150 ease-in"
          leaveFrom="opacity-100 scale-100 translate-y-0"
          leaveTo="opacity-0 scale-95 -translate-y-1"
        >
          <div
            className="
              bg-surface-light dark:bg-surface-dark
              shadow-2xl
              ring-1 ring-black/10
              rounded-xl
              overflow-auto
            "
            style={{ maxHeight: `${portalStyle.maxHeight}px` }}
          >
            <div className="py-2">
              {options}
            </div>
          </div>
        </Transition>
      </div>,
      document.body
    );
  };

  return (
    <div className="relative w-full" ref={wrapperRef}>
      <Combobox value={selected} onChange={handleChange} nullable>
        {() => (
          <>
            <div className="relative">
              <Combobox.Input
                className="
                  w-full
                  bg-surface-light dark:bg-surface-dark
                  border-b-2 border-gray-500 dark:border-gray-600
                  transition-all duration-300
                  p-3
                  text-lg
                  rounded-t-md
                  outline-none
                  shadow-sm
                  dark:text-white
                "
                value={inputValue}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (e.target.value !== '') setSelected(null);
                }}
                onFocus={() => handleFocus()}
                placeholder="Buscar cuenta por nombre o código..."
              />

              <button
                type="button"
                onClick={() => {
                  updatePortalPosition(!open);
                }}
                className="absolute inset-y-0 right-3 flex items-center"
                aria-label="toggle"
              >
                <FiChevronDown
                  className={`h-6 w-6 text-gray-400 transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
                />
              </button>
            </div>

            {/* Render portal dropdown */}
            <DropdownPortal />
          </>
        )}
      </Combobox>
    </div>
  );
};

export default AccountCombobox;
