# BID EMPIRE: Crónica de Hallownest — Rediseño Integral Estético, Narrativo y Funcional

Transformación completa de la interfaz, el motor artístico y el flujo de juego para eliminar el ruido visual, la estética pixelada ilegible y la Tienda. La aplicación adopta de forma exclusiva una dirección de arte vectorial nítida inspirada en *Hollow Knight* (tinta profunda, piedra tallada y luminiscencia pálida), coloca el Modo Historia en el centro de la experiencia desde el segundo uno y amplía el escenario de subasta para que cada objeto y trastero se distinga con total claridad.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> Todas las decisiones estructurales clave quedaron confirmadas en la fase de aclaración previa. Revisa la arquitectura resultante antes de pasar a la implementación.

- **Gestión de piezas sin Tienda (Confirmado)**: Se elimina por completo la pestaña Tienda, sus empleados y minijuegos. Las piezas ganadas en cada trastero se **liquidan directamente en el resumen post-subasta**, alimentando automáticamente el **Álbum de Hallazgos**, los **Encargos VIP** (con entrega directa / bonificación instantánea) y permitiendo equipar **Reliquias** encontradas en la Vitrina del Cuartel.
- **Dirección artística única y legible (Confirmado)**: Se retira el motor pixel art y los temas alternativos (*Retro 16-bit* y *Cyberpunk*), adoptando exclusivamente una estética **Hollow Knight vectorial de alta definición** (tinta negra definida, gradientes suaves, luz espectral pálida y etiquetas claras al iluminar con la linterna).
- **Modo Historia como eje central (Confirmado)**: La partida arranca con una **introducción narrativa guiada por Marcos** y desemboca en el **Mapa de Capítulos de la Historia** como pantalla principal, sustituyendo el antiguo panel sobrecargado de HQ.
- **Barra superior minimalista (Confirmado)**: La cabecera se reduce estrictamente a **3 bloques esenciales** (Dinero actual, Capítulo en curso y botón de Menú/Ajustes). Toda información secundaria pasa al Menú o a las vistas correspondientes.

---

## 1. Overview & Core Concept

- **Objetivo de la experiencia**: Convertir cada sesión en una expedición clara y atmosférica por 10 cámaras subterráneas y dominios de subasta, donde el jugador entiende desde el primer instante qué capítulo está jugando, qué objetos contiene el lote iluminado por su linterna y por qué puja contra rivales o Jefes.
- **Público objetivo**: Jugadores de estrategia y gestión de subastas que buscan legibilidad inmediata en escritorio panorámico y móvil horizontal sin micro-gestión tediosa ni interfaces saturadas.
- **Valor principal**:
  1. **Legibilidad total**: Cada uno de los 112 objetos se redibuja con trazos vectoriales limpios, contorno de tinta, volumen luminoso y placa identificativa al ser iluminado.
  2. **Protagonismo de la historia**: El jugador comienza con contexto narrativo real y ve su progreso capítulo a capítulo sobre un mapa interactivo con misiones de etapa y desafíos de Jefe claros.
  3. **Ritmo ágil sin fricción**: Subastar, inspeccionar, liquidar botín, cumplir Encargos VIP, equipar Reliquias y mejorar habilidades en un flujo continuo y espacioso.

---

## 2. User Experience & Visual Design

### Flujo Principal del Usuario

1. **Inicio Narrativo (`Prólogo`)**:
   - Al iniciar una partida nueva (o al abrir sin haber visto la introducción), aparece una escena atmosférica en pantalla completa con retrato vectorial animado de **Marcos**, ilustración clave de la cámara inicial y diálogo claro presentando el objetivo: recuperar el prestigio familiar superando los **10 Capítulos** desde los *Garajes Profundos* hasta la *Subasta Imperial*.
   - Un único botón principal claro (**"Comenzar Expedición"**) lleva directamente al **Mapa de Capítulos**.
2. **Centro Principal — Crónica y Mapa de Capítulos (Sustituye al antiguo HQ)**:
   - Muestra un mapa ilustrado conectado de los **10 Capítulos** con su estado (*Completado*, *Capítulo Activo*, *Bloqueado*).
   - Panel lateral limpio y espaciado para el **Capítulo Activo**: historia del capítulo, retrato y regla del **Jefe**, barra de progreso de las **4 misiones de etapa**, requisito de presupuesto para el Torneo, y **un único CTA dominante**: **"Ir a Subastar"** (o **"Desafiar al Jefe"** cuando esté desbloqueado).
   - Tarjetas secundarias ordenadas sin amontonar: **Encargo VIP activo** (bono directo al encontrar la pieza pedida en subasta) y **Vitrina de 4 Reliquias** + acceso directo al panel de **Chanchullos** solo si el saldo cae bajo el umbral crítico.
