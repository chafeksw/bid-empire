# BID EMPIRE: Public Release, AdSense Readiness & Multi-Platform AdManager

Preparación integral cara al público de **BID EMPIRE: Underage Hustle** para aprobación de **Google AdSense (Nominalia)** y distribución en portales web (**Poki**, **CrazyGames** y entorno local), conservando intactos al 100% el diseño visual, las fórmulas económicas, los 10 Capítulos de Historia, los 16 Bots, el Árbol de Habilidades con coste escalado en PH, el resumen post-subasta, las 75 misiones, la habitación de CASA y la adaptación móvil/PC.

---

### User Review & Critical Decisions

> [!IMPORTANT]
> Las siguientes decisiones han sido confirmadas tras tus respuestas y guiarán la implementación completa sin modificar mecánicas ni estética del juego:

- **Limpieza pública del menú de Ajustes**: Se oculta el botón `🛠️ Admin` del menú público de Opciones (`?`) para evitar confusión en jugadores reales, manteniendo el atajo interno `F9` para depuración y limpiando restos obsoletos en metadatos de rastreo.
- **Titular y contacto legal**: Los apartados de **Aviso Legal**, **Política de Privacidad** y **Política de Cookies** mostrarán el dominio `bidempire.es` y el correo de contacto `shuageydmonkey@gmail.com`.
- **Ubicación del acceso "ℹ️ Guía y Legal"**: El botón discreto se integrará únicamente dentro del menú de **Ajustes (`?`)**, preservando libre de ruido la pantalla principal del HQ y el marco `16:9`.
- **Alcance del AdManager multiplataforma**: Todos los anuncios bonificados del juego (Fiebre x1.35, Efectivo HQ / Rescate urgente, Botín +20%, Escáner Rayos X, Opinión de experto y Segunda oportunidad en Caja Fuerte) pasarán por el gestor unificado según el proveedor activo.

---

### 1. Overview & Core Concept

- **What It Does**: Convierte la versión final del juego en un producto listo para publicación web abierta y revisión automática/manual de Google AdSense, añadiendo texto indexable real, marco legal RGPD completo, `ads.txt`, limpieza de controles de desarrollo visibles y un adaptador unificado de anuncios con recompensas para AdSense H5 Games Ads, Poki, CrazyGames y simulador local.
- **Target Audience / Persona**: Jugadores web en escritorio y móvil horizontal que acceden desde Nominalia (`bidempire.es`), Poki o CrazyGames, así como revisores de Google AdSense y crawlers de buscadores.
- **Key Value**: Evita rechazos de AdSense por "pantalla sin contenido editorial ni políticas legales", respeta la experiencia inmersiva `16:9` sin banners invasivos y permite compilar paquetes listos para subir con un solo comando por plataforma.

---

### 2. User Experience & Visual Design

- **Key User Flows**:
  1. **Indexación y Carga Limpia**: Buscadores y bots de AdSense leen un `<title>` descriptivo, metadatos OpenGraph/Twitter completos, datos estructurados y un bloque semántico `<noscript>` / accesible fuera del flujo visual del canvas `16:9` con la guía real del juego y enlaces informativos, sin alterar ni un píxel del viewport para el jugador.
  2. **Consulta de Guía y Legal desde Ajustes**: El jugador abre el icono `?` en la barra superior (donde ya no aparece el botón público de Admin) y pulsa **"ℹ️ Guía y Legal"**. Se abre un modal oscuro limpio con 4 pestañas navegables (**Guía del Juego**, **Aviso Legal**, **Política de Privacidad** y **Política de Cookies**), totalmente responsive tanto en PC como en móvil horizontal.
  3. **Reproducción de Anuncios Bonificados**: Al pulsar cualquier botón de recompensa (Fiebre, Efectivo HQ, Rescate, +20% Botín, Rayos X, Opinión de experto o Reintento de Caja), el núcleo del juego invoca el gestor multiplataforma: en **Nominalia/AdSense** dispara `adBreak` (H5 Games Ads) con fallback seguro; en **Poki** coordina `PokiSDK.rewardedBreak()`; en **CrazyGames** invoca `CrazyGames.SDK.ad.requestAd('rewarded')`; y en local ejecuta un simulador visual limpio de 1.5 segundos.
