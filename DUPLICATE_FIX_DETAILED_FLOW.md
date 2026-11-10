# Duplicate Fix System - Detailed Flow Explanation

## 🎯 HOW IT WORKS: COMPLETE STEP-BY-STEP

Let me explain exactly how the system triggers the 3 positions, runs avoidance logic, catches the new name, and validates it.

---

## 📋 THE COMPLETE FLOW

### Overview: Sequential Processing (NOT Parallel)

**IMPORTANT:** The 3 positions are tried **ONE AT A TIME** (sequentially), not at the same time. The system stops as soon as it finds a different name.

```
Position 1 (50%) → Check name → Same? → Try Position 2
Position 2 (5%)  → Check name → Same? → Try Position 3
Position 3 (95%) → Check name → Different? → STOP! Use this!
```

---

## 🔄 DETAILED STEP-BY-STEP FLOW

### Example: Road named "Avenue A" (duplicate)

```javascript
// Starting state
Road: {
    name: "Avenue A",
    nodes: [node1, node2, node3, node4],
    lat: 14.756,
    lon: -17.439
}
```

---

### **STEP 1: Identify Duplicate Roads**

```javascript
// Count how many roads have each name
const nameCount = {};
this.osmRoadData.forEach(road => {
    const name = road.name || 'Unnamed Road';
    nameCount[name] = (nameCount[name] || 0) + 1;
});

// Result:
nameCount = {
    "Avenue A": 3,      // ← DUPLICATE! (3 roads with this name)
    "Rue B": 1,
    "Main Street": 2,   // ← DUPLICATE! (2 roads with this name)
    "Oak Road": 1
}

// Filter to get only duplicates
const duplicateRoads = this.osmRoadData.filter(road => {
    const name = road.name || 'Unnamed Road';
    return nameCount[name] > 1;  // More than 1 road with this name
});

// Result: 5 roads (3 "Avenue A" + 2 "Main Street")
```

---

### **STEP 2: Process Each Duplicate Road (One at a Time)**

```javascript
for (let i = 0; i < duplicateRoads.length; i++) {
    const road = duplicateRoads[i];
    const oldName = road.name;  // "Avenue A"
    
    // Process this road...
}
```

---

### **STEP 3: Hide the Road (Visual Feedback)**

```javascript
// Save original properties
const originalColor = road.color;      // e.g., "#27ae60" (green)
const originalOpacity = road.opacity;  // e.g., 1.0

// Make road invisible
road.opacity = 0;
this.updateAllRoadColors();  // Refresh map

// Wait so user can see the road disappear
await new Promise(resolve => setTimeout(resolve, 150));
```

**What happens:** The road disappears from the map for 150ms.

---

### **STEP 4: Build List of Roads to Avoid**

```javascript
// Get all OTHER roads (exclude current road)
const otherRoads = this.osmRoadData.filter(r => r !== road);

// Filter to roads we MUST avoid
const roadsToAvoid = otherRoads.filter(r => {
    // RULE 1: Always avoid roads with the same name
    if (r.name === oldName) return true;  // "Avenue A"
    
    // RULE 2: Avoid physically connected roads
    return this.areRoadsConnected(road.nodes, r.nodes);
});
```

#### How `areRoadsConnected()` Works

```javascript
areRoadsConnected(road1Nodes, road2Nodes) {
    // CHECK 1: Do roads share any nodes? (within ~5m)
    for (const node1 of road1Nodes) {
        for (const node2 of road2Nodes) {
            const latDiff = Math.abs(node1.lat - node2.lat);
            const lonDiff = Math.abs(node1.lon - node2.lon);
            
            if (latDiff < 0.00005 && lonDiff < 0.00005) {
                return true;  // ✅ CONNECTED (shared node)
            }
        }
    }
    
    // CHECK 2: Are endpoints close to any point? (within 10m)
    const endpoints1 = [road1Nodes[0], road1Nodes[road1Nodes.length - 1]];
    
    for (const endpoint of endpoints1) {
        for (const node of road2Nodes) {
            const dist = this.calculateDistance(
                endpoint.lat, endpoint.lon, 
                node.lat, node.lon
            );
            
            if (dist < 10) {  // Within 10 meters
                return true;  // ✅ CONNECTED (Y-junction or T-junction)
            }
        }
    }
    
    return false;  // ❌ NOT CONNECTED
}
```

