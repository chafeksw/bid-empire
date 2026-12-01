<?php
require_once __DIR__ . '/seo-config.php';
$styleHref = bid_asset_url('style.css');
$artSrc    = bid_asset_url('art.js');
$gameSrc   = bid_asset_url('game.js');
?>
<!DOCTYPE html>
<html lang="<?php echo bid_esc($seoConfig['lang']); ?>">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title><?php echo bid_esc($seoConfig['title']); ?></title>
  <meta name="description" content="<?php echo bid_esc($seoConfig['description']); ?>" />
  <meta name="keywords" content="<?php echo bid_esc($seoConfig['keywords']); ?>" />
  <meta name="author" content="<?php echo bid_esc($seoConfig['author']); ?>" />
  <meta name="robots" content="index, follow, max-image-preview:large" />
  <link rel="canonical" href="<?php echo bid_esc($seoConfig['canonical']); ?>" />

  <!-- PWA & Mobile Meta -->
  <meta name="theme-color" content="<?php echo bid_esc($seoConfig['theme_color']); ?>" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <meta name="apple-mobile-web-app-title" content="<?php echo bid_esc($seoConfig['site_name']); ?>" />
  <link rel="manifest" href="<?php echo bid_esc(bid_asset_url('manifest.json')); ?>" />
  <link rel="icon" type="image/png" sizes="192x192" href="pwa-192x192.png" />
  <link rel="apple-touch-icon" sizes="180x180" href="apple-touch-icon.png" />

  <!-- Open Graph -->
  <meta property="og:site_name" content="<?php echo bid_esc($seoConfig['site_name']); ?>" />
  <meta property="og:title" content="<?php echo bid_esc($seoConfig['title']); ?>" />
  <meta property="og:description" content="<?php echo bid_esc($seoConfig['description']); ?>" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="<?php echo bid_esc($seoConfig['canonical']); ?>" />
  <meta property="og:locale" content="<?php echo bid_esc($seoConfig['locale']); ?>" />
  <meta property="og:image" content="<?php echo bid_esc($seoConfig['og_image']); ?>" />

  <!-- Twitter Card -->
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="<?php echo bid_esc($seoConfig['title']); ?>" />
  <meta name="twitter:description" content="<?php echo bid_esc($seoConfig['description']); ?>" />
  <meta name="twitter:image" content="<?php echo bid_esc($seoConfig['og_image']); ?>" />

  <!-- Tipografías Pixel Art XL -->
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Silkscreen:wght@400;700&family=Space+Grotesk:wght@400;500;700&display=swap" rel="stylesheet" />

  <link rel="stylesheet" href="<?php echo bid_esc($styleHref); ?>" />

  <!-- Datos Estructurados Schema.org -->
  <script type="application/ld+json">
<?php echo bid_json_ld($seoConfig); ?>
  </script>

  <script>
    window.BID_EMPIRE_PLATFORM = <?php echo json_encode($isSteamPlatform ? 'steam' : 'web'); ?>;
  </script>