- **Visual Identity & Theme**:
  - *Aesthetic Direction*: Misma estética vectorial limpia y arcade oscuro del juego, sin introducir tarjetas flotantes externas ni romper la proporción `16:9`.
  - *Color Palette & Mood*: Fondo oscuro nocturno (`#12121e`), superficies de modal (`#1a1c2e`), acento dorado (`#f59e0b`) para pestaña activa y acciones principales, texto de alta legibilidad (`#f8fafc` / `#a8b8d8`) y bordes sutiles.
  - *Typography & Hierarchy*: `Plus Jakarta Sans` para encabezados y pestañas legales, `DM Sans` para lectura cómoda de la guía de más de 500 palabras y textos legales, y `JetBrains Mono` para contadores o identificadores.
  - *Component Styling & Layout*: Modal compacto con barra superior de 4 pestañas horizontales (adaptables en móvil con scroll suave si es necesario) y área de lectura con scroll interno controlado para no desbordar pantallas horizontales pequeñas.
- **Interactive Feedback & Motion**: Cambio instantáneo de pestaña con feedback sonoro/háptico del juego, barra de progreso fluida de 1.5s en el modo `mock`, pausa/reanudación de audio al reproducir anuncios reales y notificación flotante tras otorgar cada recompensa.

---

### 3. Key Product Decisions & Trade-Offs

- **Puente Tipado entre Bundler y Motor del Juego**:
  - *Chosen Approach*: Crear el `AdManager` en TypeScript leyendo `import.meta.env.VITE_AD_PROVIDER` durante el empaquetado de Vite y exponer una interfaz puente global que consume el motor del juego en tiempo de ejecución.
  - *Why*: La variable `VITE_AD_PROVIDER` solo es inyectada por Vite dentro del código compilado de la aplicación, no en scripts estáticos servidos directamente; el puente permite compilar distintas variantes (`adsense`, `poki`, `crazygames`, `mock`) sin reescribir la lógica interna de subastas ni perder seguridad de tipos.
  - *Alternatives Considered*: Migrar todo el motor monolítico a módulos ES antes de lanzar, descartado para garantizar estabilidad del 100% de las mecánicas ya probadas.
- **Contenido Indexable Fuera de Pantalla vs. Scroll Visible Bajo el Canvas**:
  - *Chosen Approach*: Mantener la vista interactiva fijada al 100% del viewport (especialmente crítica en móvil horizontal para no romper la barra oculta ni el toque) y exponer la guía editorial completa tanto en bloque semántico accesible (`sr-only` + `<noscript>`) en el documento como en el modal **Guía y Legal** de 4 pestañas.
  - *Why*: Cumple con la indexación textual de rastreadores y revisores sin provocar scroll accidental durante las pujas rápidas ni encoger el canvas en PC o móvil.
- **Limpieza Pública sin Pérdida de Mantenimiento**:
  - *Chosen Approach*: Retirar únicamente el botón visible de Admin en Ajustes y limpiar directivas obsoletas en el archivo de rastreo, manteniendo intacto `F9` para pruebas internas si fuese necesario.
  - *Why*: El usuario común ve un producto limpio y profesional; el desarrollador conserva acceso rápido para verificar balances si lo precisa.

---

### 4. Technical Architecture & Data Strategy *(Technical Reference)*

- **Architecture & Component Diagram**:

