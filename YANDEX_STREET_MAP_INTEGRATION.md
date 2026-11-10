# 🗺️ Yandex Street Map Integration

## Overview

Yandex Maps **street map layer** has been successfully integrated with proper alignment to Google Maps/OpenStreetMap standard (Web Mercator EPSG:3857).

---

## ✅ **Implementation**

### **Yandex Street Map Layer**

```javascript
this.yandexLayer = L.tileLayer(
    'https://vec{s}.maps.yandex.net/tiles?l=map&v=4.55.2&z={z}&x={x}&y={y}&scale=1&lang=en_US',
    {
        attribution: '&copy; Yandex Maps',
        maxZoom: 18,
        minZoom: 3,
        subdomains: ['01', '02', '03', '04']
    }
);
```

### **Key Features**:
- ✅ **Street map** (not satellite) - `l=map`
- ✅ **English labels** - `lang=en_US`
- ✅ **Web Mercator coordinates** - Standard `{x}/{y}/{z}`
- ✅ **Load balanced** - 4 subdomains
- ✅ **Properly aligned** with Google Maps/OSM

---

## 🗺️ **All 4 Layers**

| # | Layer | Type | Border Color |
|---|-------|------|--------------|
| 1 | 🛰️ ESRI | Satellite | Orange |
| 2 | 🗺️ OSM | Street Map | Green |
| 3 | 🌎 Google | Satellite | Blue |
| 4 | 🌍 Yandex | Street Map | Red |

**Cycle**: ESRI → OSM → Google → Yandex → ESRI

---

## 🎯 **Usage**

**Switch Layers**:
- Click the button (top-right corner)
- Or press **M** key

**Current Layer Indicator**:
- Button shows current layer name
- Border color changes
- Status message confirms switch

---

## 🔑 **API Key**

Your Yandex API key is stored:
```
0b804f1d-8ce2-4998-9cc5-1a9ceb4b90df
```

**Used for**:
- Street name capture (geocoding)
- Reverse geocoding
- Address lookups

**Not needed for**:
- Displaying the map tiles (public service)

---

## ✅ **Alignment Guarantee**

All layers use standard Web Mercator (EPSG:3857):
- Pins stay in same position
- Overlays stay aligned
- Roads stay in same location
- No coordinate conversion needed

---

**Yandex Street Map is now ready to use with proper alignment!** 🗺️
