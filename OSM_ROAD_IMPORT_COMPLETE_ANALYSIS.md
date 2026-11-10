# 🛣️ OSM Street/Road Import & Management - Complete Analysis

## 📋 Overview

The OSM Street/Road Management system is a comprehensive feature for importing, managing, and editing OpenStreetMap road data within the cadastral mapping application.

---

## 🎯 Main Features

### **1. OSM Road Management Panel**
- **Toggle Button**: "🛣️ OSM Roads" in main toolbar
- **Keyboard Shortcut**: None (button only)
- **Function**: `toggleOSMRoadMode()`
- **Purpose**: Opens dedicated panel for road management, hides pin manager

**Panel Features**:
- Road count display
- Import controls
- Selection tools
- Management operations
- Export functionality

---

## 📥 Import Methods

### **Method 1: Viewport Import** 📍

**Button**: "📍 Viewport"  
**Function**: `importOSMRoadsFromView()`  
**Purpose**: Import all roads visible in current map view

**How it works**:
```
1. Get current map bounds (south, west, north, east)
2. Check area size (warn if > 0.5 degrees²)
3. Query Overpass API for highways in bounds
4. Try 3 different Overpass servers with retry logic
5. Parse OSM data (nodes + ways)
6. Create road markers on map
7. Add to osmRoadData array
8. Update road table
```

**Features**:
- ✅ Area size warning for large imports
- ✅ 90-second timeout per request
- ✅ Automatic retry with 3 different servers
- ✅ Fallback if one server fails
- ✅ Progress status updates

**Overpass API Servers**:
1. `https://overpass-api.de/api/interpreter`
2. `https://overpass.kumi.systems/api/interpreter`
3. `https://overpass.openstreetmap.fr/api/interpreter`

---

### **Method 2: Area/Polygon Import** 🔷

**Button**: "🔷 Area"  
**Function**: `toggleRoadAreaSelectionMode()` → `importOSMRoadsFromPolygon()`  
**Purpose**: Import roads from a user-drawn polygon area

**How it works**:
```
1. Click "🔷 Area" button
2. Mode activates (button turns green)
3. Draw polygon or rectangle on map
4. Polygon completed → automatic import triggered
5. Calculate bounding box of polygon
6. Query Overpass API for roads in bbox
7. Filter roads to only include those INSIDE polygon
8. Create road markers
9. Polygon stays visible for 1 second, then removed
10. Mode auto-deactivates
```

**Filtering Algorithm**:
```javascript
// For each road way:
1. Get all node coordinates
2. Check if ANY node is inside polygon (ray-casting)
3. Check if road center point is inside polygon
4. If either condition true → include road
5. Otherwise → exclude road
```

**Features**:
- ✅ Precise polygon-based filtering
- ✅ Supports polygon and rectangle shapes
- ✅ Visual feedback (polygon visible during import)
- ✅ Auto-deactivation after import
- ✅ Mutual exclusion with other polygon modes

---

### **Method 3: File Upload** 📂

**Button**: "📂 Upload"  
**Function**: `uploadOSMFile()`  
**Purpose**: Import roads from local .osm XML file

**How it works**:
```
1. Click "📂 Upload" button
2. File picker opens
3. Select .osm file
4. Parse XML using DOMParser
5. Extract ways with highway tags
6. Extract nodes
7. Create road markers
8. Add to osmRoadData
```

**Features**:
- ✅ Supports standard OSM XML format
- ✅ Validates XML structure
- ✅ Extracts highway tags
- ✅ Offline import capability

---

## 🎯 Street Name Capture

### **Auto-Capture Mode** 🎯

**Button**: "🎯 Auto-Capture"  
**Function**: `toggleOSMStreetNameCapture()`  
**State Variable**: `osmStreetNameCaptureActive`

**Purpose**: Automatically fetch street names from Yandex API during import

**How it works**:
```
1. Toggle "🎯 Auto-Capture" button (turns green when active)
2. During road import:
   - For each road without a name tag
   - Calculate road center point
   - Call Yandex Geocoding API
   - Extract street name from response
   - Assign to road.name
3. API key rotation (7 keys available)
4. Rate limiting (50 requests per key)
```

**API Integration**:
- **Service**: Yandex Geocoding API
- **Keys**: 7 rotating API keys
- **Limit**: 50 requests per key (350 total per session)
- **Fallback**: "Unnamed Road" if API fails

