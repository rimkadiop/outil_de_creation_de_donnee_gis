# 🔧 Street Name Auto-Capture Fix

## Problem

When importing roads with "Auto-Capture" mode active:
- ✅ Street names were being fetched from Yandex (visible in console)
- ❌ Names were NOT showing in the table (still showed "Unnamed Road")
- ❌ Roads stayed ORANGE on the map (should turn GREEN when named)
- ❌ Table wasn't updating during import

### Root Causes

1. **Wrong field updated**: Fetched names stored in `yandexStreetName` instead of `name`
2. **Color not updated**: Polyline color wasn't changed from orange to green
3. **No real-time updates**: Table only refreshed once at the end

---

## Solution

### 1. Update Main Name Field
```javascript
// BEFORE (Wrong)
roadData.yandexStreetName = streetName;  // Only stores reference
console.log(`Fetched: ${streetName}`);

// AFTER (Fixed)
roadData.yandexStreetName = streetName;  // Store reference
roadData.name = streetName;              // UPDATE MAIN NAME ✅
```

### 2. Update Polyline Color
```javascript
// Update polyline color from orange to green
if (roadData.polyline) {
    const newColor = '#27ae60'; // Green
    roadData.polyline.originalStyle.color = newColor;
    if (!roadData.selected) {
        roadData.polyline.setStyle({ color: newColor });
    }
}
```

### 3. Real-Time Table Updates
```javascript
// Update table every 10 roads to show progress
if (importedCount % 10 === 0) {
    this.updateOSMRoadTable();
}
```

---

## Expected Behavior Now

### Import Process

1. **Click "Import Roads from Current View"**
2. **Roads appear on map** as orange lines (unnamed)
3. **If Auto-Capture is Active:**
   - Fetches name from Yandex for each road
   - Line turns GREEN when name found
   - Table updates every 10 roads
   - Name appears in table
4. **Final result:**
   - Green lines = roads with names
   - Orange lines = roads without names (Yandex didn't find them)

### Visual Updates

```
Before Fix:
├─ Console: "Fetched: Rue PA26-48" ✅
├─ Map: Orange line (unnamed) ❌
└─ Table: "Unnamed Road" ❌

After Fix:
├─ Console: "Fetched: Rue PA26-48" ✅
├─ Map: GREEN line ✅
└─ Table: "Rue PA26-48" ✅
```

---

## Technical Changes

### File: `script.js` - `fetchStreetNameForRoad()` method

#### Added Lines
```javascript
// UPDATE THE MAIN NAME FIELD
roadData.name = streetName;

// Update polyline color from orange to green
if (roadData.polyline) {
    const newColor = '#27ae60'; // Green
    roadData.polyline.originalStyle.color = newColor;
    if (!roadData.selected) {
        roadData.polyline.setStyle({ color: newColor });
    }
}
```

### File: `script.js` - `importOSMRoadsFromView()` method

#### Added Lines
```javascript
// Fetch street name via Yandex if capture is active
if (this.osmStreetNameCaptureActive) {
    await this.fetchStreetNameForRoad(roadData);
    
    // Update table every 10 roads to show progress
    if (importedCount % 10 === 0) {
        this.updateOSMRoadTable();
    }
}
```

---

## Data Flow

### Complete Process

```
1. Import Road from OSM
   ├─ Create roadData with nodes
   ├─ Initial name: "Unnamed Road"
   ├─ Create polyline (orange)
   └─ Add to osmRoadData array

2. If Auto-Capture Active
   ├─ Fetch from Yandex API
   ├─ Extract street name
   ├─ UPDATE: roadData.name = "Rue PA26-48"
   ├─ UPDATE: roadData.yandexStreetName = "Rue PA26-48"
   ├─ UPDATE: polyline color → green
   └─ Log to console

3. Every 10 Roads
   └─ Refresh table (shows new names)

4. After All Roads
   └─ Final table refresh
```

---

## Field Usage

### `roadData.name`
- **Purpose**: Main display name
- **Used for**: Table display, export, color determination
- **Updated by**: Yandex fetch, user edits

### `roadData.yandexStreetName`
- **Purpose**: Reference to Yandex-provided name
- **Used for**: Export as `name:yandex` tag
- **Preserved**: Even if user edits main name

---

## Color Logic

### Determination
```javascript
const hasName = road.name && road.name !== 'Unnamed Road';
const lineColor = hasName ? '#27ae60' : '#e67e22';
```

### Updates When
- ✅ Road imported with name from OSM
- ✅ Name fetched from Yandex
- ✅ User edits name in table
- ✅ Name changed programmatically

---

## Testing Scenarios

### Test 1: Import with Auto-Capture Active
```
1. Activate Auto-Capture (button turns green)
2. Import roads from current view
3. Watch console for "Fetched street name..."
4. VERIFY: Table shows fetched names
5. VERIFY: Lines turn green on map
6. VERIFY: Table updates every ~10 roads
```

### Test 2: Import without Auto-Capture
```
1. Keep Auto-Capture inactive (button gray)
2. Import roads from current view
3. VERIFY: All roads show "Unnamed Road"
4. VERIFY: All lines stay orange
5. Click Auto-Capture button
6. Import again
7. VERIFY: Now names appear and lines turn green
```

### Test 3: Manual Name Editing
```
1. Import roads (with or without auto-capture)
2. Click on a road name in table
3. Edit the name
4. Press Enter or click away
5. VERIFY: Line color updates (green if named, orange if blank)
6. VERIFY: Status column updates
```

---

## Performance

### Update Frequency
- **Table refresh**: Every 10 roads
- **Map update**: Immediate per road
- **Status update**: After all complete

### Expected Times (1050 roads)
- **Import**: 2-3 seconds
- **Name fetch**: ~105 updates (every 10 roads)
- **Total time**: 30-60 seconds (depending on Yandex API response)

---

## Export Behavior

### With Captured Names
```xml
<way id="-1">
  <nd ref="-1" />
  <nd ref="-2" />
  <!-- User's name (may be edited) -->
  <tag k="name" v="Rue PA26-48" />
  <tag k="highway" v="residential" />
  <!-- Original Yandex name (preserved) -->
  <tag k="name:yandex" v="Rue PA26-48" />
</way>
```

### Why Both Tags?
- **`name`**: Current name (may be edited by user)
- **`name:yandex`**: Original Yandex suggestion (reference)

---

## Console Output

### Expected Messages
```javascript
// During import with auto-capture
"Fetched street name for road 154817372: Rue PA26-48"
"Fetched street name for road 154817374: Rue PA25-09"
// ... (one per road)

// After import
"✅ Imported 1050 roads from OpenStreetMap"
```

### No Errors Expected
- ❌ No "undefined" errors
- ❌ No color update failures
- ❌ No table refresh issues

---

## Status: ✅ FIXED

All three issues resolved:
1. ✅ Names now update in table
2. ✅ Lines turn green when named
3. ✅ Table refreshes during import

### Try It Now!
1. Click "Auto-Capture" button (turns green)
2. Import roads
3. Watch names appear in table
4. Watch lines turn green on map
5. See real-time updates! 🎉
