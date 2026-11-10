# 🗺️ OSM Export System - Deep Analysis

**Document Type**: Technical Deep Dive  
**Focus**: OpenStreetMap Export for Pins/Houses and Streets/Roads  
**Last Updated**: November 22, 2025

---

## 📋 EXECUTIVE SUMMARY

The application includes a sophisticated **dual OSM export system** that allows exporting both:
1. **House/Pin Data** as OSM nodes
2. **Street/Road Data** as OSM ways (with node references)

Both systems generate valid OSM XML files that can be imported into OpenStreetMap editors (JOSM, iD) or used for data exchange.

### Key Features

**House Export**:
- Exports pins as OSM `<node>` elements
- Includes custom columns as OSM tags
- Smart tag name mapping (e.g., "commune" → "addr:city")
- Negative IDs for new nodes

**Road Export**:
- Exports roads as OSM `<way>` elements with node references
- Preserves all original OSM tags and attributes
- Deduplicates shared nodes
- Maintains road geometry and topology

---

## 🏗️ ARCHITECTURE OVERVIEW

### System Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    APPLICATION DATA                      │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  House Data Array                Road Data Array       │
│  ─────────────────              ──────────────────     │
│  [{                              [{                     │
│    id: 1,                          id: "123",          │
│    name: "Maison 42",              name: "Rue X",      │
│    lat: 14.7,                      nodes: [{lat,lon}], │
│    lng: -17.4,                     type: "residential",│
│    streetName: "Rue X",            tags: {...},        │
│    customData: {...}               wayAttributes: {...}│
│  }]                              }]                     │
│                                                         │
└─────────────────────────────────────────────────────────┘
                          ↓
                    [EXPORT BUTTON]
                          ↓
┌─────────────────────────────────────────────────────────┐
│                    EXPORT FUNCTIONS                      │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  exportOSM()              exportOSMRoads()             │
│  ────────────            ──────────────────            │
│  • Iterate houses         • Deduplicate nodes          │
│  • Generate nodes         • Generate node elements     │
│  • Add tags               • Generate way elements      │
│  • Build XML              • Add node references        │
│                           • Preserve all tags          │
│                                                         │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│                    OSM XML OUTPUT                        │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  <?xml version='1.0'?>                                 │
│  <osm version="0.6">                                   │
│    <node id="-1" lat="14.7" lon="-17.4">              │
│      <tag k="name" v="Maison 42"/>                    │
│    </node>                                             │
│    <way id="-1">                                       │
│      <nd ref="-1"/>                                    │
│      <nd ref="-2"/>                                    │
│      <tag k="name" v="Rue X"/>                        │
│      <tag k="highway" v="residential"/>               │
│    </way>                                              │
│  </osm>                                                │
│                                                         │
└─────────────────────────────────────────────────────────┘
                          ↓
                    [DOWNLOAD FILE]
                          ↓
              cadastral_house_data_2025-11-22.osm
              osm_roads_2025-11-22.osm
```

---

## 🏠 HOUSE/PIN EXPORT SYSTEM

### Complete Workflow


#### Step 1: User Initiates Export

```javascript
// User clicks "🗺️ OSM" button
document.getElementById('exportOSM').addEventListener('click', () => {
    this.exportOSM();
});
```

#### Step 2: Validation

```javascript
exportOSM() {
    // Check if there's data to export
    if (this.houseData.length === 0) {
        alert('No house data to export. Please add some house pins first.');
        return;
    }
    
    // Proceed with export...
}
```

**Validation**:
- Checks if `houseData` array has any elements
- Shows alert if empty
- Prevents generating empty OSM files

#### Step 3: XML Header Generation

```javascript
// Start OSM XML structure
let osmContent = `<?xml version='1.0' encoding='utf-8'?>
<osm version="0.6" generator="cadastral-mapping-app">`;
```

**XML Structure**:
- **XML Declaration**: Specifies version and encoding
- **OSM Root Element**: Version 0.6 (current OSM API version)
- **Generator**: Identifies the application that created the file

#### Step 4: Node Generation Loop

```javascript
// Generate nodes for each house
this.houseData.forEach((house, index) => {
    const nodeId = -(index + 1); // Negative IDs for new nodes

    osmContent += `
  <node id="${nodeId}" lat="${house.lat.toFixed(6)}" lon="${house.lng.toFixed(6)}">`;
    
    // Add tags...
    
    osmContent += `
  </node>`;
});
```

**Node ID Strategy**:
- Uses **negative IDs** (-1, -2, -3, ...)
- OSM convention: Negative IDs = new/unuploaded elements
- Positive IDs = existing OSM elements
- Sequential numbering based on array index

**Coordinate Precision**:
- `toFixed(6)` = 6 decimal places
- Precision: ~0.11 meters (11 cm)
- Standard for OSM data
- Balance between accuracy and file size

#### Step 5: Tag Generation

```javascript
// Add house name as 'name' tag
if (house.name) {
    const escapedName = this.escapeXML(house.name);
    osmContent += `
    <tag k="name" v="${escapedName}" />`;
}

