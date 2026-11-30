<div align="center">
  <img src="code/web/assets/logo_upc.png" alt="Logo UPC" width="180"/>
  <h1>Universidad Peruana de Ciencias Aplicadas</h1>
  <h3>Facultad de Ingeniería - Carrera de Ciencias de la Computación</h3>
  <p><strong>CC219 - Aplicaciones de Data Science | Sección CC92 | Periodo 2026-2</strong></p>
  <p><strong>TRABAJO FINAL: Sistema de Inteligencia Analítica y Triaje de Reseñas Hoteleras</strong></p>
</div>

---

## 1. Información General del Proyecto

* **Institución:** Universidad Peruana de Ciencias Aplicadas (UPC)
* **Curso:** CC219 - Aplicaciones de Data Science
* **Docente:** Richard Fernando Fernandez Vasquez
* **Integrantes del Grupo:**
  * Arapa Titi, Victor Piero - u202412310
  * Manrique Anaya, Rai Jeferson - u20241e410
  * Neyra Salazar, Alvaro Alberto - u2022117412

---

## 2. Descripción del Problema y Caso de Uso

En el sector turístico y hotelero, el boca a boca electrónico (*e-WOM*) constituye el principal factor de decisión de compra: más del 84% de los usuarios examina opiniones en línea antes de reservar. No obstante, las plataformas digitales presentan tasas de desatención de quejas de hasta un 96%, lo cual deteriora gravemente la reputación corporativa y la ocupación del establecimiento.

El presente proyecto implementa un sistema integral de **Minería de Textos, Procesamiento de Lenguaje Natural (NLP) y Aprendizaje Automático Supervisado** sobre comentarios de Booking.com para resolver tres preguntas fundamentales de negocio:

1. **Polaridad Emocional Global:** Clasificar de manera autónoma la percepción del huésped en tres categorías operativas (*Positiva*, *Neutral* o *Negativa*).
2. **Diagnóstico Multidepartamental (Aspectos Operativos):** Detectar de forma simultánea qué áreas específicas del hotel (*Habitación y Confort*, *Higiene y Limpieza*, *Alimentos y Bebidas*, *Atención del Personal* y *Ubicación*) son mencionadas en la reseña.
3. **Triaje y Prioridad de Atención:** Predecir el nivel de criticidad (*Alta*, *Media* o *Baja*) de cada comentario para activar protocolos de mitigación rápida en reclamos graves antes de que impacten la conversión de reservas futuras.

---

## 3. Conjunto de Datos (Dataset)

* **Origen:** Repositorio público de Kaggle (*Booking.com Hotel Reviews*, recopilado por Crawl Feeds / The Devastator).
* **Volumen Original:** 26,675 registros con atributos cuantitativos (*rating*, *avg_rating*), temporales (*reviewed_at*, *crawled_at*), categóricos (*nationality*, *hotel_name*, *tags*) y textuales no estructurados (*review_title*, *review_text*).
* **Preprocesamiento y Calidad de Datos:**
  * Eliminación de registros vacíos y comentarios generados automáticamente por el sistema (*"there are no comments available for this review"*).
  * Filtrado lingüístico mediante `langdetect` y `nltk` para aislar el corpus en idioma inglés y evitar ruido multilingüe.
  * Pipeline de normalización de texto: limpieza léxica, tokenización, remoción selectiva de palabras de parada (*stop words*) preservando partículas de negación críticas para el sentimiento (*not*, *no*), y lematización gramatical precisa con `spaCy`.
  * **Corpus Consolidado:** 18,471 observaciones estructuradas y libres de valores atípicos lógicos.

---

## 4. Pipeline de Modelización y Comparativa de Algoritmos

### 4.1. Representación Textual (TF-IDF)
El texto lematizado fue transformado en una matriz dispersa mediante `TfidfVectorizer` utilizando:
* Rango de n-gramas: unigramas y bigramas contextuales `(1, 2)`.
* Poda léxica: umbral inferior `min_df=5` y superior `max_df=0.85` con escalamiento logarítmico sublineal (`sublinear_tf=True`).
* Normalización euclidiana L2 para independizar el peso léxico de la extensión de cada reseña.
* Dimensión del vocabulario optimizado: 12,258 características discriminantes.

### 4.2. Algoritmos Evaluados
Se implementó una partición estratificada 80/20 (entrenamiento y prueba) validada mediante 5-Fold Cross Validation sobre tres familias de modelos:

