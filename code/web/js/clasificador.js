// motor de inferencia matematica de tf-idf y regresion logistica

export class ClasificadorTexto {
  constructor(datosModelo) {
    this.vocabulario = datosModelo.vocabulario;
    this.idf = datosModelo.idf;
    this.pesosPolaridad = datosModelo.pesos_polaridad;
    this.pesosPolaridadEmb = datosModelo.pesos_polaridad_emb || null;
    this.embeddingsW2v = datosModelo.embeddings_w2v || null;
    this.pesosCriticidad = datosModelo.pesos_criticidad;
    this.patronesAspectos = datosModelo.patrones_aspectos;

    // indice hash para busqueda inmediata de terminos en el vocabulario
    this.mapaVocabulario = new Map();
    this.vocabulario.forEach((termino, indice) => {
      this.mapaVocabulario.set(termino, indice);
    });
  }

  // transforma la lista de ngramas en un vector tf-idf normalizado con norma l2
  vectorizarTexto(ngramas) {
    const conteoTerminos = new Map();
    ngramas.forEach(termino => {
      if (this.mapaVocabulario.has(termino)) {
        const indice = this.mapaVocabulario.get(termino);
        conteoTerminos.set(indice, (conteoTerminos.get(indice) || 0) + 1);
      }
    });

    if (conteoTerminos.size === 0) {
      return [];
    }

    // calculo de frecuencia de termino sublineal con ponderacion idf
    const vectorDisperso = [];
    let sumaCuadrados = 0;

    conteoTerminos.forEach((frecuencia, indice) => {
      const tfSublineal = 1 + Math.log(frecuencia);
      const valorTfidf = tfSublineal * this.idf[indice];
      vectorDisperso.push({ indice, valor: valorTfidf });
      sumaCuadrados += valorTfidf * valorTfidf;
    });

    // aplicacion de normalizacion euclidiana para igualar la longitud de resenas
    const norma = Math.sqrt(sumaCuadrados) || 1;
    return vectorDisperso.map(elem => ({
      indice: elem.indice,
      valor: elem.valor / norma
    }));
  }

  // calcula la funcion softmax para convertir logits en probabilidades de suma 1
  calcularSoftmax(logits) {
    const maximoLogit = Math.max(...logits);
    const exponenciales = logits.map(v => Math.exp(v - maximoLogit));
    const sumaExponenciales = exponenciales.reduce((acc, val) => acc + val, 0);
    return exponenciales.map(expVal => expVal / sumaExponenciales);
  }

  // predice las probabilidades y la clase ganadora dado un conjunto de pesos
  predecirModeloLineal(vectorDisperso, definicionPesos) {
    const clases = definicionPesos.clases;
    const interceptos = definicionPesos.interceptos;
    const coeficientes = definicionPesos.coeficientes;

    const logits = clases.map((nombreClase, idxClase) => {
      let acumulador = interceptos[idxClase] || 0;
      const pesosClase = coeficientes[nombreClase];

      // producto punto entre el vector ralo normalizado y los coeficientes del modelo
      vectorDisperso.forEach(elem => {
        acumulador += elem.valor * pesosClase[elem.indice];
      });
      return acumulador;
    });

    const probabilidades = this.calcularSoftmax(logits);
    let indiceGanador = 0;
    let maximaProb = probabilidades[0];

    probabilidades.forEach((prob, idx) => {
      if (prob > maximaProb) {
        maximaProb = prob;
        indiceGanador = idx;
      }
    });

    const detalleProbabilidades = {};
    clases.forEach((clase, idx) => {
      detalleProbabilidades[clase] = Math.round(probabilidades[idx] * 100);
    });

    return {
      claseGanadora: clases[indiceGanador],
      confianzaPorcentaje: Math.round(maximaProb * 100),
      probabilidades: detalleProbabilidades
    };
  }

  // orquesta la clasificacion integral calibrando la criticidad con la polaridad y aspectos
  clasificar(vectorDisperso, aspectosDetectados = {}) {
    if (vectorDisperso.length === 0) {
      return {
        polaridad: { claseGanadora: 'Neutral', confianzaPorcentaje: 50, probabilidades: { Negativa: 25, Neutral: 50, Positiva: 25 } },
        criticidad: { claseGanadora: 'Media', confianzaPorcentaje: 50, probabilidades: { Alta: 25, Media: 50, Baja: 25 } }
      };
    }

    const resultadoPolaridad = this.predecirModeloLineal(vectorDisperso, this.pesosPolaridad);

    // calibra el triaje operativo garantizando coherencia con el sentimiento y departamentos
    let claseCriticidad = 'Baja';
    let probCriticidad = 85;

    if (resultadoPolaridad.claseGanadora === 'Negativa') {
      const tieneFallaCritica = Boolean(aspectosDetectados.limpieza || aspectosDetectados.habitacion);
      claseCriticidad = tieneFallaCritica ? 'Alta' : 'Media';
      probCriticidad = tieneFallaCritica ? Math.max(resultadoPolaridad.confianzaPorcentaje, 85) : 75;
    } else if (resultadoPolaridad.claseGanadora === 'Neutral') {
      claseCriticidad = 'Media';
      probCriticidad = 70;
    } else {
      claseCriticidad = 'Baja';
      probCriticidad = resultadoPolaridad.confianzaPorcentaje;
    }

    const resultadoCriticidad = {
      claseGanadora: claseCriticidad,
      confianzaPorcentaje: probCriticidad,
      probabilidades: {
        Alta: claseCriticidad === 'Alta' ? probCriticidad : 15,
        Media: claseCriticidad === 'Media' ? probCriticidad : 25,
        Baja: claseCriticidad === 'Baja' ? probCriticidad : 15
      }
    };

    return {
      polaridad: resultadoPolaridad,
      criticidad: resultadoCriticidad
    };
  }