**Result:**
```javascript
roadsToAvoid = [
    { name: "Avenue A", nodes: [...] },  // Same name
    { name: "Avenue A", nodes: [...] },  // Same name
    { name: "Rue B", nodes: [...] }      // Physically connected
]
// Total: 3 roads to avoid
```

---

### **STEP 5: Calculate the 3 Positions**

```javascript
const positionsToTry = [
    0.50,           // 50% - middle
    0.50 - 0.65,    // -65% from middle = -0.15
    0.50 + 0.65     // +65% from middle = 1.15
].map(pos => Math.max(0.05, Math.min(0.95, pos)));

// After clamping to 5%-95% range:
positionsToTry = [0.50, 0.05, 0.95]
```

**Visual:**
```
Road: 0% ──────────────── 50% ──────────────── 100%
      ↑                    ↑                    ↑
      5%                 Middle                95%
   Position 2          Position 1          Position 3
```

---

### **STEP 6: Try Each Position (Sequential Loop)**

Now the system tries each position **ONE AT A TIME** until it finds a different name.

---

#### **ATTEMPT 1: Position 50% (Middle)**

```javascript
const position = 0.50;  // 50%
console.log(`   🔍 Trying position 50%...`);

// SUBSTEP A: Calculate point at 50% with avoidance
const roadPoint = this.calculateRoadPointAtPercentage(
    road.nodes,      // [node1, node2, node3, node4]
    0.50,            // 50% position
    roadsToAvoid     // [3 roads to avoid]
);
```

##### Inside `calculateRoadPointAtPercentage()`:

```javascript
// 1. Build segments with distances
segments = [
    { start: node1, end: node2, distance: 50m, cumulativeDistance: 0 },
    { start: node2, end: node3, distance: 100m, cumulativeDistance: 50m },
    { start: node3, end: node4, distance: 80m, cumulativeDistance: 150m }
]
totalDistance = 230m

// 2. Calculate point at 50%
targetDistance = 230m × 0.50 = 115m

// 3. Find which segment contains 115m
// Segment 2 (50m-150m) contains 115m
// Position: 65m into segment 2

// 4. Interpolate coordinates
ratio = (115 - 50) / 100 = 0.65
lat = node2.lat + (node3.lat - node2.lat) × 0.65
lon = node2.lon + (node3.lon - node2.lon) × 0.65

basePoint = { lat: 14.7565, lon: -17.4395 }

// 5. Check if this point is near connected roads
const hasCollision = this.isPointNearConnectedRoads(
    14.7565,         // lat
    -17.4395,        // lon
    road.nodes,      // current road nodes
    roadsToAvoid,    // [3 roads to avoid]
    30               // threshold: 30 meters
);
```

##### Inside `isPointNearConnectedRoads()`:

```javascript
// Check distance to each road in roadsToAvoid
for (const avoidRoad of roadsToAvoid) {
    // Skip if same road
    if (avoidRoad.nodes === road.nodes) continue;
    
    // Check if roads are connected
    if (!this.areRoadsConnected(road.nodes, avoidRoad.nodes)) {
        continue;  // Skip if not connected
    }
    
    // Calculate distance to ALL segments of this road
    for (let i = 0; i < avoidRoad.nodes.length - 1; i++) {
        const distToSegment = this.distanceToSegment(
            14.7565, -17.4395,  // our point
            avoidRoad.nodes[i].lat, avoidRoad.nodes[i].lon,
            avoidRoad.nodes[i+1].lat, avoidRoad.nodes[i+1].lon
        );
        
        if (distToSegment < 30) {  // Within 30 meters
            return true;  // ❌ COLLISION!
        }
    }
}

return false;  // ✅ CLEAR
```