**Features**:
- ✅ Automatic street name enrichment
- ✅ API key rotation for higher limits
- ✅ Rate limit tracking
- ✅ Status updates with key usage
- ✅ Graceful fallback

---

## 🔷 Road Selection & Bulk Operations

### **Road Polygon Select Mode** 🔷

**Button**: "🔷 Select"  
**Function**: `toggleRoadPolygonSelectMode()` → `selectRoadsInPolygon()`  
**State Variable**: `roadPolygonSelectMode`

**Purpose**: Select multiple roads within a polygon for bulk operations

**How it works**:
```
1. Click "🔷 Select" button (turns green)
2. Draw polygon or rectangle on map
3. Algorithm checks each road:
   - Check if any node is inside polygon
   - Check if road center is inside polygon
   - If yes → add to selectedRoadsInPolygon[]
4. Selected roads highlighted in BLUE
5. Polygon auto-disappears after 500ms
6. Actions panel appears with bulk operations
```

**Selection Algorithm**:
```javascript
selectRoadsInPolygon(polygonLayer) {
    const polygonLatLngs = polygonLayer.getLatLngs()[0];
    
    this.osmRoadData.forEach(road => {
        // Check if any node is inside
        const hasNodeInside = road.nodes.some(node => 
            isPointInPolygonLatLng(node, polygonLatLngs)
        );
        
        // Check if center is inside
        const centerInside = isPointInPolygonLatLng(
            road.center, 
            polygonLatLngs
        );
        
        if (hasNodeInside || centerInside) {
            selectedRoadsInPolygon.push(road);
            // Highlight in blue
            road.polyline.setStyle({ color: '#3498db', weight: 3 });
        }
    });
}
```

**Features**:
- ✅ Polygon and rectangle support
- ✅ Accurate selection algorithm
- ✅ Visual highlighting (blue)
- ✅ Auto-disappearing polygon
- ✅ Selection count display

---

### **Bulk Operations Panel**

**Appears when roads are selected**

**Display**:
```
┌─────────────────────────────────┐
│ X roads selected        [✖ Clear]│
├─────────────────────────────────┤
│ [🧹 Wipe Names] [🗑️ Delete Roads]│
└─────────────────────────────────┘
```

#### **Operation 1: Wipe Names** 🧹

**Function**: `wipeSelectedRoadNames()`  
**Purpose**: Clear names for all selected roads

**How it works**:
```
1. Confirm with user
2. For each selected road:
   - Set road.name = "Unnamed Road"
   - Update polyline tooltip
3. Update road table
4. Save changes
```

#### **Operation 2: Delete Roads** 🗑️

**Function**: `deleteSelectedRoads()`  
**Purpose**: Remove selected roads from map and data

**How it works**:
```
1. Confirm with user
2. For each selected road:
   - Remove polyline from map
   - Remove from osmRoadData array
   - Remove from osmRoadMarkers array
3. Clear selection
4. Update road table
5. Update road count
```

#### **Operation 3: Clear Selection** ✖

**Function**: `cancelRoadSelection()`  
**Purpose**: Deselect all roads and hide actions panel

**How it works**:
```
1. Reset road colors to original
2. Clear selectedRoadsInPolygon array
3. Hide actions panel
4. Clear drawn polygons
```

---

## 🔍 Duplicate Management Mode

### **Duplicate Detection & Management** 🔍

**Button**: "🔍 Duplicates"  
**Function**: `toggleDuplicateManagementMode()`  
**State Variable**: `duplicateManagementMode`

**Purpose**: Identify and manage roads with duplicate names

**How it works**:
```
1. Click "🔍 Duplicates" button
2. System detects duplicate names
3. Assigns unique colors to each duplicate group
4. Shows info panel with duplicate count
5. Click any road → selects entire duplicate group
6. Table filters to show only selected group
7. Keyboard shortcuts for navigation
```

**Duplicate Detection**:
```javascript
detectDuplicateNames() {
    const nameCounts = new Map();
    
    // Count occurrences
    this.osmRoadData.forEach(road => {
        const count = nameCounts.get(road.name) || 0;
        nameCounts.set(road.name, count + 1);
    });
    
    // Return only duplicates (count > 1)
    return new Map(
        [...nameCounts].filter(([name, count]) => count > 1)
    );
}
```

**Color Assignment**:
- Each duplicate group gets a unique color
- 30 distinct colors available
- Colors persist across sessions
- Visual distinction on map and table

