# Along-Road Collision Avoidance System

## Problem Illustrated

Looking at your image with the blue, yellow, and purple roads:

```
Yellow Road (curved)
    ╱╲
   ╱  ╲
  ╱    ╲
 ╱      ╲════════ Purple Road (horizontal)
║        ║
║ Blue   ║
║ Road   ║
║        ║
```

**The Issue:**
- Blue road's 38% point might be exactly where purple road crosses it
- Both roads would geocode at the intersection
- Both get the same street name → **DUPLICATES!**

---

## Solution: Move Along the Same Road

Instead of moving perpendicular (left/right off the road), the system now moves **forward or backward along the same road line**.

### Visual Example

**Before (Collision at 38%):**
```
Blue Road:
Start ═══════════╬═══════════ End
     0%         38%         100%
                 ↑
            Purple crosses here
            (collision!)
```

**After (Moved to 28%):**
```
Blue Road:
Start ═══════════╬═══════════ End
     0%    28%   38%         100%
            ↑     ↑
         Clear! Original
```

---

## How It Works

### Step 1: Calculate Base Point (38%)
```javascript
const basePoint = getPointAt38Percent(roadNodes);
```

### Step 2: Check for Collision
```javascript
if (isPointNearOtherRoads(basePoint, allRoads, threshold=15m)) {
    // Collision detected!
}
```

### Step 3: Try Alternative Positions Along Road
```javascript
// Try moving forward/backward along the SAME road
const offsets = [
    -5%, +5%,   // Try 33% or 43%
    -10%, +10%, // Try 28% or 48%
    -15%, +15%, // Try 23% or 53%
    -20%, +20%, // Try 18% or 58%
    -25%, +25%, // Try 13% or 63%
    -30%, +30%, // Try 8% or 68%
    -35%, +35%  // Try 3% or 73%
];

for (offset in offsets) {
    testPosition = basePoint + offset;
    if (isPositionClear(testPosition)) {
        return testPosition; // Found clear spot!
    }
}
```

---

## Algorithm Details

### Distance Calculation
Uses Haversine formula for accurate Earth-surface distances:
```javascript
calculateDistance(lat1, lon1, lat2, lon2) {
    // Returns distance in meters
}
```

### Collision Detection
Checks if point is within 15 meters of any other road:
```javascript
isPointNearOtherRoads(lat, lon, currentRoad, allRoads, threshold=15) {
    for (road of allRoads) {
        if (road === currentRoad) continue;
        
        for (node of road.nodes) {
            if (distance(point, node) < 15m) {
                return true; // Too close!
            }
        }
    }
    return false;
}
```

### Point Calculation Along Road
```javascript
getPointAtPercentage(segments, totalDistance, percentage) {
    targetDistance = totalDistance * percentage;
    
    // Find which segment contains this distance
    for (segment of segments) {
        if (targetDistance <= segment.end) {
            // Interpolate within segment
            ratio = (targetDistance - segment.start) / segment.length;
            lat = segment.startLat + (segment.endLat - segment.startLat) * ratio;
            lon = segment.startLon + (segment.endLon - segment.startLon) * ratio;
            return {lat, lon};
        }
    }
}
```

---

## Offset Progression

The system tries positions in this order:

| Attempt | Offset | New Position | Direction |
|---------|--------|--------------|-----------|
| 1 | -5% | 33% | Backward |
| 2 | +5% | 43% | Forward |
| 3 | -10% | 28% | Backward |
| 4 | +10% | 48% | Forward |
| 5 | -15% | 23% | Backward |
| 6 | +15% | 53% | Forward |
| 7 | -20% | 18% | Backward |
| 8 | +20% | 58% | Forward |
| 9 | -25% | 13% | Backward |
| 10 | +25% | 63% | Forward |
| 11 | -30% | 8% | Backward |
| 12 | +30% | 68% | Forward |
| 13 | -35% | 3% | Backward |
| 14 | +35% | 73% | Forward |

**Range**: Stays between 3% and 97% of road length (never at extreme ends)

---

## Real-World Example

### Blue Road (from your image)

**Scenario:**
- Blue road is 500 meters long
- 38% point = 190 meters from start
- Purple road crosses at 190 meters
- **Collision detected!**

**Avoidance Process:**
1. Try 33% (165m) - Still near intersection ❌
2. Try 43% (215m) - Still near intersection ❌
3. Try 28% (140m) - **Clear!** ✅

**Result:**
- Blue road geocodes at 140m (28% along its length)
- Purple road geocodes at its own 38% point
- **Different locations = Different names!**

---

## Console Logging

When avoidance is applied, you'll see:

```
⚠️ Collision detected at 38%, trying alternative positions along road...
✅ Found clear position at 28% (10% backward)
🔄 Avenue Cheikh Anta Diop: Moved from 38% to 28%
```

---

## Key Differences from Previous Approach

| Aspect | Old (Perpendicular) | New (Along Road) |
|--------|-------------------|------------------|
| **Movement Direction** | Left/Right off road | Forward/Backward on road |
| **Stays on Road** | No | Yes ✅ |
| **Max Distance** | 35% of segment width | 35% of road length |
| **Better for Crossings** | No | Yes ✅ |
| **Better for Parallels** | Maybe | Yes ✅ |

---

## Integration

Applied in all import functions:

```javascript
// Polygon import
const roadPoint = this.calculateRoadPointAtPercentage(
    validNodes, 
    0.38, 
    this.osmRoadData  // Pass existing roads
);

if (roadPoint.avoided) {
    console.log(`🔄 ${roadName}: Moved from ${roadPoint.originalPercent}% to ${roadPoint.newPercent}%`);
}
```

---

## Benefits

✅ **Stays on Road**: Geocoding point always on the actual road line  
✅ **Avoids Intersections**: Moves away from crossing points  
✅ **Bidirectional**: Tries both forward and backward  
✅ **Progressive**: Starts with small moves (5%), increases if needed  
✅ **Safe Bounds**: Never goes to extreme ends (stays 3%-97%)  
✅ **Fallback**: Uses original 38% if all positions blocked  

---

## Configuration

```javascript
// Base geocoding position
const BASE_PERCENTAGE = 0.38; // 38% along road

// Collision threshold
const COLLISION_THRESHOLD = 15; // meters

// Maximum offset range
const MAX_OFFSET = 0.35; // ±35% from base position

// Offset steps
const OFFSETS = [-0.05, +0.05, -0.10, +0.10, ..., -0.35, +0.35];

// Safe bounds
const MIN_PERCENTAGE = 0.03; // Don't go below 3%
const MAX_PERCENTAGE = 0.97; // Don't go above 97%
```

---

## Summary

The system now intelligently moves the geocoding point **along the same road line** (forward or backward) when it detects a collision with another road. This ensures each road gets its own unique street name by avoiding intersection points, while always staying on the actual road path.

Perfect for your scenario where the blue road's 38% point crosses the purple road!
