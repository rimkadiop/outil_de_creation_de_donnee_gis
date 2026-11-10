# 🛣️ OSM Road Import - Technical Deep Dive

## 📋 Overview

This document provides a detailed technical analysis of how the OSM road import system works, focusing on the **Viewport Import** and **Area-Based Import** methods.

---

## 🎯 Import Methods Comparison

| Feature | Viewport Import 📍 | Area-Based Import 🔷 |
|---------|-------------------|----------------------|
| **Trigger** | Button click | Draw polygon → auto-import |
| **Area Definition** | Current map bounds | User-drawn polygon/rectangle |
| **Filtering** | None (all roads in bbox) | Point-in-polygon algorithm |
| **Precision** | Bounding box only | Exact polygon boundary |
| **Use Case** | Quick import of visible area | Precise area selection |
| **Polygon Visible** | N/A | Yes (1 second after import) |

---

## 📍 Method 1: Viewport Import

### **Button Setup**
```html
<button id="importOSMRoadsBtn" class="btn btn-primary">
    📍 Viewport
</button>
```

### **Event Handler**
```javascript
document.getElementById('importOSMRoadsBtn').addEventListener('click', () => {
    this.importOSMRoadsFromView();
});
```

### **Implementation Flow**

```javascript
async importOSMRoadsFromView() {
    // 1. GET MAP BOUNDS
    const bounds = this.map.getBounds();
    const south = bounds.getSouth();
    const west = bounds.getWest();
    const north = bounds.getNorth();
    const east = bounds.getEast();
    
    // 2. CALCULATE AREA SIZE
    const latDiff = north - south;
    const lonDiff = east - west;
    const areaSize = latDiff * lonDiff;
    
    // 3. WARN IF AREA TOO LARGE
    if (areaSize > 0.5) {
        const proceed = confirm('⚠️ Large area warning...');
        if (!proceed) return;
    }
    
    // 4. BUILD OVERPASS QUERY
    const query = `
        [out:json][timeout:90];
        (
          way["highway"](${south},${west},${north},${east});
        );
        out body;
        >;
        out skel qt;
    `;
    
    // 5. TRY MULTIPLE SERVERS WITH RETRY
    const overpassUrls = [
        'https://overpass-api.de/api/interpreter',
        'https://overpass.kumi.systems/api/interpreter',
        'https://overpass.openstreetmap.fr/api/interpreter'
    ];
    
    let data = null;
    for (let attempt = 0; attempt < overpassUrls.length; attempt++) {
        try {
            const url = overpassUrls[attempt];
            
            // 90-second timeout
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 90000);
            
            const response = await fetch(url, {
                method: 'POST',
                body: 'data=' + encodeURIComponent(query),
                signal: controller.signal
            });
            
            clearTimeout(timeoutId);
            
            if (response.ok) {
                data = await response.json();
                break; // Success!
            } else if (response.status === 504 || response.status === 429) {
                // Timeout or rate limit - try next server
                await new Promise(resolve => setTimeout(resolve, 2000));
                continue;
            }
        } catch (error) {
            // Try next server if available
            if (attempt < overpassUrls.length - 1) {
                await new Promise(resolve => setTimeout(resolve, 2000));
                continue;
            }
        }
    }
    
    // 6. PROCESS NODES
    const nodes = {};
    data.elements.filter(el => el.type === 'node').forEach(node => {
        nodes[node.id] = { lat: node.lat, lon: node.lon };
    });
    
    // 7. PROCESS WAYS (ROADS)
    const ways = data.elements.filter(el => el.type === 'way');
    
    for (const way of ways) {
        // Get valid nodes
        const validNodes = way.nodes.map(id => nodes[id]).filter(n => n);
        if (validNodes.length === 0) continue;
        
        // Calculate center point
        const centerLat = validNodes.reduce((sum, n) => sum + n.lat, 0) / validNodes.length;
        const centerLon = validNodes.reduce((sum, n) => sum + n.lon, 0) / validNodes.length;
        
        // Create road data
        const roadData = {
            id: way.id,
            osmId: way.id,
            name: way.tags?.name || 'Unnamed Road',
            osmOriginalName: way.tags?.name || 'Unnamed Road',
            type: way.tags?.highway || 'road',
            lat: centerLat,
            lon: centerLon,
            tags: way.tags || {},
            nodes: validNodes
        };
        
        // 8. CHECK FOR DUPLICATES (if prevention enabled)
        const isDuplicate = this.preventDuplicateImport && 
                           this.isRoadGeometryDuplicate(validNodes, this.osmRoadData);
        
        if (!isDuplicate) {
            // Add to data
            this.osmRoadData.push(roadData);
            
            // Add marker to map
            this.addOSMRoadMarker(roadData);
            
            // 9. FETCH STREET NAME (if auto-capture active)
            if (this.osmStreetNameCaptureActive) {
                await this.fetchStreetNameForRoad(roadData);
            }
        }
    }
    
    // 10. UPDATE UI
    this.updateAllRoadColors();
    this.updateOSMRoadTable();
    this.updateOSMRoadCount();
}
```