**Features**:
- ✅ Automatic duplicate detection
- ✅ Color-coded groups (30 colors)
- ✅ Click to select group
- ✅ Table filtering to group
- ✅ Keyboard navigation (↑/↓ arrows)
- ✅ Quick rename (Ctrl+Click)
- ✅ Info panel with statistics

**Keyboard Shortcuts**:
- **↑** - Previous road in group
- **↓** - Next road in group
- **Enter** - Rename selected road
- **Esc** - Deselect group

---

## ✂️ Split Road Mode

### **Road Splitting** ✂️

**Button**: "✂️ Split"  
**Function**: `toggleSplitRoadMode()`  
**State Variable**: `splitRoadMode`

**Purpose**: Divide long roads into multiple segments

**How it works**:
```
1. Click "✂️ Split" button (turns red)
2. Click on a road to select it as split target
3. Click on the road again to mark split points
4. Each click adds a split marker (red circle)
5. Click "Confirm Split" button
6. Road is divided at marked points
7. New road segments created with unique IDs
```

**Split Algorithm**:
```javascript
splitRoad(originalRoad, splitIndices) {
    // Sort split indices
    const sorted = splitIndices.sort((a, b) => a - b);
    
    // Create segments
    const segments = [];
    let start = 0;
    
    sorted.forEach(splitIndex => {
        const segment = {
            id: this.nextPositiveRoadId++,
            name: originalRoad.name,
            nodes: originalRoad.nodes.slice(start, splitIndex + 1),
            tags: { ...originalRoad.tags }
        };
        segments.push(segment);
        start = splitIndex;
    });
    
    // Last segment
    segments.push({
        id: this.nextPositiveRoadId++,
        name: originalRoad.name,
        nodes: originalRoad.nodes.slice(start),
        tags: { ...originalRoad.tags }
    });
    
    // Replace original with segments
    this.osmRoadData.splice(originalIndex, 1, ...segments);
}
```

**Features**:
- ✅ Visual split point markers
- ✅ Multiple split points per road
- ✅ Preview before confirming
- ✅ Unique IDs for new segments
- ✅ Preserves road properties
- ✅ Cancel option

**UI Elements**:
- Red split point markers (circles)
- Confirmation dialog
- Split point count display
- Segment count preview

---

## 📤 Export & Clear

### **Export to OSM** 📤

**Button**: "📤 Export"  
**Function**: `exportRoadsToOSM()`  
**Purpose**: Export road data to OSM XML format

**How it works**:
```
1. Click "📤 Export" button
2. Generate OSM XML structure
3. Include all roads with nodes
4. Include tags (highway, name, etc.)
5. Download as .osm file
```

**XML Structure**:
```xml
<?xml version="1.0" encoding="UTF-8"?>
<osm version="0.6">
  <node id="-1" lat="14.756" lon="-17.439"/>
  <node id="-2" lat="14.757" lon="-17.440"/>
  <way id="-100">
    <nd ref="-1"/>
    <nd ref="-2"/>
    <tag k="highway" v="residential"/>
    <tag k="name" v="Main Street"/>
  </way>
</osm>
```

---

### **Clear All Roads** 🗑️

**Button**: "🗑️ Clear"  
**Function**: `clearOSMRoads()`  
**Purpose**: Remove all roads from map and data

**How it works**:
```
1. Click "🗑️ Clear" button
2. Confirm with user
3. Remove all polylines from map
4. Clear osmRoadData array
5. Clear osmRoadMarkers array
6. Update road table (empty)
7. Update road count (0)
```

---

## 🎨 Visual Features

### **Road Display**

**Default Style**:
- Color: Based on highway type or duplicate status
- Weight: 2px
- Opacity: 0.7

