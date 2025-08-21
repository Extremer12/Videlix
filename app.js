// ===== CONFIGURACIÓN Y VARIABLES GLOBALES =====
class VideoDownloader {
    constructor() {
        this.currentPlatform = null;
        this.currentVideoData = null;
        this.selectedQuality = null;
        this.isProcessing = false;
        this.downloadId = null;
        
        // URL del backend
        this.backendUrl = 'http://localhost:3001';
        
        // Elementos del DOM
        this.elements = {
            form: document.getElementById('downloadForm'),
            urlInput: document.getElementById('videoUrl'),
            clearBtn: document.getElementById('clearBtn'),
            analyzeBtn: document.getElementById('analyzeBtn'),
            platformDetection: document.getElementById('platformDetection'),
            detectedIcon: document.getElementById('detectedIcon'),
            detectedText: document.getElementById('detectedText'),
            loadingSection: document.getElementById('loadingSection'),
            loadingText: document.getElementById('loadingText'),
            downloadOptions: document.getElementById('downloadOptions'),
            errorSection: document.getElementById('errorSection'),
            errorMessage: document.getElementById('errorMessage'),
            retryBtn: document.getElementById('retryBtn'),
            videoThumbnail: document.getElementById('videoThumbnail'),
            videoTitle: document.getElementById('videoTitle'),
            videoDuration: document.getElementById('videoDuration'),
            videoAuthor: document.getElementById('videoAuthor'),
            qualityOptions: document.getElementById('qualityOptions'),
            downloadBtn: document.getElementById('downloadBtn'),
            newDownloadBtn: document.getElementById('newDownloadBtn'),
            installBtn: document.getElementById('installBtn'),
            toastContainer: document.getElementById('toastContainer')
        };
        
        // Patrones de URL para cada plataforma
        this.platformPatterns = {
            youtube: {
                patterns: [
                    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/v\/)([\w-]+)/,
                    /youtube\.com\/shorts\/([\w-]+)/
                ],
                icon: 'fab fa-youtube',
                name: 'YouTube',
                color: '#ff0000'
            },
            instagram: {
                patterns: [
                    /instagram\.com\/(p|reel|tv)\/([\w-]+)/,
                    /instagram\.com\/stories\/[\w.]+\/([0-9]+)/
                ],
                icon: 'fab fa-instagram',
                name: 'Instagram',
                color: '#e4405f'
            },
            tiktok: {
                patterns: [
                    /tiktok\.com\/@[\w.-]+\/video\/([0-9]+)/,
                    /vm\.tiktok\.com\/([\w-]+)/,
                    /tiktok\.com\/t\/([\w-]+)/
                ],
                icon: 'fab fa-tiktok',
                name: 'TikTok',
                color: '#000000'
            },
            facebook: {
                patterns: [
                    /facebook\.com\/watch\?v=([0-9]+)/,
                    /facebook\.com\/[\w.-]+\/videos\/([0-9]+)/,
                    /fb\.watch\/([\w-]+)/
                ],
                icon: 'fab fa-facebook',
                name: 'Facebook',
                color: '#1877f2'
            }
        };
        