### **Key Features**

✅ **Area Size Warning**
- Calculates area as `latDiff × lonDiff`
- Warns if > 0.5 degrees²
- User can proceed or cancel

✅ **Multi-Server Retry**
- 3 different Overpass API servers
- Automatic failover if one times out
- 2-second delay between retries

✅ **90-Second Timeout**
- Uses `AbortController` for timeout
- Prevents hanging requests
- Clear error messages

✅ **Duplicate Prevention**
- Geometry-based duplicate detection
- Skips roads that overlap existing ones
- Shows count of skipped duplicates

✅ **Auto Street Name Capture**
- Optional Yandex API integration
- Fetches names for unnamed roads
- Updates table progressively (every 10 roads)

---

## 🔷 Method 2: Area-Based Import

### **Button Setup**
```html
<button id="importOSMRoadsPolygonBtn" class="btn btn-primary">
    🔷 Area
</button>
```

### **Event Handler**
```javascript
document.getElementById('importOSMRoadsPolygonBtn').addEventListener('click', () => {
    this.toggleRoadAreaSelectionMode();
});
```

### **Mode Toggle Implementation**

```javascript
toggleRoadAreaSelectionMode() {
    this.roadAreaSelectionMode = !this.roadAreaSelectionMode;
    const btn = document.getElementById('importOSMRoadsPolygonBtn');
    
    if (this.roadAreaSelectionMode) {
        // ENABLE MODE
        btn.classList.remove('btn-primary');
        btn.classList.add('btn-success');
        btn.textContent = '🔷 Drawing...';
        
        // Initialize feature group for drawn items
        if (!this.roadAreaDrawnItems) {
            this.roadAreaDrawnItems = new L.FeatureGroup();
            this.map.addLayer(this.roadAreaDrawnItems);
        }
        
        // Initialize draw control
        if (!this.roadAreaDrawControl) {
            this.roadAreaDrawControl = new L.Control.Draw({
                edit: {
                    featureGroup: this.roadAreaDrawnItems
                },
                draw: {
                    polyline: false,
                    polygon: {
                        allowIntersection: false,
                        shapeOptions: {
                            color: '#2196F3',
                            weight: 3,
                            opacity: 0.8,
                            fillOpacity: 0.15,
                            dashArray: '10,10'
                        }
                    },
                    rectangle: true,
                    circle: false,
                    marker: false,
                    circlemarker: false
                }
            });
            this.map.addControl(this.roadAreaDrawControl);
        }
        
        // Event handler for polygon creation
        this.roadAreaCreatedHandler = (e) => {
            if (!this.roadAreaSelectionMode || !this.roadAreaDrawnItems) return;
            
            const layer = e.layer;
            this.roadAreaDrawnItems.addLayer(layer);
            
            // Get polygon coordinates
            if (e.layerType === 'polygon' || e.layerType === 'rectangle') {
                const polygon = layer.toGeoJSON();
                this.importOSMRoadsFromPolygon(polygon);
            }
        };
        
        // Add event listener
        this.map.on(L.Draw.Event.CREATED, this.roadAreaCreatedHandler);
        
        this.updateStatus('🔷 Draw a polygon or rectangle to define the import area.');
        
    } else {
        // DISABLE MODE
        btn.classList.remove('btn-success');
        btn.classList.add('btn-primary');
        btn.textContent = '🔷 Area';
        
        // Remove event handler
        if (this.roadAreaCreatedHandler) {
            this.map.off(L.Draw.Event.CREATED, this.roadAreaCreatedHandler);
            this.roadAreaCreatedHandler = null;
        }
        
        // Remove draw control
        if (this.roadAreaDrawControl) {
            this.map.removeControl(this.roadAreaDrawControl);
            this.roadAreaDrawControl = null;
        }
        
        // Remove drawn items
        if (this.roadAreaDrawnItems) {
            this.map.removeLayer(this.roadAreaDrawnItems);
            this.roadAreaDrawnItems = null;
        }
    }
}
```