3. **Sala de Subastas Panorámica (70% Escenario / 30% Control)**:
   - **Selector de Ubicaciones**: Tarjetas amplias y respirables con estética de tablilla de piedra tallada, mostrando claramente coste de entrada, recompensa estimada y sello de capítulo.
   - **Arena en Vivo**:
     - **Columna Derecha Dominante (~70% ancho, altura completa)**: Lienzo de alta densidad (`devicePixelRatio`) mostrando la cámara subterránea o almacén con arcos góticos, haces de luz pálida, partículas flotantes de Alma y **objetos vectoriales grandes y nítidos**. Al pasar la linterna (con desplazamiento táctil o ratón), cada objeto revela su brillo, un halo de rareza y una etiqueta flotante legible con nombre, estado y rango estimado. Debajo, tira compacta de hallazgos descubiertos y 4 habilidades activas claras.
     - **Columna Izquierda Despejada (~30% ancho)**: Saldo y puja actual con tipografía tabular amplia, lista limpia de rivales con sus retratos/máscaras estilo Hallownest y presupuestos visibles (si se desbloquea), barra de martillo y botones táctiles cómodos (`Pujar`, `Retirarse`, `Contraoferta`).
4. **Liquidación Post-Subasta (Sin Tienda)**:
   - Al ganar un trastero, el modal post-subasta muestra en formato limpio los objetos vectoriales obtenidos, su estado (*Impecable*, *Polvoriento*, *Dañado*, *Falsificación detectada*), la bonificación aplicada de habilidades/reliquias y el desglose de ganancia neta.
   - Si algún objeto coincide con el **Encargo VIP** actual, aparece un botón destacado para **entregarlo al instante por x3+ valor**.
   - Si aparece una **Reliquia**, puede **equiparse directamente** en la Vitrina de 4 ranuras o liquidarse por oro.
   - Conserva el botón opcional de **+20% con anuncio** cuando el entorno publicitario está activo.
5. **Árbol de Habilidades y Santuario (Bazar)**:
   - **Árbol de Habilidades**: Misma estructura de 5 ramas (60 nodos + 10 híbridas) con zoom/arrastre/centrado, reestilizado como constelación abisal de *Soul & Ink* y con la **Rama 3 reconvertida a Maestría de Tasación, Encargos VIP y Reliquias** (sin referencias a Tienda).
   - **Santuario (antes Bazar)**: Enfocado en cosméticos vectoriales reales dentro del universo Hollow Knight (Estilos de Linterna de Alma, Máscaras/Capas de Marcos), intercambio de Puntos de Prestigio y Packs de Diamantes, eliminando el selector de temas pixel/cyberpunk.

### Identidad Visual y Tema (*Hollow Knight — Ink & Pale Light*)

- **Dirección Estética**: Ilustración vectorial nítida dibujada a mano con contornos de tinta negra profunda (`#05070B`), superficies de pizarra cavernosa y piedra tallada, arcos apuntados góticos y destellos suaves de luz blanca/cian pálido ("Alma"). Cero pixelado (`image-rendering: auto`), cero sombras duras de bloques 8-bit y cero neones cyberpunk saturados.
- **Presupuesto de Color (60-30-10)**:
  - **60% Lienzo Base Abisal**: `#07090F` y `#0B0F19` (fondo profundo con viñeta atmosférica sutil).
  - **30% Superficies Estructurales**: `#121826` y `#1A2234` con bordes finos de `1px` en hueso desgastado (`rgba(226, 232, 240, 0.16)`) y separadores sutiles.
  - **10% Acento Focal**: Marfil pálido (`#F1F5F9`), Azul Alma luminiscente (`#BAE6FD`) para acciones principales y linterna, Dorado Pálido (`#EAB308`) para recompensas/hitos clave y Carmesí Sutil (`#EF4444`) para alertas/falsificaciones.
- **Tipografía y Jerarquía (Regla 2+1)**:
  - *Títulos y Capítulos (Display)*: **`Cinzel`** (mayúsculas equilibradas, `text-wrap: balance`, evocación de monumentos y lore).
  - *Cuerpo e Interfaz*: **`Plus Jakarta Sans`** (lectura ultra limpia en dark mode, peso `500`/`600`, `line-height: 1.45`).
  - *Números y Pujas*: **`JetBrains Mono`** con `font-variant-numeric: tabular-nums` para alinear dinero, ofertas y presupuestos al instante.
- **Barra Superior Minimalista (3 Zonas)**:
  - **Izquierda**: Dinero actual en grande con formato tabular (`500 $`).
  - **Centro**: Indicador claro de progreso narrativo (`Capítulo 1/10 · Garajes`).
  - **Derecha**: Un único botón **Menú / Ajustes (`☰ Menú`)** que abre un panel limpio ordenado con: *Álbum (112 objetos)*, *75 Misiones*, *Historial de Subastas*, *Prestigio*, *Audio/Música*, *Recompensa Diaria*, *Pantalla Completa* y *Guardar / Reiniciar*.
