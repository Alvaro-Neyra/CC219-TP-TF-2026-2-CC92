// generador de graficas analiticas interactivas mediante chart.js

export class AdministradorGraficos {
  // renderiza el grafico de barras comparativo de modelos evaluados
  renderizarComparativaModelos(elementoCanvas, datosMetricas) {
    if (!elementoCanvas || !datosMetricas || typeof Chart === 'undefined') {
      return null;
    }

    const etiquetas = datosMetricas.map(item => {
      const nombre = item.modelo || item.Modelo || '';
      return nombre.replace(' (Ganador)', '');
    });
    const valoresAccuracy = datosMetricas.map(item => {
      const valor = item.accuracy !== undefined ? item.accuracy : (item.Accuracy || 0);
      return Math.round(valor * 100);
    });
    const valoresF1 = datosMetricas.map(item => {
      const valor = item.f1_weighted !== undefined ? item.f1_weighted : (item['F1-Weighted'] || 0);
      return Math.round(valor * 100);
    });

    // construccion de grafica de doble barra para comparar accuracy y f1 score
    return new Chart(elementoCanvas, {
      type: 'bar',
      data: {
        labels: etiquetas,
        datasets: [
          {
            label: 'Accuracy (%)',
            data: valoresAccuracy,
            backgroundColor: 'rgba(185, 28, 28, 0.85)',
            borderColor: '#991b1b',
            borderWidth: 1,
            borderRadius: 6
          },
          {
            label: 'F1-Weighted (%)',
            data: valoresF1,
            backgroundColor: 'rgba(30, 41, 59, 0.85)',
            borderColor: '#0f172a',
            borderWidth: 1,
            borderRadius: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top' },
          tooltip: {
            callbacks: {
              label: contexto => `${contexto.dataset.label}: ${contexto.parsed.y}%`
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            max: 100,
            ticks: { callback: valor => `${valor}%` }
          }
        }
      }
    });
  }

  // renderiza el histograma de frecuencias de puntajes del dataset consolidado
  renderizarHistogramaRatings(elementoCanvas, datosHistograma) {
    if (!elementoCanvas || !datosHistograma || typeof Chart === 'undefined') {
      return null;
    }

    const etiquetasPuntaje = Object.keys(datosHistograma);
    const conteos = Object.values(datosHistograma);

    // configuracion de grafico de barras para evidenciar el sesgo hacia calificaciones altas
    return new Chart(elementoCanvas, {
      type: 'bar',
      data: {
        labels: etiquetasPuntaje.map(p => `Puntaje ${p}`),
        datasets: [
          {
            label: 'Volumen de Reseñas',
            data: conteos,
            backgroundColor: etiquetasPuntaje.map(p => {
              const num = Number(p);
              if (num <= 6) return 'rgba(239, 68, 68, 0.8)';
              if (num <= 8) return 'rgba(245, 158, 11, 0.8)';
              return 'rgba(16, 185, 129, 0.8)';
            }),
            borderRadius: 5
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { callback: valor => valor.toLocaleString() }
          }
        }
      }
    });
  }

  // renderiza la distribucion porcentual de menciones operativas
  renderizarDistribucionAspectos(elementoCanvas, datosAspectos) {
    if (!elementoCanvas || !datosAspectos || typeof Chart === 'undefined') {
      return null;
    }

    const nombresMapeados = {
      habitacion: 'Habitación',
      limpieza: 'Limpieza',
      desayuno: 'Desayuno',
      personal: 'Personal',
      ubicacion: 'Ubicación'
    };

    const etiquetas = Object.keys(datosAspectos).map(k => nombresMapeados[k] || k);
    const frecuencias = Object.values(datosAspectos);

    // configuracion de grafico tipo dona para ilustrar proporciones departamentales
    return new Chart(elementoCanvas, {
      type: 'doughnut',
      data: {
        labels: etiquetas,
        datasets: [
          {
            data: frecuencias,
            backgroundColor: [
              '#3b82f6',
              '#10b981',
              '#f59e0b',
              '#8b5cf6',
              '#ec4899'
            ],
            borderWidth: 2,
            borderColor: '#ffffff'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'right' }
        }
      }
    });
  }
}
