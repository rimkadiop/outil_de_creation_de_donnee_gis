# 🏘️ Administrative Boundary Import Feature

## 📋 Overview

A new feature that allows importing roads from **named administrative boundaries** in OpenStreetMap, such as communes, neighborhoods, districts, and other administrative areas.

---

## 🎯 What It Does

Instead of manually drawing a polygon, you can:
1. **Search** for an administrative area by name (e.g., "Commune de Yoff", "Sicap Liberté")
2. **Preview** the boundary on the map
3. **Import** all roads within that boundary automatically

---

## 🚀 How to Use

### **Step 1: Open Boundary Search**
```
1. Open OSM Road Management panel (🛣️ OSM Roads button)
2. Click "🏘️ Boundary" button
3. Search panel appears
```

### **Step 2: Search for Area**
```
1. Type area name in search box:
   • "Commune de Yoff"
   • "Commune de Parcelles Assainies"
   • "Sicap Liberté"
   • "Quartier Medina"
   
2. Press Enter or click "🔍 Search"
3. Wait for results (1-3 seconds)
```

### **Step 3: Select Boundary**
```
1. Results appear in dropdown list
2. Click on desired result
3. Boundary appears on map (yellow dashed line)
4. Map zooms to fit boundary
```

### **Step 4: Import Roads**
```
1. Review boundary on map
2. Click "✅ Import Roads" button
3. Roads are imported (same as polygon import)
4. Boundary stays visible for reference
```

### **Step 5: Clear or Cancel**
```
• Click "🗑️ Clear" to remove boundary
• Click "✖ Cancel" to exit search mode
```

---

## 🎨 Visual Guide

### **Button Location**
```
OSM Road Management Panel:
┌─────────────────────────────────────┐
│ 🛣️ OSM Streets & Roads Manager     │
├─────────────────────────────────────┤
│ [📍 Viewport] [🔷 Area] [🏘️ Boundary] │ ← NEW!
│ [📂 Upload]                         │
└─────────────────────────────────────┘
```

### **Search Panel**
```
┌─────────────────────────────────────────┐
│ 🏘️ Search Administrative Boundary      │
├─────────────────────────────────────────┤
│ [Search box: e.g., Commune de Yoff...] │
│ [🔍 Search] [✖ Cancel]                  │
└─────────────────────────────────────────┘
```

### **Search Results**
```
┌─────────────────────────────────────────┐
│ Commune de Yoff, Dakar, Senegal        │
│ boundary • administrative               │
├─────────────────────────────────────────┤
│ Yoff, Dakar, Senegal                   │
│ place • suburb                          │
├─────────────────────────────────────────┤
│ ... (more results)                      │
└─────────────────────────────────────────┘
```

### **Confirmation Panel**
```
┌─────────────────────────────────────────┐
│ ✅ Boundary Found:                      │
│ Commune de Yoff, Dakar, Senegal        │
├─────────────────────────────────────────┤
│ [✅ Import Roads] [🗑️ Clear]            │
└─────────────────────────────────────────┘
```

---

## 🔧 Technical Implementation

### **API Used: Nominatim (OpenStreetMap)**

**Search Endpoint:**
```
https://nominatim.openstreetmap.org/search?
  q={search_query}
  &format=json
  &polygon_geojson=1
  &addressdetails=1
  &limit=10
```

**Parameters:**
- `q`: Search query (e.g., "Commune de Yoff")
- `format=json`: Return JSON format
- `polygon_geojson=1`: Include polygon geometry
- `addressdetails=1`: Include address details
- `limit=10`: Return up to 10 results

### **Data Flow**

```
User Input
    │
    ▼
Search Query → Nominatim API
    │
    ▼
Results with GeoJSON polygons
    │
    ▼
Display Results List
    │
    ▼
User Selects Result
    │
    ▼
Draw Boundary on Map (yellow dashed line)
    │
    ▼
User Confirms Import
    │
    ▼
Convert GeoJSON → Polygon Format
    │
    ▼
Call importOSMRoadsFromPolygon()
    │
    ▼
Import Roads (same as manual polygon)
```

