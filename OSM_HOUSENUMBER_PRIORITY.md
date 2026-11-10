# 🏠 OSM House Number Priority - Updated

## ✅ Change Applied

The OSM import now prioritizes `addr:housenumber` as the default House Name.

## 🔄 Priority Order for House Name

### **Updated Priority (Current)**
```javascript
'House Name': tags['addr:housenumber'] || tags.name || `Node ${node.getAttribute('id')}`
```

**Priority Order:**
1. **First**: `addr:housenumber` (e.g., "264", "369", "341")
2. **Second**: `name` (e.g., "Villa 264")
3. **Fallback**: Node ID (e.g., "Node -1")

### **Previous Priority (Old)**
```javascript
'House Name': tags.name || tags['addr:housenumber'] || `Node ${node.getAttribute('id')}`
```

## 📊 Expected Results

### **Sample OSM Node**
```xml
<node id="-1" lat="14.751737" lon="-17.437481">
    <tag k="name" v="Villa 264" />
    <tag k="addr:housenumber" v="264" />
    <tag k="addr:street" v="Rue Po-02" />
</node>
```

### **Imported Data**
- **House Name**: `264` (from addr:housenumber - now prioritized)
- **Coordinates**: `14.751737, -17.437481`
- **Street Name**: `Rue Po-02`
- **House Number**: `264` (custom column)
- **Name**: `Villa 264` (custom column if name tag exists)

## 🎯 Benefits

### **Consistent Numbering**
- All houses use their official house numbers as primary identifiers
- Easier to search and sort by house number
- Matches cadastral numbering systems

### **Clean Display**
- Simple numeric identifiers (264, 369, 341)
- Professional appearance in table and exports
- Consistent with cadastral documentation

### **Data Preservation**
- Original `name` tag preserved as custom column
- `addr:housenumber` available in both House Name and custom column
- No data loss during import

## 📋 Custom Columns Created

When importing OSM files, these columns will be created:

### **Standard Columns**
- **House Name**: 264 (from addr:housenumber)
- **Coordinates**: 14.751737, -17.437481
- **Street Name**: Rue Po-02

### **Auto-Detected Custom Columns**
- **House Number**: 264 (from addr:housenumber)
- **Name**: Villa 264 (from name tag, if exists)
- **Building Type**: house
- **Building Material**: concrete
- **Building Levels**: 1
- **Building Condition**: average
- **Country**: SN
- **Region**: Dakar
- **County**: Dakar
- **City**: Dakar
- **Suburb**: Parcelles Assainies
- **Neighbourhood**: Unite 14
- **Place**: Unite 14, Villa 264
- **Reference**: APH264

## 🔍 Use Cases

### **Cadastral Numbering**
```
House Name: 264
Street Name: Rue Po-02
→ Perfect for official cadastral documentation
```

### **Search by Number**
```
Search: "264"
→ Finds house by its official number
```

### **Export Format**
```csv
House Name,Coordinates,Street Name,House Number,Name
264,"14.751737, -17.437481",Rue Po-02,264,Villa 264
```

## ✅ Status

**Change Applied**: ✅ Complete
**Testing**: Ready for import
**Impact**: Improved consistency with cadastral numbering systems

The OSM import now uses house numbers as the primary identifier, making it more suitable for professional cadastral work while preserving all original OSM data as custom columns.