**Let's say:** The point at 50% is CLEAR (no collision).

```javascript
// Result from calculateRoadPointAtPercentage:
roadPoint = { lat: 14.7565, lon: -17.4395 }
```

```javascript
// SUBSTEP B: Update road coordinates temporarily
road.lat = 14.7565;
road.lon = -17.4395;

// SUBSTEP C: Fetch street name from Yandex API
await this.fetchStreetNameForRoad(road);
```

##### Inside `fetchStreetNameForRoad()`:

```javascript
const yandexApiKey = this.yandexApiKeys[this.currentYandexApiKeyIndex];

// Build API URL
const url = `https://geocode-maps.yandex.ru/1.x/?` +
            `apikey=${yandexApiKey}` +
            `&geocode=${road.lon},${road.lat}` +  // -17.4395,14.7565
            `&format=json` +
            `&kind=street` +
            `&results=1`;

// Make API request
const response = await fetch(url);
const data = await response.json();

// Extract street name from response
const geoObject = data?.response?.GeoObjectCollection?.featureMember?.[0]?.GeoObject;

if (geoObject) {
    const streetName = geoObject.name || geoObject.description;
    
    // UPDATE THE ROAD'S NAME
    road.name = streetName;  // "Avenue A" (same name!)
    road.yandexStreetName = streetName;
    
    console.log(`✅ Fetched street name: ${streetName}`);
}
```

**API Response Example:**
```json
{
  "response": {
    "GeoObjectCollection": {
      "featureMember": [{
        "GeoObject": {
          "name": "Avenue A",
          "description": "Dakar, Senegal",
          "metaDataProperty": {
            "GeocoderMetaData": {
              "kind": "street"
            }
          }
        }
      }]
    }
  }
}
```

```javascript
// SUBSTEP D: Check if name changed
newName = road.name;  // "Avenue A"

console.log(`      → Got name: "${newName}"`);

// SUBSTEP E: Validate - Is it different from old name?
if (newName !== oldName) {  // "Avenue A" !== "Avenue A" → FALSE
    // SUCCESS! Stop trying other positions
    break;
}

// Same name, continue to next position...
await new Promise(resolve => setTimeout(resolve, 200));  // Wait 200ms
```

**Result:** Same name "Avenue A", continue to next position.

---

#### **ATTEMPT 2: Position 5% (Near Start)**

```javascript
const position = 0.05;  // 5%
console.log(`   🔍 Trying position 5%...`);

// Calculate point at 5%
const roadPoint = this.calculateRoadPointAtPercentage(
    road.nodes,
    0.05,
    roadsToAvoid
);

// Result: { lat: 14.7561, lon: -17.4391 }

// Update road coordinates
road.lat = 14.7561;
road.lon = -17.4391;

// Fetch street name from Yandex
await this.fetchStreetNameForRoad(road);

// Let's say API returns: "Avenue A" (still same name!)
newName = road.name;  // "Avenue A"

console.log(`      → Got name: "${newName}"`);

// Validate
if (newName !== oldName) {  // "Avenue A" !== "Avenue A" → FALSE
    break;
}

// Same name, continue to next position...
await new Promise(resolve => setTimeout(resolve, 200));
```

**Result:** Same name "Avenue A", continue to next position.

---

#### **ATTEMPT 3: Position 95% (Near End)**

```javascript
const position = 0.95;  // 95%
console.log(`   🔍 Trying position 95%...`);

// Calculate point at 95%
const roadPoint = this.calculateRoadPointAtPercentage(
    road.nodes,
    0.95,
    roadsToAvoid
);

// Result: { lat: 14.7569, lon: -17.4399 }

// Update road coordinates
road.lat = 14.7569;
road.lon = -17.4399;

// Fetch street name from Yandex
await this.fetchStreetNameForRoad(road);

// Let's say API returns: "Rue B" (DIFFERENT NAME!)
newName = road.name;  // "Rue B"

console.log(`      → Got name: "${newName}"`);

