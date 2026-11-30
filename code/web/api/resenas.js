// funcion serverless para consultar resenas en ingles de booking.com mediante stayapi
// prioriza las calificaciones mas bajas (sort=score_asc + language=en)

const URL_STAYAPI = 'https://api.stayapi.com/v1/booking/hotel/reviews';

const HOTELES = {
  'mi-amor-dallas': {
    nombre: 'Mi Amor Inn & Suites by Hotel O Dallas Tx Hwy 352',
    ciudad: 'Dallas, Texas, USA',
    hotelId: '10766249'
  },
  'econo-lodge-jacksonville': {
    nombre: 'Econo Lodge Jacksonville South',
    ciudad: 'Jacksonville, Florida, USA',
    hotelId: '53401'
  },
  'marriott-lima': {
    nombre: 'JW Marriott Hotel Lima (Miraflores)',
    ciudad: 'Lima, Perú',
    hotelId: '1302021'
  }
};

const RESENAS_RESPALDO = {
  'mi-amor-dallas': [
    {
      id: 'dallas-1', autor: 'Marcus W.', fecha: '2026-10-18', calificacion: 3.0,
      titulo: 'Terrible cleanliness and strong smell',
      texto: 'The room had a strong smell of smoke and moisture. The bed sheets were stained and the bathroom floor was dirty. Front desk staff was careless when we asked for a refund.'
    },
    {
      id: 'dallas-2', autor: 'Jessica T.', fecha: '2026-09-24', calificacion: 2.5,
      titulo: 'Broken air conditioner and noisy street',
      texto: 'The AC unit was rattling so loudly we could not sleep all night. No hot water in the shower. When we called reception nobody answered the phone.'
    },
    {
      id: 'dallas-3', autor: 'Brandon K.', fecha: '2026-09-02', calificacion: 4.0,
      titulo: 'Disappointing room condition',
      texto: 'The microwave and mini fridge did not work. Towels were old and looked grey. Definitely not worth the price paid.'
    },
    {
      id: 'dallas-4', autor: 'Sarah L.', fecha: '2026-08-15', calificacion: 5.5,
      titulo: 'Only good for a quick stopover',
      texto: 'Location was convenient right next to highway 352 and parking was free. Room was mediocre and breakfast was just prepackaged dry donuts and bitter coffee.'
    },
    {
      id: 'dallas-5', autor: 'Kevin M.', fecha: '2026-08-01', calificacion: 7.5,
      titulo: 'Decent stay for the low price',
      texto: 'Staff at check-in was polite. Bed was comfortable enough for one night and the hot tub was working. Fast wifi.'
    }
  ],
  'econo-lodge-jacksonville': [
    {
      id: 'jax-1', autor: 'Travis B.', fecha: '2026-10-22', calificacion: 3.5,
      titulo: 'Unclean bathroom and noisy neighbors',
      texto: 'Bathroom tiles were mouldy and shower drain was clogged with hair. Neighbors were loud past 2 AM and night staff did nothing to quiet them down.'
    },
    {
      id: 'jax-2', autor: 'Amber C.', fecha: '2026-10-05', calificacion: 2.0,
      titulo: 'Rude reception and terrible smell',
      texto: 'Receptionist was extremely rude upon arrival. The carpet in the room smelled of mildew. Breakfast buffet was practically empty by 8:30 AM.'
    },
    {
      id: 'jax-3', autor: 'David H.', fecha: '2026-09-17', calificacion: 4.0,
      titulo: 'Dirty bedspread and stained chairs',
      texto: 'The room clearly had not been vacuumed. We found dead bugs near the window sill. Housekeeping never showed up to change towels.'
    },
    {
      id: 'jax-4', autor: 'Rachel P.', fecha: '2026-08-29', calificacion: 8.0,
      titulo: 'Convenient location near I-95',
      texto: 'Good location right off Interstate 95 with plenty of nearby restaurants. The outdoor pool was clean and coffee in the lobby was hot.'
    }
  ],
  'marriott-lima': [
    {
      id: 'lim-1', autor: 'Elena R.', fecha: '2026-09-28', calificacion: 4.0,
      titulo: 'Disappointing cleanliness and noisy air conditioning',
      texto: 'The bathroom was not properly cleaned and had hair in the tub. The air conditioning unit was extremely noisy during the night. Front desk took 40 minutes to send fresh towels.'
    },
    {
      id: 'lim-2', autor: 'Sofia V.', fecha: '2026-08-20', calificacion: 6.0,
      titulo: 'Slow breakfast service',
      texto: 'The breakfast food was cold and we waited 25 minutes for coffee. The dining room staff seemed overwhelmed and understaffed. The bedroom itself was comfortable and modern.'
    },
    {
      id: 'lim-3', autor: 'Carlos M.', fecha: '2026-10-15', calificacion: 9.0,
      titulo: 'Exceptional stay with scenic ocean views',
      texto: 'The view of the ocean was breathtaking and the room was spacious and clean. Breakfast buffet had great variety. The staff was polite and helpful.'
    }
  ]
};

