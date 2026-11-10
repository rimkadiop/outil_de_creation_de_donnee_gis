# Quick Reference: Dynamic Variables & Universal Patterns

## 🎯 What's New?

### Pattern Detection Now Works Everywhere
- ✅ **Before:** Only "name" and "address" columns
- ✅ **Now:** ALL columns automatically detect patterns

### Variables Are Now Dynamic
- ✅ **Before:** Fixed list of 5 variables
- ✅ **Now:** Variables adapt based on your data

## 🚀 Quick Examples

### Example 1: Building Levels
```
Create column "floors_raw": 1, 2, 3
Create column "building:levels": (floors_raw) floors
Result: "1 floors", "2 floors", "3 floors"
```

### Example 2: Full Address
```
Have: house_name="264", street="Main St", commune="Dakar"
Create column "address": House (house_name) at (street_name), (commune)
Result: "House 264 at Main St, Dakar"
```

### Example 3: Constant Values
```
Create column "country": "Senegal" (same for all pins)
Create another column → (country) will NOT appear as variable
Reason: Constant values are excluded
```

## 📋 Rules

### What Appears as a Variable?
✅ **Always Available:**
- `(house_name)` - Pin's house name/number
- `(coordinates)` - Full coordinates
- `(latitude)` - Latitude only
- `(longitude)` - Longitude only
- `(street_name)` - Street name

✅ **Custom Columns (If Varying):**
- Any column where values differ across pins
- Example: "commune" with "Dakar", "Pikine", "Rufisque" → `(commune)` variable

❌ **Never Available:**
- Columns with same value for all pins (constants)
- The column you're currently editing
- Example: "country" with all "Senegal" → NOT a variable

### Pattern Detection Threshold
- Pattern must match **70% or more** of values
- Allows some variation while detecting clear patterns

## 🎨 Variable Naming

Column names convert to variables automatically:
- "Building Levels" → `(building_levels)`
- "Street Name" → `(street_name)`
- "Commune/District" → `(commune_district)`

**Rule:** Lowercase + replace non-alphanumeric with underscores

## 💡 Pro Tips

### Tip 1: Create Base Columns First
```
1. Create "commune" with actual values: Dakar, Pikine
2. Create "full_address" using: (house_name), (commune)
3. Result: Automatic cross-referencing
```

### Tip 2: Check Available Variables
```
When adding/editing a column:
- Look at "Available Variables" section
- Only relevant variables are shown
- Click to insert into template
```

### Tip 3: Edit to See Pattern
```
If column shows "Villa 264" instead of template:
1. Click column header to edit
2. System detects pattern: "Villa (house_name)"
3. Update if needed
```

### Tip 4: Use Tooltips
```
Hover over custom column variables to see:
"From column: Building Levels"
```

## 🔍 How to Test

### Test Pattern Detection
1. Create column with pattern (e.g., "Villa 264", "Villa 369")
2. Click column header to edit
3. Should show: "Villa (house_name)" not "Villa 264"

### Test Dynamic Variables
1. Create column "zone" with all "A" (constant)
2. Create another column
3. Verify "(zone)" does NOT appear in variables

### Test Cross-Column Reference
1. Create "commune": Dakar, Pikine
2. Create "location": House (house_name), (commune)
3. Verify: "House 264, Dakar", "House 369, Pikine"

## 📁 Test Files

- **test-universal-pattern-detection.html** - Automated tests
- **test-dynamic-variables-demo.html** - Visual demonstration
- **UNIVERSAL_PATTERN_DETECTION.md** - Full documentation
- **DYNAMIC_VARIABLES_SUMMARY.md** - Implementation details

## ❓ Troubleshooting

### Pattern Not Detected?
- Check if values follow consistent pattern
- Must match 70%+ of values
- Try editing column to see what was detected

### Variable Not Showing?
- Check if column has varying values
- Constant-value columns excluded
- Can't reference column being edited

### Cross-Reference Not Working?
- Verify source column exists
- Check variable name matches column name
- Use correct format: `(column_name)`

## 🎓 Learning Path

1. **Start Simple:** Create column with built-in variables
2. **Add Patterns:** Use patterns like "Villa (house_name)"
3. **Cross-Reference:** Reference other custom columns
4. **Complex Templates:** Combine multiple variables

## 📞 Need Help?

1. Check **UNIVERSAL_PATTERN_DETECTION.md** for details
2. Run **test-universal-pattern-detection.html** for examples
3. View **test-dynamic-variables-demo.html** for visual guide
4. Review **DYNAMIC_VARIABLES_SUMMARY.md** for technical info
