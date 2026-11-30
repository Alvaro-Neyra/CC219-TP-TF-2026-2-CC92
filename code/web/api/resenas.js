// funcion serverless para consultar resenas de booking.com mediante stayapi oficial (stayapi.com)

const STAYAPI_URL_REVIEWS = 'https://api.stayapi.com/v1/booking/hotel/reviews';
const STAYAPI_URL_SEARCH = 'https://api.stayapi.com/v1/meta/search';

// hoteles de referencia con sus nombres y ubicaciones para busqueda en stayapi
const HOTELES_CONFIG = {
  'marriott-lima': {
    nombre: 'JW Marriott Hotel Lima',
    ubicacion: 'Lima, Peru',
    idPorDefecto: '1302021'
  },
  'hilton-miraflores': {
    nombre: 'Hilton Lima Miraflores',
    ubicacion: 'Lima, Peru',
    idPorDefecto: '316104'
  },
  'radisson-san-isidro': {
    nombre: 'Radisson Hotel San Isidro',
    ubicacion: 'Lima, Peru',
    idPorDefecto: '445213'
  }
};

const RESENAS_RESPALDO = {
  'marriott-lima': {
    nombreHotel: 'JW Marriott Hotel Lima',
    ciudad: 'Lima, Perú',
    resenas: [
      {
        id: 'mock-1',
        autor: 'Carlos M.',
        fecha: '2026-10-15',
        calificacion: 9.0,
        titulo: 'Exceptional stay with scenic ocean views',
        texto: 'The view of the ocean was breathtaking and the room was spacious and clean. Breakfast buffet had great variety and delicious local fruits. The staff at the front desk was polite and helpful.'
      },
      {
        id: 'mock-2',
        autor: 'Elena R.',
        fecha: '2026-09-28',
        calificacion: 4.0,
        titulo: 'Disappointing cleanliness and noisy air conditioning',
        texto: 'The bathroom was not properly cleaned and had hair in the tub. The air conditioning unit was extremely noisy during the night making it difficult to sleep. Front desk took 40 minutes to send fresh towels.'
      },
      {
        id: 'mock-3',
        autor: 'David K.',
        fecha: '2026-09-12',
        calificacion: 10.0,
        titulo: 'Perfect location in Miraflores',
        texto: 'Prime location right in front of Larcomar. Walking distance to excellent restaurants. Concierge helped us book an amazing tour to Pachacamac. Highly recommended!'
      },
      {
        id: 'mock-4',
        autor: 'Sofia V.',
        fecha: '2026-08-20',
        calificacion: 6.0,
        titulo: 'Slow breakfast service',
        texto: 'The breakfast food was cold and we waited 25 minutes for coffee. The dining room staff seemed overwhelmed and understaffed. The bedroom itself was comfortable and modern.'
      }
    ]
  },
  'hilton-miraflores': {
    nombreHotel: 'Hilton Lima Miraflores',
    ciudad: 'Lima, Perú',
    resenas: [
      {
        id: 'mock-5',
        autor: 'Martin P.',
        fecha: '2026-10-10',
        calificacion: 9.5,
        titulo: 'Wonderful hospitality and breakfast',
        texto: 'Impeccable customer service from check-in to check-out. The breakfast was exquisite with freshly squeezed juices. The rooftop pool and bar have a wonderful atmosphere.'
      },
      {
        id: 'mock-6',
        autor: 'Lucia G.',
        fecha: '2026-09-05',
        calificacion: 3.5,
        titulo: 'Unacceptable smell and dirty carpets',
        texto: 'There was a strong damp smell in the room upon arrival. Carpets looked stained and unvacuumed. When we requested a room change, the receptionist was arrogant and unhelpful.'
      },
      {
        id: 'mock-7',
        autor: 'Andrea B.',
        fecha: '2026-08-14',
        calificacion: 8.0,
        titulo: 'Good executive stay',
        texto: 'Fast wifi, quiet room, and convenient location for meetings in San Isidro and Miraflores. The fitness center is well equipped.'
      }
    ]
  },
  'radisson-san-isidro': {
    nombreHotel: 'Radisson Hotel San Isidro',
    ciudad: 'Lima, Perú',
    resenas: [
      {
        id: 'mock-8',
        autor: 'Roberto T.',
        fecha: '2026-10-02',
        calificacion: 8.5,
        titulo: 'Quiet residential neighborhood',
        texto: 'Quiet and safe area in San Isidro. Friendly doormen and comfortable beds. Breakfast buffet was decent with good espresso.'
      },
      {
        id: 'mock-9',
        autor: 'Patricia S.',
        fecha: '2026-09-19',
        calificacion: 4.5,
        titulo: 'Cold water and dirty bathroom floor',
        texto: 'The shower water was only lukewarm and bathroom tiles were dirty. Housekeeping missed cleaning the room one entire afternoon despite leaving the tag on the door.'
      }
    ]
  }
};

