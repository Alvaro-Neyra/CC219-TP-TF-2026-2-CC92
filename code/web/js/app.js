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
      this.configurarPestanasModo();
      this.configurarMonitoreoHotel();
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

    // 4. extraccion de explicabilidad paramétrica
    const factoresExplicativos = this.explicabilidad.obtenerTerminosDeterminantes(
      vectorDisperso,
      resultadoInferencia.polaridad.claseGanadora
    );

    // 5. actualizacion de tarjetas en la interfaz de usuario
    this.actualizarTarjetaPolaridad(resultadoInferencia.polaridad);
    this.actualizarTarjetaCriticidad(resultadoInferencia.criticidad);
    this.actualizarAspectosOperativos(aspectosDetectados);
    this.actualizarFactoresExplicabilidad(factoresExplicativos);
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

  // configura la alternancia de pestañas entre analizador individual y monitoreo hotel
  configurarPestanasModo() {
    const pestanaIndividual = document.getElementById('pestanaIndividual');
    const pestanaHotel = document.getElementById('pestanaHotelEnVivo');
    const vistaIndividual = document.getElementById('vistaIndividual');
    const vistaHotel = document.getElementById('vistaHotelEnVivo');

    if (!pestanaIndividual || !pestanaHotel || !vistaIndividual || !vistaHotel) return;

    pestanaIndividual.addEventListener('click', () => {
      pestanaIndividual.classList.add('activa');
      pestanaHotel.classList.remove('activa');
      vistaIndividual.style.display = 'block';
      vistaHotel.style.display = 'none';
    });

    pestanaHotel.addEventListener('click', () => {
      pestanaHotel.classList.add('activa');
      pestanaIndividual.classList.remove('activa');
      vistaIndividual.style.display = 'none';
      vistaHotel.style.display = 'block';

      // si la lista esta vacia, disparar primera consulta automatica
      const lista = document.getElementById('contenedorListaResenasHotel');
      if (lista && lista.children.length === 0) {
        this.consultarResenasHotel();
      }
    });
  }

  // configura el selector de hotel y boton de consulta stayapi
  configurarMonitoreoHotel() {
    const botonConsultar = document.getElementById('botonConsultarHotel');
    if (botonConsultar) {
      botonConsultar.addEventListener('click', () => {
        this.consultarResenasHotel();
      });
    }
  }

  // consulta endpoint serverless stayapi y clasifica lote con el modelo
  async consultarResenasHotel() {
    const selectorHotel = document.getElementById('selectorHotel');
    const estadoCarga = document.getElementById('estadoCargaHotel');
    const resumenHotel = document.getElementById('resumenHotel');
    const hotelSeleccionado = selectorHotel ? selectorHotel.value : 'marriott-lima';

    try {
      if (estadoCarga) estadoCarga.style.display = 'block';
      if (resumenHotel) resumenHotel.style.display = 'none';

      // agregar timestamp anti-cache y rotar pagina si el usuario vuelve a presionar
      const timestamp = Date.now();
      const respuesta = await fetch(`/api/resenas?hotel=${encodeURIComponent(hotelSeleccionado)}&_t=${timestamp}`);
      if (!respuesta.ok) {
        throw new Error(`error en endpoint serverless (${respuesta.status})`);
      }

      const datos = await respuesta.json();
      this.procesarLoteResenasHotel(datos);
    } catch (error) {
      console.warn('error al consultar api, recurriendo a modo offline:', error);
      // fallback con resenas representativas de respaldo locales
      this.procesarLoteResenasHotel({
        hotel: hotelSeleccionado,
        nombreHotel: selectorHotel ? selectorHotel.options[selectorHotel.selectedIndex].text : 'Hotel Booking.com',
        origen: 'contingencia_local',
        aviso: 'Servicio en contingencia local. Configure STAYAPI_KEY en Vercel para sincronización en tiempo real.',
        resenas: [
          {
            id: 'contingencia-1',
            autor: 'Viajero Booking',
            fecha: '2026-11-20',
            calificacion: 9.0,
            titulo: 'Very good stay',
            texto: 'The room was very clean and comfortable. Breakfast was great and location in Miraflores is walking distance to the beach.'
          },
          {
            id: 'contingencia-2',
            autor: 'Huésped Internacional',
            fecha: '2026-11-18',
            calificacion: 4.0,
            titulo: 'Terrible noise and dirty bathroom',
            texto: 'The air conditioning was loud and bathroom floor was dirty. Front desk staff was unhelpful when we asked for help.'
          }
        ]
      });
    } finally {
      if (estadoCarga) estadoCarga.style.display = 'none';
      if (resumenHotel) resumenHotel.style.display = 'block';
      this.inicializarLucideIconos();
    }
  }

  // clasifica cada resena recibida y actualiza los kpis agregados
  procesarLoteResenasHotel(datosHotel) {
    const contenedorLista = document.getElementById('contenedorListaResenasHotel');
    const kpiTotal = document.getElementById('kpiTotalHotel');
    const kpiAprobacion = document.getElementById('kpiAprobacionHotel');
    const kpiCriticos = document.getElementById('kpiCriticosHotel');
    const kpiAreaCritica = document.getElementById('kpiAreaCriticaHotel');
    const avisoOrigen = document.getElementById('avisoOrigenDatos');

    if (!contenedorLista) return;
    contenedorLista.innerHTML = '';

    if (avisoOrigen) {
      avisoOrigen.textContent = datosHotel.aviso || `Fuente: ${datosHotel.origen === 'stayapi_live' ? 'StayAPI (En Vivo Booking.com)' : 'Catálogo representativo validado'}. Hotel: ${datosHotel.nombreHotel || datosHotel.hotel}`;
    }

    const resenas = datosHotel.resenas || [];
    let contadorPositivos = 0;
    let contadorCriticos = 0;
    const conteoAspectosQuejas = { habitacion: 0, limpieza: 0, desayuno: 0, personal: 0, ubicacion: 0 };

    resenas.forEach(resena => {
      // evaluar resena con el pipeline nlp
      const textoLimpio = this.preprocesador.limpiarTexto(resena.texto);
      const ngramas = this.preprocesador.obtenerNgramas(textoLimpio);
      const vectorDisperso = this.clasificador.vectorizarTexto(ngramas.todos);
      const aspectosDetectados = this.preprocesador.detectarAspectos(
        textoLimpio,
        this.datosModelo.patrones_aspectos
      );

      const resultadoInferencia = this.clasificador.clasificar(vectorDisperso, aspectosDetectados);
      const polaridadClase = resultadoInferencia.polaridad.claseGanadora;
      const polaridadConf = resultadoInferencia.polaridad.confianzaPorcentaje;
      const criticidadNivel = resultadoInferencia.criticidad.claseGanadora === 'Alta'
        ? 'Alta Prioridad'
        : (resultadoInferencia.criticidad.claseGanadora === 'Media' ? 'Media Prioridad' : 'Baja Prioridad');
      const accionTexto = PROTOCOLOS_TRIAJE[resultadoInferencia.criticidad.claseGanadora]?.accion || 'Monitoreo preventivo ordinario.';

      if (polaridadClase === 'Positiva') {
        contadorPositivos++;
      }
      if (resultadoInferencia.criticidad.claseGanadora === 'Alta') {
        contadorCriticos++;
      }

      // si es negativa o neutra, contabilizar quejas por departamento
      if (polaridadClase !== 'Positiva') {
        Object.keys(aspectosDetectados).forEach(claveAspecto => {
          if (aspectosDetectados[claveAspecto]) {
            conteoAspectosQuejas[claveAspecto]++;
          }
        });
      }

      // crear tarjeta html de la resena evaluada
      const tarjeta = document.createElement('div');
      tarjeta.className = 'tarjeta-resena-item';

      const esPositiva = polaridadClase === 'Positiva';
      const colorPolaridad = esPositiva ? 'var(--color-exito)' : 'var(--color-upc-rojo)';
      const colorCriticidad = resultadoInferencia.criticidad.claseGanadora === 'Alta'
        ? 'var(--color-upc-rojo)'
        : (resultadoInferencia.criticidad.claseGanadora === 'Media' ? '#f59e0b' : 'var(--color-exito)');

      const chipsAspectosHtml = Object.keys(aspectosDetectados)
        .filter(clave => aspectosDetectados[clave])
        .map(clave => {
          const infoAspecto = DESCRIPCIONES_ASPECTOS[clave] || { etiqueta: clave };
          return `<span class="badge-aspecto activo" style="font-size: 0.75rem; padding: 3px 8px;">${infoAspecto.etiqueta || clave}</span>`;
        }).join('');

      tarjeta.innerHTML = `
        <div class="encabezado-resena-item">
          <div>
            <span class="autor-resena-item">${resena.autor}</span>
            <span class="meta-resena-item"> &bull; ${resena.fecha} &bull; Puntuación Booking: <strong>${resena.calificacion}/10</strong></span>
          </div>
          <div style="display: flex; gap: 8px;">
            <span class="badge-triaje" style="background-color: ${colorPolaridad}15; color: ${colorPolaridad}; font-size: 0.75rem; padding: 3px 10px;">
              ${polaridadClase} (${polaridadConf}%)
            </span>
            <span class="badge-triaje" style="background-color: ${colorCriticidad}15; color: ${colorCriticidad}; font-size: 0.75rem; padding: 3px 10px;">
              ${criticidadNivel}
            </span>
          </div>
        </div>
        ${resena.titulo ? `<div style="font-weight: 600; margin-bottom: 6px; font-size: 0.95rem;">"${resena.titulo}"</div>` : ''}
        <div class="texto-resena-item">${resena.texto}</div>
        <div class="pie-resena-item">
          <div style="display: flex; gap: 6px; flex-wrap: wrap;">
            ${chipsAspectosHtml || '<span style="font-size: 0.8rem; color: #94a3b8;">Sin departamento operativo asignado</span>'}
          </div>
          <div style="font-size: 0.8rem; color: var(--color-texto-secundario); font-style: italic;">
            Protocolo: ${accionTexto}
          </div>
        </div>
      `;

      contenedorLista.appendChild(tarjeta);
    });

    // actualizar kpis agregados del hotel
    if (kpiTotal) kpiTotal.textContent = resenas.length;
    const porcentajeAprobacion = resenas.length > 0 ? Math.round((contadorPositivos / resenas.length) * 100) : 0;
    if (kpiAprobacion) kpiAprobacion.textContent = `${porcentajeAprobacion}%`;
    if (kpiCriticos) kpiCriticos.textContent = contadorCriticos;

    // determinar el area mas afectada
    let maxQuejas = -1;
    let departamentoCritico = 'Ninguno';
    Object.keys(conteoAspectosQuejas).forEach(dep => {
      if (conteoAspectosQuejas[dep] > maxQuejas && conteoAspectosQuejas[dep] > 0) {
        maxQuejas = conteoAspectosQuejas[dep];
        departamentoCritico = DESCRIPCIONES_ASPECTOS[dep]?.etiqueta || dep;
      }
    });
    if (kpiAreaCritica) kpiAreaCritica.textContent = departamentoCritico;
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
