// configuraciones globales y constantes del sistema analitico

export const RUTA_DATOS_MODELO = 'data/modelo_pesos.json';

export const CLASES_POLARIDAD = {
  NEGATIVA: 'Negativa',
  NEUTRAL: 'Neutral',
  POSITIVA: 'Positiva'
};

export const CLASES_CRITICIDAD = {
  ALTA: 'Alta',
  MEDIA: 'Media',
  BAJA: 'Baja'
};

export const COLORES_ESTADO = {
  POSITIVO: '#10b981',
  NEUTRAL: '#f59e0b',
  NEGATIVO: '#ef4444',
  CRITICO_ALTO: '#dc2626',
  CRITICO_MEDIO: '#d97706',
  CRITICO_BAJO: '#059669',
  PRIMARIO: '#b91c1c',
  FONDO_CARD: 'rgba(255, 255, 255, 0.95)'
};

export const DESCRIPCIONES_ASPECTOS = {
  habitacion: {
    etiqueta: 'Habitación y Confort',
    icono: 'bed',
    departamento: 'Gobernanza / Mantenimiento'
  },
  limpieza: {
    etiqueta: 'Higiene y Limpieza',
    icono: 'sparkles',
    departamento: 'Housekeeping'
  },
  desayuno: {
    etiqueta: 'Alimentos y Bebidas',
    icono: 'utensils',
    departamento: 'Cocina / Restaurante'
  },
  personal: {
    etiqueta: 'Atención del Personal',
    icono: 'user-check',
    departamento: 'Recepción y Atención'
  },
  ubicacion: {
    etiqueta: 'Ubicación y Entorno',
    icono: 'map-pin',
    departamento: 'Conserjería'
  }
};

export const PROTOCOLOS_TRIAJE = {
  Alta: {
    titulo: 'Alerta Operativa Inmediata',
    accion: 'Derivar de inmediato a jefatura de guardia y redactar respuesta formal antes de 2 horas.',
    claseCss: 'estado-critico-alto'
  },
  Media: {
    titulo: 'Observación Moderada',
    accion: 'Registrar en bitácora diaria y atender requerimiento dentro de las primeras 12 horas.',
    claseCss: 'estado-critico-medio'
  },
  Baja: {
    titulo: 'Experiencia Satisfactoria',
    accion: 'Agradecer reseña y registrar felicitación en el tablero del colaborador o área mencionada.',
    claseCss: 'estado-critico-bajo'
  }
};

export const RESENAS_EJEMPLO = [
  {
    id: 'critico',
    titulo: 'Caso Crítico: Higiene y Falla',
    texto: 'The room was very dirty and smelled awful. The shower did not work properly and the staff at reception was completely rude when we complained.'
  },
  {
    id: 'favorable',
    titulo: 'Caso Favorable: Elogio de Servicio',
    texto: 'Excellent stay! The staff was incredibly friendly and helpful. Breakfast had great variety and the location is close to the metro station.'
  },
  {
    id: 'mixto',
    titulo: 'Caso Mixto: Ubicación vs Ruido',
    texto: 'Great location near the beach, but the room was quite small and noisy at night. Breakfast was average.'
  }
];