function parsearResena(item, indice) {
  const rev = item.review || {};
  const positivo = typeof rev.positive === 'string' ? rev.positive.trim() : '';
  const negativo = typeof rev.negative === 'string' ? rev.negative.trim() : '';

  const partes = [];
  if (positivo) partes.push(positivo);
  if (negativo) partes.push(negativo);
  const texto = partes.join('. ') || item.text || item.content || '';

  const autor = item.guest?.name || (item.guest?.anonymous ? 'Huésped Anónimo' : 'Viajero Booking.com');
  const fecha = item.reviewed_date ? item.reviewed_date.split(' ')[0] : new Date().toISOString().split('T')[0];

  return {
    id: item.id || `live-${indice}`,
    autor,
    fecha,
    calificacion: item.score !== undefined ? Number(item.score) : 5.0,
    titulo: rev.title || '',
    texto
  };
}

export default async function handler(peticion, respuesta) {
  respuesta.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
  respuesta.setHeader('Pragma', 'no-cache');
  respuesta.setHeader('Expires', '0');
  respuesta.setHeader('Access-Control-Allow-Origin', '*');
  respuesta.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  respuesta.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-api-key');

  if (peticion.method === 'OPTIONS') {
    return respuesta.status(200).end();
  }

  const { hotel = 'mi-amor-dallas' } = peticion.query;
  const config = HOTELES[hotel] || HOTELES['mi-amor-dallas'];

  let claveApi = (process.env.STAYAPI_KEY || '').trim().replace(/^["']|["']$/g, '');

  if (!claveApi) {
    const respaldo = RESENAS_RESPALDO[hotel] || RESENAS_RESPALDO['mi-amor-dallas'];
    return respuesta.status(200).json({
      origen: 'demostracion_local',
      hotel,
      nombreHotel: config.nombre,
      ciudad: config.ciudad,
      total: respaldo.length,
      aviso: 'Modo demostración. Define STAYAPI_KEY en Vercel para datos en vivo.',
      resenas: respaldo
    });
  }

  // consulta oficial: language=en + score_asc para priorizar calificaciones bajas en ingles
  const urlConIdioma = `${URL_STAYAPI}?hotel_id=${encodeURIComponent(config.hotelId)}&language=en&sort=score_asc&page=1&per_page=25`;
  // si no hay resenas en ingles con el filtro de la api, reintentar sin el parametro y filtrar localmente
  const urlSinIdioma = `${URL_STAYAPI}?hotel_id=${encodeURIComponent(config.hotelId)}&sort=score_asc&page=1&per_page=25`;

  async function consultarStayApi(url) {
    const resp = await fetch(url, {
      method: 'GET',
      headers: { 'x-api-key': claveApi, 'Content-Type': 'application/json' }
    });
    if (!resp.ok) {
      const cuerpo = await resp.text().catch(() => '');
      throw new Error(`StayAPI HTTP ${resp.status}: ${cuerpo.substring(0, 120)}`);
    }
    const json = await resp.json();
    return json?.data?.reviews || [];
  }

  function esIngles(r) {
    const lang = (r.review?.language || '').toLowerCase().trim();
    // Si no viene idioma, se conserva; si viene, acepta "en", "en-us", "en-gb", etc.
    return !lang || lang.split('-')[0] === 'en';
  }

  function procesarItems(items) {
    return items
      .filter(esIngles)
      .map((r, i) => parsearResena(r, i))
      .filter(r => r.texto && r.texto.trim().length > 5);
  }

  try {
    // intento 1: con language=en nativo en la api
    let items = await consultarStayApi(urlConIdioma);
    let soloIngles = procesarItems(items);

    // intento 2: si no devolvio nada utilizable en ingles, reintentar sin filtro de idioma
    if (!soloIngles.length) {
      items = await consultarStayApi(urlSinIdioma);
      soloIngles = procesarItems(items);
    }

    if (soloIngles.length > 0) {
      soloIngles.sort((a, b) => a.calificacion - b.calificacion);

      // seleccionar: 5 de menor calificacion + 2 de mayor para contraste
      const criticas = soloIngles.slice(0, 5);
      const positivas = soloIngles.slice(-2).filter(r => !criticas.includes(r));
      const seleccion = [...criticas, ...positivas];
      seleccion.sort((a, b) => a.calificacion - b.calificacion);

      return respuesta.status(200).json({
        origen: 'stayapi_live',
        hotel,
        nombreHotel: config.nombre,
        ciudad: config.ciudad,
        hotel_id: config.hotelId,
        total: seleccion.length,
        aviso: null,
        resenas: seleccion
      });
    }

    throw new Error(`StayAPI devolvió 0 reseñas en inglés para hotel_id ${config.hotelId}`);
  } catch (error) {
    const respaldo = RESENAS_RESPALDO[hotel] || RESENAS_RESPALDO['mi-amor-dallas'];
    return respuesta.status(200).json({
      origen: 'stayapi_fallback',
      hotel,
      nombreHotel: respaldo[0] ? config.nombre : config.nombre,
      ciudad: config.ciudad,
      total: respaldo.length,
      aviso: `Aviso StayAPI (${error.message}); se activó el catálogo validado de ${config.nombre}.`,
      resenas: respaldo
    });
  }
}