**Hover Style**:
- Color: Orange (#ff6b35)
- Weight: 4px
- Opacity: 1.0

**Selected Style**:
- Color: Blue (#3498db)
- Weight: 3px
- Opacity: 1.0

**Duplicate Group Style**:
- Color: Unique color per group (30 colors)
- Weight: 3px
- Opacity: 0.8

---

### **Intersection Markers**

**Purpose**: Show where roads intersect  
**Display**: Small circle markers at intersection points  
**Color**: Red  
**Size**: 4px radius

**Detection**:
```javascript
// Find intersections between road segments
detectIntersections() {
    for (let i = 0; i < roads.length; i++) {
        for (let j = i + 1; j < roads.length; j++) {
            const intersections = findSegmentIntersections(
                roads[i].nodes,
                roads[j].nodes
            );
            // Add markers at intersection points
        }
    }
}
```

---

### **Endpoint Markers**

**Purpose**: Show start/end points of split roads  
**Display**: Small circle markers at road endpoints  
**Color**: Green  
**Size**: 4px radius

---

## 📊 Road Table

**Location**: Bottom of OSM panel  
**Display**: Scrollable table with road information

**Columns**:
1. **#** - Index number
2. **Name** - Road name (editable)
3. **Type** - Highway type (residential, primary, etc.)
4. **Actions** - Delete button

**Features**:
- ✅ Click row to select road on map
- ✅ Click name to edit inline
- ✅ Color-coded for duplicates
- ✅ Filtered view in duplicate mode
- ✅ Highlighted for selected roads
- ✅ Scrollable for large datasets

**Table Filtering**:
- **Normal Mode**: Shows all roads
- **Duplicate Mode**: Shows only selected duplicate group
- **Selection Mode**: Highlights selected roads

---

## 🔄 Mode Interactions

### **Mutual Exclusion**

The system ensures only one polygon-based mode is active at a time:

```
Pin Polygon Select ⟷ Road Area Selection ⟷ Road Polygon Select
```

**When activating a mode**:
1. Check if other polygon modes are active
2. If yes → deactivate them first
3. Show warning status
4. Then activate requested mode

**Example**:
```javascript
toggleRoadAreaSelectionMode() {
    // Disable pin polygon select if active
    if (this.polygonSelectMode) {
        this.updateStatus('⚠️ Disabling Pin Polygon Select mode first...');
        this.togglePolygonSelectMode();
    }
    
    // Disable road polygon select if active
    if (this.roadPolygonSelectMode) {
        this.updateStatus('⚠️ Disabling Road Polygon Select mode first...');
        this.toggleRoadPolygonSelectMode();
    }
    
    // Now activate road area selection
    this.roadAreaSelectionMode = true;
}
```

---

## 🗂️ Data Structure

### **Road Object**

```javascript
{
    id: -123,                    // Unique ID (negative for imported)
    name: "Main Street",         // Road name
    nodes: [                     // Array of coordinate objects
        { lat: 14.756, lon: -17.439 },
        { lat: 14.757, lon: -17.440 }
    ],
    center: { lat: 14.7565, lon: -17.4395 },  // Center point
    tags: {                      // OSM tags
        highway: "residential",
        surface: "asphalt",
        lanes: "2"
    },
    polyline: L.Polyline,        // Leaflet polyline object
    hitArea: L.Polyline          // Invisible wider line for clicks
}
```

### **State Variables**

```javascript
// OSM Road Management
this.osmRoadMode = false;                    // Panel open/closed
this.osmRoadData = [];                       // Array of road objects
this.osmRoadMarkers = [];                    // Array of polylines
this.osmRoadLayer = null;                    // Leaflet layer group
this.osmStreetNameCaptureActive = false;     // Auto-capture on/off

// Road Area Selection (Import)
this.roadAreaSelectionMode = false;          // Mode active/inactive
this.roadAreaDrawnItems = null;              // Leaflet FeatureGroup
this.roadAreaDrawControl = null;             // Leaflet Draw control

// Road Polygon Selection (Bulk Ops)
this.roadPolygonSelectMode = false;          // Mode active/inactive
this.selectedRoadsInPolygon = [];            // Selected roads array
this.roadPolygonDrawnItems = null;           // Leaflet FeatureGroup
this.roadPolygonDrawControl = null;          // Leaflet Draw control

// Duplicate Management
this.duplicateManagementMode = false;        // Mode active/inactive
this.selectedDuplicateGroup = null;          // Selected group name
this.duplicateGroupRoads = [];               // Roads in selected group
this.selectedDuplicateIndex = 0;             // Current index in group
this.duplicateNameColors = new Map();        // Name → color mapping

// Split Road Mode
this.splitRoadMode = false;                  // Mode active/inactive
this.splitRoadTarget = null;                 // Road being split
this.splitPoints = [];                       // Array of split points
this.splitPointMarkers = [];                 // Visual markers
this.nextPositiveRoadId = 1;                 // ID counter

// Intersection & Endpoint Markers
this.intersectionLayer = null;               // Leaflet layer group
this.intersectionMarkers = [];               // Array of markers
this.endpointLayer = null;                   // Leaflet layer group
this.endpointMarkers = [];                   // Array of markers
```

---

## 🎯 Complete Feature List

### **Import Features**
1. ✅ Viewport import (current map view)
2. ✅ Polygon/area import (user-drawn area)
3. ✅ File upload (.osm XML)
4. ✅ Auto-capture street names (Yandex API)
5. ✅ Multiple Overpass API servers with retry
6. ✅ Area size warning for large imports
7. ✅ Progress status updates

### **Selection Features**
8. ✅ Polygon-based road selection
9. ✅ Rectangle-based road selection
10. ✅ Visual highlighting (blue)
11. ✅ Selection count display
12. ✅ Auto-disappearing polygons

### **Bulk Operations**
13. ✅ Wipe names for selected roads
14. ✅ Delete selected roads
15. ✅ Clear selection

### **Duplicate Management**
16. ✅ Automatic duplicate detection
17. ✅ Color-coded duplicate groups (30 colors)
18. ✅ Click to select group
19. ✅ Table filtering to group
20. ✅ Keyboard navigation (↑/↓)
21. ✅ Quick rename (Ctrl+Click)
22. ✅ Info panel with statistics

### **Road Editing**
23. ✅ Inline name editing in table
24. ✅ Click row to select on map
25. ✅ Individual road deletion
26. ✅ Road splitting (multiple segments)
27. ✅ Split point markers
28. ✅ Split confirmation dialog

### **Visual Features**
29. ✅ Road polylines on map
30. ✅ Hover effects (orange highlight)
31. ✅ Selection highlighting (blue)
32. ✅ Duplicate group colors
33. ✅ Intersection markers (red)
34. ✅ Endpoint markers (green)
35. ✅ Tooltips with road info

### **Export & Management**
36. ✅ Export to OSM XML format
37. ✅ Clear all roads
38. ✅ Road count display
39. ✅ Scrollable road table
40. ✅ Panel toggle (show/hide)

### **Integration Features**
41. ✅ Mutual exclusion with pin polygon mode
42. ✅ Layer switcher repositioning
43. ✅ Status updates
44. ✅ Keyboard shortcuts
45. ✅ Confirmation dialogs

---

## 🔑 Keyboard Shortcuts

**Duplicate Management Mode**:
- **↑** - Previous road in duplicate group
- **↓** - Next road in duplicate group
- **Enter** - Rename selected road
- **Esc** - Deselect duplicate group

**Split Road Mode**:
- **Esc** - Cancel split operation

---

## 📈 Performance Considerations

### **Optimization Techniques**

1. **Duplicate Detection**: Called once, cached results
2. **Color Assignment**: Persistent Map for consistency
3. **Hit Areas**: Wider invisible lines for easier clicking
4. **Layer Groups**: Organized layers for efficient rendering
5. **Batch Updates**: Update table once after bulk operations

### **Memory Management**

- Roads stored in single array
- Polylines managed by Leaflet
- Markers grouped in layers
- Cleanup on mode deactivation

---

## 🎯 Use Cases

### **Use Case 1: Import Roads from Area**
```
1. Open OSM panel
2. Click "🔷 Area"
3. Draw polygon around desired area
4. Roads automatically imported
5. Review in table
```

### **Use Case 2: Find and Rename Duplicates**
```
1. Open OSM panel
2. Click "🔍 Duplicates"
3. Click any duplicate road
4. Group selected and highlighted
5. Use ↑/↓ to navigate
6. Press Enter to rename
7. Repeat for other duplicates
```

### **Use Case 3: Bulk Delete Roads**
```
1. Open OSM panel
2. Click "🔷 Select"
3. Draw polygon around roads to delete
4. Click "🗑️ Delete Roads"
5. Confirm deletion
```

### **Use Case 4: Split Long Road**
```
1. Open OSM panel
2. Click "✂️ Split"
3. Click road to select
4. Click on road to mark split points
5. Click "Confirm Split"
6. Road divided into segments
```

---

## ✅ Summary

The OSM Street/Road Import & Management system is a **comprehensive, feature-rich** tool for:

- ✅ Importing roads from multiple sources
- ✅ Managing road data efficiently
- ✅ Detecting and fixing duplicates
- ✅ Performing bulk operations
- ✅ Splitting and editing roads
- ✅ Exporting to standard formats

**Total Features**: 45+ distinct features  
**Import Methods**: 3 (Viewport, Area, File)  
**Management Modes**: 4 (Select, Duplicates, Split, Normal)  
**Bulk Operations**: 3 (Wipe, Delete, Clear)  
**Visual Elements**: 6 (Polylines, Hover, Selection, Duplicates, Intersections, Endpoints)

**Status**: ✅ **FULLY FUNCTIONAL AND PRODUCTION-READY**