```text
┌────────────────────────────────────────────────────────────────────────────┐
│                   VITE BUILD & PLATFORM ENV SELECTION                      │
│  npm run build:nominalia  ──▶ VITE_AD_PROVIDER=adsense  ──▶ dist-nominalia │
│  npm run build:poki       ──▶ VITE_AD_PROVIDER=poki     ──▶ dist-poki      │
│  npm run build:crazygames ──▶ VITE_AD_PROVIDER=crazygames ▶ dist-crazygames│
│  npm run build / dev      ──▶ VITE_AD_PROVIDER=mock     ──▶ dist           │
└───────────────────────────────┬────────────────────────────────────────────┘
                                │ (base: './' + relative assets + ads.txt)
                                ▼
┌────────────────────────────────────────────────────────────────────────────┐
│                     ENTRY SHELL & ADAPTER BRIDGE                           │
│  ┌───────────────────────────────────┐   ┌──────────────────────────────┐  │
│  │ Document SEO + <noscript> Guide   │   │ Typed Multi-Platform AdMgr   │  │
│  │ · Title, OG, Twitter, JSON-LD     │   │ · Reads VITE_AD_PROVIDER     │  │
│  │ · Semantic Game Guide (500+ wds)  │   │ · Normalizes fever/cash/20%/ │  │
│  └───────────────────────────────────┘   │   xray/expert/safe_retry     │  │
│                                          │ · Bridges via global window  │  │
│                                          └──────────────┬───────────────┘  │
└─────────────────────────────────────────────────────────┼──────────────────┘
                                                          │
        ┌─────────────────────────┬───────────────────────┴────────────────┐
        ▼                         ▼                                        ▼
┌───────────────┐       ┌──────────────────┐                     ┌──────────────────┐
│ AdSense (H5)  │       │ Poki / CrazyGames│                     │ Mock (1.5s Local)│
│ window.adBreak│       │ PokiSDK / CG SDK │                     │ Clean Web Modal  │
│ + safe fallbk │       │ init & gameplay  │                     │ w/ Progress Bar  │
└───────────────┘       │ start/stop hooks │                     └──────────────────┘
                        └──────────────────┘
                                                          ▲
┌─────────────────────────────────────────────────────────┴──────────────────┐
│                         GAME RUNTIME & PUBLIC UI                           │
│  · Settings (?) Modal ─▶ Hidden Admin Btn · Discreet "ℹ️ Guía y Legal" Btn │
│  · Legal & Guide Modal (4 Tabs): Guía (500+ words) | Legal | RGPD | Cookies│
│  · Auction / HQ / Safe Handlers ─▶ Unified AdManager & Gameplay Lifecycle  │
└────────────────────────────────────────────────────────────────────────────┘
```

- **Data Model & State**:
  - **Proveedor Activo**: Determinado en tiempo de compilación (`'adsense' | 'poki' | 'crazygames' | 'mock'`) y validado en tiempo de ejecución para detectar si el SDK externo correspondiente está cargado antes de invocar anuncios reales.
  - **Tipos de Recompensa Soportados**: Mapeo explícito de los identificadores principales solicitados (`'fever'`, `'cash'`, `'bonus_20'`) y alias directos de cada colocación del juego (`'hq_cash_ad'`, `'rescue_ad'`, `'auction_loot_20'`, `'xray_scan'`, `'expert_opinion'`, `'safe_retry'`), manteniendo compatibilidad total con todos los botones existentes.
  - **Ciclo de Vida de Juego (`gameplayStart` / `gameplayStop`)**: Sincronizado con los cambios reales de estado activo (inicio de subasta / inspección, fin o abandono de subasta, apertura de modales de anuncios) para cumplir con las certificaciones de Poki y CrazyGames.
  - **Estado de Privacidad y Guardado**: El progreso persiste exclusivamente en `localStorage` del navegador sin envío a servidores propios, reflejado de forma transparente en las pestañas de Privacidad y Cookies bajo `bidempire.es` / `shuageydmonkey@gmail.com`.
- **Interactive Component & State Mapping**:
  - **Menú de Ajustes (`?`)**: Muestra el estado de campaña, música propia, efectos, háptica, reinicio y el botón **"ℹ️ Guía y Legal"**, suprimiendo el botón visible de Admin.
  - **Modal de Guía y Legal (4 Pestañas)**: Al pulsar una pestaña se actualiza el estado activo de la vista modal, inyectando al instante la guía completa de +500 palabras (historia con Marcos, linterna/UV, gestión de presupuestos frente a los 16 rivales y los 10 Bosses), Aviso Legal, Privacidad RGPD o Política de Cookies en el idioma seleccionado o español claro listo para AdSense.
  - **Gestor de Anuncios**: Silencia/pausa la música y audio del juego durante la reproducción del anuncio real (`beforeAd` / promesa del SDK), otorga la recompensa solo si el proveedor confirma visualización completada (`adViewed` / `true`) y restaura el audio/flujo de juego (`afterAd` / `adDismissed`) con fallback seguro si el bloqueador de anuncios impide cargar el SDK.
  - **Empaquetado Portátil**: La configuración de compilación usa rutas relativas (`./`) y respeta el directorio de salida configurado en cada script (`dist-nominalia`, `dist-poki`, `dist-crazygames`) junto con el archivo `ads.txt` en la raíz pública generada.
