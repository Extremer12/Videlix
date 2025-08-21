# 🎬 Videlix

Una aplicación web moderna y elegante para descargar videos de YouTube con una interfaz intuitiva y un backend robusto.

![Videlix Logo](icons/icon-192x192.svg)

## ✨ Características

- 🎥 **Descarga de videos de YouTube** - Incluyendo YouTube Shorts
- 🎨 **Interfaz moderna y responsive** - Diseño limpio y fácil de usar
- ⚡ **Descarga rápida** - Procesamiento eficiente en el backend
- 📊 **Progreso en tiempo real** - Visualiza el progreso de descarga
- 🔧 **Múltiples formatos** - Diferentes calidades disponibles
- 📱 **PWA Ready** - Funciona como aplicación web progresiva

## 🛠️ Tecnologías utilizadas

### Frontend
- HTML5, CSS3, JavaScript (Vanilla)
- Service Worker para PWA
- Diseño responsive

### Backend
- Node.js
- Express.js
- @distube/ytdl-core
- Multer para manejo de archivos

## 🚀 Instalación y uso

### Prerrequisitos
- Node.js (v14 o superior)
- npm o yarn

### Instalación

1. **Clona el repositorio:**
```bash
git clone https://github.com/Extremer12/Videlix.git
cd Videlix
```

2. **Instala las dependencias del backend:**
```bash
cd backend
npm install
```

3. **Inicia el servidor backend:**
```bash
npm run dev
```
El backend estará disponible en `http://localhost:3001`

4. **Inicia el servidor frontend:**
En una nueva terminal, desde la raíz del proyecto:
```bash
npx http-server
```
El frontend estará disponible en `http://localhost:8080`

## 📖 Uso

1. Abre la aplicación en tu navegador
2. Pega la URL del video de YouTube que deseas descargar
3. Selecciona la calidad deseada
4. Haz clic en "Descargar"
5. Espera a que se complete la descarga
6. El archivo se guardará en la carpeta `backend/downloads/`

## 📁 Estructura del proyecto