// Add custom columns as OSM tags
this.customColumns.forEach(column => {
    const value = house.customData?.[column.id] || column.defaultValue || '';
    if (value) {
        // Convert column name to OSM tag format
        const tagKey = this.convertToOSMTag(column.name);
        const escapedValue = this.escapeXML(value);
        osmContent += `
    <tag k="${tagKey}" v="${escapedValue}" />`;
    }
});
```

**Tag Structure**:
- `k` = key (tag name)
- `v` = value (tag value)
- All values XML-escaped for safety

**Standard Tags Generated**:
- `name`: House name/number
- `addr:*`: Address components (if custom columns exist)
- Custom tags: User-defined columns


#### Step 6: XML Escaping

```javascript
escapeXML(str) {
    if (!str) return '';
    return str.toString()
        .replace(/&/g, '&amp;')   // & must be first
        .replace(/</g, '&lt;')    // <
        .replace(/>/g, '&gt;')    // >
        .replace(/"/g, '&quot;')  // "
        .replace(/'/g, '&apos;'); // '
}
```

**Why Escaping is Critical**:
- Prevents XML parsing errors
- Handles special characters in house names
- Required for valid OSM XML

**Examples**:
```
Input: "Maison A&B"     → Output: "Maison A&amp;B"
Input: "House <42>"     → Output: "House &lt;42&gt;"
Input: "Apt "Suite""    → Output: "Apt &quot;Suite&quot;"
```

#### Step 7: Tag Name Mapping

```javascript
convertToOSMTag(columnName) {
    // Mapping table for common column names
    const tagMappings = {
        'country': 'addr:country',
        'region': 'addr:region',
        'county': 'addr:county',
        'city': 'addr:city',
        'suburb': 'addr:suburb',
        'neighbourhood': 'addr:neighbourhood',
        'street': 'addr:street',
        'housenumber': 'addr:housenumber',
        'place': 'addr:place',
        'building': 'building',
        'ref': 'ref',
        'commune': 'addr:city',
        'district': 'addr:suburb',
        'zone': 'addr:neighbourhood'
    };

    // Check for exact matches
    const lowerName = columnName.toLowerCase().trim();
    if (tagMappings[lowerName]) {
        return tagMappings[lowerName];
    }

    // Check for partial matches
    for (const [key, value] of Object.entries(tagMappings)) {
        if (lowerName.includes(key)) {
            return value;
        }
    }

    // Create custom tag if no mapping found
    return columnName.toLowerCase()
        .replace(/[^a-z0-9]/g, '_')
        .replace(/_+/g, '_')
        .replace(/^_|_$/g, '');
}
```

**Mapping Strategy**:
1. **Exact Match**: Direct lookup in mapping table
2. **Partial Match**: Check if column name contains known keywords
3. **Fallback**: Convert to lowercase with underscores

**Examples**:
```
"Commune"           → "addr:city"
"District"          → "addr:suburb"
"Building Type"     → "building_type"
"Owner Name"        → "owner_name"
```

#### Step 8: File Download

```javascript
// Create download link
const blob = new Blob([osmContent], { type: 'application/xml;charset=utf-8;' });
const url = URL.createObjectURL(blob);
const link = document.createElement('a');

// Generate filename with timestamp
const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
const filename = `cadastral_house_data_${timestamp}.osm`;

link.setAttribute('href', url);
link.setAttribute('download', filename);
link.style.visibility = 'hidden';

document.body.appendChild(link);
link.click();
document.body.removeChild(link);
```

**Filename Format**:
- Pattern: `cadastral_house_data_YYYY-MM-DDTHH-MM-SS.osm`
- Example: `cadastral_house_data_2025-11-22T14-30-45.osm`
- Sortable by timestamp
- No special characters (safe for all OS)

### Example Output (House Export)

```xml
<?xml version='1.0' encoding='utf-8'?>
<osm version="0.6" generator="cadastral-mapping-app">
  <node id="-1" lat="14.756751" lon="-17.439457">
    <tag k="name" v="Maison 42" />
    <tag k="addr:city" v="Dakar" />
    <tag k="addr:suburb" v="Plateau" />
    <tag k="building_type" v="Residential" />
  </node>
  <node id="-2" lat="14.756800" lon="-17.439500">
    <tag k="name" v="Maison 43" />
    <tag k="addr:city" v="Dakar" />
    <tag k="addr:suburb" v="Plateau" />
  </node>
  <!-- More nodes... -->
</osm>
```

---

## 🛣️ STREET/ROAD EXPORT SYSTEM

### Complete Workflow

#### Step 1: User Initiates Export

```javascript
// User clicks "📤 Export" button in OSM Roads panel
document.getElementById('exportRoadsToOSM').addEventListener('click', () => {
    this.exportOSMRoads();
});
```

#### Step 2: Validation

```javascript
exportOSMRoads() {
    if (this.osmRoadData.length === 0) {
        alert('No roads to export. Import roads from OSM first.');
        return;
    }
    
    // Proceed with export...
}
```