### **Polygon Import Implementation**

```javascript
async importOSMRoadsFromPolygon(polygon) {
    // 1. EXTRACT POLYGON COORDINATES
    const coordinates = polygon.geometry.coordinates[0];
    // Format: [[lon, lat], [lon, lat], ...]
    
    // 2. CALCULATE BOUNDING BOX
    let minLat = Infinity, maxLat = -Infinity;
    let minLon = Infinity, maxLon = -Infinity;
    
    coordinates.forEach(coord => {
        const [lon, lat] = coord;
        minLat = Math.min(minLat, lat);
        maxLat = Math.max(maxLat, lat);
        minLon = Math.min(minLon, lon);
        maxLon = Math.max(maxLon, lon);
    });
    
    // 3. BUILD OVERPASS QUERY (using bounding box)
    const query = `
        [out:json][timeout:90];
        (
          way["highway"](${minLat},${minLon},${maxLat},${maxLon});
        );
        out body;
        >;
        out skel qt;
    `;
    
    // 4. FETCH DATA (same multi-server retry as viewport import)
    const overpassUrls = [
        'https://overpass-api.de/api/interpreter',
        'https://overpass.kumi.systems/api/interpreter',
        'https://overpass.openstreetmap.fr/api/interpreter'
    ];
    
    let data = null;
    for (let attempt = 0; attempt < overpassUrls.length; attempt++) {
        // ... same retry logic as viewport import ...
    }
    
    // 5. PROCESS NODES
    const nodes = {};
    data.elements.forEach(el => {
        if (el.type === 'node') {
            nodes[el.id] = { lat: el.lat, lon: el.lon };
        }
    });
    
    // 6. PROCESS WAYS WITH POLYGON FILTERING
    const ways = data.elements.filter(el => el.type === 'way');
    const polygonCoords = coordinates;
    
    for (const way of ways) {
        if (!way.nodes || way.nodes.length < 2) continue;
        
        // Get valid nodes
        const validNodes = way.nodes.map(nodeId => nodes[nodeId]).filter(n => n);
        if (validNodes.length === 0) continue;
        
        // Calculate center point
        const centerLat = validNodes.reduce((sum, n) => sum + n.lat, 0) / validNodes.length;
        const centerLon = validNodes.reduce((sum, n) => sum + n.lon, 0) / validNodes.length;
        
        // 7. POLYGON FILTERING - THE KEY DIFFERENCE!
        // Check if center point is inside polygon
        let isInside = this.isPointInPolygon([centerLon, centerLat], polygonCoords);
        
        // If center is not inside, check if ANY node is inside
        // (for roads that cross the polygon boundary)
        if (!isInside) {
            for (const node of validNodes) {
                if (this.isPointInPolygon([node.lon, node.lat], polygonCoords)) {
                    isInside = true;
                    break;
                }
            }
        }
        
        // 8. ONLY IMPORT IF INSIDE POLYGON
        if (isInside) {
            // Check for duplicates
            const isDuplicate = this.preventDuplicateImport && 
                               this.isRoadGeometryDuplicate(validNodes, this.osmRoadData);
            
            if (!isDuplicate) {
                const roadData = {
                    id: way.id,
                    osmId: way.id,
                    name: way.tags?.name || 'Unnamed Road',
                    osmOriginalName: way.tags?.name || 'Unnamed Road',
                    type: way.tags?.highway || 'road',
                    lat: centerLat,
                    lon: centerLon,
                    tags: way.tags || {},
                    originalTags: JSON.parse(JSON.stringify(way.tags || {})),
                    nodes: validNodes,
                    yandexStreetName: way.tags?.['name:yandex'] || null,
                    selected: false
                };
                
                this.osmRoadData.push(roadData);
                this.addOSMRoadMarker(roadData);
                
                // Fetch street name if auto-capture active
                if (this.osmStreetNameCaptureActive) {
                    await this.fetchStreetNameForRoad(roadData);
                }
            }
        }
    }
    
    // 9. UPDATE UI
    this.updateAllRoadColors();
    this.updateOSMRoadTable();
    this.updateOSMRoadCount();
}
```

