// motor de inferencia matematica de tf-idf y regresion logistica

export class ClasificadorTexto {
  constructor(datosModelo) {
    this.vocabulario = datosModelo.vocabulario;
    this.idf = datosModelo.idf;
    this.pesosPolaridad = datosModelo.pesos_polaridad;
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
}
