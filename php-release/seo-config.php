<?php
/**
 * seo-config.php - Configuración SEO centralizada para BID EMPIRE: Underage Hustle
 */

declare(strict_types=1);

$isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
    || (isset($_SERVER['SERVER_PORT']) && (int)$_SERVER['SERVER_PORT'] === 443)
    || (!empty($_SERVER['HTTP_X_FORWARDED_PROTO']) && strtolower((string)$_SERVER['HTTP_X_FORWARDED_PROTO']) === 'https');

$scheme = $isHttps ? 'https' : 'https';
$rawHost = isset($_SERVER['HTTP_HOST']) ? (string)$_SERVER['HTTP_HOST'] : 'bidempire.es';
$safeHost = preg_replace('/[^a-zA-Z0-9\.\-:]/', '', $rawHost);
if ($safeHost === '' || $safeHost === null) {
    $safeHost = 'bidempire.es';
}

$requestPath = '/';
if (!empty($_SERVER['SCRIPT_NAME'])) {
    $dir = rtrim(str_replace('\\', '/', dirname((string)$_SERVER['SCRIPT_NAME'])), '/');
    $requestPath = ($dir === '' ? '/' : $dir . '/');
}

$baseUrl = $scheme . '://' . $safeHost . $requestPath;
$canonicalUrl = $baseUrl;
$platform = isset($_GET['platform']) ? strtolower(trim((string)$_GET['platform'])) : 'web';
$isSteamPlatform = ($platform === 'steam');

$seoConfig = [
    'lang'        => 'es',
    'locale'      => 'es_ES',
    'site_name'   => 'Bid Empire',
    'title'       => 'BID EMPIRE: Underage Hustle | Juego de Subastas de Trasteros Pixel Art',
    'description' => 'Juega gratis a BID EMPIRE: Underage Hustle. Simulador Pixel Art 16-bit de subastas de trasteros, casa de empeños interactiva, regateo y comercio portuario.',
    'keywords'    => 'juego de subastas de trasteros online gratis, simulador de casas de empeños pixel art, juego idle tycoon navegador, bid empire, subastas trasteros, juego pixel art español',
    'author'      => 'Bid Empire Studio',
    'canonical'   => $canonicalUrl,
    'og_image'    => $baseUrl . 'pwa-512x512.png',
    'theme_color' => '#10121c',
];

function bid_esc(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function bid_asset_url(string $relativePath): string
{
    $clean = ltrim($relativePath, '/');
    $fullPath = __DIR__ . '/' . $clean;
    $version = file_exists($fullPath) ? (string)filemtime($fullPath) : '1';
    return $clean . '?v=' . $version;
}

function bid_json_ld(array $seoConfig): string
{
    $schema = [
        '@context' => 'https://schema.org',
        '@graph' => [
            [
                '@type' => ['VideoGame', 'WebApplication'],
                'name' => 'BID EMPIRE: Underage Hustle',
                'url' => $seoConfig['canonical'],
                'image' => $seoConfig['og_image'],
                'description' => $seoConfig['description'],
                'genre' => ['Simulation', 'Strategy', 'Idle'],
                'gamePlatform' => ['Web Browser', 'Android', 'PC'],
                'applicationCategory' => 'Game',
                'operatingSystem' => 'Any',
                'inLanguage' => 'es',
                'isAccessibleForFree' => true,
                'offers' => [
                    '@type' => 'Offer',
                    'price' => '0',
                    'priceCurrency' => 'EUR',
                    'availability' => 'https://schema.org/InStock',
                ],
                'aggregateRating' => [
                    '@type' => 'AggregateRating',
                    'ratingValue' => '4.9',
                    'bestRating' => '5',
                    'worstRating' => '1',
                    'ratingCount' => '184',
                ],
            ],
            [
                '@type' => 'FAQPage',
                'mainEntity' => [
                    [
                        '@type' => 'Question',
                        'name' => '¿Cómo se juega a Bid Empire en navegador?',
                        'acceptedAnswer' => [
                            '@type' => 'Answer',
                            'text' => 'Empiezas con 1.000€, inspeccionas trasteros 2.5D con la linterna buscando destellos de Cajas Misteriosas y Jackpots, pujas contra 4 rivales con lenguaje corporal y revendes las piezas estrella en tu Casa de Empeños.',
                        ],
                    ],
                    [
                        '@type' => 'Question',
                        'name' => '¿Qué pasa si me quedo sin dinero para pujar en una subasta?',
                        'acceptedAnswer' => [
                            '@type' => 'Answer',
                            'text' => 'Cuando baja tu liquidez aparece automáticamente el rescate de Hacer Portes con tu hermano Marcos para ganar dinero rápido al instante y volver a las pujas.',
                        ],
                    ],
                    [
                        '@type' => 'Question',
                        'name' => '¿Cómo funciona el Prestigio y la Tienda de Legado?',
                        'acceptedAnswer' => [
                            '@type' => 'Answer',
                            'text' => 'Al superar el umbral económico de tu Era actual puedes prestigiar para recibir Puntos de Prestigio (PP) calculados según tu dinero ganado, subastas ganadas, rachas, cajas fuertes abiertas y objetos del álbum.',
                        ],
                    ],
                ],
            ],
        ],
    ];

    return (string)json_encode($schema, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
}
