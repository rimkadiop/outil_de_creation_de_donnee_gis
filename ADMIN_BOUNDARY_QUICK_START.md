# Administrative Boundary Management - Quick Start Guide

## ✅ Fixed and Ready to Use!

The script load order has been corrected. The system is now fully functional.

## How to Use

### 1. Activate Boundary Mode
Click the **🏛️ Boundaries** button in the top control panel (next to Roads and Upload).

**What happens:**
- Boundary panel opens on the right
- Pins and roads automatically hide
- Only boundaries are visible on the map

### 2. Import Boundaries

#### Option A: From Viewport
1. Navigate to your area of interest
2. Click **📍 Viewport**
3. Wait for import (may take 10-30 seconds)
4. Boundaries appear on map with color coding

#### Option B: Search by Name
1. Click **🔍 Search**
2. Enter location name (e.g., "Commune de Yoff", "Dakar", "Sicap Liberté")
3. Select admin level (optional)
4. Click **🔍 Search**
5. Click on a result to import

#### Option C: Upload File
1. Click **📂 Upload**
2. Select .osm or .csv file
3. Boundaries import automatically

**CSV Format:**
```csv
name,admin_level,wkt
"Yoff",6,"POLYGON((-17.4 14.7, -17.5 14.7, -17.5 14.8, -17.4 14.8, -17.4 14.7))"
```

#### Option D: Draw Custom
1. Click **✏️ Draw**
2. Click on map to draw polygon
3. Double-click to finish
4. Edit details in sidebar

### 3. Select and Edit Boundaries

**Select:**
- Click on boundary on map, OR
- Click on boundary card in sidebar

**Edit:**
- Name: Type new name
- Level: Change admin level (2-10)
- Tags: Add/edit/delete any OSM tags

**All changes are auto-saved!**

### 4. Export Boundaries

**Export Boundaries Only:**
- Click **📤 Export**
- Downloads .osm file with all boundaries

**Export Everything:**
- Click **🌐 Export All**
- Downloads .osm file with pins + roads + boundaries

## Color Coding

| Level | Color | Type |
|-------|-------|------|
| 2 | 🔴 Red | Country |
| 3 | 🟠 Orange | Region |
| 4 | 🟡 Yellow | State/Province |
| 5 | 🟢 Green | District |
| 6 | 🔵 Teal | County |
| 7 | 🔵 Blue | Municipality |
| 8 | 🟣 Purple | Ward/Suburb |
| 9 | ⚫ Dark Blue | Village |
| 10 | ⚪ Grey | Neighborhood |

## Tips

1. **Large Areas**: If viewport import times out, zoom in closer
2. **Search**: Use specific names for better results
3. **Tags**: All original OSM tags are preserved
4. **Levels**: Leave empty if unknown (will show as "L")
5. **Delete**: Click on boundary, then **🗑️ Delete Boundary**

## Keyboard Shortcuts

- **Esc**: Deselect boundary
- **Delete**: (when boundary selected) Delete boundary

## Troubleshooting

**"No boundaries found"**
- Zoom in closer
- Try different area
- Use Search instead

**"Server Timed Out"**
- Area too large
- Zoom in and try again

**Boundaries not showing**
- Make sure Boundary Mode is active (button shows "Active")
- Check that boundaries were imported (count > 0)

## Data Preservation

✅ **ALL data is preserved:**
- All OSM tags
- Original IDs
- Geometry
- Metadata

✅ **Export includes:**
- All tags
- All coordinates
- Proper OSM XML format
- Ready for JOSM/iD editors

## Example Workflow

1. Click **🏛️ Boundaries** (activate mode)
2. Navigate to Dakar, Senegal
3. Click **🔍 Search**
4. Search for "Commune de Yoff"
5. Click result to import
6. Boundary appears in purple (level 6)
7. Click boundary to select
8. Edit name/level/tags as needed
9. Click **📤 Export** to save

Done! 🎉