1. **Multinomial Naive Bayes:** Modelo bayesiano probabilístico utilizado como línea base rápida. Su limitación radica en asumir independencia estricta entre palabras, perdiendo precisión en expresiones compuestas.
2. **Random Forest Classifier:** Ensamble no lineal de 100 árboles de decisión. Aunque captura combinaciones complejas, demanda un costo computacional elevado y opera como caja negra frente a matrices de alta dimensionalidad.
3. **Regresión Logística con Regularización L2 (Modelo Campeón):** Seleccionada como la solución definitiva debido a su convergencia matemática en espacios dispersos, penalización de coeficientes extremos para evitar sobreajuste y máxima interpretabilidad paramétrica (*Explainable AI*).

### 4.3. Cuadro Comparativo de Rendimiento

| Modelo | Tipo de Algoritmo | Accuracy | F1-Score (Weighted) | F1-Score (Macro) | Precision | Recall |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **Multinomial Naive Bayes** | Línea base probabilística | 76.32% | 72.17% | 51.14% | 72.42% | 76.32% |
| **Random Forest** | Ensamble no lineal (100 árboles) | 73.02% | 61.77% | 28.65% | 65.15% | 73.02% |
| **Regresión Logística L2** | **Lineal regularizado (Seleccionado)** | **76.18%** | **73.39%** | **54.56%** | **72.47%** | **76.18%** |

### 4.4. Explicabilidad para el Negocio (Explainable AI - XAI)
La inspección de los coeficientes de la Regresión Logística permite auditar los términos de mayor impacto en las predicciones:
* **Impulsores de Polaridad Negativa (Quejas):** *dirty, not clean, small room, noisy, bad smell, rude, cold, rude staff*.
* **Impulsores de Polaridad Positiva (Elogios):** *friendly staff, great location, clean room, excellent breakfast, comfortable bed, perfect stay*.

---

## 5. Aplicativo Web y Despliegue en Vercel

El proyecto cuenta con una interfaz web interactiva desarrollada en **HTML5, CSS3 y JavaScript moderno**, diseñada para stakeholders y personal de recepción hotelera:
* **Inferencia en Tiempo Real:** Los pesos del modelo TF-IDF y Regresión Logística están serializados en un archivo JSON optimizado, permitiendo predicciones directas en el navegador en menos de 2 milisegundos sin requerir infraestructura de servidor dedicada.
* **Diagnóstico Multidimensional:** Al ingresar cualquier reseña, el sistema clasifica la polaridad, asigna la prioridad de atención (triaje) y marca qué áreas del hotel requieren intervención.
* **Explicabilidad Visual:** Resalta las palabras determinantes que justifican el veredicto del modelo ante el usuario final.
* **Despliegue:** Configurado con `vercel.json` para despliegue continuo en la plataforma **Vercel**.

---

## 6. Estructura del Repositorio

El repositorio está organizado conforme a las directrices oficiales de entrega:

```text
CC219-TP-TF-2026-2-CC92/
├── data/
│   ├── booking_reviews.csv             # Dataset original de Booking.com (Kaggle)
│   └── booking_reviews_clean.csv       # Dataset limpio y lematizado para modelado
├── code/
│   └── CC219_TP_TF_2026_2_CC92.ipynb   # Cuaderno Jupyter con todo el flujo analítico
├── web/                                # Aplicación web para despliegue en Vercel
│   ├── index.html                      # Landing page semántica y panel interactivo
│   ├── vercel.json                     # Configuración de despliegue en Vercel
│   ├── css/                            # Hojas de estilo modulares (variables, layout, componentes)
│   ├── js/                             # Módulos JavaScript (clasificador, preprocesador, graficos)
│   └── data/
│       └── modelo_pesos.json           # Pesos exportados para inferencia en cliente
├── logo_upc.png                        # Logotipo institucional de la UPC
├── README.md                           # Documentación técnica y ejecutiva del proyecto
└── LICENSE                             # Licencia de código abierto MIT
```

---

## 7. Conclusiones y Trabajo Futuro

1. **Cumplimiento de Objetivos ABET y de Negocio:** Se integró exitosamente la minería de textos para procesar opiniones masivas no estructuradas, ofreciendo un aporte tangible a la gestión hotelera mediante la clasificación temática y priorización de reclamos.
2. **Eficiencia de la Regresión Logística:** Frente a ensambles más complejos, los modelos lineales generalizados demostraron ser la opción superior para clasificación sobre representaciones TF-IDF dispersas, garantizando rapidez y explicabilidad total.
3. **Líneas de Trabajo Futuro:** Se proyecta explorar arquitecturas de *Transformers* preentrenados (RoBERTa / DeBERTa) para el análisis de sutilezas idiomáticas y la incorporación de agentes conversacionales RAG para la redacción automática de respuestas de servicio al cliente.

---

## 8. Licencia

Este proyecto se distribuye bajo la licencia **MIT**. Consulte el archivo `LICENSE` para mayores detalles.
