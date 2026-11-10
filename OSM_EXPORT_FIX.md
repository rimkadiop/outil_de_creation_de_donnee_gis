# 🔧 OSM Export Fix - Proper Way Elements

## Problem
The exported OSM file was creating **single nodes** (points) instead of **ways** (road lines). When opened in JOSM or other OSM editors, it showed thousands of points instead of road lines.

### Before (Wrong)
```xml
<osm version="0.6">
  <node id="-1" lat="14.754" lon="-17.453">
    <tag k="name" v="Main Street" />
    <tag k="highway" v="residential" />
  </node>
  <!-- More single nodes... -->
</osm>
```
Result: ❌ Shows as scattered points, not road lines

---

## Solution
Export proper OSM structure with **nodes** (geometry points) and **ways** (roads that reference those nodes).

### After (Correct)
```xml
<osm version="0.6">
  <!-- First: Export all geometry nodes -->
  <node id="-1" lat="14.7541693" lon="-17.4539096" />
  <node id="-2" lat="14.7541700" lon="-17.4539100" />
  <node id="-3" lat="14.7541800" lon="-17.4539200" />
  <!-- ... more nodes ... -->
  
  <!-- Second: Export ways that reference nodes -->
  <way id="-1">
    <nd ref="-1" />
    <nd ref="-2" />
    <nd ref="-3" />
    <!-- ... more node references ... -->
    <tag k="name" v="Main Street" />
    <tag k="highway" v="residential" />
    <tag k="surface" v="asphalt" />
  </way>
  <!-- More ways... -->
</osm>
```
Result: ✅ Shows as proper road lines with geometry

---

## Technical Implementation

### Export Process

#### 1. **First Pass: Export All Nodes**
```javascript
// Export unique geometry nodes
this.osmRoadData.forEach((road) => {
    road.nodes.forEach((node) => {
        const nodeKey = `${node.lat.toFixed(7)}_${node.lon.toFixed(7)}`;
        
        if (!nodeIdMap.has(nodeKey)) {
            const nodeId = nodeIdCounter--;
            nodeIdMap.set(nodeKey, nodeId);
            
            osmContent += `  <node id="${nodeId}" lat="${node.lat}" lon="${node.lon}" />\n`;
        }
    });
});
```

#### 2. **Second Pass: Export Ways**
```javascript
// Export ways with node references and tags
this.osmRoadData.forEach((road) => {
    const wayId = wayIdCounter--;
    
    osmContent += `  <way id="${wayId}">\n`;
    
    // Add node references
    road.nodes.forEach((node) => {
        const nodeKey = `${node.lat.toFixed(7)}_${node.lon.toFixed(7)}`;
        const nodeId = nodeIdMap.get(nodeKey);
        osmContent += `    <nd ref="${nodeId}" />\n`;
    });
    
    // Add tags
    osmContent += `    <tag k="name" v="${road.name}" />\n`;
    osmContent += `    <tag k="highway" v="${road.type}" />\n`;
    
    osmContent += `  </way>\n`;
});
```

---

## OSM Data Structure

### Elements Hierarchy
```
OSM File
├── Nodes (geometry points)
│   └── Just coordinates, no tags
│
└── Ways (roads/lines)
    ├── Node references (<nd ref="..."/>)
    └── Tags (name, highway, surface, etc.)
```

