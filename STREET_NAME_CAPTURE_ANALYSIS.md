# Street/Road Name Capture - Reverse Geocoding Analysis

## Overview
The application uses **Yandex Geocoding API** for reverse geocoding to capture street names for both house pins and OSM roads.

---

## How It Works

### 1. **For House Pins** (Manual Pin Placement)

#### Trigger Point
- When a user places a pin on the map AND "🛣️ Street Name Capture Mode" is **active**
- The reverse geocoding happens at the **exact coordinates where the pin is placed**

#### Process Flow
```
User clicks map → Pin placed at [lat, lng] 
                ↓
Street Name Capture Mode Active?
                ↓ YES
Call captureStreetName(houseData)
                ↓
Yandex API: geocode={lng},{lat}
                ↓
Returns street name at that exact point
                ↓
Street name saved to pin data
```

#### API Call
```javascript
const url = `https://geocode-maps.yandex.ru/1.x/?apikey=${yandexApiKey}&geocode=${houseData.lng},${houseData.lat}&format=json&kind=street&results=1`;
```

**Key Point**: Uses the **exact pin coordinates** (where user clicked)

---

### 2. **For OSM Roads** (Imported from OpenStreetMap)

#### Trigger Point
- When importing roads from OSM AND "🎯 Auto-Capture" is **active**
- The reverse geocoding happens at the **CENTER POINT (MIDPOINT)** of the road

#### Center Point Calculation
The center is calculated as the **arithmetic mean** of all road nodes:

```javascript
// Calculate center point of the road
const centerLat = validNodes.reduce((sum, n) => sum + n.lat, 0) / validNodes.length;
const centerLon = validNodes.reduce((sum, n) => sum + n.lon, 0) / validNodes.length;

// Store in roadData
roadData.lat = centerLat;
roadData.lon = centerLon;
```

#### Process Flow
```
Import OSM Roads → Parse road geometry (nodes)
                         ↓
Calculate center point (average of all nodes)
                         ↓
Auto-Capture Active?
                         ↓ YES
Call fetchStreetNameForRoad(roadData)
                         ↓
Yandex API: geocode={centerLon},{centerLat}
                         ↓
Returns street name at center point
                         ↓
Updates road name if found
```

#### API Call
```javascript
const url = `https://geocode-maps.yandex.ru/1.x/?apikey=${yandexApiKey}&geocode=${roadData.lon},${roadData.lat}&format=json&kind=street&results=1`;
```

**Key Point**: Uses the **calculated center point** (arithmetic mean of all road nodes)

---

## Where Does Reverse Geocoding Trigger?

### House Pins
- **Location**: Exact click position
- **When**: Immediately after pin placement (if mode active)
- **Coordinates**: User-selected point

### OSM Roads
- **Location**: Center/midpoint of the road
- **When**: During import process (if auto-capture active)
- **Coordinates**: Calculated as average of all road nodes

---

## Smart Features

### 1. **Skip Already Named Roads**
```javascript
// SKIP if road already has a name from OSM (not "Unnamed Road")
if (roadData.osmOriginalName && roadData.osmOriginalName !== 'Unnamed Road') {
    console.log(`⏭️ Skipping road ${roadData.osmId}: Already has OSM name "${roadData.osmOriginalName}"`);
    return;
}
```

### 2. **API Key Rotation**
- Multiple Yandex API keys supported
- Automatic rotation after reaching request limit (default: 25,000 requests per key)
- Prevents rate limiting

### 3. **Batch Processing**
- For OSM roads, updates table every 10 roads during import
- Prevents UI freezing during large imports

---

## Coordinate Precision

### House Pins
- Uses **6 decimal places** precision
- Example: `14.693722, -17.444722`

### OSM Roads
- Center point calculated from all nodes
- For a road with nodes at:
  - Node 1: [14.69, -17.44]
  - Node 2: [14.70, -17.45]
  - Node 3: [14.71, -17.46]
- Center = [(14.69+14.70+14.71)/3, (-17.44-17.45-17.46)/3]
- Center = [14.7, -17.45]

---

## API Response Handling

### Success Case
```javascript
const geoObject = data.response.GeoObjectCollection.featureMember[0].GeoObject;
const streetName = geoObject.name;
// Returns: "Avenue Cheikh Anta Diop" or similar
```

### Failure Cases
- **No data found**: Sets street name to "Unknown"
- **API error**: Sets street name to "API Error {status}"
- **Network error**: Sets street name to "Error"

---

## Toggle Buttons

### For House Pins
- **Button**: "🛣️ Street" (in Pin Manager panel)
- **Shortcut**: Press `S` key
- **States**: 
  - Inactive: Gray button "🛣️ Street"
  - Active: Green button "🛣️ Street Name (Active)"

### For OSM Roads
- **Button**: "🎯 Auto-Capture" (in OSM Roads panel)
- **States**:
  - Inactive: Gray button "🎯 Auto-Capture Street Names"
  - Active: Green button "🎯 Auto-Capture (Active)"

---

## Summary

| Feature | House Pins | OSM Roads |
|---------|-----------|-----------|
| **Geocoding Point** | Exact click location | Center/midpoint of road |
| **Calculation** | User-selected | Average of all nodes |
| **When Triggered** | On pin placement | During import |
| **Skip Logic** | N/A | Skips if OSM name exists |
| **Toggle Button** | 🛣️ Street | 🎯 Auto-Capture |
| **API Parameter** | `geocode={lng},{lat}` | `geocode={centerLon},{centerLat}` |

**Key Insight**: The reverse geocoding for roads uses the **geometric center (midpoint)** of the entire road, not the start or end point. This provides the most representative street name for the road segment.
