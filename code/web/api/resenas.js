// funcion serverless para consultar resenas de booking.com mediante stayapi oficial
// implementado con paginacion rotativa y ordenamiento estricto por severidad

const STAYAPI_URL_REVIEWS = 'https://api.stayapi.com/v1/booking/hotel/reviews';
const STAYAPI_URL_SEARCH = 'https://api.stayapi.com/v1/meta/search';

const HOTELES_CONFIG = {
  'mi-amor-dallas': {
    nombre: 'Mi Amor Inn & Suites by Hotel O Dallas Tx Hwy 352',
    ciudad: 'Dallas, Texas, USA',
    hotelIdOficial: '10766249',
    fallbackId: '1302021'
  },
  'econo-lodge-jacksonville': {
    nombre: 'Econo Lodge Jacksonville South',
    ciudad: 'Jacksonville, Florida, USA',
    hotelIdOficial: '53401',
    fallbackId: '1302021'
  },
  'marriott-lima': {
    nombre: 'JW Marriott Hotel Lima (Miraflores)',
    ciudad: 'Lima, Perú',
    hotelIdOficial: '1302021',
    fallbackId: '1302021'
  }
};

const RESENAS_RESPALDO = {
  'mi-amor-dallas': {
    nombreHotel: 'Mi Amor Inn & Suites by Hotel O Dallas Tx Hwy 352',
    ciudad: 'Dallas, Texas, USA',
    resenas: [
      {
        id: 'dallas-1',
        autor: 'Marcus W.',
        fecha: '2026-10-18',
        calificacion: 3.0,
        titulo: 'Terrible cleanliness and strong smell',
        texto: 'The room had a strong smell of smoke and moisture. The bed sheets were stained with hair and the bathroom floor was dirty. The front desk staff was careless when we asked for a refund.'
      },
      {
        id: 'dallas-2',
        autor: 'Jessica T.',
        fecha: '2026-09-24',
        calificacion: 2.5,
        titulo: 'Broken air conditioner and noisy street',
        texto: 'The AC unit was rattling so loudly we could not sleep all night. No hot water in the shower in the morning. When we called reception nobody answered the phone.'
      },
      {
        id: 'dallas-3',
        autor: 'Brandon K.',
        fecha: '2026-09-02',
        calificacion: 4.0,
        titulo: 'Disappointing room condition',
        texto: 'The microwave and mini fridge did not work. Towels were old and looked grey. Definitely not worth the price paid.'
      },
      {
        id: 'dallas-4',
        autor: 'Sarah L.',
        fecha: '2026-08-15',
        calificacion: 5.5,
        titulo: 'Only good for a quick stopover',
        texto: 'Location was convenient right next to highway 352 and parking was free. Room was mediocre and breakfast was just prepackaged dry donuts and bitter coffee.'
      },
      {
        id: 'dallas-5',
        autor: 'Kevin M.',
        fecha: '2026-08-01',
        calificacion: 7.5,
        titulo: 'Decent stay for the low price',
        texto: 'Staff at check-in was polite. Bed was comfortable enough for one night and hot tub was working. Fast wifi.'
      }
    ]
  },
  'econo-lodge-jacksonville': {
    nombreHotel: 'Econo Lodge Jacksonville South',
    ciudad: 'Jacksonville, Florida, USA',
    resenas: [
      {
        id: 'jax-1',
        autor: 'Travis B.',
        fecha: '2026-10-22',
        calificacion: 3.5,
        titulo: 'Unclean bathroom and noisy neighbors',
        texto: 'Bathroom tiles were mouldy and shower drain was partially clogged with hair. Neighbors were loud past 2 AM and night staff did nothing to quiet them down.'
      },
      {
        id: 'jax-2',
        autor: 'Amber C.',
        fecha: '2026-10-05',
        calificacion: 2.0,
        titulo: 'Rude reception and terrible smell',
        texto: 'Receptionist was extremely rude upon arrival. The carpet in the room was moist and smelled of mildew. Breakfast buffet was practically empty by 8:30 AM.'
      },
      {
        id: 'jax-3',
        autor: 'David H.',
        fecha: '2026-09-17',
        calificacion: 4.0,
        titulo: 'Dirty bedspread and stained chairs',
        texto: 'The room clearly had not been vacuumed. We found dead bugs near the window sill. Housekeeping never showed up to change towels.'
      },
      {
        id: 'jax-4',
        autor: 'Rachel P.',
        fecha: '2026-08-29',
        calificacion: 8.0,
        titulo: 'Convenient location near I-95',
        texto: 'Good location right off Interstate 95 with plenty of nearby restaurants. The outdoor pool was clean and coffee in the lobby was hot.'
      }
    ]
  },
  'marriott-lima': {
    nombreHotel: 'JW Marriott Hotel Lima',
    ciudad: 'Lima, Perú',
    resenas: [
      {
        id: 'lim-1',
        autor: 'Elena R.',
        fecha: '2026-09-28',
        calificacion: 4.0,
        titulo: 'Disappointing cleanliness and noisy air conditioning',
        texto: 'The bathroom was not properly cleaned and had hair in the tub. The air conditioning unit was extremely noisy during the night making it difficult to sleep. Front desk took 40 minutes to send fresh towels.'
      },
      {
        id: 'lim-2',
        autor: 'Sofia V.',
        fecha: '2026-08-20',
        calificacion: 6.0,
        titulo: 'Slow breakfast service',
        texto: 'The breakfast food was cold and we waited 25 minutes for coffee. The dining room staff seemed overwhelmed and understaffed. The bedroom itself was comfortable and modern.'
      },
      {
        id: 'lim-3',
        autor: 'Carlos M.',
        fecha: '2026-10-15',
        calificacion: 9.0,
        titulo: 'Exceptional stay with scenic ocean views',
        texto: 'The view of the ocean was breathtaking and the room was spacious and clean. Breakfast buffet had great variety and delicious local fruits. The staff at the front desk was polite and helpful.'
      }
    ]
  }
};