### Node (Geometry Point)
- **Purpose**: Define a geographic point
- **Contains**: lat, lon, id
- **No tags** on nodes (unless it's a standalone POI)

### Way (Road/Line)
- **Purpose**: Define a road, path, or area
- **Contains**: 
  - List of node references (`<nd ref="..."/>`)
  - Tags (name, highway type, etc.)
- **Forms**: A line connecting the referenced nodes

---

## Key Features

### ✅ Deduplication
Shared nodes (intersections) are exported only once:
```javascript
const nodeIdMap = new Map(); // Tracks unique nodes
const nodeKey = `${lat}_${lon}`; // Unique key per coordinate

if (!nodeIdMap.has(nodeKey)) {
    // Export node only once
}
```

### ✅ Preserves Edited Names
Uses the edited road name from your table:
```javascript
if (road.name && road.name !== 'Unnamed Road') {
    osmContent += `<tag k="name" v="${road.name}" />\n`;
}
```

### ✅ Includes All Tags
Exports all original OSM tags:
```javascript
// highway, surface, lanes, oneway, etc.
Object.keys(road.tags).forEach(key => {
    osmContent += `<tag k="${key}" v="${road.tags[key]}" />\n`;
});
```

### ✅ Yandex Street Names
If you used auto-capture, stores as separate tag:
```xml
<tag k="name" v="User Edited Name" />
<tag k="name:yandex" v="Yandex Captured Name" />
```

---

## Expected File Structure

### Sample Export
```xml
<?xml version='1.0' encoding='utf-8'?>
<osm version="0.6" generator="cadastral-mapping-app-road-manager">
  <!-- Nodes section -->
  <node id="-1" lat="14.7541693" lon="-17.4539096" />
  <node id="-2" lat="14.7541700" lon="-17.4539100" />
  <node id="-3" lat="14.7542000" lon="-17.4540000" />
  <node id="-4" lat="14.7490859" lon="-17.4606049" />
  <node id="-5" lat="14.7490900" lon="-17.4606100" />
  
  <!-- Ways section -->
  <way id="-1">
    <nd ref="-1" />
    <nd ref="-2" />
    <nd ref="-3" />
    <tag k="name" v="Avenue Leopold Sedar Senghor" />
    <tag k="highway" v="primary" />
    <tag k="lanes" v="2" />
    <tag k="surface" v="asphalt" />
  </way>
  
  <way id="-2">
    <nd ref="-4" />
    <nd ref="-5" />
    <tag k="name" v="Voie de Dégagement Nord" />
    <tag k="highway" v="trunk" />
    <tag k="lanes" v="2" />
    <tag k="oneway" v="yes" />
  </way>
</osm>
```

---

## Visualization in JOSM

### Before Fix
```
[JOSM View]
● ● ● ● ● ● ● ● 
  ● ● ● ● ● ●
● ● ● ● ● ● ●
```
Thousands of scattered points

### After Fix
```
[JOSM View]
────────────── (Avenue Leopold Sedar Senghor)
    │
    └──────── (Side Street)
          │
══════════════ (Voie de Dégagement Nord)
```
Proper road lines with names

---

## How to Use

### 1. Import Roads
- Zoom to area in your app
- Click "Import Roads from Current View"
- Roads appear as colored lines (green/orange)

### 2. Edit Names
- Click roads or table rows
- Edit names in the table
- Colors update automatically

### 3. Export
- Click "Export Roads to OSM File"
- File downloads with proper structure
- Open in JOSM to see road lines

### 4. Verify in JOSM
- File → Open → Select your exported .osm file
- Should see: ✅ Road lines, not points
- Tags panel shows: name, highway, etc.
- All geometry preserved

---

## Differences from Before

| Aspect | Before (Wrong) | After (Correct) |
|--------|---------------|-----------------|
| Structure | Single nodes | Nodes + Ways |
| Visualization | Points | Lines |
| Tags location | On nodes | On ways |
| Geometry | Lost | Preserved |
| JOSM display | Dots | Roads |
| Editable | Hard | Easy |
| OSM standard | ❌ No | ✅ Yes |

---

## Technical Notes

### Node ID Assignment
- Uses negative IDs (OSM convention for new elements)
- Starts at -1 and decrements
- Unique per coordinate

### Way ID Assignment
- Separate counter from nodes
- Also uses negative IDs
- One way per imported road

### Node References
- `<nd ref="-X" />` elements link to nodes
- Order matters (defines road shape)
- Forms connected line

### Tag Placement
- ✅ Tags go on `<way>` elements
- ❌ Not on `<node>` elements (unless standalone POI)

---

## Validation

### Valid OSM Way Structure
```xml
<way id="-1">
  <!-- Node references first -->
  <nd ref="-1" />
  <nd ref="-2" />
  <nd ref="-3" />
  
  <!-- Then tags -->
  <tag k="name" v="Street Name" />
  <tag k="highway" v="residential" />
</way>
```

### Requirements
- ✅ Minimum 2 nodes per way
- ✅ All referenced nodes must exist
- ✅ Tags after node references
- ✅ Valid tag keys and values

---

## Status: ✅ FIXED

Roads now export as proper OSM way elements with full geometry. When opened in JOSM or uploaded to OpenStreetMap, they will display as road lines with names, not as scattered points.

### Test It
1. Import some roads
2. Edit a few names
3. Export to OSM
4. Open in JOSM
5. See: ✅ Beautiful road lines with names!