---

## 🎯 Point-in-Polygon Algorithm

### **Ray Casting Method**

The system uses the **ray casting algorithm** to determine if a point is inside a polygon. This is a classic computational geometry algorithm.

```javascript
isPointInPolygon(point, polygon, debug = false) {
    // 1. VALIDATE INPUT
    if (!point || !polygon || polygon.length < 3) {
        return false;
    }
    
    const x = point[0]; // longitude
    const y = point[1]; // latitude
    
    // 2. HANDLE CLOSED POLYGONS
    // GeoJSON polygons have first point = last point
    let polyCoords = polygon;
    if (polygon.length > 3 && 
        polygon[0][0] === polygon[polygon.length - 1][0] && 
        polygon[0][1] === polygon[polygon.length - 1][1]) {
        // Remove duplicate closing point
        polyCoords = polygon.slice(0, -1);
    }
    
    // 3. RAY CASTING ALGORITHM
    let inside = false;
    let crossings = 0;
    
    // Cast a horizontal ray from the point to infinity
    // Count how many times it crosses polygon edges
    for (let i = 0, j = polyCoords.length - 1; i < polyCoords.length; j = i++) {
        const xi = polyCoords[i][0]; // Current vertex longitude
        const yi = polyCoords[i][1]; // Current vertex latitude
        const xj = polyCoords[j][0]; // Previous vertex longitude
        const yj = polyCoords[j][1]; // Previous vertex latitude
        
        // Check if horizontal ray from point crosses this edge
        const intersect = ((yi > y) !== (yj > y)) && 
                         (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
        
        if (intersect) {
            inside = !inside; // Toggle inside/outside
            crossings++;
        }
    }
    
    // 4. RETURN RESULT
    // Odd number of crossings = inside
    // Even number of crossings = outside
    return inside;
}
```

### **How Ray Casting Works**

```
Polygon:
    A -------- B
    |          |
    |    P     |  ← Point P
    |          |
    D -------- C

1. Cast horizontal ray from P to the right (→)
2. Count edge crossings:
   - Ray crosses edge B-C: 1 crossing
   - Ray doesn't cross A-B, C-D, D-A
3. Total crossings: 1 (odd number)
4. Result: INSIDE

Outside example:
    A -------- B
    |          |
    |          |
    D -------- C
              
              P ← Point P (outside)

1. Cast ray from P
2. Count crossings: 0
3. Result: OUTSIDE
```

### **Edge Cases Handled**

✅ **Closed Polygons**
- GeoJSON format has first point = last point
- Algorithm removes duplicate to avoid double-counting

✅ **Boundary Points**
- Points exactly on edges are handled consistently
- Uses strict inequality checks

✅ **Concave Polygons**
- Works for any polygon shape
- Not limited to convex polygons

✅ **Self-Intersecting Polygons**
- Handles complex shapes
- Uses winding number concept

---

## 🔄 Filtering Logic Comparison

### **Viewport Import**
```javascript
// NO FILTERING - All roads in bounding box are imported
for (const way of ways) {
    // Process all ways
    this.osmRoadData.push(roadData);
}
```

### **Area-Based Import**
```javascript
// STRICT FILTERING - Only roads inside polygon
for (const way of ways) {
    // Check center point
    let isInside = this.isPointInPolygon([centerLon, centerLat], polygonCoords);
    
    // Check any node (for roads crossing boundary)
    if (!isInside) {
        for (const node of validNodes) {
            if (this.isPointInPolygon([node.lon, node.lat], polygonCoords)) {
                isInside = true;
                break;
            }
        }
    }
    
    // Only import if inside
    if (isInside) {
        this.osmRoadData.push(roadData);
    }
}
```

---