function parsearItemStayApi(item, indice) {
  const revObj = item.review || {};
  const fragmentosTexto = [];

  // extraer tanto el texto positivo como el negativo
  const partePositiva = revObj.positive && typeof revObj.positive === 'string' ? revObj.positive.trim() : '';
  const parteNegativa = revObj.negative && typeof revObj.negative === 'string' ? revObj.negative.trim() : '';

  if (partePositiva) fragmentosTexto.push(partePositiva);
  if (parteNegativa) fragmentosTexto.push(parteNegativa);

  let textoCompleto = fragmentosTexto.join('. ');
  if (!textoCompleto) {
    textoCompleto = item.text || item.content || item.comments || '';
  }

  const autor = item.guest?.name || (item.guest?.anonymous ? 'Huésped Anónimo' : 'Viajero Booking.com');
  const fecha = item.reviewed_date ? item.reviewed_date.split(' ')[0] : new Date().toISOString().split('T')[0];
  const calificacion = item.score !== undefined ? Number(item.score) : 8.0;
  const titulo = revObj.title || '';

  return {
    id: item.id || `live-${indice}`,
    autor: autor,
    fecha: fecha,
    calificacion: calificacion,
    titulo: titulo,
    texto: textoCompleto,
    tieneQuejaExplicita: Boolean(parteNegativa && parteNegativa.length > 5),
    esNotaBaja: calificacion <= 6.5
  };
}

