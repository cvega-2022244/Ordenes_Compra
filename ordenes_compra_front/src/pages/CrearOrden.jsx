// src/pages/CrearOrden.jsx

import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useLocation } from 'react-router-dom';
import { useNotifier } from '../context/NotificationContext';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import DatePicker from 'react-datepicker';
import "react-datepicker/dist/react-datepicker.css";
import '../styles/DatePicker.css';
import AutocompleteInput from '../components/common/AutocompleteInput';
import DetailsTableSAP from '../components/ordenes/DetailsTableSAP';
import { FiSave, FiTruck, FiUser, FiCalendar, FiTag, FiLoader } from 'react-icons/fi';

// --- ¡NUEVO ESQUEMA DE VALIDACIÓN DE FECHAS! ---
const validationSchema = yup.object().shape({
  Series: yup.string().required(),
  CardCode: yup.string().required('El código de proveedor es obligatorio.'),
  providerName: yup.string().required('El nombre del proveedor es obligatorio.'),
  DocDate: yup.date()
    .nullable()
    .required('La fecha de contabilización es obligatoria.')
    .typeError('Fecha inválida.')
    .max(new Date(), 'La fecha de contabilización no puede ser futura.'), // Regla: no se puede contabilizar en el futuro
  DocDueDate: yup.date()
    .nullable()
    .required('La fecha de vencimiento es obligatoria.')
    .typeError('Fecha inválida.')
    .min(yup.ref('DocDate'), 'La fecha de vencimiento no puede ser anterior a la de contabilización.'),
  TaxDate: yup.date()
    .nullable()
    .required('La fecha del documento es obligatoria.')
    .typeError('Fecha inválida.')
    .min(yup.ref('DocDate'), 'La fecha del documento no puede ser anterior a la de contabilización.'),
  DocumentLines: yup.array().min(1, 'Debes agregar al menos un item.').of(
    yup.object().shape({
      ItemDescription: yup.string().required('La descripción es obligatoria.'),
      AccountCode: yup.string().required('La cuenta de mayor es obligatoria.'),
      UnitPrice: yup.string().test('positive', 'El precio debe ser mayor a 0', (value) => parseFloat(value || 0) > 0),
    })
  ),
});

const itemVariants = { 
  hidden: { opacity: 0, y: 20 }, 
  visible: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 100 } } 
};

// Función para mapear los datos del backend al formato del formulario
const formatApiDataToForm = (apiData) => {
  if (!apiData) return {};

  // Función auxiliar para convertir de forma segura a Date o null
  const toDateOrNull = (dateString) => {
    if (!dateString) return null;
    if (dateString instanceof Date) return dateString;
    const date = new Date(dateString);
    return isNaN(date.getTime()) ? null : date;
  };

  return {
    Series: apiData.serie?.toString() || '129',
    CardCode: apiData.codigo_proveedor || '',
    providerName: apiData.nombre_proveedor || '',
    DocDate: toDateOrNull(apiData.fecha_contabilizacion),
    DocDueDate: toDateOrNull(apiData.fecha_vencimiento),
    TaxDate: toDateOrNull(apiData.fecha_documento),
    Comments: apiData.comentarios || '',
    DocumentLines: (apiData.items || []).map((item, index) => ({
      id: item.id || Date.now() + index,
      ItemDescription: item.ItemDescription || item.descripcion_linea || item.descripcion || '',
      AccountCode: item.AccountCode || item.codigo_cuenta || '',
      AccountName: item.AccountName || item.nombre_cuenta || '', // <-- ¡Añadir AccountName!
      CostingCode: item.CostingCode || item.centro_costo || '',
      CostingCode2: item.CostingCode2 || item.area || '',
      CostingCode3: item.CostingCode3 || item.division || '',
      CostingCode4: item.CostingCode4 || item.subdivision || '',
      TaxCode: item.TaxCode || item.codigo_impuesto || 'IVA',
      UnitPrice: item.UnitPrice?.toString() || item.precio_unitario?.toString() || '0',
      Quantity: item.Quantity || item.cantidad || 1,
    }))
  };
};