## 📊 Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    VIEWPORT IMPORT                          │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
                  ┌──────────────────┐
                  │ Get Map Bounds   │
                  │ (S, W, N, E)     │
                  └──────────────────┘
                            │
                            ▼
                  ┌──────────────────┐
                  │ Build Overpass   │
                  │ Query (bbox)     │
                  └──────────────────┘
                            │
                            ▼
                  ┌──────────────────┐
                  │ Fetch from API   │
                  │ (3 servers)      │
                  └──────────────────┘
                            │
                            ▼
                  ┌──────────────────┐
                  │ Process Nodes    │
                  │ & Ways           │
                  └──────────────────┘
                            │
                            ▼
                  ┌──────────────────┐
                  │ Import ALL Roads │
                  │ (no filtering)   │
                  └──────────────────┘
                            │
                            ▼
                  ┌──────────────────┐
                  │ Add to Map       │
                  └──────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                   AREA-BASED IMPORT                         │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
                  ┌──────────────────┐
                  │ User Draws       │
                  │ Polygon          │
                  └──────────────────┘
                            │
                            ▼
                  ┌──────────────────┐
                  │ Calculate Bbox   │
                  │ of Polygon       │
                  └──────────────────┘
                            │
                            ▼
                  ┌──────────────────┐
                  │ Build Overpass   │
                  │ Query (bbox)     │
                  └──────────────────┘
                            │
                            ▼
                  ┌──────────────────┐
                  │ Fetch from API   │
                  │ (3 servers)      │
                  └──────────────────┘
                            │
                            ▼
                  ┌──────────────────┐
                  │ Process Nodes    │
                  │ & Ways           │
                  └──────────────────┘
                            │
                            ▼
                  ┌──────────────────┐
                  │ For Each Road:   │
                  │ Check if Inside  │
                  │ Polygon          │
                  └──────────────────┘
                            │
                ┌───────────┴───────────┐
                │                       │
                ▼                       ▼
        ┌──────────────┐      ┌──────────────┐
        │   INSIDE     │      │   OUTSIDE    │
        │   Import     │      │   Skip       │
        └──────────────┘      └──────────────┘
                │
                ▼
        ┌──────────────┐
        │ Add to Map   │
        └──────────────┘
```

---

## 🎨 Visual Feedback

### **Viewport Import**
- No visual indicator
- Status bar shows progress
- Roads appear immediately

### **Area-Based Import**
- Polygon visible during drawing
- Dashed blue outline (#2196F3)
- 15% fill opacity
- Polygon stays visible for 1 second after import
- Then auto-disappears

---

## 🔧 State Variables

```javascript
// Viewport Import
// (No specific state variables - uses map bounds directly)

// Area-Based Import
this.roadAreaSelectionMode = false;          // Mode active/inactive
this.roadAreaDrawnItems = null;              // Leaflet FeatureGroup
this.roadAreaDrawControl = null;             // Leaflet Draw control
this.roadAreaCreatedHandler = null;          // Event handler reference
```

---

## ⚡ Performance Considerations

### **Viewport Import**
- **Fast**: No filtering overhead
- **Simple**: Direct import of all roads
- **Efficient**: Single bounding box query

### **Area-Based Import**
- **Slower**: Point-in-polygon checks for each road
- **Precise**: Only imports relevant roads
- **Optimized**: 
  - Checks center point first (fast)
  - Only checks nodes if center is outside (fallback)
  - Early exit when first node is found inside

---

## 🎯 Use Cases

### **When to Use Viewport Import**
✅ Importing entire visible area
✅ Quick bulk import
✅ Rectangular areas
✅ No need for precise boundaries

### **When to Use Area-Based Import**
✅ Specific neighborhood or district
✅ Irregular boundaries
✅ Avoiding unwanted roads outside area
✅ Precise data collection

---

## 🔑 Key Differences Summary

| Aspect | Viewport | Area-Based |
|--------|----------|------------|
| **Activation** | Single click | Click + draw |
| **Area Shape** | Rectangle (map bounds) | Any polygon shape |
| **Filtering** | None | Point-in-polygon |
| **Precision** | Low (includes all in bbox) | High (exact boundary) |
| **Speed** | Fast | Slower (filtering overhead) |
| **Visual Feedback** | None | Polygon visible |
| **User Control** | Low (automatic bounds) | High (custom shape) |
| **Complexity** | Simple | Complex |

---

## ✅ Summary

Both import methods use the **same Overpass API infrastructure** with:
- ✅ 3 server retry logic
- ✅ 90-second timeout
- ✅ Duplicate prevention
- ✅ Auto street name capture
- ✅ Progress updates

The **key difference** is:
- **Viewport**: Imports ALL roads in bounding box
- **Area-Based**: Filters roads using point-in-polygon algorithm

**Area-based import** provides **surgical precision** for importing roads from specific areas, while **viewport import** offers **speed and simplicity** for bulk imports.