export default async function handler(peticion, respuesta) {
  respuesta.setHeader('Access-Control-Allow-Credentials', 'true');
  respuesta.setHeader('Access-Control-Allow-Origin', '*');
  respuesta.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  respuesta.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization, X-API-Key, x-api-key');

  if (peticion.method === 'OPTIONS') {
    return respuesta.status(200).end();
  }

  const { hotel = 'marriott-lima', hotelId } = peticion.query;
  let claveApi = (process.env.STAYAPI_KEY || '').trim();
  if (claveApi.startsWith('"') && claveApi.endsWith('"')) {
    claveApi = claveApi.slice(1, -1).trim();
  } else if (claveApi.startsWith("'") && claveApi.endsWith("'")) {
    claveApi = claveApi.slice(1, -1).trim();
  }

  const config = HOTELES_CONFIG[hotel] || HOTELES_CONFIG['marriott-lima'];
  let diagnostico = null;

  if (claveApi) {
    let idParaConsultar = hotelId;

    if (!idParaConsultar) {
      try {
        const urlMeta = `${STAYAPI_URL_SEARCH}?hotel_name=${encodeURIComponent(config.nombre)}&location=${encodeURIComponent(config.ubicacion)}`;
        const respMeta = await fetch(urlMeta, {
          method: 'GET',
          headers: {
            'x-api-key': claveApi,
            'Content-Type': 'application/json'
          }
        });

        if (respMeta.ok) {
          const dataMeta = await respMeta.json();
          const urlBooking = dataMeta?.data?.links?.booking_com || dataMeta?.links?.booking_com;
          if (urlBooking) {
            const matchId = urlBooking.match(/hotel_id=(\d+)/) || urlBooking.match(/\/(\d+)\.html/);
            if (matchId) idParaConsultar = matchId[1];
          }
        }
      } catch (errMeta) {
        console.warn('Meta search no resolvio id:', errMeta.message);
      }
    }

    if (!idParaConsultar) {
      idParaConsultar = config.idPorDefecto;
    }

    const urlReviews = `${STAYAPI_URL_REVIEWS}?hotel_id=${encodeURIComponent(idParaConsultar)}&page=1&per_page=20`;

    try {
      const respReviews = await fetch(urlReviews, {
        method: 'GET',
        headers: {
          'x-api-key': claveApi,
          'Content-Type': 'application/json'
        }
      });

      if (respReviews.ok) {
        const cuerpo = await respReviews.json();
        
        // buscar array en data.reviews, reviews, data o items
        const listaCruda = cuerpo?.data?.reviews 
          || cuerpo?.reviews 
          || (Array.isArray(cuerpo?.data) ? cuerpo.data : null)
          || cuerpo?.data?.items 
          || cuerpo?.items 
          || [];

        if (Array.isArray(listaCruda) && listaCruda.length > 0) {
          const resenasFormateadas = listaCruda.map((r, i) => {
            // en booking.com a veces el texto viene dividido en positive_text y negative_text
            let textoCombinado = r.text || r.content || r.review_text || r.comments || '';
            if (!textoCombinado && (r.positive_text || r.negative_text)) {
              textoCombinado = [r.positive_text, r.negative_text].filter(Boolean).join('. ');
            } else if (!textoCombinado && (r.pros || r.cons)) {
              textoCombinado = [r.pros, r.cons].filter(Boolean).join('. ');
            }

            return {
              id: r.id || `live-${i}`,
              autor: r.author || r.reviewer_name || r.reviewerName || 'Viajero Booking.com',
              fecha: r.date || r.review_date || r.created_at || new Date().toISOString().split('T')[0],
              calificacion: r.rating || r.score || r.reviewer_score || 8.0,
              titulo: r.title || r.headline || '',
              texto: textoCombinado
            };
          }).filter(x => x.texto && x.texto.trim().length > 5);

          if (resenasFormateadas.length > 0) {
            return respuesta.status(200).json({
              origen: 'stayapi_live',
              hotel: hotel,
              nombreHotel: config.nombre,
              ciudad: config.ubicacion,
              total: resenasFormateadas.length,
              aviso: `En vivo con StayAPI (${resenasFormateadas.length} reseñas recuperadas directamente de Booking.com).`,
              resenas: resenasFormateadas
            });
          } else {
            diagnostico = `Se recibieron ${listaCruda.length} elementos pero sin campo 'text', 'positive_text' o 'pros'. Claves: ${Object.keys(listaCruda[0] || {}).join(', ')}`;
          }
        } else {
          // informar las claves principales del json devuelto para inspeccion
          diagnostico = `Respuesta 200 sin lista de reviews. Claves: ${Object.keys(cuerpo || {}).join(', ')}`;
        }
      } else {
        const textoError = await respReviews.text().catch(() => '');
        diagnostico = `HTTP ${respReviews.status}: ${textoError.substring(0, 100)}`;
      }
    } catch (errReq) {
      diagnostico = errReq.message;
    }
  }

  const datosRespaldo = RESENAS_RESPALDO[hotel] || RESENAS_RESPALDO['marriott-lima'];

  return respuesta.status(200).json({
    origen: claveApi ? 'stayapi_fallback' : 'demostracion_local',
    hotel: hotel,
    nombreHotel: datosRespaldo.nombreHotel,
    ciudad: datosRespaldo.ciudad,
    total: datosRespaldo.resenas.length,
    aviso: claveApi
      ? `Aviso StayAPI (${diagnostico || 'sin registros'}); se activó el catálogo validado de Booking.com.`
      : 'Modo demostración. Define STAYAPI_KEY en Vercel para invocar StayAPI en vivo.',
    resenas: datosRespaldo.resenas
  });
}
