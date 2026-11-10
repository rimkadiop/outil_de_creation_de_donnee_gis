# 🛣️ OSM Road Management Feature

## Overview

A comprehensive feature for importing, managing, and exporting OpenStreetMap (OSM) roads and streets directly within the Cadastral Mapping Application. This feature provides a dedicated side panel with full CRUD operations and integrates the existing Yandex reverse geocoding API for street name capture.

## Feature Location

- **Activation Button**: Located beside the "📁 Upload Map" button in the main control panel
- **Button Text**: 🛣️ OSM Roads
- **Side Panel**: Opens a dedicated clean panel on the right side of the screen

## Key Features

### 1. **Import Roads from Current View**
- Fetches roads and streets from OpenStreetMap via the Overpass API
- Imports all roads within the current map viewport
- Displays roads as orange circular markers on the map
- Supports all highway types (roads, streets, paths, etc.)

### 2. **Auto-Capture Street Names**
- Toggle button to enable/disable Yandex reverse geocoding
- Automatically fetches and stores street names for imported roads
- Uses the same Yandex API key rotation system as normal pins
- Stores Yandex street names separately from OSM names

### 3. **Road Data Management**
- Clean, organized table displaying:
  - Road ID (OSM ID)
  - Name (editable)
  - Highway Type (residential, primary, secondary, etc.)
  - Coordinates (center point)
  - Actions (delete button)
- Inline editing: Click on road name to edit directly
- Real-time updates to road data

### 4. **Export to OSM Format**
- Exports all managed roads back to standard OSM XML format
- Includes:
  - Original OSM tags
  - Updated road names
  - Yandex-captured street names (stored as `name:yandex` tag)
  - Highway type classification
- Timestamped filenames for version control

### 5. **Clear All Roads**
- Bulk delete functionality with confirmation
- Removes all markers from map
- Clears all road data

## Technical Implementation

### Frontend Components

#### HTML Structure (`index.html`)
```html
<!-- OSM Road Management Panel -->
<div id="osmRoadPanel" class="osm-road-panel" style="display: none;">
    <!-- Panel header with close button -->
    <!-- Status information -->
    <!-- Action buttons -->
    <!-- Roads table -->
</div>
```

#### CSS Styling (`styles.css`)
- Dedicated panel styles (`.osm-road-panel`)
- Responsive table layout
- Orange marker styling for roads
- Panel positioning and transitions

#### JavaScript Logic (`script.js`)

**State Variables:**
```javascript
this.osmRoadMode = false;
this.osmRoadData = [];
this.osmRoadMarkers = [];
this.osmRoadLayer = null;
this.osmStreetNameCaptureActive = false;
```

**Core Methods:**
1. `toggleOSMRoadMode()` - Toggle panel visibility
2. `importOSMRoadsFromView()` - Fetch roads from Overpass API
3. `addOSMRoadMarker()` - Add road markers to map
4. `fetchStreetNameForRoad()` - Yandex reverse geocoding
5. `toggleOSMStreetNameCapture()` - Enable/disable auto-capture
6. `updateOSMRoadTable()` - Refresh table display
7. `deleteOSMRoad()` - Remove individual roads
8. `exportOSMRoads()` - Generate OSM XML export
9. `clearOSMRoads()` - Bulk delete all roads
10. `updateOSMRoadCount()` - Update counter display

## API Integration

### Overpass API Query
```javascript
[out:json][timeout:25];
(
  way["highway"](south,west,north,east);
);
out body;
>;
out skel qt;
```

### Yandex Geocoding API
- Same implementation as normal pin street name capture
- API key rotation for rate limiting
- Stores results in `road.yandexStreetName`

## User Workflow

### Basic Usage
1. Click "🛣️ OSM Roads" button to open the panel
2. Navigate map to desired area
3. Click "📥 Import Roads from Current View"
4. Roads appear as orange markers
5. Edit road names in the table as needed
6. Click "📤 Export Roads to OSM File" to save

### With Street Name Capture
1. Open OSM Road Management panel
2. Click "🎯 Auto-Capture Street Names" to enable
3. Import roads from current view
4. Yandex API automatically fetches street names during import
5. Street names stored as `name:yandex` tag
6. Export to OSM format with enriched data

## Data Structure

### Road Object
```javascript
{
    id: 12345,
    osmId: 12345,
    name: "Main Street",
    type: "residential",
    lat: 14.756751,
    lon: -17.439457,
    yandexStreetName: "Avenue Principale",
    tags: {
        highway: "residential",
        surface: "asphalt",
        lanes: "2",
        // ... other OSM tags
    },
    nodes: [
        { lat: 14.756, lon: -17.439 },
        // ... road geometry points
    ]
}
```

## OSM Export Format

```xml
<?xml version='1.0' encoding='utf-8'?>
<osm version="0.6" generator="cadastral-mapping-app-road-manager">
  <node id="-1" lat="14.7567510" lon="-17.4394570">
    <tag k="name" v="Main Street" />
    <tag k="highway" v="residential" />
    <tag k="name:yandex" v="Avenue Principale" />
    <tag k="surface" v="asphalt" />
  </node>
  <!-- more nodes -->
</osm>
```

## UI/UX Features

### Visual Feedback
- Button color changes (secondary → success when active)
- Real-time status messages
- Road count display
- Orange circular markers for roads (distinct from pin markers)

### Panel Behavior
- Slides in from right side
- Data panel adjusts to accommodate OSM panel
- Smooth transitions
- Close button and toggle button both work

### Table Features
- Sticky header while scrolling
- Hover effects on rows
- Inline editing with blur event
- Individual delete buttons per row
- Responsive layout

## Error Handling

- API timeout handling (25 seconds for Overpass)
- Network error messages
- Empty result handling
- Malformed data validation
- Confirmation dialogs for destructive actions

## Performance Considerations

- Markers use lightweight circle markers
- Batch processing for large imports
- Efficient data structures
- Memory-optimized rendering
- API rate limiting with key rotation

## Integration with Existing Features

### Coexists With:
- Normal pin placement modes
- GeoTIFF overlay management
- Street name capture for pins
- Custom columns system
- Data export features

### Shares:
- Yandex API keys and rotation logic
- Status message system
- Map layers and controls
- XML escape utilities

## Future Enhancements

Potential additions:
- Visual road polylines on map
- Filter roads by type
- Batch edit operations
- Import from OSM file
- Road network analysis
- Merge duplicate roads
- Distance measurements

## Testing Checklist

- [x] Toggle OSM panel
- [x] Import roads from view
- [x] Display roads on map
- [x] Edit road names
- [x] Delete individual roads
- [x] Clear all roads
- [x] Export to OSM format
- [x] Auto-capture street names
- [x] API key rotation
- [x] Empty state handling
- [x] Error scenarios

## Status: ✅ COMPLETE & READY

All features implemented and integrated into the main application.
