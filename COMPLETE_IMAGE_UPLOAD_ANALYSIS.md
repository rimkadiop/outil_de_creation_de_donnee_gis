# 🖼️ Complete Image/GeoTIFF Upload & Adjustment System Analysis

## Executive Summary

This cadastral mapping application features a **sophisticated multi-layer image manipulation system** that handles:
- **Dual-format support**: Regular images (PNG/JPG) and georeferenced GeoTIFFs
- **Server-side processing**: GDAL metadata extraction + Sharp image conversion
- **Client-side adjustment**: 5-handle transformation system with rotation
- **State persistence**: localStorage for session continuity
- **Real-time feedback**: CSS transforms with visual handles

---

## 🏗️ System Architecture Overview

### Three-Tier Processing Pipeline

```
CLIENT (Browser)          SERVER (Node.js)           CLIENT (Leaflet)
     │                          │                          │
     ├─ File Selection          │                          │
     ├─ Validation              │                          │
     ├─ Upload (XHR)           →│                          │
     │                          ├─ Multer Reception        │
     │                          ├─ GDAL Processing         │
     │                          ├─ Sharp Conversion        │
     │                         ←│ Response (metadata)      │
     │                          │                          ├─ Overlay Creation
     │                          │                          ├─ Adjustment Mode
     │                          │                          └─ State Persistence
```

---

## 📥 PART 1: Upload Flow

### Client-Side File Selection

**Location**: `public/script.js` - File upload handler

```javascript
handleFileUpload(event) {
    const file = event.target.files[0];
    
    // 1. Size validation (50MB max)
    if (file.size > 50 * 1024 * 1024) {
        this.updateStatus('File too large. Maximum size is 50MB', true);
        return;
    }
    
    // 2. Auto-detect GeoTIFF
    const isGeoTiff = file.name.endsWith('.tif') || 
                      file.name.endsWith('.tiff') ||
                      file.type === 'image/tiff';
    
    // 3. Upload to server
    this.uploadFile(file, isGeoTiff);
}
```

**Key Features**:
- **Size limit**: 50MB prevents server overload
- **Type detection**: Automatic TIFF recognition
- **User feedback**: Progress bar during upload

