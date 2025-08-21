const ytdl = require('@distube/ytdl-core');
const fs = require('fs-extra');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

class DownloadService {
    constructor() {
        this.downloads = new Map();
        this.downloadsDir = path.join(__dirname, '../downloads');
        this.ensureDownloadsDir();
    }

    async ensureDownloadsDir() {
        try {
            await fs.ensureDir(this.downloadsDir);
        } catch (error) {
            console.error('Error creating downloads directory:', error);
        }
    }

    async getVideoInfo(url) {
        try {
            if (!ytdl.validateURL(url)) {
                throw new Error('Invalid YouTube URL');
            }
            
            const info = await ytdl.getInfo(url);
            
            return {
                title: info.videoDetails.title,
                duration: parseInt(info.videoDetails.lengthSeconds),
                thumbnail: info.videoDetails.thumbnails[0]?.url,
                uploader: info.videoDetails.author.name,
                view_count: parseInt(info.videoDetails.viewCount),
                formats: info.formats.map(f => ({
                    format_id: f.itag,
                    ext: f.container,
                    quality: f.qualityLabel || f.quality,
                    filesize: f.contentLength
                }))
            };
        } catch (error) {
            throw new Error(`Error getting video info: ${error.message}`);
        }
    }

    async startDownload(url, quality = 'highest') {
        const downloadId = uuidv4();
        
        try {
            if (!ytdl.validateURL(url)) {
                throw new Error('Invalid YouTube URL');
            }
            
            const info = await ytdl.getInfo(url);
            const title = info.videoDetails.title.replace(/[^a-zA-Z0-9]/g, '_');
            const outputPath = path.join(this.downloadsDir, `${downloadId}_${title}.mp4`);
            
            const downloadInfo = {
                id: downloadId,
                url,
                title: info.videoDetails.title,
                status: 'downloading',
                progress: 0,
                outputPath,
                startTime: new Date()
            };
            
            this.downloads.set(downloadId, downloadInfo);
            
            // Iniciar descarga en background
            this.performDownload(downloadId, url, outputPath, quality);
            
            return { downloadId, status: 'started', title: info.videoDetails.title };
        } catch (error) {
            throw new Error(`Error starting download: ${error.message}`);
        }
    }

    async performDownload(downloadId, url, outputPath, quality) {
        try {
            const downloadInfo = this.downloads.get(downloadId);
            
            // Mapear formatos de calidad - convertir a string primero
            let qualityOption;
            const qualityStr = String(quality || '').toLowerCase();
            
            if (quality === 'highest' || !quality) {
                qualityOption = 'highestvideo';
            } else if (quality === 'lowest') {
                qualityOption = 'lowestvideo';
            } else if (qualityStr.includes('720')) {
                qualityOption = 'highestvideo';
            } else if (qualityStr.includes('480')) {
                qualityOption = 'highestvideo';
            } else if (qualityStr.includes('360')) {
                qualityOption = 'lowestvideo';
            } else {
                // Si es un número específico como '160', '396', etc., usar 'highestvideo' por defecto
                qualityOption = 'highestvideo';
            }
            
            const stream = ytdl(url, { 
                quality: qualityOption,
                filter: 'videoandaudio'
            });
            
            const writeStream = fs.createWriteStream(outputPath);
            
            stream.on('progress', (chunkLength, downloaded, total) => {
                const progress = Math.round((downloaded / total) * 100);
                downloadInfo.progress = progress;
            });
            
            stream.pipe(writeStream);
            
            writeStream.on('finish', () => {
                downloadInfo.status = 'completed';
                downloadInfo.progress = 100;
                downloadInfo.endTime = new Date();
            });
            
            writeStream.on('error', (error) => {
                downloadInfo.status = 'error';
                downloadInfo.error = error.message;
            });
            
        } catch (error) {
            const downloadInfo = this.downloads.get(downloadId);
            if (downloadInfo) {
                downloadInfo.status = 'error';
                downloadInfo.error = error.message;
            }
        }
    }

    getDownloadStatus(downloadId) {
        const download = this.downloads.get(downloadId);
        if (!download) {
            throw new Error('Download not found');
        }
        return download;
    }

    getAllDownloads() {
        return Array.from(this.downloads.values());
    }

    async cleanupOldDownloads(maxAge = 24 * 60 * 60 * 1000) {
        try {
            const now = new Date();
            const files = await fs.readdir(this.downloadsDir);
            
            for (const file of files) {
                const filePath = path.join(this.downloadsDir, file);
                const stats = await fs.stat(filePath);
                
                if (now - stats.mtime > maxAge) {
                    await fs.remove(filePath);
                }
            }
        } catch (error) {
            console.error('Error cleaning up old downloads:', error);
        }
    }
}

module.exports = new DownloadService();