# 🗺️ OSM Export Feature - User Guide

## What's New

A new "🗺️ Export OSM" button has been added next to the Street Name Capture button. This feature allows you to export your cadastral house data as OpenStreetMap (OSM) XML files.

## How It Works

### 1. Data Structure
- **House Name**: Exported as `name` tag
- **Coordinates**: Split into `lat` and `lon` attributes
- **Custom Columns**: Converted to appropriate OSM tags

### 2. Smart Tag Mapping
Your custom columns are automatically mapped to standard OSM tags:

- `country` → `addr:country`
- `region` → `addr:region` 
- `city` → `addr:city`
- `suburb` → `addr:suburb`
- `neighbourhood` → `addr:neighbourhood`
- And many more...

### 3. Data Preservation
- All special characters (commas, semicolons, colons) are preserved
- Values are kept exactly as you entered them
- XML special characters are properly escaped

## Usage Steps

1. **Create House Pins**: Add pins with names and coordinates
2. **Add Custom Columns**: Create columns like "country", "region", "city", etc.
3. **Fill Data**: Enter values for each pin
4. **Click Export**: Press "🗺️ Export OSM" button
5. **Download**: File downloads automatically with timestamp

## Example Output

Your data like this:
```
House: Villa 264
Coordinates: 14.751737, -17.437481
Country: SN
Region: Dakar
City: commune de parcelles assainies
```

Becomes this OSM XML:
```xml
<node id="-1" lat="14.751737" lon="-17.437481">
<tag k="name" v="Villa 264" />
<tag k="addr:country" v="SN" />
<tag k="addr:region" v="Dakar" />
<tag k="addr:city" v="commune de parcelles assainies" />
</node>
```

## File Details
- **Format**: `.osm` (OpenStreetMap XML)
- **Filename**: `cadastral_house_data_YYYY-MM-DD.osm`
- **Encoding**: UTF-8
- **Compatible**: JOSM, iD Editor, and other OSM tools

## Ready to Use! ✅

The OSM Export feature is now fully functional and ready for your cadastral mapping projects.