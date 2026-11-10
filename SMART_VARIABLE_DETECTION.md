# 🎯 Smart Variable Detection System

**Feature**: Automatic detection of variables and patterns during import  
**Version**: 3.2.0  
**Date**: December 3, 2025

---

## 📋 OVERVIEW

The variable detection system now **automatically analyzes imported data** to detect:

1. **Constant values** → Use as default (e.g., "Dakar")
2. **Values matching another column** → Use variable (e.g., `(house_name)`)
3. **Values with patterns** → Use pattern with variables (e.g., `(addr_suburb), (street_name)`)
4. **All different values** → Mark as `(dif)` (different for each pin)

---

## 🎯 HOW IT WORKS

### **Detection Algorithm**

```
For each column in imported file:
│
├─ Are all values the same?
│   └─ YES → Use that value as default
│
├─ Do values match another column exactly?
│   └─ YES → Use variable: (column_name)
│
├─ Do values contain another column's values?
│   └─ YES → Detect pattern: "prefix (variable) suffix"
│
├─ Do values match multiple columns?
│   └─ YES → Multi-variable pattern: "(col1), (col2), (col3)"
│
└─ Are values all different?
    └─ YES → Mark as (dif)
```

---

## 📊 EXAMPLES

### **Example 1: Constant Value**

**Imported Data**:
```csv
House Name,commune
Villa 1,Dakar
Villa 2,Dakar
Villa 3,Dakar
```

**Detection**: All "commune" values are "Dakar"  
**Default Value**: `Dakar`

---

### **Example 2: Matching Another Column**

**Imported Data**:
```csv
House Name,addr:housenumber
Villa 1,1
Villa 2,2
Villa 3,3
```

**Detection**: "addr:housenumber" values match "House Name" numbers  
**Default Value**: `(house_name)` (if pattern detected)

---

### **Example 3: Pattern with Variable**

**Imported Data**:
```csv
House Name,addr:place
1,unite 25, Rue PA25-01, villa 1
2,unite 25, Rue PA25-02, villa 2
3,unite 25, Rue PA25-03, villa 3
```

**Detection**: Values contain "House Name" at the end  
**Default Value**: `unite 25, Rue PA25-0(house_name), villa (house_name)`

---

### **Example 4: Multi-Column Pattern**

**Imported Data**:
```csv
House Name,addr:suburb,street_name,addr:place
1,unite 25,Rue PA25-01,unite 25, Rue PA25-01, villa 1
2,unite 25,Rue PA25-02,unite 25, Rue PA25-02, villa 2
```

**Detection**: "addr:place" contains values from multiple columns  
**Default Value**: `(addr_suburb), (street_name), villa (house_name)`

---

### **Example 5: All Different Values (dif)**

**Imported Data**:
```csv
House Name,ref
Villa 1,A25R1
Villa 2,A25R2
Villa 3,A25R3
```

**Detection**: "ref" values are all unique and don't match any pattern  
**Default Value**: `(dif)`

---

## 🎨 AVAILABLE VARIABLES

### **Built-in Variables**

| Variable | Description | Example |
|----------|-------------|---------|
| `(house_name)` | Pin/house name | "Villa 1" |
| `(name)` | Alias for house_name | "Villa 1" |
| `(coordinates)` | Lat, Lng | "14.752, -17.450" |
| `(latitude)` | Latitude only | "14.752" |
| `(longitude)` | Longitude only | "-17.450" |
| `(street_name)` | Street name | "Rue PA25-01" |
| `(dif)` | Different for each | (empty) |

### **Custom Column Variables**

Any column with varying values becomes a variable:

| Column Name | Variable |
|-------------|----------|
| addr:suburb | `(addr_suburb)` |
| addr:city | `(addr_city)` |
| commune | `(commune)` |

---

## 🔧 TECHNICAL DETAILS

### **Detection Functions**

```javascript
// Main detection function
detectSmartDefaultValue(values, data, currentHeader, allHeaders)

// Find matching column patterns
findMatchingColumnPattern(values, data, currentHeader, otherColumns)

// Detect multi-column patterns
detectMultiColumnPattern(values, data, columnValueMaps)
```

### **Match Thresholds**

| Detection Type | Threshold |
|----------------|-----------|
| Exact column match | 90% |
| Partial pattern match | 70% |
| Multi-column pattern | 60% |
| Mark as (dif) | 70% unique |

---

## 🎯 USE CASES

### **Use Case 1: Address Composition**

**Problem**: "addr:place" contains suburb + street + house number

**Solution**: System detects pattern automatically:
```
(addr_suburb), (street_name), villa (house_name)
```

### **Use Case 2: Reference Codes**

**Problem**: Each house has unique reference code

**Solution**: System marks as `(dif)`:
```
Default: (dif)
Meaning: Each pin has different value
```

### **Use Case 3: Constant Region**

**Problem**: All houses in same region

**Solution**: System uses constant:
```
Default: Dakar Region
```

---

## 📈 BENEFITS

### **Before Enhancement**

```
❌ All columns got most common value as default
❌ No pattern detection
❌ No variable suggestions
❌ Manual template creation required
```

### **After Enhancement**

```
✅ Smart detection of constants vs variables
✅ Automatic pattern detection
✅ Multi-column pattern support
✅ (dif) marker for unique values
✅ Automatic variable suggestions
```

---

## 🎨 UI Integration

### **Edit Column Modal**

When editing a column, the system shows:

1. **Detected default value** (with variables if detected)
2. **Available variables** (clickable buttons)
3. **Example** of how variables work

### **Variable Buttons**

```
Available Variables:
[house_name] [coordinates] [latitude] [longitude] [street_name]
[addr_housenumber] [addr_suburb] [addr_city]
[dif]
```

---

## 🐛 TROUBLESHOOTING

### **Problem: Wrong Pattern Detected**

**Cause**: Not enough matching values  
**Solution**: Manually edit the default value

### **Problem: (dif) When Should Be Variable**

**Cause**: Values don't match threshold (70%)  
**Solution**: Check if values truly match another column

### **Problem: Variable Not Replaced**

**Cause**: Column name doesn't match variable format  
**Solution**: Use exact variable name with underscores

---

## 📝 CHANGELOG

### **Version 3.2.0** (December 3, 2025)

**Added**:
- Smart default value detection
- Multi-column pattern detection
- `(dif)` marker for unique values
- `(name)` alias for `(house_name)`
- Enhanced variable matching with colons

**Changed**:
- `autoDetectCustomColumns` now uses smart detection
- `processCustomColumnVariables` handles more patterns
- `getAvailableVariablesForColumn` includes `(dif)`

---

## ✅ STATUS

**Feature**: ✅ **FULLY IMPLEMENTED**

The smart variable detection system is now active and will automatically analyze imported data to suggest the best default values with variables!