const CrearOrden = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { addToast } = useNotifier();
  
  // Usamos el ID de la orden de la navegación para saber si estamos editando
  const orderToEdit = location.state?.orderToEdit;
  const isEditing = !!orderToEdit;
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loading, setLoading] = useState(isEditing); // Cargando solo si estamos editando
  const [expandedRowId, setExpandedRowId] = useState(null);

  // Función auxiliar para convertir de forma segura a Date o null
  const toDateOrNull = (dateString) => {
    if (!dateString) return null;
    if (dateString instanceof Date) return dateString;
    const date = new Date(dateString);
    return isNaN(date.getTime()) ? null : date;
  };

  const { register, handleSubmit, control, watch, setValue, reset, formState: { errors, isValid, isDirty } } = useForm({
    resolver: yupResolver(validationSchema),
    mode: 'onChange',
    reValidateMode: 'onChange',
    defaultValues: {
      Series: '129',
      CardCode: '',
      providerName: '',
      DocDate: null,
      DocDueDate: null,
      TaxDate: null,
      Comments: '',
      DocumentLines: [{
        id: Date.now(),
        ItemDescription: 'Nuevo Servicio',
        AccountCode: '',
        AccountName: '', // <-- ¡Añadir AccountName!
        Quantity: 1,
        UnitPrice: '0',
        TaxCode: 'IVA',
        CostingCode: '',
        CostingCode2: '',
        CostingCode3: '',
        CostingCode4: '',
      }],
    }
  });

  // --- ¡LA LÓGICA CLAVE DE CARGA DE DATOS! ---
  useEffect(() => {
    // Si estamos en modo de edición, buscamos los datos completos de la orden.
    if (isEditing && orderToEdit?.id) {
      setLoading(true);
      const fetchOrderDetails = async () => {
        try {
          // Extraer el ID numérico si viene en formato OC-001
          let orderId = orderToEdit.id;
          if (typeof orderId === 'string' && orderId.startsWith('OC-')) {
            orderId = orderId.replace('OC-', '');
          }
          
          const response = await fetch(`http://localhost:81/Proyecto_ordenes_compra/ordenes_compra_back/api/obtener_orden.php?id=${orderId}`);
          
          if (!response.ok) {
            throw new Error('No se pudo cargar la orden.');
          }
          
          const data = await response.json();

          // Usamos la función `reset` de react-hook-form para poblar el formulario con los datos de la API
          reset(formatApiDataToForm(data));

        } catch (error) {
          console.error('Error al cargar la orden:', error);
          addToast({ 
            title: 'Error', 
            message: 'No se pudieron cargar los detalles de la orden para editar.' 
          }, 'error');
          navigate('/ordenes'); // Si falla, volvemos a la lista
        } finally {
          setLoading(false);
        }
      };
      fetchOrderDetails();
    } else {
      // Si estamos creando, reseteamos al estado inicial
      reset({
        Series: '129',
        CardCode: '',
        providerName: '',
        DocDate: null,
        DocDueDate: null,
        TaxDate: null,
        Comments: '',
        DocumentLines: [{
          id: Date.now(),
          ItemDescription: 'Nuevo Servicio',
          AccountCode: '',
          Quantity: 1,
          UnitPrice: '0',
          TaxCode: 'IVA',
          CostingCode: '',
          CostingCode2: '',
          CostingCode3: '',
          CostingCode4: '',
        }],
      });
    }
  }, [isEditing, orderToEdit, reset, addToast, navigate]); // Dependencias del efecto

  const docDateValue = watch('DocDate');
  const documentLines = watch('DocumentLines');
  const cardCodeValue = watch('CardCode');
  const providerNameValue = watch('providerName');

  // --- ¡ASISTENCIA INTELIGENTE! ---
  // Si cambia DocDate, actualiza automáticamente las otras fechas.
  useEffect(() => {
    if (docDateValue) {
      setValue('DocDueDate', docDateValue, { shouldValidate: true });
      setValue('TaxDate', docDateValue, { shouldValidate: true });
    }
  }, [docDateValue, setValue]);

  // Calcular totales
  const totals = useMemo(() => {
    if (!documentLines || documentLines.length === 0) {
      return { subtotal: 0, impuesto: 0, totalGeneral: 0 };
    }
    const subtotal = documentLines.reduce((sum, item) => sum + (parseFloat(item.UnitPrice) || 0), 0);
    const impuesto = subtotal * 0.12;
    const totalGeneral = subtotal + impuesto;
    return { subtotal, impuesto, totalGeneral };
  }, [documentLines]);

  // --- ¡NUEVA FUNCIÓN! ---
  const handleToggleExpand = (rowId) => {
    setExpandedRowId(current => (current === rowId ? null : rowId));
  };

  const handleAddRow = () => {
    // --- ¡ACTUALIZACIÓN CLAVE! ---
    const newRow = { 
      id: Date.now(), 
      ItemDescription: '', 
      AccountCode: '', 
      AccountName: '', // <-- ¡Añadir AccountName!
      Quantity: 1, 
      UnitPrice: '0', 
      TaxCode: 'IVA',
      CostingCode: '', 
      CostingCode2: '', 
      CostingCode3: '', 
      CostingCode4: '' 
    };
    const currentLines = watch('DocumentLines');
    setValue('DocumentLines', [...currentLines, newRow], { shouldValidate: true });
  };

  // --- ¡NUEVA FUNCIÓN! ---
  // Función para actualizar múltiples campos de una fila a la vez
  const handleRowUpdate = (id, updatedFields) => {
    const currentLines = watch('DocumentLines');
    setValue('DocumentLines', currentLines.map(item => 
      item.id === id ? { ...item, ...updatedFields } : item
    ), { shouldValidate: true });
  };

  const handleDeleteRow = (id) => {
    const currentLines = watch('DocumentLines');
    setValue('DocumentLines', currentLines.filter(item => item.id !== id), { shouldValidate: true });
  };

  const handleRowChange = (id, e) => {
    const { name, value } = e.target;
    const currentLines = watch('DocumentLines');
    setValue('DocumentLines', currentLines.map(item => item.id === id ? { ...item, [name]: value } : item), { shouldValidate: true });
  };

  const onSubmit = async (data) => {
    setIsSubmitting(true);
    try {
      // Obtener usuario del sessionStorage
      const user = JSON.parse(sessionStorage.getItem('user') || '{}');
      if (!user.id) {
        addToast({ title: 'Error', message: 'Usuario no autenticado.' }, 'error');
        setIsSubmitting(false);
        return;
      }

      // Mapeo de Datos del Estado de React al Formato JSON de SAP
      const sapPayload = {
        usuario_id: user.id,
        Series: data.Series ? parseInt(data.Series, 10) : 129,
        DocDate: data.DocDate ? data.DocDate.toISOString().split('T')[0] : null,
        DocDueDate: data.DocDueDate ? data.DocDueDate.toISOString().split('T')[0] : null,
        TaxDate: data.TaxDate ? data.TaxDate.toISOString().split('T')[0] : null,
        Comments: data.Comments || '',
        CardCode: data.CardCode,
        providerName: data.providerName || '',
        DocType: "dDocument_Service",
        DocumentLines: data.DocumentLines
          .filter(item => item.ItemDescription && item.AccountCode)
          .map(item => ({
            ItemDescription: item.ItemDescription || '',
            AccountCode: item.AccountCode || '',
            AccountName: item.AccountName || '', // <-- ¡Añadir AccountName!
            Quantity: parseFloat(item.Quantity) || 1,
            UnitPrice: parseFloat(item.UnitPrice) || 0,
            TaxCode: item.TaxCode || 'IVA',
            CostingCode: item.CostingCode || '',
            CostingCode2: item.CostingCode2 || '',
            CostingCode3: item.CostingCode3 || '',
            CostingCode4: item.CostingCode4 || '',
          }))
      };

      // Calcular totales para guardar en BD
      const subtotal = data.DocumentLines.reduce((sum, item) => sum + (parseFloat(item.UnitPrice) || 0), 0);
      const impuesto = subtotal * 0.12;
      const totalGeneral = subtotal + impuesto;
      
      sapPayload.subtotal = subtotal;
      sapPayload.impuesto = impuesto;
      sapPayload.totalGeneral = totalGeneral;

      // --- ¡LÓGICA DE EDICIÓN! ---
      // Si hay orderToEdit, estamos editando una orden existente
      if (orderToEdit && orderToEdit.id) {
        // Extraer el ID numérico si viene en formato OC-001
        let idOrden = orderToEdit.id;
        if (typeof idOrden === 'string' && idOrden.startsWith('OC-')) {
          idOrden = parseInt(idOrden.replace('OC-', ''), 10);
        } else if (typeof idOrden === 'string') {
          idOrden = parseInt(idOrden, 10);
        }
        
        sapPayload.id_orden = idOrden;
        sapPayload.orden_id = idOrden;
        
        // Llamada al endpoint para editar la orden
        const response = await fetch('http://localhost:81/Proyecto_ordenes_compra/ordenes_compra_back/api/editar_orden.php', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(sapPayload),
        });

        const responseText = await response.text();
        let result;
        try {
          result = JSON.parse(responseText);
        } catch (parseError) {
          throw new Error(`Error del servidor: ${response.status} ${response.statusText}`);
        }

        if (!response.ok) {
          throw new Error(result.error || result.mensaje || 'Ocurrió un error al editar la orden.');
        }
        
        addToast({ title: '¡Éxito!', message: result.mensaje || 'La orden ha sido actualizada correctamente. Requiere re-aprobación.' }, 'success');
        navigate('/ordenes');
      } else {
        // Llamada al endpoint para guardar localmente (crear nueva orden)
        const response = await fetch('http://localhost:81/Proyecto_ordenes_compra/ordenes_compra_back/api/guardar_orden_local.php', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(sapPayload),
        });

        const responseText = await response.text();
        let result;
        try {
          result = JSON.parse(responseText);
        } catch (parseError) {
          throw new Error(`Error del servidor: ${response.status} ${response.statusText}`);
        }

        if (!response.ok) {
          throw new Error(result.error || result.mensaje || 'Ocurrió un error en el servidor.');
        }
        
        addToast({ title: '¡Éxito!', message: result.mensaje || 'La orden ha sido guardada localmente. Esperando aprobación para enviar a SAP.' }, 'success');
        navigate('/ordenes');
      }
    } catch (error) {
      addToast({ title: orderToEdit ? 'Error al Editar Orden' : 'Error al Crear Orden', message: error.message || 'Error de conexión con el servidor.' }, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    navigate('/ordenes');
  };

  // --- RENDERIZADO CON ESTADO DE CARGA ---
  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center h-full min-h-[400px]">
        <FiLoader className="animate-spin text-5xl text-primary mb-4" />
        <p className="text-lg text-text-light dark:text-text-dark">Cargando datos de la orden...</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <header className="mb-10">
        <h1 className="text-4xl md:text-5xl font-bold text-text-light dark:text-text-dark">
          {isEditing ? `Editando Orden ${orderToEdit?.id || ''}` : 'Nueva Orden de Servicio (SAP)'}
        </h1>
        <p className="text-text-muted-light dark:text-text-muted-dark mt-2">
          {isEditing ? 'Modifica la información de la orden.' : 'Completa la información para generar un nuevo documento.'}
        </p>
      </header>

      <motion.div initial="hidden" animate="visible" variants={{hidden:{opacity:0}, visible:{opacity:1}}}>
        <div className="bg-surface-light dark:bg-surface-dark p-6 md:p-8 rounded-2xl shadow-lg border border-border-light dark:border-border-dark">
          <h2 className="text-xl md:text-2xl font-bold mb-8 text-text-light dark:text-text-dark">Información General</h2>
          
          {/* --- ¡LA MAQUETACIÓN DEFINITIVA CON GRID! --- */}
          <div className="grid grid-cols-1 md:grid-cols-6 gap-x-8 gap-y-6">

            {/* Fila 1 */}
            <div className="md:col-span-1">
              <label htmlFor="Series" className="mb-2 font-semibold text-text-muted-light dark:text-text-muted-dark text-sm block">
                Serie (Series)
              </label>
              <div className="relative">
                <FiTag className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted-light dark:text-text-muted-dark z-10" />
                <input 
                  {...register('Series')} 
                  id="Series"
                  value="129"
                  readOnly
                  className="w-full pl-12 pr-4 py-3 bg-slate-100 dark:bg-slate-800 border-2 border-border-light dark:border-border-dark rounded-xl cursor-not-allowed text-text-light dark:text-text-dark"
                />
              </div>
              {errors.Series && <p className="text-xs text-danger mt-1">{errors.Series.message}</p>}
            </div>

            <div className="md:col-span-2">
              <label htmlFor="CardCode" className="mb-2 font-semibold text-text-muted-light dark:text-text-muted-dark text-sm block">
                Código Proveedor (CardCode)
              </label>
              <Controller
                name="CardCode"
                control={control}
                render={({ field }) => (
                  <AutocompleteInput 
                    label=""
                    id="CardCode"
                    icon={<FiTruck />}
                    value={field.value || ''}
                    onInputChange={(e) => {
                      field.onChange(e.target.value);
                    }}
                    onSuggestionSelect={(provider) => {
                      field.onChange(provider.CardCode);
                      setValue('providerName', provider.CardName, { shouldValidate: true });
                    }}
                    searchType="providers"
                  />
                )}
              />
              {errors.CardCode && <p className="text-xs text-danger mt-1">{errors.CardCode.message}</p>}
            </div>

            <div className="md:col-span-3">
              <label htmlFor="providerName" className="mb-2 font-semibold text-text-muted-light dark:text-text-muted-dark text-sm block">
                Nombre Proveedor
              </label>
              <div className="relative">
                <FiUser className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted-light dark:text-text-muted-dark z-10" />
                <input 
                  {...register('providerName')} 
                  id="providerName"
                  readOnly
                  className="w-full pl-12 pr-4 py-3 bg-slate-100 dark:bg-slate-800 border-2 border-border-light dark:border-border-dark rounded-xl cursor-not-allowed text-text-light dark:text-text-dark"
                />
              </div>
              {errors.providerName && <p className="text-xs text-danger mt-1">{errors.providerName.message}</p>}
            </div>
            
            {/* Fila 2 */}
            <div className="md:col-span-2">
              <label className="mb-2 font-semibold text-text-muted-light dark:text-text-muted-dark text-sm block">
                Fecha Contabilización (DocDate)
              </label>
              <Controller
                name="DocDate"
                control={control}
                render={({ field }) => (
                  <div className="relative">
                    <FiCalendar className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted-light dark:text-text-muted-dark z-10" />
                    <DatePicker 
                      {...field}
                      selected={field.value}
                      onChange={(date) => field.onChange(date)}
                      placeholderText="dd/mm/aaaa"
                      dateFormat="dd/MM/yyyy"
                      className="w-full pl-12 pr-4 py-3 bg-background-light dark:bg-background-dark border-2 border-border-light dark:border-border-dark rounded-xl focus:ring-2 focus:ring-primary/50 focus:border-primary transition text-text-light dark:text-text-dark"
                      showYearDropdown
                      showMonthDropdown
                      dropdownMode="select"
                      isClearable
                      minDate={new Date(1900, 0, 1)}
                      maxDate={new Date()}
                    />
                  </div>
                )}
              />
              {errors.DocDate && <p className="text-xs text-danger mt-1">{errors.DocDate.message}</p>}
            </div>

            <div className="md:col-span-2">
              <label className="mb-2 font-semibold text-text-muted-light dark:text-text-muted-dark text-sm block">
                Fecha Vencimiento (DocDueDate)
              </label>
              <Controller
                name="DocDueDate"
                control={control}
                render={({ field }) => (
                  <div className="relative">
                    <FiCalendar className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted-light dark:text-text-muted-dark z-10" />
                    <DatePicker 
                      {...field}
                      selected={field.value}
                      onChange={(date) => field.onChange(date)}
                      placeholderText={docDateValue ? "dd/mm/aaaa" : "Selecciona DocDate primero"}
                      dateFormat="dd/MM/yyyy"
                      minDate={docDateValue || new Date(1900, 0, 1)}
                      disabled={!docDateValue}
                      className="w-full pl-12 pr-4 py-3 bg-background-light dark:bg-background-dark border-2 border-border-light dark:border-border-dark rounded-xl focus:ring-2 focus:ring-primary/50 focus:border-primary transition text-text-light dark:text-text-dark disabled:opacity-50 disabled:cursor-not-allowed"
                      showYearDropdown
                      showMonthDropdown
                      dropdownMode="select"
                      isClearable
                      maxDate={new Date(2100, 11, 31)}
                    />
                  </div>
                )}
              />
              {errors.DocDueDate && <p className="text-xs text-danger mt-1">{errors.DocDueDate.message}</p>}
            </div>

            <div className="md:col-span-2">
              <label className="mb-2 font-semibold text-text-muted-light dark:text-text-muted-dark text-sm block">
                Fecha Documento (TaxDate)
              </label>
              <Controller
                name="TaxDate"
                control={control}
                render={({ field }) => (
                  <div className="relative">
                    <FiCalendar className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted-light dark:text-text-muted-dark z-10" />
                    <DatePicker 
                      {...field}
                      selected={field.value}
                      onChange={(date) => field.onChange(date)}
                      placeholderText={docDateValue ? "dd/mm/aaaa" : "Selecciona DocDate primero"}
                      dateFormat="dd/MM/yyyy"
                      minDate={docDateValue || new Date(1900, 0, 1)}
                      disabled={!docDateValue}
                      className="w-full pl-12 pr-4 py-3 bg-background-light dark:bg-background-dark border-2 border-border-light dark:border-border-dark rounded-xl focus:ring-2 focus:ring-primary/50 focus:border-primary transition text-text-light dark:text-text-dark disabled:opacity-50 disabled:cursor-not-allowed"
                      showYearDropdown
                      showMonthDropdown
                      dropdownMode="select"
                      isClearable
                      maxDate={new Date()}
                    />
                  </div>
                )}
              />
              {errors.TaxDate && <p className="text-xs text-danger mt-1">{errors.TaxDate.message}</p>}
            </div>
          </div>
        </div>
        
        {/* --- Sección Detalle de Servicios --- */}
        <motion.section 
          variants={itemVariants} 
          initial="hidden" 
          animate="visible" 
          transition={{ delay: 0.2 }}
        >
          <div className="mt-12 p-8 bg-surface-light dark:bg-surface-dark rounded-2xl shadow-lg border border-border-light dark:border-border-dark">

            <h2 className="text-2xl font-bold mb-6 text-text-light dark:text-text-dark">Detalle de Servicios (DocumentLines)</h2>
            <Controller
              name="DocumentLines"
              control={control}
              render={({ field }) => (
                <DetailsTableSAP 
                  items={field.value || []}
                  onRowChange={handleRowChange}
                  onRowUpdate={handleRowUpdate}
                  onAddRow={handleAddRow}
                  onDeleteRow={handleDeleteRow}
                  expandedRowId={expandedRowId}
                  onToggleExpand={handleToggleExpand}
                />
              )}
            />
            {errors.DocumentLines && <p className="text-xs text-danger mt-2">{errors.DocumentLines.message}</p>}
          </div>
        </motion.section>
        
        {/* --- Sección Final: Comentarios y Totales --- */}
        <motion.section 
          variants={itemVariants} 
          initial="hidden" 
          animate="visible" 
          transition={{ delay: 0.3 }}
        >
          <div className="mt-12 grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Columna de Comentarios */}
            <div className="lg:col-span-2 p-8 bg-surface-light dark:bg-surface-dark rounded-2xl shadow-lg border border-border-light dark:border-border-dark">
              <h2 className="text-2xl font-bold mb-6 text-text-light dark:text-text-dark">Comentarios (Comments)</h2>
              <textarea 
                {...register('Comments')} 
                rows="8" 
                className="w-full p-3 bg-background-light dark:bg-background-dark border border-border-light dark:border-border-dark rounded-lg text-sm text-text-light dark:text-text-dark focus:ring-2 focus:ring-primary/50 focus:outline-none"
                placeholder="Agrega comentarios adicionales sobre la orden..."
              ></textarea>
            </div>

            {/* Columna de Resumen y Acciones */}
            <div className="space-y-6">
              <div className="p-8 bg-surface-light dark:bg-surface-dark rounded-2xl shadow-lg border border-border-light dark:border-border-dark">
                <h2 className="text-2xl font-bold mb-6 text-text-light dark:text-text-dark">Resumen de Totales</h2>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-text-muted-light dark:text-text-muted-dark">Subtotal</span> 
                    <span className="font-mono text-text-light dark:text-text-dark font-semibold">QTZ {totals.subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-text-muted-light dark:text-text-muted-dark">Impuesto (12%)</span> 
                    <span className="font-mono text-text-light dark:text-text-dark font-semibold">QTZ {totals.impuesto.toFixed(2)}</span>
                  </div>
                  <div className="border-t border-border-light dark:border-border-dark my-2"></div>
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-xl text-text-light dark:text-text-dark">Total General</span> 
                    <span className="font-mono text-primary font-bold text-2xl">QTZ {totals.totalGeneral.toFixed(2)}</span>
                  </div>
                </div>
              </div>
              <div className="flex flex-col gap-3">
                <button 
                  type="submit" 
                  disabled={isSubmitting}
                  className="flex items-center justify-center gap-2 w-full px-5 py-3 text-sm font-semibold text-white bg-primary rounded-xl shadow-lg shadow-primary/30 hover:bg-primary-dark transition transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                >
                  <FiSave /> {orderToEdit ? 'Guardar Cambios' : 'Crear Orden'}
                </button>
                <button 
                  type="button" 
                  onClick={handleCancel}
                  disabled={isSubmitting}
                  className="w-full py-2 text-sm font-semibold text-text-muted-light dark:text-text-muted-dark hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        </motion.section>
      </motion.div>
    </form>
  );
};

export default CrearOrden;
