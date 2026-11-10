# Road Geocoding at 38% Length - Implementation

## Overview
Changed the reverse geocoding trigger point for OSM roads from **50% (center)** to **38% along the road length**.

---

## Why 38%?

Using 38% instead of the geometric center (50%) provides several advantages:

1. **Avoids Intersections**: Many roads have intersections near their midpoint, which can return incorrect street names
2. **Better Accuracy**: The 38% point is more likely to be on a clear section of the road
3. **Consistent Results**: Reduces the chance of getting intersection names or cross-street names

---

## Implementation

### New Helper Function: `calculateRoadPointAtPercentage()`

```javascript
calculateRoadPointAtPercentage(nodes, percentage = 0.38) {
    // 1. Calculate distances between consecutive nodes using Haversine formula
    // 2. Build cumulative distance array
    // 3. Find target distance (38% of total)
    // 4. Locate which segment contains the target point
    // 5. Interpolate exact coordinates within that segment
    return { lat, lon };
}
```

### Algorithm Details

**Step 1: Calculate Segment Distances**
```javascript
// Uses Haversine formula for accurate distance on Earth's surface
const R = 6371000; // Earth radius in meters
// Calculate distance between each pair of consecutive nodes
```

**Step 2: Find Target Segment**
```javascript
const targetDistance = totalDistance * 0.38; // 38% of total road length
// Find which segment contains this distance
```

**Step 3: Interpolate Exact Point**
```javascript
const ratio = distanceIntoSegment / segment.distance;
const lat = segment.start.lat + (segment.end.lat - segment.start.lat) * ratio;
const lon = segment.start.lon + (segment.end.lon - segment.start.lon) * ratio;
```

---

## Example

### Road with 4 nodes:
```
Node 1: [14.690, -17.440]  ──┐
                              │ Segment 1: 100m
Node 2: [14.695, -17.445]  ──┤
                              │ Segment 2: 150m
Node 3: [14.700, -17.450]  ──┤
                              │ Segment 3: 50m
Node 4: [14.705, -17.455]  ──┘

Total Length: 300m
Target: 38% = 114m
```

**Calculation:**
- Segment 1: 0-100m (target not here)
- Segment 2: 100-250m (target at 114m - **HERE!**)
- Distance into Segment 2: 114 - 100 = 14m
- Ratio: 14/150 = 0.093
- **Geocoding Point**: Node 2 + 9.3% toward Node 3

---

## Updated Locations

All road import functions now use the 38% calculation:

1. ✅ **Polygon Area Import** (`importOSMRoadsFromPolygon`)
2. ✅ **Viewport Import** (`importOSMRoadsFromViewport`)
3. ✅ **Boundary Import** (`importOSMRoadsFromBoundary`)
4. ✅ **Split Road Function** (`splitRoadAtPoints`)

---

## Before vs After

### Before (50% - Geometric Center)
```javascript
// Simple average of all nodes
const centerLat = nodes.reduce((sum, n) => sum + n.lat, 0) / nodes.length;
const centerLon = nodes.reduce((sum, n) => sum + n.lon, 0) / nodes.length;
```

**Problem**: Doesn't account for actual road length - treats all segments equally

### After (38% - Distance-Based)
```javascript
// Calculate point at 38% of actual road length
const roadPoint = this.calculateRoadPointAtPercentage(nodes, 0.38);
const centerLat = roadPoint.lat;
const centerLon = roadPoint.lon;
```

**Benefit**: Accounts for actual distances between nodes

---

## Visual Comparison

```
Road with uneven segments:

Old Method (50% by node count):
Node1 ─── Node2 ─────────────── Node3 ─── Node4
              ↑ (50% = Node 2.5)
              Geocoding here (may be at intersection)

New Method (38% by distance):
Node1 ─── Node2 ─────────────── Node3 ─── Node4
                    ↑ (38% of total distance)
                    Geocoding here (clear road section)
```

---

## Performance

- **Minimal Impact**: Calculation is done once per road during import
- **Haversine Formula**: Accurate for distances up to ~1000km
- **Fallback**: If calculation fails, falls back to simple average

---

## Configuration

The percentage is configurable via the function parameter:

```javascript
// Use 38% (default)
const point = this.calculateRoadPointAtPercentage(nodes);

// Use different percentage
const point = this.calculateRoadPointAtPercentage(nodes, 0.25); // 25%
const point = this.calculateRoadPointAtPercentage(nodes, 0.50); // 50% (old behavior)
```

---

## Testing Recommendations

1. Import roads in an area with many intersections
2. Compare street names at 38% vs 50%
3. Verify that fewer intersection names are captured
4. Check that street names are more consistent

---

## Summary

✅ Reverse geocoding now triggers at **38% of road length** (not 50%)  
✅ Uses **Haversine distance calculation** for accuracy  
✅ Applied to **all road import methods**  
✅ **Configurable** percentage parameter  
✅ **Fallback** to simple average if needed