export default async function handler(peticion, respuesta) {
  // deshabilitar cache del navegador y cdn para que cada clic traiga datos frescos
  respuesta.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
  respuesta.setHeader('Pragma', 'no-cache');
  respuesta.setHeader('Expires', '0');

  respuesta.setHeader('Access-Control-Allow-Credentials', 'true');
  respuesta.setHeader('Access-Control-Allow-Origin', '*');
  respuesta.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  respuesta.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization, X-API-Key, x-api-key');

  if (peticion.method === 'OPTIONS') {
    return respuesta.status(200).end();
  }

  const { hotel = 'mi-amor-dallas', hotelId, pagina } = peticion.query;

  let claveApi = (process.env.STAYAPI_KEY || '').trim();
  if (claveApi.startsWith('"') && claveApi.endsWith('"')) {
    claveApi = claveApi.slice(1, -1).trim();
  } else if (claveApi.startsWith("'") && claveApi.endsWith("'")) {
    claveApi = claveApi.slice(1, -1).trim();
  }

  const config = HOTELES_CONFIG[hotel] || HOTELES_CONFIG['mi-amor-dallas'];
  let numericHotelId = String(hotelId || config.hotelIdOficial).trim();

  // pagina dinamica rotativa: si no viene especificada, alterna entre 1, 2 y 3 para variedad
  const numPagina = pagina ? Number(pagina) : Math.floor(Math.random() * 3) + 1;

  let diagnostico = null;

  if (claveApi) {
    if (!hotelId) {
      try {
        const urlMeta = `${STAYAPI_URL_SEARCH}?hotel_name=${encodeURIComponent(config.nombre)}&location=${encodeURIComponent(config.ciudad)}`;
        const respMeta = await fetch(urlMeta, {
          method: 'GET',
          headers: {
            'x-api-key': claveApi,
            'Content-Type': 'application/json'
          }
        });

        if (respMeta.ok) {
          const jsonMeta = await respMeta.json();
          const urlBooking = jsonMeta?.data?.links?.booking_com || jsonMeta?.links?.booking_com;
          if (urlBooking) {
            const m = urlBooking.match(/hotel_id=(\d+)/) || urlBooking.match(/\/(\d+)\.html/);
            if (m && m[1]) numericHotelId = m[1];
          }
        }
      } catch (eMeta) {
        console.warn('meta search no resolvio:', eMeta.message);
      }
    }

    try {
      // consultamos 20 resenas con sort=score_asc en la pagina seleccionada
      const urlCriticas = `${STAYAPI_URL_REVIEWS}?hotel_id=${encodeURIComponent(numericHotelId)}&page=${numPagina}&per_page=20&language=en&sort=score_asc`;
      
      const respCriticas = await fetch(urlCriticas, {
        method: 'GET',
        headers: {
          'x-api-key': claveApi,
          'Content-Type': 'application/json'
        }
      });

      let listaParseada = [];

      if (respCriticas.ok) {
        const jsonCriticas = await respCriticas.json();
        const listaCruda = jsonCriticas?.data?.reviews || [];
        listaParseada = listaCruda.map((r, i) => parsearItemStayApi(r, `${numPagina}-${i}`)).filter(x => x.texto && x.texto.trim().length > 5);
      } else {
        // si falla con la pagina aleatoria (ej: hotel con pocas paginas), reintentar en pagina 1
        const urlFallbackP1 = `${STAYAPI_URL_REVIEWS}?hotel_id=${encodeURIComponent(numericHotelId)}&page=1&per_page=20&language=en&sort=score_asc`;
        const respFb = await fetch(urlFallbackP1, {
          method: 'GET',
          headers: {
            'x-api-key': claveApi,
            'Content-Type': 'application/json'
          }
        });
        if (respFb.ok) {
          const jsonFb = await respFb.json();
          listaParseada = (jsonFb?.data?.reviews || []).map((r, i) => parsearItemStayApi(r, `p1-${i}`)).filter(x => x.texto && x.texto.trim().length > 5);
        } else {
          const txtErr = await respCriticas.text().catch(() => '');
          diagnostico = `HTTP ${respCriticas.status}: ${txtErr.substring(0, 100)}`;
        }
      }

      if (listaParseada.length > 0) {
        // ordenar de menor a mayor calificacion estrictamente (score ascendente)
        listaParseada.sort((a, b) => a.calificacion - b.calificacion);

        // separar las criticas severas (notas <= 6.0 o con queja explicita) de las favorables
        const resenasCriticas = listaParseada.filter(r => r.esNotaBaja || r.tieneQuejaExplicita);
        const resenasFavorables = listaParseada.filter(r => !r.esNotaBaja && !r.tieneQuejaExplicita);

        // mezclar garantizando mayoria de criticas (4 a 5) y 2 positivas
        const seleccionFinal = [
          ...resenasCriticas.slice(0, 5),
          ...resenasFavorables.slice(0, 2)
        ];

        // si no hubo suficientes positivas, completar con el resto de criticas disponibles
        if (seleccionFinal.length < 6) {
          const idsActuales = new Set(seleccionFinal.map(x => x.id));
          listaParseada.forEach(item => {
            if (!idsActuales.has(item.id) && seleccionFinal.length < 7) {
              seleccionFinal.push(item);
            }
          });
        }

        const conteoMalas = seleccionFinal.filter(r => r.esNotaBaja || r.tieneQuejaExplicita).length;

        return respuesta.status(200).json({
          origen: 'stayapi_live',
          hotel: hotel,
          nombreHotel: config.nombre,
          ciudad: config.ciudad,
          hotel_id: numericHotelId,
          pagina_consultada: numPagina,
          total: seleccionFinal.length,
          aviso: `En vivo con StayAPI (Pág. ${numPagina}). ${seleccionFinal.length} reseñas reales analizadas: ${conteoMalas} críticas severas y ${seleccionFinal.length - conteoMalas} favorables.`,
          resenas: seleccionFinal
        });
      } else {
        diagnostico = `StayAPI devolvió 0 reseñas para hotel_id ${numericHotelId}`;
      }
    } catch (errReq) {
      diagnostico = `Error en llamada: ${errReq.message}`;
    }
  }

  // fallback de contingencia
  const datosRespaldo = RESENAS_RESPALDO[hotel] || RESENAS_RESPALDO['mi-amor-dallas'];

  return respuesta.status(200).json({
    origen: claveApi ? 'stayapi_fallback' : 'demostracion_local',
    hotel: hotel,
    nombreHotel: datosRespaldo.nombreHotel,
    ciudad: datosRespaldo.ciudad,
    total: datosRespaldo.resenas.length,
    aviso: claveApi
      ? `Aviso StayAPI (${diagnostico || 'sin registros'}); se activó el catálogo con quejas de ${datosRespaldo.nombreHotel}.`
      : 'Modo demostración. Define STAYAPI_KEY en Vercel para invocar StayAPI en vivo.',
    resenas: datosRespaldo.resenas
  });
}
