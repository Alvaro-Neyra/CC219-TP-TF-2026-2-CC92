// orquestador principal de eventos, inferencia interactiva y animaciones

import {
  RUTA_DATOS_MODELO,
  COLORES_ESTADO,
  DESCRIPCIONES_ASPECTOS,
  PROTOCOLOS_TRIAJE,
  RESENAS_EJEMPLO
} from './constantes.js';

import { PreprocesadorTexto } from './preprocesador.js';
import { ClasificadorTexto } from './clasificador.js';
import { ExplicabilidadModelo } from './explicabilidad.js';
import { AdministradorGraficos } from './graficos.js';

class AplicacionAnalisis {
  constructor() {
    this.preprocesador = new PreprocesadorTexto();
    this.clasificador = null;
    this.explicabilidad = null;
    this.administradorGraficos = new AdministradorGraficos();
    this.datosModelo = null;
  }

  // inicializa la carga de datos del modelo, graficos y enlaces de eventos
  async inicializar() {
    try {
      this.mostrarEstadoCarga(true);
      const respuesta = await fetch(RUTA_DATOS_MODELO);
      if (!respuesta.ok) {
        throw new Error(`error http ${respuesta.status} al cargar modelo`);
      }

      this.datosModelo = await respuesta.json();
      this.clasificador = new ClasificadorTexto(this.datosModelo);
      this.explicabilidad = new ExplicabilidadModelo(this.datosModelo);

      this.configurarBotonesEjemplo();
      this.configurarFormularioAnalisis();
      this.inicializarGraficos();
      this.inicializarLucideIconos();
      this.mostrarEstadoCarga(false);

      // ejecuta un analisis inicial con el primer caso de ejemplo para poblar la vista
      const textoPorDefecto = RESENAS_EJEMPLO[0].texto;
      const inputTexto = document.getElementById('textoResena');
      if (inputTexto) {
        inputTexto.value = textoPorDefecto;
        this.ejecutarAnalisis(textoPorDefecto);
      }
    } catch (error) {
      console.error('falla en inicializacion de aplicacion:', error);
      this.mostrarNotificacionError('No fue posible cargar el modelo analítico.');
    }
  }

  // alterna el indicador visual de carga inicial
  mostrarEstadoCarga(enProgreso) {
    const cargador = document.getElementById('indicadorCarga');
    if (cargador) {
      cargador.style.display = enProgreso ? 'flex' : 'none';
    }
  }

  // asocia los eventos click en los botones de resenas de prueba predefinidas
  configurarBotonesEjemplo() {
    const contenedorEjemplos = document.getElementById('contenedorEjemplos');
    if (!contenedorEjemplos) return;

    contenedorEjemplos.innerHTML = '';
    RESENAS_EJEMPLO.forEach(ejemplo => {
      const boton = document.createElement('button');
      boton.type = 'button';
      boton.className = 'boton-ejemplo';
      boton.textContent = ejemplo.titulo;
      boton.addEventListener('click', () => {
        const inputTexto = document.getElementById('textoResena');
        if (inputTexto) {
          inputTexto.value = ejemplo.texto;
          this.ejecutarAnalisis(ejemplo.texto);
        }
      });
      contenedorEjemplos.appendChild(boton);
    });
  }

  // vincula el boton principal y el envio de texto para analisis
  configurarFormularioAnalisis() {
    const botonAnalizar = document.getElementById('botonAnalizar');
    const inputTexto = document.getElementById('textoResena');

    if (botonAnalizar && inputTexto) {
      botonAnalizar.addEventListener('click', () => {
        const contenido = inputTexto.value.trim();
        if (contenido.length === 0) {
          this.mostrarNotificacionError('Por favor ingrese o seleccione una reseña en inglés.');
          return;
        }
        this.ejecutarAnalisis(contenido);
      });
    }
  }

