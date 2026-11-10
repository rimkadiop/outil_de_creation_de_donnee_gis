# 🔍 Polygon Road Import Debug Instructions

## Current Issue

All 340 roads are being filtered out (0 imported). Need to debug why the point-in-polygon check is failing.

## Debug Steps

### 1. Open Browser Console

Open the browser developer console (F12) and look for the debug messages when you import roads.

### 2. Draw Polygon and Import

1. Open OSM Road Management panel
2. Click "🔷 Area" button
3. Draw a polygon around the area
4. Watch the console output

### 3. Check Console Output

Look for these debug messages:

```
🔷 Processing X ways from Overpass API
🔷 Polygon has X vertices
🔷 First polygon vertex: [lon, lat]
🔷 Last polygon vertex: [lon, lat]
🔷 Polygon is closed (first = last): true/false
🔷 Polygon bbox: lat [min, max], lon [min, max]
```

Then for each of the first 5 roads:
```
🔷 Road 1:
   Name: Street Name
   Center: [lon: X.XXXXXX, lat: Y.YYYYYY]
   In bbox: lat true/false, lon true/false
   isInside result: true/false
```

### 4. What to Look For

#### Check 1: Polygon Coordinates
- **First vertex** should be `[longitude, latitude]` format
- **Example**: `[-17.45, 14.75]` (negative lon for West, positive lat for North)
- **Longitude** should be around -17.4 to -17.5 for Dakar
- **Latitude** should be around 14.7 to 14.8 for Dakar

#### Check 2: Road Centers
- Road centers should be within the polygon bounding box
- If "In bbox: lat true, lon true" but "isInside result: false", there's a polygon algorithm issue
- If "In bbox: lat false" or "lon false", the road is outside the bounding box

#### Check 3: Closed Polygon
- GeoJSON polygons should be closed (first point = last point)
- If "Polygon is closed: false", this might cause issues

## Possible Issues and Fixes

### Issue 1: Coordinate Order Wrong

**Symptom**: Polygon vertices show `[lat, lon]` instead of `[lon, lat]`

**Fix**: The coordinates are in the wrong order. Need to swap them.

### Issue 2: Polygon Not Closed

**Symptom**: "Polygon is closed: false"

**Fix**: The algorithm should handle this, but we added code to remove duplicate closing point.

### Issue 3: Roads Outside Bounding Box

**Symptom**: All roads show "In bbox: lat false" or "lon false"

**Fix**: The Overpass query bounding box might be wrong.

### Issue 4: Algorithm Bug

**Symptom**: Roads are in bounding box but isInside is always false

**Fix**: There's a bug in the ray-casting algorithm or coordinate format.

## Manual Test

You can manually test the algorithm in the console:

```javascript
// Get the app instance
const app = window.app || document.querySelector('#map').__leaflet_map__;

// Test with a known point inside your polygon
const testPoint = [-17.455, 14.748]; // [lon, lat] - adjust to your area
const polygon = [
    [-17.462, 14.744],
    [-17.449, 14.744],
    [-17.449, 14.752],
    [-17.462, 14.752],
    [-17.462, 14.744]  // closed
];

// Test
console.log('Test point:', testPoint);
console.log('Is inside:', app.isPointInPolygon(testPoint, polygon));
// Should return true if point is inside
```

## Expected Behavior

For a polygon in Dakar (Unite 14 area):
- Polygon bbox: lat [14.744, 14.752], lon [-17.462, -17.449]
- Roads with centers in this range should show "In bbox: lat true, lon true"
- Roads inside the polygon should show "isInside result: true"
- Some roads should be imported (not 0)

## Next Steps

Based on the console output, we can identify the exact issue and fix it. Please:

1. Draw a polygon
2. Try to import roads
3. Copy the console output (especially the first 5 roads)
4. Share the output so we can see what's happening

## Quick Fix Options

If the issue is clear from the console:

### Option A: Coordinate Order Issue
If coordinates are `[lat, lon]` instead of `[lon, lat]`, we need to swap them in the polygon extraction.

### Option B: Algorithm Issue
If the ray-casting algorithm is failing, we can try an alternative approach like checking if any road nodes are inside the polygon (not just the center).

### Option C: Fallback to Bounding Box
As a temporary workaround, we can use a more lenient check that includes roads partially in the polygon.