### **Code Structure**

```javascript
// 1. Toggle search mode
toggleBoundarySearchMode() {
    // Show/hide search panel
    // Focus on search input
}

// 2. Search for boundaries
async searchAdministrativeBoundary() {
    // Call Nominatim API
    // Get results with polygon geometry
    // Display results
}

// 3. Display search results
displayBoundarySearchResults(results) {
    // Create clickable list
    // Show boundary type and name
}

// 4. Select a boundary
selectBoundary(boundaryData) {
    // Draw boundary on map (yellow dashed line)
    // Zoom to fit boundary
    // Show confirmation panel
}

// 5. Import roads from boundary
async confirmBoundaryImport() {
    // Convert GeoJSON to polygon format
    // Handle Polygon and MultiPolygon types
    // Call importOSMRoadsFromPolygon()
}

// 6. Clear boundary
clearBoundarySelection() {
    // Remove boundary layer from map
    // Clear stored data
}
```

### **Geometry Handling**

**Polygon Type:**
```javascript
if (geojson.type === 'Polygon') {
    polygon = {
        geometry: {
            coordinates: geojson.coordinates
        }
    };
}
```

**MultiPolygon Type:**
```javascript
if (geojson.type === 'MultiPolygon') {
    // Select largest polygon
    // Calculate area for each polygon
    // Use the one with largest area
}
```

---

## 🎯 Search Examples

### **Senegal - Dakar Examples**

**Communes:**
- "Commune de Yoff"
- "Commune de Parcelles Assainies"
- "Commune de Ouakam"
- "Commune de Ngor"
- "Commune de Mermoz-Sacré-Cœur"

**Neighborhoods:**
- "Sicap Liberté"
- "Medina Dakar"
- "Plateau Dakar"
- "Point E"
- "Fann Résidence"

**Districts:**
- "Arrondissement de Almadies"
- "Arrondissement de Grand Dakar"

### **Search Tips**

✅ **Good Searches:**
- Include "Commune de" for communes
- Include "Quartier" for neighborhoods
- Use full official names
- Include city name if ambiguous

❌ **Avoid:**
- Too generic terms ("Dakar" alone)
- Abbreviations without context
- Misspellings

---

## 🎨 Visual Styling

### **Boundary Line Style**
```javascript
{
    color: '#ffc107',        // Yellow/gold color
    weight: 3,               // 3px line width
    opacity: 0.8,            // 80% opacity
    fillOpacity: 0.1,        // 10% fill opacity
    dashArray: '10,5'        // Dashed line (10px dash, 5px gap)
}
```

### **Search Panel Colors**
- Background: `#fff3cd` (light yellow)
- Border: `#ffc107` (gold)
- Hover: `#e3f2fd` (light blue)

### **Confirmation Panel Colors**
- Background: `#d4edda` (light green)
- Border: `#28a745` (green)

---

## 🔄 Integration with Existing Features

### **Uses Same Import Logic**
The boundary import reuses the existing `importOSMRoadsFromPolygon()` function, which means it automatically includes:

✅ **Point-in-Polygon Filtering**
- Only roads inside boundary are imported
- Roads crossing boundary are included if any node is inside

✅ **Duplicate Prevention**
- Respects "🛡️ Skip Duplicates" setting
- Geometry-based duplicate detection

✅ **Auto Street Name Capture**
- Respects "🎯 Auto-Capture" setting
- Fetches names from Yandex API if enabled

✅ **Duplicate Detection**
- Automatic color-coding of duplicate names
- Same duplicate management features

✅ **All Existing Features**
- Road table updates
- Road count updates
- Status messages
- Error handling

---

## 📊 Comparison with Other Import Methods

| Feature | Viewport | Manual Polygon | **Boundary Search** |
|---------|----------|----------------|---------------------|
| **Activation** | 1 click | Click + draw | Search + select |
| **Precision** | Low | High | High |
| **Speed** | Fast | Medium | Medium |
| **User Effort** | Minimal | Manual drawing | Type name |
| **Area Shape** | Rectangle | Any shape | Administrative boundary |
| **Use Case** | Quick import | Custom areas | Named areas |
| **Boundary Visible** | No | Yes (1 sec) | Yes (permanent) |