// Validate
if (newName !== oldName) {  // "Rue B" !== "Avenue A" → TRUE ✅
    console.log(`   ✅ SUCCESS at 95%: "Avenue A" → "Rue B"`);
    
    bestPosition = 0.95;
    successCount++;
    
    changedRoads.push({
        road: road,
        oldName: "Avenue A",
        newName: "Rue B",
        position: 0.95
    });
    
    break;  // ✅ STOP! We found a different name!
}
```

**Result:** Different name "Rue B" found! Stop trying other positions.

---

### **STEP 7: Make Road Visible Again**

```javascript
// Restore original properties
road.opacity = originalOpacity;  // 1.0
road.color = originalColor;      // "#27ae60"

// Update map to show the road again
this.updateAllRoadColors();
this.updateOSMRoadTable();

// Wait so user can see the change
await new Promise(resolve => setTimeout(resolve, 350));
```

**What happens:** The road reappears on the map with the new name "Rue B".

---

### **STEP 8: Highlight Changed Roads**

After all duplicate roads are processed:

```javascript
// Highlight roads that changed names in bright green
changedRoads.forEach(item => {
    item.road.color = '#00FF00';  // Bright green
    item.road.highlightedAsChanged = true;
});

this.updateAllRoadColors();
```

---

## 🎯 VALIDATION LOGIC

### How the System Validates a New Name

```javascript
// VALIDATION RULE: Simple string comparison
if (newName !== oldName) {
    // ✅ VALID - Name changed
    // Stop trying other positions
    // Mark as success
    break;
} else {
    // ❌ INVALID - Same name
    // Continue to next position
    continue;
}
```

**That's it!** The validation is very simple:
- If the new name is **different** from the old name → **SUCCESS**
- If the new name is **the same** as the old name → **CONTINUE**

---

## 📊 COMPLETE FLOW DIAGRAM

```
┌─────────────────────────────────────────────────────────────┐
│ START: User clicks "🔄 Fix Duplicates"                      │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ Find all roads with duplicate names                         │
│ Result: 5 roads (3 "Avenue A" + 2 "Main Street")           │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ FOR EACH duplicate road (sequential):                       │
│                                                              │
│   ┌──────────────────────────────────────────────────────┐ │
│   │ Road #1: "Avenue A"                                  │ │
│   └──────────────────────────────────────────────────────┘ │
│                          ↓                                   │
│   ┌──────────────────────────────────────────────────────┐ │
│   │ Hide road (opacity = 0)                              │ │
│   │ Wait 150ms                                           │ │
│   └──────────────────────────────────────────────────────┘ │
│                          ↓                                   │
│   ┌──────────────────────────────────────────────────────┐ │
│   │ Build roadsToAvoid list:                             │ │
│   │ - Roads with same name ("Avenue A")                  │ │
│   │ - Physically connected roads                         │ │
│   │ Result: 3 roads to avoid                             │ │
│   └──────────────────────────────────────────────────────┘ │
│                          ↓                                   │
│   ┌──────────────────────────────────────────────────────┐ │
│   │ Calculate 3 positions: [50%, 5%, 95%]                │ │
│   └──────────────────────────────────────────────────────┘ │
│                          ↓                                   │
│   ┌──────────────────────────────────────────────────────┐ │
│   │ TRY Position 1: 50%                                  │ │
│   │   ├─ Calculate point with avoidance                  │ │
│   │   ├─ Update road.lat, road.lon                       │ │
│   │   ├─ Fetch from Yandex API                           │ │
│   │   ├─ Got: "Avenue A"                                 │ │
│   │   └─ Same name? YES → Continue                       │ │
│   └──────────────────────────────────────────────────────┘ │
│                          ↓                                   │
│   ┌──────────────────────────────────────────────────────┐ │
│   │ TRY Position 2: 5%                                   │ │
│   │   ├─ Calculate point with avoidance                  │ │
│   │   ├─ Update road.lat, road.lon                       │ │
│   │   ├─ Fetch from Yandex API                           │ │
│   │   ├─ Got: "Avenue A"                                 │ │
│   │   └─ Same name? YES → Continue                       │ │
│   └──────────────────────────────────────────────────────┘ │
│                          ↓                                   │
│   ┌──────────────────────────────────────────────────────┐ │
│   │ TRY Position 3: 95%                                  │ │
│   │   ├─ Calculate point with avoidance                  │ │
│   │   ├─ Update road.lat, road.lon                       │ │
│   │   ├─ Fetch from Yandex API                           │ │
│   │   ├─ Got: "Rue B"                                    │ │
│   │   └─ Different name? YES → SUCCESS! STOP!           │ │
│   └──────────────────────────────────────────────────────┘ │
│                          ↓                                   │
│   ┌──────────────────────────────────────────────────────┐ │
│   │ Show road (opacity = 1)                              │ │
│   │ Update map with new name "Rue B"                     │ │
│   │ Wait 350ms                                           │ │
│   └──────────────────────────────────────────────────────┘ │
│                                                              │
│   (Repeat for remaining 4 duplicate roads...)               │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ Highlight all changed roads in bright green (#00FF00)      │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ Show alert summary:                                         │
│ "Changed: 3, Unchanged: 2"                                  │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ END                                                          │
└─────────────────────────────────────────────────────────────┘
```

---

## 🔑 KEY POINTS

### 1. Sequential, Not Parallel
- Positions are tried **one at a time**
- System **stops** as soon as a different name is found
- If position 1 succeeds, positions 2 and 3 are never tried

### 2. Avoidance Logic Runs Inside `calculateRoadPointAtPercentage()`
- For each position (50%, 5%, 95%), the function:
  - Calculates the base point at that percentage
  - Checks if it's near connected roads (30m threshold)
  - If collision detected, searches for a clear position along the road
  - Returns the best coordinates

### 3. Name Validation is Simple
- Just compares: `newName !== oldName`
- If different → Success, stop trying
- If same → Continue to next position

### 4. Visual Feedback
- Road disappears (opacity = 0) before processing
- Road reappears (opacity = 1) after processing
- Changed roads highlighted in bright green

### 5. API Efficiency
- Maximum 3 API requests per road
- 200ms delay between requests
- Stops early if name changes (saves API calls)

---

## 💡 EXAMPLE SCENARIOS

### Scenario A: Success on First Position

```
Position 1 (50%): "Avenue A" → "Rue B" ✅ STOP!
Position 2 (5%):  NOT TRIED (stopped early)
Position 3 (95%): NOT TRIED (stopped early)

Result: 1 API request used
```

### Scenario B: Success on Third Position

```
Position 1 (50%): "Avenue A" → "Avenue A" ❌ Continue
Position 2 (5%):  "Avenue A" → "Avenue A" ❌ Continue
Position 3 (95%): "Avenue A" → "Rue B" ✅ STOP!

Result: 3 API requests used
```

### Scenario C: No Success (All Same)

```
Position 1 (50%): "Avenue A" → "Avenue A" ❌ Continue
Position 2 (5%):  "Avenue A" → "Avenue A" ❌ Continue
Position 3 (95%): "Avenue A" → "Avenue A" ❌ End

Result: 3 API requests used, road unchanged
```

---

## 🎓 SUMMARY

The duplicate fix system:

1. **Identifies** duplicate roads by counting names
2. **Processes** each duplicate road sequentially
3. **Hides** the road temporarily (visual feedback)
4. **Builds** a list of roads to avoid (same name + connected)
5. **Calculates** 3 positions: 50%, 5%, 95%
6. **Tries** each position one at a time:
   - Calculate coordinates with avoidance
   - Update road position
   - Fetch name from Yandex API
   - Validate: Is name different?
   - If YES → Stop, mark as success
   - If NO → Continue to next position
7. **Shows** the road again with new name
8. **Highlights** changed roads in bright green

The key insight: **Sequential processing with early stopping** makes the system efficient while still finding unique names for most duplicate roads.
