// ===== SERVICE WORKER PARA VIDEO DOWNLOADER PWA =====

// Versión del cache - incrementar cuando se actualice la app
const CACHE_VERSION = 'v1.0.0';
const CACHE_NAME = `video-downloader-${CACHE_VERSION}`;

// Archivos a cachear para funcionamiento offline
const STATIC_CACHE_URLS = [
    '/',
    '/index.html',
    '/styles.css',
    '/app.js',
    '/manifest.json',
    // Fuentes externas
    'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap',
    'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css'
];

// URLs que requieren conexión a internet (APIs externas)
const NETWORK_ONLY_URLS = [
    '/api/',
    'https://www.youtube.com/',
    'https://www.instagram.com/',
    'https://www.tiktok.com/',
    'https://www.facebook.com/'
];

// ===== EVENTOS DEL SERVICE WORKER =====

// Instalación del Service Worker
self.addEventListener('install', (event) => {
    console.log('[SW] Instalando Service Worker...');
    
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => {
                console.log('[SW] Cache abierto');
                return cache.addAll(STATIC_CACHE_URLS);
            })
            .then(() => {
                console.log('[SW] Archivos cacheados exitosamente');
                // Forzar la activación inmediata
                return self.skipWaiting();
            })
            .catch((error) => {
                console.error('[SW] Error al cachear archivos:', error);
            })
    );
});

// Activación del Service Worker
self.addEventListener('activate', (event) => {
    console.log('[SW] Activando Service Worker...');
    
    event.waitUntil(
        caches.keys()
            .then((cacheNames) => {
                return Promise.all(
                    cacheNames.map((cacheName) => {
                        // Eliminar caches antiguos
                        if (cacheName !== CACHE_NAME && cacheName.startsWith('video-downloader-')) {
                            console.log('[SW] Eliminando cache antiguo:', cacheName);
                            return caches.delete(cacheName);
                        }
                    })
                );
            })
            .then(() => {
                console.log('[SW] Service Worker activado');
                // Tomar control de todas las pestañas inmediatamente
                return self.clients.claim();
            })
    );
});

// Interceptar peticiones de red
self.addEventListener('fetch', (event) => {
    const request = event.request;
    const url = new URL(request.url);
    
    // Ignorar peticiones que no sean GET
    if (request.method !== 'GET') {
        return;
    }
    
    // Ignorar peticiones a extensiones del navegador
    if (url.protocol === 'chrome-extension:' || url.protocol === 'moz-extension:') {
        return;
    }
    
    event.respondWith(handleFetch(request));
});

// ===== ESTRATEGIAS DE CACHE =====

async function handleFetch(request) {
    const url = new URL(request.url);
    
    try {
        // Estrategia para archivos estáticos (Cache First)
        if (isStaticAsset(url)) {
            return await cacheFirst(request);
        }
        
        // Estrategia para APIs externas (Network Only)
        if (isNetworkOnly(url)) {
            return await networkOnly(request);
        }
        
        // Estrategia para páginas HTML (Network First con fallback)
        if (isHTMLPage(request)) {
            return await networkFirstWithFallback(request);
        }
        
        // Estrategia por defecto (Network First)
        return await networkFirst(request);
        
    } catch (error) {
        console.error('[SW] Error en handleFetch:', error);
        return await getOfflineFallback(request);
    }
}

// Cache First - Para archivos estáticos
async function cacheFirst(request) {
    const cachedResponse = await caches.match(request);
    
    if (cachedResponse) {
        return cachedResponse;
    }
    
    try {
        const networkResponse = await fetch(request);
        
        if (networkResponse.ok) {
            const cache = await caches.open(CACHE_NAME);
            cache.put(request, networkResponse.clone());
        }
        
        return networkResponse;
    } catch (error) {
        console.log('[SW] Error en cache first:', error);
        throw error;
    }
}

// Network Only - Para APIs externas
async function networkOnly(request) {
    return await fetch(request);
}

// Network First con fallback - Para páginas HTML
async function networkFirstWithFallback(request) {
    try {
        const networkResponse = await fetch(request);
        
        if (networkResponse.ok) {
            const cache = await caches.open(CACHE_NAME);
            cache.put(request, networkResponse.clone());
        }
        
        return networkResponse;
    } catch (error) {
        console.log('[SW] Red no disponible, buscando en cache...');
        
        const cachedResponse = await caches.match(request);
        if (cachedResponse) {
            return cachedResponse;
        }
        
        // Fallback a la página principal
        const mainPage = await caches.match('/');
        if (mainPage) {
            return mainPage;
        }
        
        throw error;
    }
}

