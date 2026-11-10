# 📏 Yandex API Road Length Analysis

## 🔍 Question

**Can we get road length from Yandex API while importing streets?**

---

## 📋 Current Implementation

### **What We're Using Now**

**API:** Yandex Geocoding API (Reverse Geocoding)  
**Endpoint:** `https://geocode-maps.yandex.ru/1.x/`

**Current Request:**
```javascript
const url = `https://geocode-maps.yandex.ru/1.x/?` +
    `apikey=${yandexApiKey}` +
    `&geocode=${roadData.lon},${roadData.lat}` +  // Center point
    `&format=json` +
    `&kind=street` +
    `&results=1`;
```

**What We Get:**
```json
{
  "response": {
    "GeoObjectCollection": {
      "featureMember": [{
        "GeoObject": {
          "name": "Rue de la République",
          "description": "Dakar, Senegal",
          "Point": {
            "pos": "-17.4467 14.7167"
          }
        }
      }]
    }
  }
}
```

**Data Extracted:**
- ✅ Street name
- ✅ Description (city, country)
- ✅ Coordinates
- ❌ **NO road length**
- ❌ **NO road geometry**
- ❌ **NO distance information**

---

## ⚠️ The Problem

### **Yandex Geocoding API Limitations**

The **Yandex Geocoding API** is designed for:
- Converting addresses to coordinates (geocoding)
- Converting coordinates to addresses (reverse geocoding)
- Finding place names

**It does NOT provide:**
- ❌ Road lengths
- ❌ Road geometries
- ❌ Distance measurements
- ❌ Route information

---

## 🔍 Alternative: Calculate Length from OSM Data

### **Good News: We Already Have the Data!**

When we import roads from OpenStreetMap, we get:
- ✅ All road nodes (coordinates)
- ✅ Complete road geometry
- ✅ All points along the road

**We can calculate the length ourselves!**

---

## 📐 Solution: Calculate Road Length

### **Method: Haversine Formula**

Calculate distance between consecutive nodes and sum them up.

```javascript
// Calculate road length from nodes
calculateRoadLength(nodes) {
    if (!nodes || nodes.length < 2) return 0;
    
    let totalLength = 0;
    
    for (let i = 0; i < nodes.length - 1; i++) {
        const node1 = nodes[i];
        const node2 = nodes[i + 1];
        
        // Calculate distance between two points using Haversine formula
        const distance = this.calculateDistance(
            node1.lat, node1.lon,
            node2.lat, node2.lon
        );
        
        totalLength += distance;
    }
    
    return totalLength; // in meters
}

// Haversine formula for distance between two lat/lon points
calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371000; // Earth's radius in meters
    const φ1 = lat1 * Math.PI / 180;
    const φ2 = lat2 * Math.PI / 180;
    const Δφ = (lat2 - lat1) * Math.PI / 180;
    const Δλ = (lon2 - lon1) * Math.PI / 180;
    
    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    
    return R * c; // Distance in meters
}
```

---

## 🎯 Implementation Plan

### **Step 1: Add Length Calculation Function**

```javascript
// Add to EnhancedCadastralMappingApp class

calculateRoadLength(nodes) {
    if (!nodes || nodes.length < 2) return 0;
    
    let totalLength = 0;
    
    for (let i = 0; i < nodes.length - 1; i++) {
        const node1 = nodes[i];
        const node2 = nodes[i + 1];
        
        const distance = this.calculateDistance(
            node1.lat, node1.lon,
            node2.lat, node2.lon
        );
        
        totalLength += distance;
    }
    
    return totalLength;
}

calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371000; // Earth's radius in meters
    const φ1 = lat1 * Math.PI / 180;
    const φ2 = lat2 * Math.PI / 180;
    const Δφ = (lat2 - lat1) * Math.PI / 180;
    const Δλ = (lon2 - lon1) * Math.PI / 180;
    
    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    
    return R * c;
}

formatRoadLength(meters) {
    if (meters < 1000) {
        return `${Math.round(meters)} m`;
    } else {
        return `${(meters / 1000).toFixed(2)} km`;
    }
}
```

---

### **Step 2: Calculate Length During Import**

```javascript
// In importOSMRoadsFromPolygon() or importOSMRoadsFromView()

const roadData = {
    id: way.id,
    osmId: way.id,
    name: way.tags?.name || 'Unnamed Road',
    type: way.tags?.highway || 'road',
    lat: centerLat,
    lon: centerLon,
    tags: way.tags || {},
    nodes: validNodes,
    
    // NEW: Calculate and store road length
    length: this.calculateRoadLength(validNodes),  // in meters
    lengthFormatted: this.formatRoadLength(this.calculateRoadLength(validNodes))
};
```

---

### **Step 3: Display Length in Table**

```javascript
// In updateOSMRoadTable()

<tr>
    <td>${index + 1}</td>
    <td>${road.name}</td>
    <td>${road.type}</td>
    <td>${road.lengthFormatted || 'N/A'}</td>  <!-- NEW COLUMN -->
    <td>
        <button onclick="app.deleteOSMRoad(${index})">🗑️</button>
    </td>
</tr>
```

**Table Header:**
```html
<thead>
    <tr>
        <th>#</th>
        <th>Name</th>
        <th>Type</th>
        <th>Length</th>  <!-- NEW COLUMN -->
        <th>Actions</th>
    </tr>
</thead>
```

---

### **Step 4: Show Length in Tooltip**

```javascript
// In addOSMRoadMarker()

