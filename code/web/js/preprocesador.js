// modulo de normalizacion y extraccion lexica en el navegador

export class PreprocesadorTexto {
  // normaliza texto plano eliminando caracteres especiales y estandarizando espacios
  limpiarTexto(textoOriginal) {
    if (!textoOriginal || typeof textoOriginal !== 'string') {
      return '';
    }
    // conversion a minusculas y remocion de saltos de linea y caracteres ajenos al alfabeto
    return textoOriginal
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // segmenta el texto en unigramas y genera bigramas contiguos
  obtenerNgramas(textoLimpio) {
    if (!textoLimpio) {
      return { unigramas: [], bigramas: [], todos: [] };
    }
    // extraccion de tokens individuales mayores a un caracter
    const palabras = textoLimpio.split(' ').filter(token => token.length > 1);
    const bigramas = [];

    // combinacion de pares ordenados para capturar relaciones contextuales
    for (let i = 0; i < palabras.length - 1; i += 1) {
      bigramas.push(`${palabras[i]} ${palabras[i + 1]}`);
    }

    return {
      unigramas: palabras,
      bigramas: bigramas,
      todos: [...palabras, ...bigramas]
    };
  }

  // detecta ocurrencias de lemas asociados a cada departamento operativo
  detectarAspectos(textoLimpio, patronesAspectos) {
    const aspectosDetectados = {};
    if (!patronesAspectos) {
      return aspectosDetectados;
    }

    // evaluacion de expresiones regulares compiladas sobre el texto recibido
    Object.entries(patronesAspectos).forEach(([nombreAspecto, expresionString]) => {
      const claveLimpia = nombreAspecto.replace('aspecto_', '');
      const regex = new RegExp(expresionString, 'i');
      aspectosDetectados[claveLimpia] = regex.test(textoLimpio);
    });

    return aspectosDetectados;
  }
}