// Network First - Estrategia por defecto
async function networkFirst(request) {
    try {
        const networkResponse = await fetch(request);
        
        if (networkResponse.ok) {
            const cache = await caches.open(CACHE_NAME);
            cache.put(request, networkResponse.clone());
        }
        
        return networkResponse;
    } catch (error) {
        const cachedResponse = await caches.match(request);
        if (cachedResponse) {
            return cachedResponse;
        }
        throw error;
    }
}

// Fallback offline
async function getOfflineFallback(request) {
    if (isHTMLPage(request)) {
        const mainPage = await caches.match('/');
        if (mainPage) {
            return mainPage;
        }
    }
    
    // Crear una respuesta offline básica
    return new Response(
        JSON.stringify({
            error: 'Sin conexión',
            message: 'Esta funcionalidad requiere conexión a internet'
        }),
        {
            status: 503,
            statusText: 'Service Unavailable',
            headers: {
                'Content-Type': 'application/json'
            }
        }
    );
}

// ===== FUNCIONES DE UTILIDAD =====

function isStaticAsset(url) {
    const staticExtensions = ['.css', '.js', '.png', '.jpg', '.jpeg', '.gif', '.svg', '.ico', '.woff', '.woff2', '.ttf'];
    return staticExtensions.some(ext => url.pathname.endsWith(ext)) || 
           url.pathname.includes('/icons/') ||
           url.hostname === 'fonts.googleapis.com' ||
           url.hostname === 'cdnjs.cloudflare.com';
}

function isNetworkOnly(url) {
    return NETWORK_ONLY_URLS.some(pattern => url.href.includes(pattern));
}

function isHTMLPage(request) {
    return request.headers.get('accept')?.includes('text/html');
}

// ===== MANEJO DE MENSAJES =====

// Escuchar mensajes desde la aplicación principal
self.addEventListener('message', (event) => {
    const { type, data } = event.data;
    
    switch (type) {
        case 'SKIP_WAITING':
            self.skipWaiting();
            break;
            
        case 'GET_VERSION':
            event.ports[0].postMessage({ version: CACHE_VERSION });
            break;
            
        case 'CLEAR_CACHE':
            clearAllCaches().then(() => {
                event.ports[0].postMessage({ success: true });
            }).catch((error) => {
                event.ports[0].postMessage({ success: false, error: error.message });
            });
            break;
            
        case 'CACHE_URLS':
            cacheUrls(data.urls).then(() => {
                event.ports[0].postMessage({ success: true });
            }).catch((error) => {
                event.ports[0].postMessage({ success: false, error: error.message });
            });
            break;
            
        default:
            console.log('[SW] Mensaje no reconocido:', type);
    }
});

// ===== FUNCIONES AUXILIARES =====

async function clearAllCaches() {
    const cacheNames = await caches.keys();
    await Promise.all(
        cacheNames.map(cacheName => caches.delete(cacheName))
    );
    console.log('[SW] Todos los caches eliminados');
}

async function cacheUrls(urls) {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(urls);
    console.log('[SW] URLs cacheadas:', urls);
}

// ===== MANEJO DE ACTUALIZACIONES =====

// Notificar a la aplicación sobre actualizaciones disponibles
self.addEventListener('controllerchange', () => {
    // Enviar mensaje a todos los clientes sobre la actualización
    self.clients.matchAll().then(clients => {
        clients.forEach(client => {
            client.postMessage({
                type: 'SW_UPDATED',
                version: CACHE_VERSION
            });
        });
    });
});

// ===== MANEJO DE ERRORES =====

self.addEventListener('error', (event) => {
    console.error('[SW] Error en Service Worker:', event.error);
});

self.addEventListener('unhandledrejection', (event) => {
    console.error('[SW] Promise rechazada en Service Worker:', event.reason);
});

// ===== NOTIFICACIONES PUSH (OPCIONAL) =====

// Manejar notificaciones push si se implementan en el futuro
self.addEventListener('push', (event) => {
    if (!event.data) return;
    
    const data = event.data.json();
    
    const options = {
        body: data.body,
        icon: '/icons/icon-192x192.png',
        badge: '/icons/icon-72x72.png',
        tag: 'video-downloader-notification',
        requireInteraction: false,
        actions: [
            {
                action: 'open',
                title: 'Abrir App'
            },
            {
                action: 'close',
                title: 'Cerrar'
            }
        ]
    };
    
    event.waitUntil(
        self.registration.showNotification(data.title, options)
    );
});

// Manejar clics en notificaciones
self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    
    if (event.action === 'open' || !event.action) {
        event.waitUntil(
            clients.openWindow('/')
        );
    }
});

console.log('[SW] Service Worker cargado - Versión:', CACHE_VERSION);