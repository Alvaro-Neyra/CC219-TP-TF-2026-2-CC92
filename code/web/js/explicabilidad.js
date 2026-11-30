// servicio de explicabilidad y extraccion de caracteristicas influyentes (xai)

export class ExplicabilidadModelo {
  constructor(datosModelo) {
    this.vocabulario = datosModelo.vocabulario;
    this.pesosPolaridad = datosModelo.pesos_polaridad;
    this.mapaVocabulario = new Map();
    this.vocabulario.forEach((termino, idx) => {
      this.mapaVocabulario.set(termino, idx);
    });
  }

  // identifica que palabras presentes en el texto inclinaron mas el resultado
  obtenerTerminosDeterminantes(vectorDisperso, clasePredicha) {
    if (!vectorDisperso || vectorDisperso.length === 0) {
      return [];
    }

    const pesosClase = this.pesosPolaridad.coeficientes[clasePredicha];
    if (!pesosClase) {
      return [];
    }

    // calcula el impacto ponderado de cada termino presente en la resena evaluada
    const terminosImpacto = vectorDisperso.map(elem => {
      const termino = this.vocabulario[elem.indice];
      const pesoModelo = pesosClase[elem.indice];
      const impactoFinal = elem.valor * pesoModelo;
      return {
        termino,
        pesoModelo: Number(pesoModelo.toFixed(4)),
        impacto: Number(impactoFinal.toFixed(4))
      };
    });

    // ordenamiento descendente para seleccionar los 5 factores mas decisivos
    terminosImpacto.sort((a, b) => Math.abs(b.impacto) - Math.abs(a.impacto));
    return terminosImpacto.slice(0, 6);
  }
}