const tooltipContent = `
    <strong>${roadData.name}</strong><br>
    Type: ${roadData.type}<br>
    Length: ${roadData.lengthFormatted || 'N/A'}  <!-- NEW -->
`;

roadData.hitArea.bindTooltip(tooltipContent, {
    permanent: false,
    sticky: true,
    direction: 'top',
    className: 'road-tooltip'
});
```

---

## 📊 Example Output

### **Road Data with Length**

```javascript
{
    id: 123456,
    name: "Rue de la République",
    type: "residential",
    lat: 14.7167,
    lon: -17.4467,
    nodes: [
        { lat: 14.7160, lon: -17.4460 },
        { lat: 14.7165, lon: -17.4465 },
        { lat: 14.7170, lon: -17.4470 },
        // ... more nodes
    ],
    length: 450.5,              // meters
    lengthFormatted: "451 m"    // formatted string
}
```

### **Table Display**

```
┌────┬─────────────────────┬─────────────┬──────────┬─────────┐
│ #  │ Name                │ Type        │ Length   │ Actions │
├────┼─────────────────────┼─────────────┼──────────┼─────────┤
│ 1  │ Rue de la République│ residential │ 451 m    │ 🗑️      │
│ 2  │ Avenue Pompidou     │ primary     │ 1.25 km  │ 🗑️      │
│ 3  │ Unnamed Road        │ tertiary    │ 320 m    │ 🗑️      │
└────┴─────────────────────┴─────────────┴──────────┴─────────┘
```

---

## 🎯 Accuracy

### **Haversine Formula Accuracy**

**Pros:**
- ✅ Very accurate for short distances (< 1 km)
- ✅ Good accuracy for medium distances (1-10 km)
- ✅ Fast calculation
- ✅ No API calls needed

**Accuracy:**
- Short roads (< 500m): ±1-2 meters
- Medium roads (500m-2km): ±5-10 meters
- Long roads (> 2km): ±10-50 meters

**Good enough for:**
- ✅ Road length estimation
- ✅ Comparison between roads
- ✅ Sorting by length
- ✅ Statistics and analysis

---

## 📈 Use Cases

### **1. Road Statistics**

```javascript
// Calculate total road length in area
const totalLength = this.osmRoadData.reduce((sum, road) => 
    sum + (road.length || 0), 0
);

console.log(`Total road length: ${this.formatRoadLength(totalLength)}`);
```

### **2. Filter by Length**

```javascript
// Find roads longer than 1 km
const longRoads = this.osmRoadData.filter(road => 
    road.length > 1000
);
```

### **3. Sort by Length**

```javascript
// Sort roads by length (longest first)
const sortedRoads = [...this.osmRoadData].sort((a, b) => 
    (b.length || 0) - (a.length || 0)
);
```

### **4. Export with Length**

```javascript
// Include length in CSV/Excel export
const csvData = this.osmRoadData.map(road => ({
    name: road.name,
    type: road.type,
    length: road.lengthFormatted,
    lengthMeters: road.length
}));
```

---

## 🔄 Alternative APIs (Not Recommended)

### **Yandex Maps API (Different from Geocoding)**

**API:** Yandex Maps JavaScript API  
**Capability:** Can calculate routes and distances  
**Problem:** 
- ❌ Requires different API key
- ❌ More complex integration
- ❌ Rate limits
- ❌ Not designed for bulk road data

### **Google Maps Distance Matrix API**

**Capability:** Calculate distances between points  
**Problem:**
- ❌ Expensive (paid API)
- ❌ Rate limits
- ❌ Overkill for our use case

### **OpenStreetMap Routing APIs**

**Examples:** OSRM, GraphHopper  
**Problem:**
- ❌ Designed for routing, not road lengths
- ❌ Additional API calls
- ❌ Unnecessary complexity

---

## ✅ Recommendation

### **Use Client-side Calculation**

**Why:**
1. ✅ **We already have the data** (OSM nodes)
2. ✅ **No additional API calls** (free, fast)
3. ✅ **Accurate enough** (±1-10 meters)
4. ✅ **Simple implementation** (Haversine formula)
5. ✅ **No rate limits** (calculated locally)
6. ✅ **Works offline** (no network needed)

**Don't use Yandex API for length because:**
1. ❌ Geocoding API doesn't provide length
2. ❌ Would need different API (Maps API)
3. ❌ Additional API calls (slow, rate limited)
4. ❌ Unnecessary when we have the data

---

## 🎯 Summary

### **Question:** Can we get road length from Yandex API?

**Answer:** ❌ **No, Yandex Geocoding API doesn't provide road length.**

### **Solution:** ✅ **Calculate length from OSM node data**

**Method:**
1. Use Haversine formula
2. Calculate distance between consecutive nodes
3. Sum up all distances
4. Store in road data
5. Display in table and tooltips

**Benefits:**
- ✅ Free (no API calls)
- ✅ Fast (local calculation)
- ✅ Accurate (±1-10 meters)
- ✅ Simple (one formula)
- ✅ Reliable (no rate limits)

---

## 📝 Implementation Status

**Status:** ⚠️ **NOT YET IMPLEMENTED**

**Required:**
1. Add `calculateRoadLength()` function
2. Add `calculateDistance()` function (Haversine)
3. Add `formatRoadLength()` function
4. Calculate length during import
5. Add length column to table
6. Add length to tooltips
7. Add length to export

**Estimated Time:** 30-60 minutes

---

**Conclusion:** We don't need Yandex API for road length. We can calculate it ourselves from the OSM data we already have, and it will be more accurate, faster, and free!