        this.init();
    }
    
    // ===== INICIALIZACIÓN =====
    init() {
        this.bindEvents();
        this.checkPWAInstallation();
        this.registerServiceWorker();
    }
    
    // ===== EVENTOS =====
    bindEvents() {
        // Formulario principal
        this.elements.form.addEventListener('submit', (e) => this.handleFormSubmit(e));
        
        // Input de URL
        this.elements.urlInput.addEventListener('input', () => this.handleUrlInput());
        this.elements.urlInput.addEventListener('paste', () => {
            setTimeout(() => this.handleUrlInput(), 100);
        });
        
        // Botones
        this.elements.clearBtn.addEventListener('click', () => this.clearInput());
        this.elements.retryBtn.addEventListener('click', () => this.retryAnalysis());
        this.elements.downloadBtn.addEventListener('click', () => this.downloadVideo());
        this.elements.newDownloadBtn.addEventListener('click', () => this.resetForm());
        this.elements.installBtn.addEventListener('click', () => this.installPWA());
        
        // PWA install prompt
        window.addEventListener('beforeinstallprompt', (e) => this.handleInstallPrompt(e));
    }
    
    // ===== MANEJO DE URL =====
    handleUrlInput() {
        const url = this.elements.urlInput.value.trim();
        
        // Mostrar/ocultar botón de limpiar
        this.elements.clearBtn.style.display = url ? 'block' : 'none';
        
        // Detectar plataforma
        if (url) {
            const platform = this.detectPlatform(url);
            if (platform) {
                this.showPlatformDetection(platform);
            } else {
                this.hidePlatformDetection();
            }
        } else {
            this.hidePlatformDetection();
        }
    }
    
    detectPlatform(url) {
        for (const [platformKey, platform] of Object.entries(this.platformPatterns)) {
            for (const pattern of platform.patterns) {
                if (pattern.test(url)) {
                    return { key: platformKey, ...platform };
                }
            }
        }
        return null;
    }
    
    showPlatformDetection(platform) {
        this.currentPlatform = platform;
        this.elements.detectedIcon.className = `platform-icon-detected ${platform.icon}`;
        this.elements.detectedIcon.style.color = platform.color;
        this.elements.detectedText.textContent = `${platform.name} detectado`;
        this.elements.platformDetection.style.display = 'flex';
        this.elements.platformDetection.classList.add('fade-in');
    }
    
    hidePlatformDetection() {
        this.elements.platformDetection.style.display = 'none';
        this.currentPlatform = null;
    }
    
    clearInput() {
        this.elements.urlInput.value = '';
        this.elements.clearBtn.style.display = 'none';
        this.hidePlatformDetection();
        this.elements.urlInput.focus();
    }
    
    // ===== PROCESAMIENTO DE FORMULARIO =====
    async handleFormSubmit(e) {
        e.preventDefault();
        
        if (this.isProcessing) return;
        
        const url = this.elements.urlInput.value.trim();
        
        if (!url) {
            this.showToast('Por favor, ingresa una URL válida', 'error');
            return;
        }
        
        // Solo validar YouTube por ahora (ya que el backend solo soporta YouTube)
        if (!this.isYouTubeUrl(url)) {
            this.showToast('Por ahora solo soportamos URLs de YouTube', 'warning');
            return;
        }
        
        await this.analyzeVideo(url);
    }
    
    isYouTubeUrl(url) {
        const youtubePatterns = [
            /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/v\/)([\w-]+)/,
            /youtube\.com\/shorts\/([\w-]+)/
        ];
        return youtubePatterns.some(pattern => pattern.test(url));
    }
    
    async analyzeVideo(url) {
        this.isProcessing = true;
        this.showLoadingState('Conectando con el servidor...');
        
        try {
            // Llamada real a la API del backend
            const response = await fetch(`${this.backendUrl}/api/download/info`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ url })
            });
            
            if (!response.ok) {
                throw new Error(`Error del servidor: ${response.status}`);
            }
            
            const videoInfo = await response.json();
            
            // Actualizar texto de carga
            this.updateLoadingText('Procesando información del video...');
            await this.delay(500);
            
            // Convertir la respuesta del backend al formato esperado por el frontend
            this.currentVideoData = this.formatVideoData(videoInfo);
            
            // Mostrar opciones de descarga
            this.showDownloadOptions();
            
        } catch (error) {
            console.error('Error al analizar el video:', error);
            let errorMessage = 'No se pudo analizar el video. ';
            
            if (error.message.includes('fetch')) {
                errorMessage += 'Verifica que el servidor backend esté ejecutándose en http://localhost:3001';
            } else if (error.message.includes('Could not extract functions')) {
                errorMessage += 'El video no está disponible o no se puede procesar.';
            } else {
                errorMessage += 'Verifica que el enlace sea válido y esté disponible públicamente.';
            }
            
            this.showError(errorMessage);
        } finally {
            this.isProcessing = false;
        }
    }
    
    formatVideoData(videoInfo) {
        // Convertir la duración de segundos a formato MM:SS
        const formatDuration = (seconds) => {
            const mins = Math.floor(seconds / 60);
            const secs = seconds % 60;
            return `${mins}:${secs.toString().padStart(2, '0')}`;
        };
        
        // Generar opciones de calidad basadas en los formatos disponibles
        const qualities = [];
        
        if (videoInfo.formats && videoInfo.formats.length > 0) {
            // Filtrar y organizar formatos únicos por calidad
            const qualityMap = new Map();
            
            videoInfo.formats.forEach(format => {
                if (format.quality && format.ext === 'mp4') {
                    const key = format.quality;
                    if (!qualityMap.has(key) || format.filesize > (qualityMap.get(key).filesize || 0)) {
                        qualityMap.set(key, {
                            id: format.format_id,
                            label: format.quality,
                            details: `${format.ext.toUpperCase()} • ${format.quality}`,
                            size: format.filesize ? `~${Math.round(format.filesize / 1024 / 1024)} MB` : 'Tamaño desconocido',
                            format_id: format.format_id
                        });
                    }
                }
            });
            
            // Convertir a array y ordenar por calidad
            const sortOrder = ['2160p', '1440p', '1080p', '720p', '480p', '360p', '240p', '144p'];
            qualities.push(...Array.from(qualityMap.values()).sort((a, b) => {
                const aIndex = sortOrder.indexOf(a.label);
                const bIndex = sortOrder.indexOf(b.label);
                return (aIndex === -1 ? 999 : aIndex) - (bIndex === -1 ? 999 : bIndex);
            }));
        }
        
        // Si no hay formatos, agregar opción por defecto
        if (qualities.length === 0) {
            qualities.push({
                id: 'best',
                label: 'Mejor calidad disponible',
                details: 'MP4 • Calidad automática',
                size: 'Tamaño variable'
            });
        }
        
        return {
            title: videoInfo.title || 'Video sin título',
            thumbnail: videoInfo.thumbnail || this.generateMockThumbnail(),
            duration: formatDuration(videoInfo.duration || 0),
            author: videoInfo.uploader || 'Autor desconocido',
            qualities: qualities,
            originalUrl: videoInfo.url || ''
        };
    }
    
    // ===== ESTADOS DE LA INTERFAZ =====
    showLoadingState(message) {
        this.hideAllSections();
        this.elements.loadingText.textContent = message;
        this.elements.loadingSection.style.display = 'block';
        this.elements.loadingSection.classList.add('fade-in');
        this.elements.analyzeBtn.disabled = true;
    }
    
    updateLoadingText(message) {
        this.elements.loadingText.textContent = message;
    }
    
    showDownloadOptions() {
        this.hideAllSections();
        this.populateVideoInfo();
        this.populateQualityOptions();
        this.elements.downloadOptions.style.display = 'block';
        this.elements.downloadOptions.classList.add('slide-up');
        this.elements.analyzeBtn.disabled = false;
    }
    
    showError(message) {
        this.hideAllSections();
        this.elements.errorMessage.textContent = message;
        this.elements.errorSection.style.display = 'block';
        this.elements.errorSection.classList.add('fade-in');
        this.elements.analyzeBtn.disabled = false;
    }
    
    hideAllSections() {
        const sections = [
            this.elements.loadingSection,
            this.elements.downloadOptions,
            this.elements.errorSection
        ];
        
        sections.forEach(section => {
            section.style.display = 'none';
            section.classList.remove('fade-in', 'slide-up');
        });
    }
    
    populateVideoInfo() {
        this.elements.videoThumbnail.src = this.currentVideoData.thumbnail;
        this.elements.videoThumbnail.alt = this.currentVideoData.title;
        this.elements.videoTitle.textContent = this.currentVideoData.title;
        this.elements.videoDuration.textContent = `Duración: ${this.currentVideoData.duration}`;
        this.elements.videoAuthor.textContent = `Por: ${this.currentVideoData.author}`;
    }
    
    populateQualityOptions() {
        this.elements.qualityOptions.innerHTML = '';
        
        this.currentVideoData.qualities.forEach((quality, index) => {
            const option = document.createElement('div');
            option.className = 'quality-option';
            option.dataset.qualityId = quality.id;
            
            option.innerHTML = `
                <div class="quality-label">${quality.label}</div>
                <div class="quality-details">${quality.details}</div>
                <div class="quality-details">${quality.size}</div>
            `;
            
            option.addEventListener('click', () => this.selectQuality(quality, option));
            
            this.elements.qualityOptions.appendChild(option);
            
            // Seleccionar la primera opción por defecto
            if (index === 0) {
                this.selectQuality(quality, option);
            }
        });
    }
    
    selectQuality(quality, element) {
        // Remover selección anterior
        this.elements.qualityOptions.querySelectorAll('.quality-option').forEach(opt => {
            opt.classList.remove('selected');
        });
        
        // Seleccionar nueva opción
        element.classList.add('selected');
        this.selectedQuality = quality;
        
        // Habilitar botón de descarga
        this.elements.downloadBtn.disabled = false;
    }
    
    // ===== DESCARGA =====
    async downloadVideo() {
        if (!this.selectedQuality) {
            this.showToast('Por favor, selecciona una calidad', 'warning');
            return;
        }
        
        try {
            this.elements.downloadBtn.disabled = true;
            this.elements.downloadBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Iniciando descarga...';
            
            // Iniciar descarga en el backend
            const response = await fetch(`${this.backendUrl}/api/download/start`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ 
                    url: this.elements.urlInput.value.trim(),
                    quality: this.selectedQuality.format_id || 'best'
                })
            });
            
            if (!response.ok) {
                throw new Error(`Error del servidor: ${response.status}`);
            }
            
            const downloadInfo = await response.json();
            this.downloadId = downloadInfo.downloadId;
            
            // Monitorear el progreso de la descarga
            await this.monitorDownload();
            
        } catch (error) {
            console.error('Error en la descarga:', error);
            this.showToast('Error al iniciar la descarga. Inténtalo de nuevo.', 'error');
        } finally {
            this.elements.downloadBtn.disabled = false;
            this.elements.downloadBtn.innerHTML = '<i class="fas fa-download"></i> Descargar Video';
        }
    }
    
    async monitorDownload() {
        if (!this.downloadId) return;
        
        const checkStatus = async () => {
            try {
                const response = await fetch(`${this.backendUrl}/api/download/status/${this.downloadId}`);
                
                if (!response.ok) {
                    throw new Error('Error al verificar el estado');
                }
                
                const status = await response.json();
                
                switch (status.status) {
                    case 'downloading':
                        const progress = status.progress || 0;
                        this.elements.downloadBtn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> Descargando... ${Math.round(progress)}%`;
                        setTimeout(checkStatus, 1000); // Verificar cada segundo
                        break;
                        
                    case 'completed':
                        this.elements.downloadBtn.innerHTML = '<i class="fas fa-check"></i> ¡Descarga completada!';
                        this.showToast('¡Descarga completada exitosamente!', 'success');
                        
                        // Crear enlace de descarga
                        if (status.filename) {
                            const downloadUrl = `${this.backendUrl}/downloads/${status.filename}`;
                            const a = document.createElement('a');
                            a.href = downloadUrl;
                            a.download = status.filename;
                            document.body.appendChild(a);
                            a.click();
                            document.body.removeChild(a);
                        }
                        break;
                        
                    case 'error':
                        throw new Error(status.error || 'Error en la descarga');
                        
                    default:
                        setTimeout(checkStatus, 1000);
                }
                
            } catch (error) {
                console.error('Error al monitorear descarga:', error);
                this.showToast('Error durante la descarga: ' + error.message, 'error');
            }
        };
        
        checkStatus();
    }
    
    // ===== UTILIDADES =====
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
    
    retryAnalysis() {
        if (this.elements.urlInput.value.trim()) {
            this.handleFormSubmit(new Event('submit'));
        }
    }
    
    resetForm() {
        this.elements.urlInput.value = '';
        this.clearInput();
        this.hideAllSections();
        this.currentVideoData = null;
        this.selectedQuality = null;
        this.elements.analyzeBtn.disabled = false;
        this.elements.urlInput.focus();
    }
    
    // ===== NOTIFICACIONES TOAST =====
    showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        const icon = {
            success: 'fas fa-check-circle',
            error: 'fas fa-exclamation-circle',
            warning: 'fas fa-exclamation-triangle',
            info: 'fas fa-info-circle'
        }[type];
        
        toast.innerHTML = `
            <i class="${icon}"></i>
            <span>${message}</span>
        `;
        
        this.elements.toastContainer.appendChild(toast);
        
        // Auto-remover después de 5 segundos
        setTimeout(() => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        }, 5000);
    }
    
    // ===== PWA FUNCTIONALITY =====
    checkPWAInstallation() {
        // Verificar si ya está instalado
        if (window.matchMedia('(display-mode: standalone)').matches) {
            this.elements.installBtn.style.display = 'none';
        }
    }
    
    handleInstallPrompt(e) {
        e.preventDefault();
        this.deferredPrompt = e;
        this.elements.installBtn.style.display = 'block';
    }
    
    async installPWA() {
        if (!this.deferredPrompt) {
            this.showToast('La instalación no está disponible en este momento', 'info');
            return;
        }
        
        this.deferredPrompt.prompt();
        
        const { outcome } = await this.deferredPrompt.userChoice;
        
        if (outcome === 'accepted') {
            this.showToast('¡Aplicación instalada exitosamente!', 'success');
            this.elements.installBtn.style.display = 'none';
        }
        
        this.deferredPrompt = null;
    }
    
    registerServiceWorker() {
        if ('serviceWorker' in navigator) {
            window.addEventListener('load', async () => {
                try {
                    const registration = await navigator.serviceWorker.register('/sw.js');
                    console.log('Service Worker registrado:', registration);
                } catch (error) {
                    console.log('Error al registrar Service Worker:', error);
                }
            });
        }
    }
}

// ===== FUNCIONES GLOBALES =====
function showInfo(type) {
    const messages = {
        privacy: 'Esta aplicación no almacena ni comparte tus datos personales. Todos los procesamientos se realizan localmente.',
        terms: 'Usa esta aplicación de manera responsable y respeta los derechos de autor del contenido que descargas.',
        help: 'Para usar la aplicación: 1) Pega el enlace del video, 2) Selecciona la calidad, 3) Descarga el archivo.'
    };
    
    const app = window.videoDownloader;
    if (app && messages[type]) {
        app.showToast(messages[type], 'info');
    }
}

// ===== INICIALIZACIÓN =====
document.addEventListener('DOMContentLoaded', () => {
    window.videoDownloader = new VideoDownloader();
});

// ===== MANEJO DE ERRORES GLOBALES =====
window.addEventListener('error', (e) => {
    console.error('Error global:', e.error);
    if (window.videoDownloader) {
        window.videoDownloader.showToast('Ha ocurrido un error inesperado', 'error');
    }
});

window.addEventListener('unhandledrejection', (e) => {
    console.error('Promise rechazada:', e.reason);
    if (window.videoDownloader) {
        window.videoDownloader.showToast('Error de conexión o procesamiento', 'error');
    }
});