- **Navegación Inferior / Lateral Limpia (4 Pestañas)**:
  - **1. Historia** (Mapa de capítulos y progreso)
  - **2. Subastas** (Salas y Arena 70/30)
  - **3. Árbol** (Constelación de habilidades)
  - **4. Santuario** (Linternas, Máscaras y Reliquias/Legado)

### Micro-interacciones y Feedback

- Transiciones suaves con `transform` y `opacity` ($\le 200\text{ms}$) en pestañas, tarjetas de capítulo y modales.
- En el lienzo del trastero: el haz de la linterna proyecta una máscara radial suave con motas de Alma flotantes; al iluminar cada objeto por primera vez, aparece un destello sutil y su placa de nombre sobre el lienzo para identificarlo sin adivinar siluetas borrosas.
- En duelos contra Jefes: barra superior dedicada del torneo enfrentando presupuestos y beneficio neto acumulado con explicación clara tras cada ronda.

---

## 3. Key Product Decisions & Trade-Offs

- **Decisión 1 — Sustitución del motor Pixel Art (`px`) por Renderizado Vectorial HD (`art.js`)**
  - *Enfoque elegido*: Actualizar `art.js` para habilitar `imageSmoothingEnabled = true`, escalado HiDPI (`devicePixelRatio`) y redibujar las escenas del mapa/lobby, retratos de Marcos/Jefes/Rivales y los **112 objetos del catálogo** usando curvas Bézier, degradados lineales/radiales, reflejos especulares y contornos de tinta limpios con estética Hollow Knight.
  - *Por qué*: El usuario señaló que los bloques pixelados hacen irreconocibles los objetos. El dibujo vectorial procedimental en Canvas 2D asegura nitidez infinita en cualquier pantalla, carga instantánea y coherencia visual total entre objetos, escenarios y personajes.
  - *Alternativas descartadas*: Usar 112 imágenes raster externas (lentitud de carga, inconsistencia estilística y riesgo de marcos rotos).

- **Decisión 2 — Eliminación de la Tienda y consolidación en Liquidación Post-Subasta + VIP/Reliquias**
  - *Enfoque elegido*: Quitar `tab-shop`, las 4 salas secundarias, los empleados pasivos por inventario y los 3 minijuegos de tienda. Ajustar la economía para que la rentabilidad dependa puramente de inspeccionar bien el trastero, evitar falsificaciones/trampas, pujar con cabeza, entregar **Encargos VIP** desde el resultado de subasta y escalar márgenes con el **Árbol**, **Álbum** y **Reliquias**.
  - *Por qué*: Elimina la fricción y los cuellos de botella reportados por el usuario, concentrando el loop de juego en la Historia y las Subastas tácticas.
  - *Alternativas descartadas*: Simplificar la tienda a un botón de "Vender todo" (seguía ocupando espacio de navegación innecesario).

- **Decisión 3 — Limpieza radical de HUD y reubicación de utilidades en Menú**
  - *Enfoque elegido*: Eliminar la segunda barra de estado (`#hud-status-strip`), medidores redundantes de sospecha/reputación de tienda, pastillas de racha/fiebre en el header y botones sueltos de música/misiones/álbum/prestigio en la cabecera, moviéndolos dentro del modal unificado **Menú / Expediente**.
  - *Por qué*: Cumple el requisito de tener solo Dinero, Capítulo actual y Menú arriba, reduciendo la carga cognitiva al entrar y liberando altura vertical real para el juego.

- **Decisión 4 — Ajuste de viewport sin compresión extrema**
  - *Enfoque elegido*: Abandonar el escalado rígido tipo caja arcade saturada y usar un shell adaptable limpio (`100vw x 100dvh` con distribución flexible hasta `1440px` centrados y márgenes amplios), manteniendo la guardia horizontal solo para pantallas muy estrechas si es necesario o adaptando columnas limpiamente.
  - *Por qué*: Permite que el trastero y las tarjetas respiren con espacio real entre paneles sin recortes ni textos minúsculos.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         TOP BAR MINIMALISTA (3 ZONAS)                   │
│   [ Dinero: 500 $ ]  ───  [ Capítulo 1/10 · Garajes ]  ───  [ ☰ Menú ]  │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │
        ┌───────────────────────────┴───────────────────────────┐
        ▼                                                       ▼
