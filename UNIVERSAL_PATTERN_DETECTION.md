# Universal Pattern Detection & Dynamic Variables

## Overview
The system now supports **universal pattern detection** for ALL columns and **dynamic variable lists** that adapt based on which columns have varying values across pins.

## Key Features

### 1. Universal Pattern Detection
Pattern detection now works for **ANY column**, not just "name" or "address" columns.

**Examples:**
- `building:levels` column with values "2 floors", "3 floors", "1 floors" → Detects pattern: `(building_levels) floors`
- `description` column with values "House 264 at Main St", "House 369 at Oak Ave" → Detects pattern: `House (house_name) at (street_name)`
- `full_address` column with values "Villa 264, Zone A", "Villa 369, Zone B" → Detects pattern: `Villa (house_name), Zone (zone)`

### 2. Dynamic Variable Lists
The available variables shown in the "Add Custom Column" and "Edit Column" modals are now **dynamically generated** based on:

**Built-in Variables (Always Available):**
- `(house_name)` - The pin's house name/number
- `(coordinates)` - Full coordinates (lat, lng)
- `(latitude)` - Latitude only
- `(longitude)` - Longitude only
- `(street_name)` - Street name if available

**Custom Column Variables (Conditionally Available):**
- Any custom column that has **varying values** across pins becomes available as a variable
- Columns with **constant values** (same value for all pins) are NOT shown as variables
- The column being edited is excluded from its own variable list

**Example:**
If you have these columns:
- `zone` column: All pins have value "A" → NOT available as variable (constant)
- `building_levels` column: Pins have values "1", "2", "3" → Available as `(building_levels)` variable
- `commune` column: Pins have values "Dakar", "Pikine", "Rufisque" → Available as `(commune)` variable

### 3. Cross-Column Variable References
You can now reference other columns in your templates:

**Example Workflow:**
1. Create a `building_levels` column with values: "1", "2", "3"
2. Create a `building:levels` column with template: `(building_levels) floors`
3. Result: Automatically generates "1 floors", "2 floors", "3 floors"

**Another Example:**
1. Create a `commune` column with values: "Dakar", "Pikine"
2. Create a `full_address` column with template: `House (house_name), (commune)`
3. Result: "House 264, Dakar", "House 369, Pikine"

## How It Works

### Pattern Detection Algorithm

1. **Get Available Variables**: System identifies all columns with varying values
2. **Try Each Variable**: For each variable, check if it appears in the column values
3. **Extract Pattern**: Replace the variable value with the variable placeholder
4. **Validate Pattern**: If pattern matches 70%+ of values, it's considered valid
5. **Return Template**: The detected template is shown in the edit modal

### Variable Processing

When a pin is created or updated:
1. **Built-in Variables**: Replaced with pin's actual data (name, coordinates, etc.)
2. **Custom Variables**: System finds the matching column and uses its value for that pin
3. **Nested Processing**: Variables can reference other columns that also have variables

## Implementation Details

### New Functions

#### `getAvailableVariablesForColumn(excludeColumnId)`
Returns an array of available variables for a specific column.

**Returns:**
```javascript
[
  { name: 'house_name', label: '(house_name)', source: 'builtin' },
  { name: 'building_levels', label: '(building_levels)', source: 'custom', columnId: 5, columnName: 'building_levels' },
  // ... more variables
]
```

#### `detectUniversalPattern(actualValues, availableVars)`
Detects patterns in column values using any available variable.

**Parameters:**
- `actualValues`: Array of actual column values from pins
- `availableVars`: Array of available variables to try

**Returns:** Template string or null

#### `tryPatternWithVariable(actualValues, variable)`
Tests if a specific variable creates a consistent pattern.

**Returns:** Template string or null if no pattern found

#### `updateEditModalVariables(excludeColumnId)`
Dynamically updates the variable list in the edit column modal.

#### `updateAddModalVariables()`
Dynamically updates the variable list in the add column modal.

#### `processCustomColumnVariables(template, pin)` (Enhanced)
Now processes both built-in and custom column variables.

**Example:**
```javascript
// Template: "(building_levels) floors in (commune)"
// Pin has: building_levels="2", commune="Dakar"
// Result: "2 floors in Dakar"
```

### Modified Functions

#### `showEditColumnModal(columnId)` (Enhanced)
- Now calls `updateEditModalVariables()` to populate dynamic variables
- Detects patterns for ANY column type

#### `showCustomColumnModal()` (Enhanced)
- Now calls `updateAddModalVariables()` to populate dynamic variables

#### `detectExistingColumnTemplate(column)` (Completely Rewritten)
- Removed hardcoded pattern checks for specific column names
- Now uses universal pattern detection for all columns

## Usage Examples

### Example 1: Building Levels with Pattern
```
1. Create column "floors_raw" with values: 1, 2, 3
2. Create column "building:levels" with template: "(floors_raw) floors"
3. Edit modal shows: "(floors_raw)" as an available variable
4. Result: "1 floors", "2 floors", "3 floors"
```

### Example 2: Complex Address Pattern
```
1. Pins have: house_name="264", street_name="Main St", commune="Dakar"
2. Create column "full_address" with template: "House (house_name) at (street_name), (commune)"
3. Edit modal shows: (house_name), (street_name), (commune) as variables
4. Result: "House 264 at Main St, Dakar"
```

### Example 3: Constant Values Don't Appear
```
1. Create column "country" with value "Senegal" for all pins
2. Create another column "location"
3. Edit modal for "location" does NOT show (country) as variable
4. Reason: "country" has the same value for all pins (constant)
```

## Benefits

1. **Flexibility**: Works with any column name and any pattern
2. **Intelligence**: Automatically detects patterns without manual configuration
3. **Efficiency**: Only shows relevant variables (those with varying values)
4. **Clarity**: Users see exactly which columns can be used as variables
5. **Power**: Enables complex cross-column references and templates

## Testing

Run `test-universal-pattern-detection.html` to verify:
- Pattern detection works for all column types
- Variables are dynamically generated
- Constant-value columns are excluded from variable lists
- Cross-column references work correctly

## Technical Notes

### Variable Naming Convention
Custom column names are converted to variable names by:
1. Converting to lowercase
2. Replacing non-alphanumeric characters with underscores
3. Example: "Building Levels" → `(building_levels)`

### Pattern Matching Threshold
A pattern is considered valid if it matches **70% or more** of the column values. This allows for some variation while still detecting clear patterns.

### Performance
- Variable detection runs only when modals are opened
- Pattern detection is cached in the column's defaultValue
- No performance impact on pin creation or map rendering
