const express = require('express');
const downloadService = require('../services/downloadService');
const router = express.Router();

// Validación de URL
const validateUrl = (req, res, next) => {
    const { url } = req.body;
    
    if (!url) {
        return res.status(400).json({ error: 'URL es requerida' });
    }
    
    // Validación básica de URL
    const urlPattern = /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be|vimeo\.com|dailymotion\.com|twitch\.tv)/i;
    if (!urlPattern.test(url)) {
        return res.status(400).json({ error: 'URL no válida o plataforma no soportada' });
    }
    
    next();
};

// Obtener información del video (GET para pruebas desde navegador)
router.get('/info', async (req, res) => {
    try {
        const { url } = req.query;
        
        if (!url) {
            return res.status(400).json({ error: 'URL es requerida como parámetro de consulta' });
        }
        
        // Validación básica de URL
        const urlPattern = /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be|vimeo\.com|dailymotion\.com|twitch\.tv)/i;
        if (!urlPattern.test(url)) {
            return res.status(400).json({ error: 'URL no válida o plataforma no soportada' });
        }
        
        console.log(`📋 Obteniendo información para: ${url}`);
        const videoInfo = await downloadService.getVideoInfo(url);
        res.json(videoInfo);
    } catch (error) {
        console.error('Error obteniendo información del video:', error);
        res.status(500).json({ 
            error: 'Error al obtener información del video',
            message: error.message 
        });
    }
});

// Obtener información del video (POST - mantener para el frontend)
router.post('/info', validateUrl, async (req, res) => {
    try {
        const { url } = req.body;
        console.log(`📋 Obteniendo información para: ${url}`);
        
        const videoInfo = await downloadService.getVideoInfo(url);
        res.json(videoInfo);
    } catch (error) {
        console.error('Error obteniendo información del video:', error);
        res.status(500).json({ 
            error: 'Error al obtener información del video',
            message: error.message 
        });
    }
});

// Iniciar descarga
router.post('/start', validateUrl, async (req, res) => {
    try {
        const { url, quality = 'highest' } = req.body;
        console.log(`⬇️ Iniciando descarga: ${url} (${quality})`);
        
        const downloadInfo = await downloadService.startDownload(url, quality);
        res.json(downloadInfo);
    } catch (error) {
        console.error('Error iniciando descarga:', error);
        res.status(500).json({ 
            error: 'Error al iniciar descarga',
            message: error.message 
        });
    }
});

// Obtener estado de descarga
router.get('/status/:downloadId', async (req, res) => {
    try {
        const { downloadId } = req.params;
        const status = downloadService.getDownloadStatus(downloadId);
        
        if (!status) {
            return res.status(404).json({ error: 'Descarga no encontrada' });
        }
        
        res.json(status);
    } catch (error) {
        console.error('Error obteniendo estado:', error);
        res.status(500).json({ 
            error: 'Error al obtener estado de descarga',
            message: error.message 
        });
    }
});

// NUEVA RUTA: Listar todas las descargas
router.get('/list', async (req, res) => {
    try {
        const downloads = downloadService.getAllDownloads();
        res.json({
            downloads,
            total: downloads.length
        });
    } catch (error) {
        console.error('Error obteniendo lista de descargas:', error);
        res.status(500).json({ 
            error: 'Error al obtener lista de descargas',
            message: error.message 
        });
    }
});

module.exports = router;