┌───────────────────┐                                 ┌───────────────────┐
│ NAVEGACIÓN (4)    │                                 │ ESTADO PERSISTENTE│
│ 1. Historia (HQ)  │                                 │ localStorage      │
│ 2. Subastas       │                                 │ Migración segura  │
│ 3. Árbol          │                                 │ de partidas v4→v5 │
│ 4. Santuario      │                                 └─────────┬─────────┘
└─────────┬─────────┘                                           │
          │                                                     │
          ▼                                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ VISTAS PRINCIPALES (SIN TIENDA)                                         │
│                                                                         │
│  ┌──────────────────────┐   ┌────────────────────────────────────────┐  │
│  │ 1. HISTORIA (INICIO) │   │ 2. SUBASTAS (LAYOUT 30% / 70%)         │  │
│  │ • Intro Narrativa    │──▶│ • Izquierda (30%): Saldo, Puja, Rivales│  │
│  │ • Mapa 10 Capítulos  │   │ • Derecha (70%): Lienzo HiDPI Vectorial│  │
│  │ • Misiones + Boss    │   │   con Linterna + Etiquetas de Objeto   │  │
│  │ • VIP / 4 Reliquias  │   │ • Post-Subasta: Venta Directa + VIP +  │  │
│  └──────────────────────┘   │   Equipar Reliquias                    │  │
│                             └────────────────────────────────────────┘  │
│  ┌──────────────────────┐   ┌────────────────────────────────────────┐  │
│  │ 3. ÁRBOL DE ALMAS    │   │ 4. SANTUARIO (LINTERNAS Y LEGADO)      │  │
│  │ • 5 Ramas (60+10)    │   │ • Skins de Linterna y Máscara Marcos   │  │
│  │ • Rama 3: Tasación   │   │ • Packs Prestigio y Diamantes          │  │
│  └──────────────────────┘   └────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ MOTOR VECTORIAL HOLLOW KNIGHT (art.js) + REGLAS ECONÓMICAS (rules.ts)   │
│ • 112 objetos vectoriales nítidos (tinta + brillo + categoría)          │
│ • 10 escenarios subterráneos, 10 Jefes únicos, retratos y mapa ilustrado│
│ • Cálculo económico sin Tienda, misiones adaptadas y 28+ tests unitarios│
└─────────────────────────────────────────────────────────────────────────┘
```

### Modelo de Estado, Migración y Reglas

- **Migración segura de partidas guardadas**: Al cargar un estado guardado previo (`localStorage`), si existían objetos pendientes en inventario de la antigua tienda, se liquidan automáticamente acreditando su valor en dinero al jugador, manteniendo intactos dinero, capítulo de historia, álbum, reliquias, diamantes, puntos de habilidad y misiones compatibles.
- **Reestructuración de Misiones y Habilidades sin Tienda**:
  - Las misiones de *"Vender en Tienda"* / *"Reparar en Taller"* / *"Comprar Local"* pasan a medir hitos directos de subasta y liquidación (*Lotes ganados*, *Piezas raras liquidadas*, *Encargos VIP completados*, *Falsificaciones descartadas al pujar*).
  - La **Rama 3 del Árbol** (*"Tasación y Reliquias"*) potencia el valor de liquidación directa post-subasta, recupera parte del valor en piezas dañadas al liquidarlas, aumenta la probabilidad de Reliquias y multiplica la recompensa de Encargos VIP.
  - El desbloqueo de **Puerto** (Capítulo 8) queda guiado de forma natural por el progreso lineal de Capítulos de Historia, eliminando la condición bloqueante de contratar 4 empleados de tienda.
- **Sincronización con Motor de Reglas (`rules.ts` y pruebas unitarias)**:
  - Actualizar las funciones de reglas puras y sus pruebas unitarias para validar liquidación directa sin Tienda, desbloqueo de capítulos/puertos, multiplicadores decrecientes y duelos de Boss por Beneficio Neto.

### Mapeo Interactivo de Componentes

- **Intro Overlay Narrativo**: Se muestra al arrancar una run nueva (y rejugable desde Historia); avanza diálogo de Marcos con botón claro hasta centrar al usuario en el Mapa de Capítulos.
- **Mapa Interactivo de Capítulos**: Renderizado dinámico con nodos conectables; hacer clic en el capítulo activo abre/enfoca su tarjeta de misiones y el botón principal para saltar a la Subasta correspondiente o al Duelo contra el Boss.
- **Lienzo Vectorial HiDPI del Trastero**: Escucha eventos de puntero unificados (`pointerdown` / `pointermove`), proyecta el cono de luz pálida de la linterna de Alma y dibuja tarjetas/etiquetas nítidas sobre cada objeto descubierto en el lote para que el jugador reconozca al instante nombre, categoría y si es sospechoso de trampa.
- **Menú Unificado (`☰ Menú`)**: Centraliza acceso rápido a Álbum, 75 Misiones, Historial de Subastas, Prestigio, Recompensa Diaria, controles de Audio/Música, Pantalla Completa y Guardado/Reinicio.