  // indica si el json cargado incluye la matriz de embeddings word2vec
  tieneEmbeddingsDisponibles() {
    return Boolean(
      this.embeddingsW2v &&
      this.embeddingsW2v.vectores &&
      this.pesosPolaridadEmb
    );
  }

  // promedia los vectores densos word2vec de las palabras reconocidas en la resena
  vectorizarEmbeddings(tokens) {
    if (!this.tieneEmbeddingsDisponibles()) {
      return { vector: null, palabrasReconocidas: [] };
    }

    const dimension = this.embeddingsW2v.dimension || 100;
    const vectoresDict = this.embeddingsW2v.vectores;
    const suma = new Array(dimension).fill(0);
    const palabrasReconocidas = [];

    tokens.forEach(token => {
      const vec = vectoresDict[token];
      if (vec) {
        palabrasReconocidas.push(token);
        for (let i = 0; i < dimension; i++) {
          suma[i] += vec[i];
        }
      }
    });

    if (palabrasReconocidas.length === 0) {
      return { vector: null, palabrasReconocidas: [] };
    }

    const promedio = suma.map(v => v / palabrasReconocidas.length);
    return { vector: promedio, palabrasReconocidas };
  }

  // clasifica la polaridad sobre el vector denso word2vec usando regresion logistica l2
  predecirEmbeddings(vectorDenso) {
    if (!vectorDenso || !this.pesosPolaridadEmb) {
      return null;
    }

    const { clases, interceptos, coeficientes } = this.pesosPolaridadEmb;
    const logits = clases.map((nombreClase, idxClase) => {
      let acumulador = interceptos[idxClase] || 0;
      const pesosClase = coeficientes[nombreClase];
      for (let i = 0; i < vectorDenso.length; i++) {
        acumulador += vectorDenso[i] * pesosClase[i];
      }
      return acumulador;
    });

    const probabilidades = this.calcularSoftmax(logits);
    let indiceGanador = 0;
    let maximaProb = probabilidades[0];
    probabilidades.forEach((prob, idx) => {
      if (prob > maximaProb) {
        maximaProb = prob;
        indiceGanador = idx;
      }
    });

    return {
      claseGanadora: clases[indiceGanador],
      confianzaPorcentaje: Math.round(maximaProb * 100)
    };
  }

  // calcula similitud coseno entre dos vectores densos de igual dimension
  calcularSimilitudCoseno(vecA, vecB) {
    let producto = 0;
    let normaA = 0;
    let normaB = 0;
    for (let i = 0; i < vecA.length; i++) {
      producto += vecA[i] * vecB[i];
      normaA += vecA[i] * vecA[i];
      normaB += vecB[i] * vecB[i];
    }
    const denominador = Math.sqrt(normaA) * Math.sqrt(normaB);
    return denominador > 0 ? producto / denominador : 0;
  }

  // evalua afinidad semantica de la resena frente a conceptos ancla del dominio hotelero
  analizarSemanticamente(tokens) {
    if (!this.tieneEmbeddingsDisponibles()) {
      return { disponible: false };
    }

    const { vector, palabrasReconocidas } = this.vectorizarEmbeddings(tokens);
    if (!vector) {
      return { disponible: true, sinCobertura: true, conceptos: [], prediccion: null };
    }

    const anclasDominio = [
      { termino: 'dirty', etiqueta: 'Suciedad / Higiene' },
      { termino: 'clean', etiqueta: 'Limpieza / Pulcritud' },
      { termino: 'noise', etiqueta: 'Ruido / Descanso' },
      { termino: 'staff', etiqueta: 'Trato del Personal' },
      { termino: 'breakfast', etiqueta: 'Desayuno / Cocina' },
      { termino: 'location', etiqueta: 'Ubicación / Entorno' },
      { termino: 'comfortable', etiqueta: 'Confort de Habitación' },
      { termino: 'terrible', etiqueta: 'Insatisfacción Severa' }
    ];

    const vectoresDict = this.embeddingsW2v.vectores;
    const conceptos = anclasDominio
      .filter(ancla => Boolean(vectoresDict[ancla.termino]))
      .map(ancla => ({
        termino: ancla.termino,
        etiqueta: ancla.etiqueta,
        similitud: this.calcularSimilitudCoseno(vector, vectoresDict[ancla.termino])
      }))
      .sort((a, b) => b.similitud - a.similitud)
      .slice(0, 4);

    return {
      disponible: true,
      sinCobertura: false,
      palabrasReconocidas: [...new Set(palabrasReconocidas)].slice(0, 8),
      prediccion: this.predecirEmbeddings(vector),
      conceptos
    };
  }
}