  // procesa la resena y actualiza el panel de diagnostico en tiempo real
  ejecutarAnalisis(textoResena) {
    if (!this.clasificador || !this.explicabilidad) return;

    // 1. preprocesamiento y extraccion de ngramas
    const textoLimpio = this.preprocesador.limpiarTexto(textoResena);
    const ngramas = this.preprocesador.obtenerNgramas(textoLimpio);
    const vectorDisperso = this.clasificador.vectorizarTexto(ngramas.todos);

    // 2. deteccion multietiqueta de aspectos operativos
    const aspectosDetectados = this.preprocesador.detectarAspectos(
      textoLimpio,
      this.datosModelo.patrones_aspectos
    );

    // 3. inferencia de polaridad y nivel de criticidad calibrada
    const resultadoInferencia = this.clasificador.clasificar(vectorDisperso, aspectosDetectados);

    // 4. extraccion de explicabilidad paramétrica y analisis semantico word2vec
    const factoresExplicativos = this.explicabilidad.obtenerTerminosDeterminantes(
      vectorDisperso,
      resultadoInferencia.polaridad.claseGanadora
    );
    const analisisSemantico = this.clasificador.analizarSemanticamente(ngramas.unigramas);

    // 5. actualizacion de tarjetas en la interfaz de usuario
    this.actualizarTarjetaPolaridad(resultadoInferencia.polaridad);
    this.actualizarTarjetaCriticidad(resultadoInferencia.criticidad);
    this.actualizarAspectosOperativos(aspectosDetectados);
    this.actualizarFactoresExplicabilidad(factoresExplicativos);
    this.actualizarSeccionSemantica(analisisSemantico);
    this.inicializarLucideIconos();
  }

  // actualiza el indicador de polaridad emocional y su barra de confianza
  actualizarTarjetaPolaridad(datosPolaridad) {
    const valorPolaridad = document.getElementById('valorPolaridad');
    const confianzaPolaridad = document.getElementById('confianzaPolaridad');
    const barraPolaridad = document.getElementById('barraPolaridad');

    if (!valorPolaridad) return;

    valorPolaridad.textContent = datosPolaridad.claseGanadora;
    confianzaPolaridad.textContent = `${datosPolaridad.confianzaPorcentaje}% de confianza`;

    let color = COLORES_ESTADO.NEUTRAL;
    if (datosPolaridad.claseGanadora === 'Positiva') color = COLORES_ESTADO.POSITIVO;
    if (datosPolaridad.claseGanadora === 'Negativa') color = COLORES_ESTADO.NEGATIVO;

    valorPolaridad.style.color = color;
    if (barraPolaridad) {
      barraPolaridad.style.width = `${datosPolaridad.confianzaPorcentaje}%`;
      barraPolaridad.style.backgroundColor = color;
    }
  }

  // actualiza la alerta de triaje operativo segun la severidad detectada
  actualizarTarjetaCriticidad(datosCriticidad) {
    const valorCriticidad = document.getElementById('valorCriticidad');
    const accionCriticidad = document.getElementById('accionCriticidad');
    const badgeProtocolo = document.getElementById('badgeProtocolo');

    if (!valorCriticidad) return;

    const protocolo = PROTOCOLOS_TRIAJE[datosCriticidad.claseGanadora] || PROTOCOLOS_TRIAJE.Media;
    valorCriticidad.textContent = `Prioridad ${datosCriticidad.claseGanadora}`;
    accionCriticidad.textContent = protocolo.accion;

    if (badgeProtocolo) {
      badgeProtocolo.textContent = protocolo.titulo;
      badgeProtocolo.className = `badge-triaje ${protocolo.claseCss}`;
    }
  }

  // renderiza los badges de los departamentos hoteleros involucrados
  actualizarAspectosOperativos(aspectos) {
    const contenedorAspectos = document.getElementById('contenedorAspectos');
    if (!contenedorAspectos) return;

    contenedorAspectos.innerHTML = '';
    let alMenosUno = false;

    Object.entries(aspectos).forEach(([clave, presente]) => {
      const config = DESCRIPCIONES_ASPECTOS[clave];
      if (!config) return;

      const tag = document.createElement('div');
      tag.className = `aspecto-tag ${presente ? 'aspecto-activo' : 'aspecto-inactivo'}`;

      tag.innerHTML = `
        <span class="aspecto-icono"><i data-lucide="${config.icono}"></i></span>
        <div class="aspecto-info">
          <span class="aspecto-nombre">${config.etiqueta}</span>
          <span class="aspecto-depto">${config.departamento}</span>
        </div>
        <span class="aspecto-check">${presente ? 'Detectado' : 'Sin mención'}</span>
      `;

      if (presente) alMenosUno = true;
      contenedorAspectos.appendChild(tag);
    });

    if (!alMenosUno) {
      const aviso = document.createElement('p');
      aviso.className = 'texto-secundario';
      aviso.textContent = 'No se detectaron menciones operativas específicas en esta reseña.';
      contenedorAspectos.appendChild(aviso);
    }
  }

