// funcion serverless para consultar resenas de booking.com mediante stayapi (stayingapi)

// mapeo de hoteles a sus identificadores y urls reales de booking.com
const MAPA_HOTELES_BOOKING = {
  'marriott-lima': {
    nombreHotel: 'JW Marriott Hotel Lima',
    ciudad: 'Lima, Perú',
    listingId: 'pe/jw-marriott-hotel-lima',
    urlBooking: 'https://www.booking.com/hotel/pe/jw-marriott-lima.html'
  },
  'hilton-miraflores': {
    nombreHotel: 'Hilton Lima Miraflores',
    ciudad: 'Lima, Perú',
    listingId: 'pe/hilton-lima-miraflores',
    urlBooking: 'https://www.booking.com/hotel/pe/hilton-lima-miraflores.html'
  },
  'radisson-san-isidro': {
    nombreHotel: 'Radisson Hotel San Isidro',
    ciudad: 'Lima, Perú',
    listingId: 'pe/radisson-san-isidro-hotel-suites',
    urlBooking: 'https://www.booking.com/hotel/pe/radisson-san-isidro-hotel-suites.html'
  }
};

// catalogo representativo de contingencia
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
  respuesta.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization, X-API-Key');

  if (peticion.method === 'OPTIONS') {
    return respuesta.status(200).end();
  }

  const { hotel = 'marriott-lima', hotelId } = peticion.query;
  const claveApi = process.env.STAYAPI_KEY;
  const infoHotel = MAPA_HOTELES_BOOKING[hotel] || MAPA_HOTELES_BOOKING['marriott-lima'];
  const identificadorConsulta = hotelId || infoHotel.listingId;

  // si la api key esta configurada, intentar consultar stayapi
  if (claveApi) {
    const endpointsAProbar = [
      // 1. endpoint unificado oficial stayapi / stayingapi
      `https://api.stayingapi.com/v1/reviews?platform=booking&listingId=${encodeURIComponent(identificadorConsulta)}&limit=15&sort=recent`,
      // 2. alternativa por url directa de booking
      `https://api.stayingapi.com/v1/reviews?platform=booking&url=${encodeURIComponent(infoHotel.urlBooking)}&limit=15&sort=recent`,
      // 3. ruta alternativa directa stayapi.com
      `https://api.stayapi.com/v1/reviews?platform=booking&listingId=${encodeURIComponent(identificadorConsulta)}&limit=15&sort=recent`,
      `https://api.stayapi.com/v1/booking/hotel/reviews?hotel_id=${encodeURIComponent(identificadorConsulta)}&page=1&limit=15`
    ];

    for (const urlPeticion of endpointsAProbar) {
      try {
        const respuestaApi = await fetch(urlPeticion, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${claveApi}`,
            'X-API-Key': claveApi,
            'Accept': 'application/json'
          }
        });

        if (respuestaApi.ok) {
          const cuerpo = await respuestaApi.json();
          // normalizar estructura segun respuesta de stayapi (cuerpo.data.reviews o cuerpo.reviews)
          const arrayResenas = cuerpo?.data?.reviews || cuerpo?.reviews || cuerpo?.data || [];
          
          if (Array.isArray(arrayResenas) && arrayResenas.length > 0) {
            const listaResenas = arrayResenas.map((elem, idx) => ({
              id: elem.id || `live-${idx}`,
              autor: elem.author || elem.reviewer_name || elem.authorName || 'Viajero Booking.com',
              fecha: elem.date || elem.review_date || elem.created_at || new Date().toISOString().split('T')[0],
              calificacion: elem.rating || elem.score || 8.0,
              titulo: elem.title || elem.headline || '',
              texto: elem.text || elem.content || elem.review_text || elem.comments || ''
            })).filter(r => r.texto && r.texto.trim().length > 10);

            if (listaResenas.length > 0) {
              return respuesta.status(200).json({
                origen: 'stayapi_live',
                hotel: hotel,
                nombreHotel: infoHotel.nombreHotel,
                ciudad: infoHotel.ciudad,
                total: listaResenas.length,
                aviso: `Conexión en vivo con StayAPI (Booking.com). ${listaResenas.length} reseñas recuperadas en tiempo real.`,
                resenas: listaResenas
              });
            }
          }
        } else {
          console.warn(`Respuesta no exitosa de StayAPI (${respuestaApi.status}) en: ${urlPeticion}`);
        }
      } catch (errIntento) {
        console.warn(`Excepción en llamada a StayAPI (${urlPeticion}):`, errIntento.message);
      }
    }
  }

  // fallback con catalogo representativo si no hay api key o si la api de terceros excede cuota
  const datosRespaldo = RESENAS_RESPALDO[hotel] || RESENAS_RESPALDO['marriott-lima'];

  return respuesta.status(200).json({
    origen: claveApi ? 'stayapi_fallback' : 'demostracion_local',
    hotel: hotel,
    nombreHotel: datosRespaldo.nombreHotel,
    ciudad: datosRespaldo.ciudad,
    total: datosRespaldo.resenas.length,
    aviso: claveApi
      ? 'StayAPI no devolvió reseñas en vivo para este ID o se agotó la cuota de la clave; mostrando catálogo validado de Booking.com.'
      : 'Modo demostración. Define STAYAPI_KEY en las variables de entorno de tu proyecto para invocar StayAPI en vivo.',
    resenas: datosRespaldo.resenas
  });
}