</head>
<body>
  <div id="ambient-bg"></div>

  <div id="app">
    <!-- BARRA SUPERIOR ARCADE XL -->
    <header id="topbar">
      <div class="top-group top-row-main">
        <div class="brand-badge">
          <span class="level-pill" id="ui-level">NV 1</span>
          <span class="prestige-pill" id="ui-prestige-badge" style="display:none;">I</span>
          <div class="rank-info">
            <span class="rank-title" id="ui-rank">Buscavidas Novato</span>
            <div class="xp-bar-wrap">
              <div class="xp-bar-fill" id="ui-xp-bar"></div>
            </div>
          </div>
        </div>

        <div class="money-box" id="ui-money-box">
          <span class="money-val" id="ui-money">1.000 €</span>
          <span class="money-rate" id="ui-rate">+0 €/s</span>
        </div>

        <div class="streak-pill" id="ui-streak" title="Racha de victorias consecutivas">
          🔥 x1.0
        </div>
        <div class="fever-pill" id="ui-fever" title="Fiebre de ganancias x2">
          ⚡ x2 (5:00)
        </div>
      </div>

      <div class="top-group top-row-utils">
        <div class="meter-box" id="ui-meter-box">
          <div class="meter-label">
            <span id="ui-meter-name">Sospecha</span>
            <span id="ui-meter-val">0%</span>
          </div>
          <div class="meter-track">
            <div class="meter-fill" id="ui-meter-fill"></div>
          </div>
        </div>

        <div class="top-actions">
          <button class="icon-btn btn-story-top" id="btn-story-board-top" title="Historia y Tablón de Pistas" aria-label="Historia y Pistas" onclick="openStoryBoardModal()">
            🕵️ <span class="btn-txt-hide">Pistas</span>
          </button>
          <button class="icon-btn" id="btn-daily-top" title="Recompensa Diaria" onclick="openDailyRewardModal()">🎁</button>
          <button class="icon-btn" title="Álbum de Hallazgos (48 Objetos)" onclick="openAlbumModal()">
            📖 <span class="btn-txt-hide" id="ui-album-top">0/48</span>
          </button>
          <button class="icon-btn" id="btn-prestige-top" title="Prestigio y Tienda de Legado" onclick="openPrestigeModal()">
            ⭐ <span class="btn-txt-hide" id="ui-pp-top">0 PP</span>
          </button>
          <button class="icon-btn muted-off" id="btn-music" title="Música On/Off" onclick="MusicManager.toggle()">🎵</button>
          <button class="icon-btn" id="btn-mute" title="Efectos de Sonido On/Off" onclick="toggleMute()">🔊</button>
          <button class="icon-btn" title="Guardar y Opciones" onclick="openSettingsModal()">💾</button>
        </div>
      </div>
    </header>

    <!-- BARRA DE OBJETIVO RÁPIDO SIEMPRE VISIBLE -->
    <div id="quick-objective-bar">
      <div class="quick-obj-left">
        <span class="quick-obj-title" id="quick-obj-title">🎯 Objetivo: Ganando tu primer trastero</span>
        <div class="quick-obj-prog-wrap">
          <div class="quick-obj-prog-fill" id="quick-obj-fill"></div>
        </div>
      </div>
      <div class="quick-obj-actions">
        <button class="btn btn-emerald btn-sm" id="quick-obj-btn" style="display:none;">Reclamar</button>
        <?php if (!$isSteamPlatform): ?>
        <button class="btn btn-purple btn-sm ad-slot" id="btn-fever-ad" onclick="activateFeverAd()">📺 Fiebre x2</button>
        <?php endif; ?>
      </div>
    </div>

    <!-- BANNER COMPACTO DE CAPÍTULO ACTIVO Y KARMA (SIEMPRE VISIBLE) -->
    <div id="story-active-banner">
      <button class="story-strip-main" id="btn-story-strip" onclick="openStoryBoardModal()">
        <span class="story-strip-cap" id="story-strip-cap">CAP. 1/6</span>
        <span class="story-strip-txt" id="story-strip-txt">Paga la deuda a Don Vito [0€ / 3.500€]</span>
      </button>
      <div class="story-strip-right">
        <span class="karma-badge" id="story-karma-badge" title="Medidor de Karma: Legal vs Callejero">⚖️ Neutral (0)</span>
        <button class="btn btn-gold btn-sm story-boss-cta" id="btn-story-boss-cta" style="display:none;" onclick="launchCurrentBossDuel()">⚔️ DUELO JEFE</button>
      </div>
    </div>

    <!-- ESPACIO DE TRABAJO -->
    <div id="workspace">
      <nav id="nav" aria-label="Navegación principal del juego">
        <button class="nav-btn active" data-tab="hq" onclick="switchTab('hq')">
          <span class="nav-px-ico">🏠</span>
          <span>HQ</span>
        </button>

        <button class="nav-btn" data-tab="auctions" onclick="switchTab('auctions')">
          <span class="nav-px-ico">🔨</span>
          <span>Subastas</span>
        </button>

        <button class="nav-btn" data-tab="shop" onclick="switchTab('shop')">
          <span class="nav-badge" id="badge-shop">0</span>
          <span class="nav-px-ico">🏪</span>
          <span>Tienda</span>
        </button>

        <button class="nav-btn" data-tab="skills" onclick="switchTab('skills')">
          <span class="nav-badge badge-gold" id="badge-skills">0</span>
          <span class="nav-px-ico">⚡</span>
          <span>Árbol</span>
        </button>

        <button class="nav-btn" data-tab="bazar" onclick="switchTab('bazar')">
          <span class="nav-px-ico">🛒</span>
          <span>Bazar</span>
        </button>
      </nav>

      <main id="main-content">
        <!-- PESTAÑA 1: HQ -->
        <section class="tab-pane active" id="tab-hq">
          <div class="bailout-banner" id="bailout-hq">
            <div>
              <strong>⚠️ ¡SIN LIQUIDEZ PARA SUBASTAR!</strong>
              <div class="muted">Haz portes rápidos con tu hermano Marcos para recuperar efectivo.</div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn btn-gold" onclick="doPortesConMarcos(event)">
                📦 Hacer Portes (<span class="portes-val">+60 €</span>)
              </button>
              <?php if (!$isSteamPlatform): ?>
              <button class="btn btn-purple ad-slot" onclick="doPortesBailoutAd()">
                📺 Rescate x3 (<span class="portes-ad-val">+180 €</span>)
              </button>
              <?php endif; ?>
            </div>
          </div>

          <div class="lobby-stage-card">
            <canvas id="hq-lobby-canvas" data-testid="hq-lobby-canvas" width="720" height="210"></canvas>
            <div class="lobby-live-bar">
              <div class="muted"><strong>EN VIVO:</strong> Lotes llegando al patio • Subastador y rivales listos</div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button class="btn btn-purple btn-sm" id="btn-lobby-story" onclick="openStoryBoardModal()">🕵️ Tablón Historia</button>
                <button class="btn btn-cyan btn-sm" id="btn-lobby-bazar" onclick="switchTab('bazar')">🛒 Skins &amp; PvP Beta</button>
              </div>
            </div>
          </div>

          <div class="story-banner" id="hq-story-banner">
            <div>
              <div class="story-kicker" id="hq-story-kicker">CAPÍTULO 1 / 6 • LA DEUDA DEL GARAJE</div>
              <div style="font-weight:700;font-size:16px;" id="hq-story-title">Paga 3.500 € a Don Vito</div>
              <div class="muted" id="hq-story-desc">Don Vito os prestó la furgoneta y el primer fajo. Salda la deuda antes de 8 subastas para recuperar los papeles y seguir la pista del Reloj Maestro.</div>
            </div>
            <button class="btn btn-gold btn-sm" id="btn-story-action" onclick="openStoryBoardModal()">🕵️ Historia / Pistas</button>
          </div>

          <div class="hero-banner">
            <div>
              <div class="era-row">
                <span class="brand-kicker">BID EMPIRE • 16-BIT EDITION</span>
                <span class="tag tag-relic" id="hq-era-badge">Era 0</span>
              </div>
              <h2 class="hero-title" id="hq-phase-title">Fase 1: El Buscavidas Clandestino</h2>
              <p class="muted hero-desc" id="hq-phase-desc">
                Empiezas con 1.000€. Explora trasteros 2.5D, busca Cajas Misteriosas y Jackpots, y ahorra para abrir tu Casa de Empeños.
              </p>
            </div>
            <div class="hero-actions">
              <button class="btn btn-gold btn-lg" id="btn-hq-go-auctions" onclick="switchTab('auctions')">🔨 Ir a Subastas</button>
              <button class="btn btn-cyan" onclick="openAlbumModal()">📖 Álbum (<span id="hq-album-count">0/48</span>)</button>
            </div>
          </div>

          <div class="grid-2 section-gap">
            <div class="card">
              <div class="card-header">
                <div class="card-title">📋 Contratos Rápidos</div>
                <span class="tag tag-rare" id="hq-missions-count">0 activas</span>
              </div>
              <div id="hq-missions-list" class="stack-sm"></div>
            </div>

            <div class="card">
              <div class="card-header">
                <div class="card-title">🎯 Próximo Gran Hito</div>
              </div>
              <div id="hq-milestone-box" class="stack-md"></div>
            </div>
          </div>

          <div class="grid-2">
            <div class="card">
              <div class="card-header">
                <div class="card-title">📊 Estadísticas del Imperio</div>
                <span class="tag tag-rare" id="hq-global-mult">Mult: x1.00</span>
              </div>
              <div class="stat-row"><span class="muted">💰 Ganado en esta Era</span><strong id="st-earned">0 €</strong></div>
              <div class="stat-row"><span class="muted">🔨 Subastas Ganadas / Jugadas</span><strong id="st-auctions">0 / 0</strong></div>
              <div class="stat-row"><span class="muted">🔥 Racha Actual / Mejor</span><strong id="st-streak" class="txt-orange">0 / 0</strong></div>
              <div class="stat-row"><span class="muted">📖 Bono Álbum (48 objetos)</span><strong id="st-album-bonus" class="txt-emerald">+0%</strong></div>
              <div class="stat-row"><span class="muted">🔒 Cajas Fuertes Abiertas</span><strong id="st-safes">0</strong></div>
              <div class="stat-row"><span class="muted">⭐ Puntos de Prestigio (PP)</span><strong id="st-pp" class="txt-purple">0 PP</strong></div>
            </div>

            <div class="card">
              <div class="card-header">
                <div class="card-title">🏆 Vitrina de Reliquias (HQ)</div>
                <span class="muted">Bonos globales permanentes</span>
              </div>
              <div class="grid-2" id="hq-relics-grid"></div>
            </div>
          </div>
        </section>

        <!-- PESTAÑA 2: SUBASTAS -->
        <section class="tab-pane" id="tab-auctions">
          <div id="auction-selector">
            <div class="bailout-banner" id="bailout-auc">
              <div>
                <strong>⚠️ ¡SIN EFECTIVO PARA PUJAR!</strong>
                <div class="muted">Ayuda a Marcos con un porte rápido para volver a las pujas.</div>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button class="btn btn-gold" onclick="doPortesConMarcos(event)">
                  📦 Hacer Portes (<span class="portes-val">+60 €</span>)
                </button>
                <?php if (!$isSteamPlatform): ?>
                <button class="btn btn-purple ad-slot" onclick="doPortesBailoutAd()">
                  📺 Rescate x3 (<span class="portes-ad-val">+180 €</span>)
                </button>
                <?php endif; ?>
              </div>
            </div>

            <div class="guide-strip">
              <strong class="txt-gold">💡 Categorías:</strong>
              <span class="guide-chip">🛠️ Herramientas</span>
              <span class="guide-chip">🕹️ Juguetes</span>
              <span class="guide-chip txt-cyan">📱 Electrónica</span>
              <span class="guide-chip txt-amber">🏺 Antigüedades</span>
              <span class="guide-chip txt-purple">🖼️ Arte</span>
              <span class="guide-chip txt-gold">💎 Lujo</span>
              <span class="guide-chip txt-emerald">📦 ? Misterio</span>
            </div>

            <div class="selector-head">
              <div>
                <h2 class="selector-title" id="auc-era-header">Sala de Subastas</h2>
                <div class="muted">Ilumina los destellos dorados 🔦 • Cajas ? son sorpresa • ¡Busca Jackpots!</div>
              </div>
              <div class="tag tag-rare" id="auc-level-tag">Nivel: 1 / 10</div>
            </div>

            <div class="grid-3" id="locations-grid"></div>
          </div>

          <!-- SALA EN VIVO -->
          <div id="auction-arena">
            <div class="arena-top">
              <div class="arena-title-group">
                <button class="btn btn-sm" id="btn-leave-arena" onclick="abandonAuction()">← Salir</button>
                <div>
                  <div class="arena-loc-name" id="arena-loc-name">Trastero #104</div>
                  <div class="muted" id="arena-loc-sub">Lote estándar</div>
                </div>
              </div>
              <div class="event-banner" id="arena-event-banner"></div>
              <span class="phase-pill phase-inspect" id="arena-phase-pill">INSPECCIÓN: 7.0s</span>
            </div>

            <!-- PANEL IZQUIERDO (PC) / CONTROLES DE PUJA (MÓVIL) -->
            <div class="arena-left">
              <div class="auction-summary-strip" id="arena-summary-strip">
                <div class="sum-cell">
                  <span class="sum-lbl">💰 Saldo</span>
                  <strong class="sum-val txt-gold" id="sum-balance">1.000 €</strong>
                </div>
                <div class="sum-cell">
                  <span class="sum-lbl">🔨 Puja</span>
                  <strong class="sum-val" id="sum-bid">60 €</strong>
                </div>
                <div class="sum-cell">
                  <span class="sum-lbl">💲 Visto</span>
                  <strong class="sum-val txt-emerald" id="sum-seen-val">Sin Tasador</strong>
                </div>
              </div>

              <div class="card card-compact" id="arena-rivals-card">
                <div class="card-header">
                  <span class="panel-mini-title">👥 Rivales en Sala</span>
                  <span class="muted" id="arena-bodylang-tag">Pers: ???</span>
                </div>
                <div class="rivals-list" id="rivals-list"></div>
              </div>

              <div class="bid-controls" id="arena-controls-panel">
                <div class="auctioneer-box">
                  <div class="auctioneer-avatar" id="auctioneer-avatar">👨‍⚖️</div>
                  <div class="auctioneer-text-wrap">
                    <div class="auctioneer-kicker">Subastador</div>
                    <div class="auctioneer-speech" id="auctioneer-speech">¡Inspeccionen el lote!</div>
                  </div>
                </div>

                <div id="arena-bidding-ui" class="stack-sm">
                  <div class="bid-readout-row">
                    <div>
                      <div class="bid-thermo-row">
                        <span class="muted">Puja Actual</span>
                        <span class="tag tag-common" id="arena-bid-thermo">🟢 Ganga</span>
                      </div>
                      <div class="big-bid-num" id="arena-current-bid">60 €</div>
                    </div>
                    <div class="bid-leader-col">
                      <div class="muted" id="arena-gavel-label">Inspeccionando...</div>
                      <div class="leader-name" id="arena-leader-tag">Nadie lidera</div>
                    </div>
                  </div>

                  <div class="gavel-track">
                    <div class="gavel-fill" id="arena-gavel-bar"></div>
                  </div>

                  <button class="btn btn-emerald btn-lg bid-thumb-btn" id="btn-skip-inspect" onclick="skipInspection()">
                    🔨 EMPEZAR SUBASTA [S]
                  </button>

                  <div class="bid-btn-row">
                    <button class="btn btn-gold btn-lg flex-2 bid-thumb-btn" id="btn-place-bid" onclick="playerBidMin()">
                      🔨 PUJAR (<span id="btn-bid-amount">60 €</span>)
                    </button>
                    <button class="btn btn-coral flex-1 bid-thumb-btn" id="btn-pass-bid" onclick="playerFold()">
                      Retirarse
                    </button>
                  </div>

                  <div class="custom-bid-box">
                    <div class="custom-bid-head">
                      <span class="muted">Contraoferta Táctica (Intimida rivales)</span>
                      <span id="custom-bid-preview" class="txt-gold">0 €</span>
                    </div>
                    <input type="range" class="range-input" id="custom-bid-range" min="0" max="100" value="0" oninput="syncCustomBidFromRange()" />
                    <div class="quick-mult-row">
                      <button class="btn btn-sm" onclick="quickAddBid(50)">+50€</button>
                      <button class="btn btn-sm" onclick="quickAddBid(250)">+250€</button>
                      <button class="btn btn-sm" onclick="quickAddBid(1000)">+1K€</button>
                      <button class="btn btn-sm" onclick="setQuickCustomBid('step5')">+5x</button>
                      <button class="btn btn-sm btn-coral" onclick="setQuickCustomBid('allin')">ALL-IN</button>
                    </div>
                    <div class="custom-bid-row">
                      <input type="text" inputmode="decimal" class="num-input" id="custom-bid-input" placeholder="Ej: 250, 15K" oninput="syncCustomBidFromInput()" />
                      <button class="btn btn-emerald" id="btn-custom-bid" onclick="playerBidCustom()">PUJAR CIFRA</button>
                    </div>
                  </div>
                </div>

                <div id="arena-result-ui" class="result-stack"></div>
              </div>
            </div>

            <!-- PANEL DERECHO (PC) / CANVAS PRIMERO (MÓVIL) -->
            <div class="arena-right">
              <div class="inspect-giant-banner" id="inspect-giant-banner">
                🔦 MUEVE LA LINTERNA PARA DESCUBRIR OBJETOS (<span id="hud-detected-count">0 / 0</span>)
              </div>

              <div class="battery-bar-row" id="inspect-battery-row">
                <span>🔋 Batería Linterna</span>
                <div class="battery-track">
                  <div class="battery-fill" id="inspect-battery-bar" style="width:100%;"></div>
                </div>
                <strong id="inspect-battery-val">100%</strong>
              </div>

              <div class="canvas-wrap" id="canvas-wrap">
                <canvas id="warehouse-canvas" data-testid="warehouse-canvas"></canvas>
                <div class="canvas-hand-hint" id="canvas-hand-hint">👆</div>
              </div>

              <div class="notes-strip" id="arena-notes-strip"></div>
              <div class="skills-bar" id="active-skills-bar"></div>
            </div>
          </div>
        </section>

        <!-- PESTAÑA 3: TIENDA ULTRA-INTERACTIVA -->
        <section class="tab-pane" id="tab-shop">
          <div id="shop-locked-view" class="card shop-locked-card">
            <div class="shop-locked-ico">🏪</div>
            <h2>Casa de Empeños Cerrada</h2>
            <p class="muted" id="shop-locked-desc">
              Compra tu local legal por <strong>15.000 €</strong> para negociar con clientes impredecibles, limpiar daños en el Taller, tasar marcas con Lupa y contratar empleados.
            </p>
            <button class="btn btn-gold btn-lg" id="btn-buy-shop" onclick="buyShop()">
              🏪 Comprar Local (<span id="shop-buy-cost-lbl">15.000 €</span>)
            </button>
          </div>

          <div id="shop-unlocked-view" class="shop-unlocked-wrap">
            <div class="vip-contract-card" id="vip-contract-card"></div>

            <div class="shop-top-head">
              <div class="shop-room-tabs" id="shop-room-tabs">
                <button class="btn active-room" data-room="counter" onclick="switchShopRoom('counter')">🤝 1. Mostrador</button>
                <button class="btn" data-room="repair" onclick="switchShopRoom('repair')">🔧 2. Taller</button>
                <button class="btn" data-room="appraise" onclick="switchShopRoom('appraise')">🔍 3. Tasación</button>
                <button class="btn" data-room="rental" onclick="switchShopRoom('rental')">💎 4. Alquiler VIP</button>
              </div>
              <div class="shop-tags-row">
                <span class="tag tag-rare" id="shop-cap-tag">Stock: 0 / 8</span>
                <span class="tag tag-epic" id="shop-rent-tag">VIP: 0 / 0</span>
                <span class="tag tag-relic" id="shop-passive-tag">Pasivo: +0 €/s</span>
              </div>
            </div>

            <div id="shop-room-stage" class="shop-stage-grid">
              <div class="card" id="shop-room-interactive"></div>
              <div class="card" id="shop-room-employee"></div>
            </div>

            <div>
              <h3 class="shop-sub-title">📦 Piezas Estrella en Almacén (Toca una pieza para trabajar en ella)</h3>
              <div class="grid-3" id="shop-items-grid"></div>
            </div>
          </div>
        </section>

        <!-- PESTAÑA 4: ÁRBOL DE HABILIDADES -->
        <section class="tab-pane no-pad" id="tab-skills">
          <div id="tree-viewport">
            <div id="tree-world">
              <svg id="tree-lines" width="2400" height="1800"></svg>
              <div id="tree-nodes"></div>
            </div>
          </div>

          <div class="tree-controls">
            <button class="icon-btn" onclick="zoomTree(1.2)" title="Acercar">+</button>
            <button class="icon-btn" onclick="zoomTree(0.83)" title="Alejar">−</button>
            <button class="icon-btn" onclick="centerTree()" title="Centrar Árbol">⌖ Centrar</button>
            <button class="icon-btn txt-gold" onclick="focusNextAffordableSkill()" title="Ir a mejora disponible">🎯</button>
          </div>

          <div id="node-inspector">
            <div class="insp-head">
              <div>
                <div class="insp-title" id="insp-title">Selecciona un nodo</div>
                <div class="muted" id="insp-branch">Rama</div>
              </div>
              <span class="tag tag-common" id="insp-lvl">Nv 0</span>
            </div>
            <div class="insp-desc" id="insp-desc">Arrastra o haz pinch para explorar las 4 ramas conectadas.</div>
            <div class="insp-warn" id="insp-liquidity-warn">
              ⚠️ Sin liquidez para subastar si compras esto ahora
            </div>
            <div class="insp-foot">
              <span class="insp-eff" id="insp-effect"></span>
              <button class="btn btn-gold" id="insp-buy-btn" onclick="buySelectedSkill()">Mejorar</button>
            </div>
          </div>
        </section>

        <!-- PESTAÑA 5: BAZAR, SKINS Y SUBASTAS MULTIJUGADOR PVP BETA -->
        <section class="tab-pane" id="tab-bazar">
          <div id="bazar-content"></div>
        </section>
      </main>
    </div>
  </div>

  <!-- INDICADOR GUÍA ANIMADO ("¿QUÉ HAGO AHORA?") -->
  <div id="guide-pointer">👇</div>

  <!-- FOCUS SPOTLIGHT Y FLECHA GIGANTE -->
  <div id="spotlight-ring"></div>
  <div id="spotlight-arrow">👇</div>

  <!-- PANEL RPG EN PANTALLA GRANDE PARA MARCOS Y PERSONAJES (#marcos-rpg-overlay) -->
  <aside id="marcos-rpg-overlay" aria-live="polite">
    <div class="marcos-rpg-inner">
      <div class="marcos-portrait-wrap">
        <canvas id="marcos-portrait" width="96" height="96"></canvas>
      </div>
      <div class="marcos-rpg-content">
        <div class="marcos-head">
          <div>
            <span class="marcos-name" id="marcos-speaker-name">🧢 MARCOS • TU HERMANO MAYOR</span>
            <span class="tag tag-relic" id="marcos-step-tag">PASO 1 / 4</span>
          </div>
          <button class="btn btn-sm" id="btn-marcos-dismiss" onclick="dismissMarcos()" title="Saltar tutorial">Saltar ✕</button>
        </div>
        <div id="marcos-text" class="marcos-text"></div>
        <div id="rpg-choices-row" class="rpg-choices-row" style="display:none;"></div>
        <div class="marcos-foot" id="marcos-foot-row">
          <span class="tag tag-epic" id="marcos-pause-tag">⏸️ JUEGO EN PAUSA</span>
          <button class="btn btn-gold btn-lg" id="btn-marcos-next" onclick="advanceMarcos()">¡ENTENDIDO! 👉</button>
        </div>
      </div>
    </div>
  </aside>

  <!-- BARRA ADMIN (F9 / Opciones) -->
  <div id="admin-bar">
    <strong class="admin-label">🛠️ ADMIN:</strong>
    <button class="btn btn-gold btn-sm" onclick="adminAddCash(10000)">+10K €</button>
    <button class="btn btn-emerald btn-sm" onclick="adminMulCash(100)">x100 €</button>
    <button class="btn btn-cyan btn-sm" onclick="adminMaxSkills()">Maxear Árbol</button>
    <button class="btn btn-purple btn-sm" onclick="adminUnlockShopAndPort()">Tienda + 10 Niveles</button>
    <button class="btn btn-purple btn-sm" onclick="adminAddLegacyPP(50)">+50 PP Legado</button>
    <button class="btn btn-sm" onclick="toggleAdminMode(false)">Cerrar</button>
  </div>

  <canvas id="confetti-canvas"></canvas>
  <div id="float-layer"></div>
  <div id="modal-backdrop"><div id="modal-box"></div></div>

  <!-- FICHA EDITORIAL SEO PARA GOOGLE (INDEXABLE SIN MOLESTAR AL JUGADOR) -->
  <section id="seo-editorial" aria-label="Guía oficial del juego Bid Empire">
    <div class="seo-container">
      <div class="seo-top-bar">
        <div>
          <h1 class="seo-h1">BID EMPIRE: Underage Hustle — Juego de Subastas de Trasteros Pixel Art 16-Bit</h1>
          <p class="seo-lead">
            Simulador gratuito de subastas de trasteros, casa de empeños interactiva y comercio portuario en navegador. Sin descargas, en español y compatible con móvil y PC.
          </p>
        </div>
        <a href="#app" class="btn btn-gold">⬆️ Volver al Juego</a>
      </div>

      <div class="seo-grid">
        <article class="seo-card">
          <h2>Cómo jugar a Bid Empire</h2>
          <p>
            Comienzas con <strong>1.000€ secretos</strong> y la ayuda de tu hermano mayor Marcos en un simulador de casas de empeños pixel art lleno de estrategia y humor.
          </p>
          <h3>1. Inspecciona con la linterna</h3>
          <p>
            Ilumina los trasteros 2.5D antes de que cierre la persiana. Busca los destellos dorados ocultos, distingue Cajas Misteriosas (?) y localiza Jackpots antes que tus rivales.
          </p>
          <h3>2. Puja con cabeza y lee rivales</h3>
          <p>
            Observa las reacciones de los 4 compradores en sala, usa habilidades activas como el Escáner o el Sabotaje y abre Cajas Fuertes con la ganzúa sin límite de tiempo.
          </p>
        </article>

        <article class="seo-card">
          <h2>Guía de Subastas y Trasteros</h2>
          <ul>
            <li><strong>10 Escenarios 2.5D:</strong> Desde trasteros de barrio y garajes vintage hasta subastas secretas de contenedores y flotas portuarias.</li>
            <li><strong>4 Salas de Tienda Interactivas:</strong> Regatea frente a clientes en el Mostrador, repara manchas en el Taller, autentica 3 sellos con la Lupa y alquila en Vitrina VIP.</li>
            <li><strong>Álbum de 48 Reliquias y Objetos:</strong> Cada nuevo hallazgo suma un +5% de valor global permanente.</li>
            <li><strong>Prestigio y Tienda de Legado:</strong> Reinicia al completar cada Era para obtener Puntos de Prestigio (PP) según tus estadísticas reales.</li>
          </ul>
        </article>

        <article class="seo-card">
          <h2>Características del Juego Pixel Art</h2>
          <details class="seo-faq-item" open>
            <summary>¿Es gratis este juego idle tycoon de navegador?</summary>
            <p>Sí, puedes jugar completamente gratis desde el navegador de tu móvil o PC, con guardado automático local y soporte PWA instalable.</p>
          </details>
          <details class="seo-faq-item">
            <summary>¿Qué ocurre si pierdo todo mi dinero pujando?</summary>
            <p>Nunca te quedas bloqueado: cuando baja tu liquidez aparece la opción de Hacer Portes con Marcos para ganar dinero rápido al instante.</p>
          </details>
          <details class="seo-faq-item">
            <summary>¿Cómo desbloqueo los contenedores del Puerto?</summary>
            <p>Compra tu Casa de Empeños por 15.000€ y contrata a los 4 empleados especialistas en Mostrador, Taller, Tasación y Alquiler VIP.</p>
          </details>
        </article>
      </div>

      <footer class="seo-footer-bar">
        BID EMPIRE: Underage Hustle • Juego Pixel Art 16-Bit de Subastas y Casas de Empeños Online Gratis
      </footer>
    </div>
  </section>

  <script defer src="<?php echo bid_esc($artSrc); ?>"></script>
  <script defer src="<?php echo bid_esc($gameSrc); ?>"></script>
</body>
</html>