  // muestra las palabras clave determinantes del veredicto analitico
  actualizarFactoresExplicabilidad(factores) {
    const contenedorXai = document.getElementById('contenedorFactoresXai');
    if (!contenedorXai) return;

    contenedorXai.innerHTML = '';
    if (factores.length === 0) {
      contenedorXai.innerHTML = '<span class="texto-secundario">Sin términos léxicos dominantes.</span>';
      return;
    }

    factores.forEach(item => {
      const chip = document.createElement('span');
      const esPositivo = item.impacto > 0;
      chip.className = `chip-xai ${esPositivo ? 'chip-favorable' : 'chip-desfavorable'}`;
      chip.textContent = `${item.termino} (${item.impacto > 0 ? '+' : ''}${item.impacto})`;
      contenedorXai.appendChild(chip);
    });
  }

  // muestra el veredicto paralelo con word2vec y afinidad semantica coseno
  actualizarSeccionSemantica(analisis) {
    const badgeVeredicto = document.getElementById('badgeVeredictoW2v');
    const contenedorConceptos = document.getElementById('contenedorConceptosSemanticos');
    if (!badgeVeredicto || !contenedorConceptos) return;

    contenedorConceptos.innerHTML = '';

    if (!analisis || !analisis.disponible) {
      badgeVeredicto.textContent = 'Sin vectores exportados';
      badgeVeredicto.className = 'badge-w2v-estado';
      contenedorConceptos.innerHTML = '<span class="texto-secundario">Ejecuta la celda de exportación (6.3) del notebook para incluir los vectores Word2Vec en modelo_pesos.json.</span>';
      return;
    }

    if (analisis.sinCobertura || !analisis.prediccion) {
      badgeVeredicto.textContent = 'Sin cobertura léxica';
      badgeVeredicto.className = 'badge-w2v-estado';
      contenedorConceptos.innerHTML = '<span class="texto-secundario">No se encontraron palabras del vocabulario Word2Vec en esta reseña.</span>';
      return;
    }

    const { claseGanadora, confianzaPorcentaje } = analisis.prediccion;
    badgeVeredicto.textContent = `Word2Vec LR: ${claseGanadora} (${confianzaPorcentaje}%)`;
    badgeVeredicto.className = `badge-w2v-estado w2v-${claseGanadora.toLowerCase()}`;

    analisis.conceptos.forEach(concepto => {
      const chip = document.createElement('span');
      const porcentajeSimilitud = Math.round(concepto.similitud * 100);
      chip.className = 'chip-semantico';
      chip.textContent = `${concepto.etiqueta} (${porcentajeSimilitud}%)`;
      contenedorConceptos.appendChild(chip);
    });
  }

  // inicializa las tres graficas comparativas y estadisticas de la landing
  inicializarGraficos() {
    if (!this.datosModelo) return;

    const canvasModelos = document.getElementById('graficoModelos');
    const canvasRatings = document.getElementById('graficoRatings');
    const canvasAspectos = document.getElementById('graficoAspectos');

    try {
      if (canvasModelos && this.datosModelo.metricas_comparativas) {
        this.administradorGraficos.renderizarComparativaModelos(
          canvasModelos,
          this.datosModelo.metricas_comparativas
        );
      }
    } catch (error) {
      console.warn('advertencia al renderizar grafico de modelos:', error);
    }

    try {
      if (canvasRatings && this.datosModelo.estadisticas_dataset) {
        this.administradorGraficos.renderizarHistogramaRatings(
          canvasRatings,
          this.datosModelo.estadisticas_dataset.histograma_calificaciones
        );
      }
    } catch (error) {
      console.warn('advertencia al renderizar grafico de ratings:', error);
    }

    try {
      if (canvasAspectos && this.datosModelo.estadisticas_dataset) {
        this.administradorGraficos.renderizarDistribucionAspectos(
          canvasAspectos,
          this.datosModelo.estadisticas_dataset.distribucion_aspectos
        );
      }
    } catch (error) {
      console.warn('advertencia al renderizar grafico de aspectos:', error);
    }
  }

  // refresca los iconos vectoriales de lucide en el dom
  inicializarLucideIconos() {
    if (typeof lucide !== 'undefined' && lucide.createIcons) {
      lucide.createIcons();
    }
  }

  // presenta alertas flotantes de error al usuario
  mostrarNotificacionError(mensaje) {
    alert(mensaje);
  }
}

// ejecucion cuando el documento html completa la carga
document.addEventListener('DOMContentLoaded', () => {
  const app = new AplicacionAnalisis();
  app.inicializar();
});