---

## 🎯 Use Cases

### **Use Case 1: Import Entire Commune**
```
Goal: Import all roads in Commune de Yoff

Steps:
1. Click "🏘️ Boundary"
2. Search "Commune de Yoff"
3. Select result
4. Click "✅ Import Roads"
5. Wait for import (may take 30-60 seconds)

Result: All roads in Yoff commune imported
```

### **Use Case 2: Import Specific Neighborhood**
```
Goal: Import roads in Sicap Liberté

Steps:
1. Click "🏘️ Boundary"
2. Search "Sicap Liberté Dakar"
3. Select correct result
4. Preview boundary on map
5. Click "✅ Import Roads"

Result: All roads in Sicap Liberté imported
```

### **Use Case 3: Compare Multiple Areas**
```
Goal: Import roads from several communes

Steps:
1. Import Commune de Yoff (boundary search)
2. Clear boundary (🗑️ Clear)
3. Import Commune de Ouakam (boundary search)
4. Clear boundary
5. Import Commune de Ngor (boundary search)

Result: Roads from all three communes in dataset
```

---

## ⚠️ Important Notes

### **API Rate Limits**
- Nominatim has usage limits
- Max 1 request per second
- Be respectful of the service

### **Search Quality**
- Results depend on OSM data quality
- Some areas may not have boundaries
- Try different search terms if no results

### **Geometry Types**
- Supports Polygon and MultiPolygon
- For MultiPolygon, uses largest polygon
- Some complex boundaries may not work perfectly

### **Import Time**
- Large boundaries take longer
- Same as manual polygon import
- Progress shown in status bar

---

## 🐛 Troubleshooting

### **Problem: No Results Found**
**Solutions:**
- Try different spelling
- Add "Commune de" or "Quartier"
- Include city name (e.g., "Yoff Dakar")
- Check spelling in OpenStreetMap

### **Problem: Wrong Boundary Selected**
**Solutions:**
- Click "🗑️ Clear" to remove
- Search again with more specific terms
- Check result details before confirming

### **Problem: Import Takes Too Long**
**Solutions:**
- Boundary may be very large
- Wait for timeout (90 seconds)
- Try smaller area
- Use manual polygon for partial import

### **Problem: Boundary Not Visible**
**Solutions:**
- Zoom out to see full boundary
- Check if boundary layer is on map
- Click result again to redraw

---

## 🔑 Keyboard Shortcuts

- **Enter** in search box → Search
- **Esc** → Cancel search (future enhancement)

---

## 📈 Performance

### **Search Speed**
- Nominatim API: 1-3 seconds
- Depends on network speed
- Results cached by browser

### **Import Speed**
- Same as manual polygon import
- Depends on boundary size
- Large communes: 30-90 seconds
- Small neighborhoods: 10-30 seconds

---

## ✅ Feature Checklist

- [x] Search button in OSM panel
- [x] Search input with placeholder
- [x] Nominatim API integration
- [x] Results display with details
- [x] Boundary preview on map
- [x] Yellow dashed boundary line
- [x] Zoom to boundary
- [x] Confirmation panel
- [x] Import roads functionality
- [x] Clear boundary option
- [x] Cancel search option
- [x] Enter key support
- [x] Error handling
- [x] Status messages
- [x] Integration with existing import
- [x] Polygon and MultiPolygon support

---

## 🎉 Summary

The **Administrative Boundary Import** feature provides a **user-friendly way** to import roads from named areas without manual polygon drawing.

**Key Benefits:**
✅ No manual drawing required
✅ Search by name (intuitive)
✅ Preview before import
✅ Accurate administrative boundaries
✅ Integrates with all existing features
✅ Permanent boundary reference

**Perfect For:**
- Importing entire communes
- Neighborhood-specific data collection
- Administrative area analysis
- Quick area-based imports

**Status:** ✅ **FULLY IMPLEMENTED AND READY TO USE**

