# 🔍 Duplicate Management Mode - Complete Guide

## Overview

The **Duplicate Management Mode** is a powerful feature designed to efficiently manage streets/roads that share the same name. It provides visual highlighting, keyboard navigation, and quick editing capabilities to streamline the process of identifying and managing duplicate road names.

---

## 🎯 Purpose

When working with OSM road data, it's common to have multiple road segments with the same name (e.g., "Main Street" split across different sections). This mode makes it easy to:

- **Visualize** all roads with the same name
- **Navigate** between duplicate roads quickly
- **Rename** specific segments efficiently
- **Clear** names from unwanted duplicates
- **Manage** large datasets with many duplicates

---

## 🚀 Activation

### Button Location
Located in the **OSM Road Management Panel** control buttons:
```
📥 Import  |  📂 Upload  |  🎯 Auto-Capture
🔍 Manage Duplicates  |  ✂️ Split Road  |  📤 Export
```

### Activation Steps
1. Open OSM Road Management panel (click "🛣️ OSM Roads")
2. Import or upload roads
3. Click **"🔍 Manage Duplicates"** button
4. Button turns blue and shows "(Active)"
5. Info panel appears in top-left corner

### Deactivation
- Click the button again
- Or click the × on the info panel
- Or press `Esc` when no group is selected

---

## 🎨 Visual Features

### When Mode is Active (No Selection)
- All roads display normally
- Cursor changes to pointer
- Info panel shows "None selected"
- Status message explains how to use the mode

### When a Duplicate Group is Selected
- **Selected road**: Thick gold line (weight: 6, color: #FFD700)
- **Other duplicates**: Thick colored line with dashed pattern (weight: 4, dashed)
- **Non-duplicate roads**: Thin, dimmed (weight: 1, opacity: 0.2)
- **Map**: Auto-pans to show selected road
- **Table**: Highlights matching rows

### Info Panel Display
```
┌─────────────────────────────────────┐
│ 🔍 Duplicate Management         × │
├─────────────────────────────────────┤
│ Selected: Main Street               │
│ Position: 2 of 5                    │
├─────────────────────────────────────┤
│ Keyboard Shortcuts:                 │
│ • ← → Navigate between duplicates   │
│ • Ctrl+Click Quick rename road      │
│ • Delete Clear road name            │
│ • Esc Deselect group                │
└─────────────────────────────────────┘
```

---

## 🖱️ Mouse Controls

### Click on Road
**Action**: Select all roads with the same name

**Behavior**:
1. Finds all roads matching the clicked road's name
2. Highlights the duplicate group
3. Dims all other roads
4. Updates info panel
5. Shows count in status bar

**Example**:
```
Click on "Main Street" → Highlights all 5 "Main Street" segments
Status: "🔍 Selected "Main Street" - 5 roads found (1/5)"
```

### Ctrl+Click on Road
**Action**: Quick rename the clicked road

**Behavior**:
1. Selects the duplicate group
2. Immediately opens rename dialog
3. Updates road name
4. Removes from duplicate group if renamed
5. Updates colors and table

**Example**:
```
Ctrl+Click on "Main Street" → Prompt: "Rename road from 'Main Street' to:"
Enter: "Main Street North" → Road renamed, removed from duplicate group
```

### Click on Unique Road
**Action**: Shows info message

**Behavior**:
```
Status: "ℹ️ 'Oak Avenue' is unique (no duplicates)"
```

### Click on Unnamed Road
**Action**: Shows warning

**Behavior**:
```
Status: "⚠️ Cannot select unnamed roads in Duplicate Management Mode"
```

---

## ⌨️ Keyboard Shortcuts

All keyboard shortcuts are **only active when Duplicate Management Mode is enabled**.

### Navigation

| Key | Action | Description |
|-----|--------|-------------|
| `←` | Previous | Navigate to previous road in duplicate group |
| `→` | Next | Navigate to next road in duplicate group |
| `↑` | Previous | Same as left arrow |
| `↓` | Next | Same as right arrow |

**Behavior**:
- Wraps around (after last → goes to first)
- Auto-pans map to show selected road
- Updates info panel position
- Highlights current road in gold

**Example**:
```
Group: "Main Street" (5 roads)
Position: 2/5
Press → → Position: 3/5
Press → → Position: 4/5
Press → → Position: 5/5
Press → → Position: 1/5 (wrapped)
```

### Editing

| Key | Action | Description |
|-----|--------|-------------|
| `Delete` | Clear Name | Removes name from currently selected road |
| `Ctrl+Click` | Quick Rename | Opens rename dialog for clicked road |

**Delete Key Behavior**:
1. Shows confirmation dialog
2. If confirmed, sets road name to "Unnamed Road"
3. Removes road from duplicate group
4. If only 1 duplicate remains, clears selection
5. Updates colors and table

**Example**:
```
Selected: "Main Street" (3/5)
Press Delete → Confirm dialog
Confirm → Road name cleared
Status: "✅ Cleared name from road. 4 roads remaining with name 'Main Street'"
```

### Selection

| Key | Action | Description |
|-----|--------|-------------|
| `Esc` | Deselect | Clears current duplicate group selection |

**Behavior**:
1. Restores all roads to normal appearance
2. Clears info panel selection
3. Removes table highlighting
4. Mode remains active

---

## 📊 Table Integration

### Table Highlighting

When a duplicate group is selected:

| Road Type | Table Appearance |
|-----------|------------------|
| Currently selected road | Gold background (#fff3cd), bold, gold border |
| Other duplicates in group | Light gray background (#f8f9fa) |
| Non-duplicate roads | Dimmed (opacity: 0.3) |

### Table Interaction

- **Click on row**: Selects that road's duplicate group
- **Edit name**: Updates duplicate detection automatically
- **View tags**: Works normally
- **Delete road**: Removes from group

---

## 🔄 Workflow Examples

### Example 1: Rename One Segment

**Scenario**: "Main Street" has 5 segments, need to rename one to "Main Street North"

**Steps**:
1. Activate Duplicate Management Mode
2. Click on any "Main Street" segment
3. Use arrow keys to navigate to the segment you want to rename
4. Ctrl+Click on it (or click and use a rename button)
5. Enter new name: "Main Street North"
6. Segment is renamed and removed from duplicate group

**Result**: 4 segments remain as "Main Street", 1 is now "Main Street North"

---

### Example 2: Clear Names from Multiple Segments

**Scenario**: "Unknown Road" has 10 segments, need to clear names from 5 of them

**Steps**:
1. Activate Duplicate Management Mode
2. Click on any "Unknown Road" segment
3. Press `Delete` to clear first one
4. Confirm
5. Press `→` to go to next
6. Press `Delete` again
7. Repeat for remaining segments

**Result**: 5 segments cleared, 5 remain with "Unknown Road"

---

### Example 3: Identify and Fix Duplicates

**Scenario**: Need to find all roads named "Street 1" and rename them appropriately

**Steps**:
1. Activate Duplicate Management Mode
2. Click on "Street 1"
3. See all 8 segments highlighted
4. Navigate through each with arrow keys
5. Rename each based on location:
   - Segment 1 → "Street 1 North"
   - Segment 2 → "Street 1 South"
   - Segment 3 → "Street 1 East"
   - etc.

**Result**: All segments have unique, descriptive names

---

### Example 4: Bulk Review

**Scenario**: Review all duplicate groups in dataset

**Steps**:
1. Activate Duplicate Management Mode
2. Look at table for roads with "⚠️ Duplicate" status
3. Click on first duplicate
4. Review all segments in that group
5. Make necessary changes
6. Press `Esc` to deselect
7. Click on next duplicate group
8. Repeat

**Result**: All duplicates reviewed and managed

---

## 🎯 Use Cases

### 1. **Street Segmentation**
Split long streets into named sections (North, South, East, West)

### 2. **Data Quality Control**
Identify and fix incorrectly named roads

### 3. **Merge Preparation**
Review duplicates before merging road segments

### 4. **Import Cleanup**
Clean up duplicate names after importing OSM data

### 5. **Systematic Review**
Go through all duplicate groups methodically

---

## 🔧 Technical Details

### State Variables

```javascript
this.duplicateManagementMode = false;           // Mode active/inactive
this.selectedDuplicateGroup = null;             // Name of selected group
this.selectedDuplicateIndex = 0;                // Current position in group
this.duplicateGroupRoads = [];                  // Array of roads in group
```

### Key Methods

| Method | Purpose |
|--------|---------|
| `toggleDuplicateManagementMode()` | Activate/deactivate mode |
| `selectDuplicateGroup(roadData)` | Select a duplicate group |
| `applyDuplicateHighlighting()` | Apply visual highlighting |
| `clearDuplicateSelection()` | Clear current selection |
| `navigateDuplicateGroup(direction)` | Navigate between duplicates |
| `clearSelectedRoadName()` | Remove name from selected road |
| `quickRenameSelectedRoad()` | Open rename dialog |
| `handleDuplicateManagementKeyboard(e)` | Handle keyboard shortcuts |
| `updateDuplicateInfoPanel()` | Update info panel display |

### Event Handling

```javascript
// Polyline click
polyline.on('click', (e) => {
    if (this.duplicateManagementMode) {
        if (e.originalEvent.ctrlKey) {
            // Ctrl+Click: Quick rename
            this.selectDuplicateGroup(roadData);
            this.quickRenameSelectedRoad();
        } else {
            // Regular click: Select group
            this.selectDuplicateGroup(roadData);
        }
    }
});

// Keyboard
document.addEventListener('keydown', (e) => {
    if (this.duplicateManagementMode) {
        // Handle arrow keys, Delete, Esc
    }
});
```

---

## 🎨 Visual Styling

### Road Styles

```javascript
// Selected road (current)
{
    weight: 6,
    opacity: 1,
    color: '#FFD700',  // Gold
    dashArray: ''
}

// Other duplicates in group
{
    weight: 4,
    opacity: 1,
    color: originalColor,
    dashArray: '5, 5'  // Dashed
}

// Non-duplicate roads (dimmed)
{
    weight: 1,
    opacity: 0.2,
    color: originalColor
}
```

### Table Styles

```javascript
// Currently selected road
{
    backgroundColor: '#fff3cd',  // Gold
    fontWeight: 'bold',
    border: '2px solid #FFD700'
}

// Other duplicates
{
    backgroundColor: '#f8f9fa'  // Light gray
}

// Non-duplicates (when group selected)
{
    opacity: '0.3'  // Dimmed
}
```

---

## ⚠️ Important Notes

### Mode Conflicts

- **Split Road Mode**: Automatically disabled when Duplicate Management Mode is activated
- **Normal Selection**: Overridden by duplicate management selection

### Keyboard Shortcuts

- Only active when mode is enabled
- Require a duplicate group to be selected (except Esc)
- Do not interfere with other application shortcuts

### Performance

- Efficient for large datasets (1000+ roads)
- Real-time highlighting updates
- Smooth navigation between duplicates

### Data Integrity

- All changes are immediately reflected in the data
- Color detection updates automatically
- Table refreshes after each operation
- Export includes all changes

---

## 🐛 Troubleshooting

### Issue: Keyboard shortcuts not working
**Solution**: Ensure Duplicate Management Mode is active (button should be blue)

### Issue: Can't select a road
**Solution**: Check if road has a name (unnamed roads cannot be selected)

### Issue: Navigation doesn't work
**Solution**: Ensure a duplicate group is selected first (click on a road)

### Issue: Changes not saving
**Solution**: Changes are immediate; use Export to save to file

### Issue: Info panel not showing
**Solution**: Check if panel is hidden behind other elements; try toggling mode off/on

---

## 📈 Performance Tips

### For Large Datasets

1. **Filter first**: Use table search to find specific duplicate groups
2. **Work in sections**: Handle one duplicate group at a time
3. **Use keyboard**: Faster than clicking for navigation
4. **Batch operations**: Make multiple changes before exporting

### For Many Duplicates

1. **Sort alphabetically**: Easier to find duplicate groups
2. **Use Ctrl+Click**: Faster than selecting then renaming
3. **Clear systematically**: Use Delete key for quick clearing
4. **Review in table**: See all duplicates at once

---

## 🎓 Best Practices

### 1. **Plan Your Naming Convention**
Before starting, decide on naming patterns:
- "Street Name North/South/East/West"
- "Street Name Section 1/2/3"
- "Street Name (Area Name)"

### 2. **Work Systematically**
- Start with most common duplicates
- Handle one group completely before moving to next
- Use table to track progress

### 3. **Use Visual Cues**
- Gold highlight shows current selection
- Dashed lines show other duplicates
- Dimmed roads are not in current group

### 4. **Leverage Keyboard**
- Arrow keys for quick navigation
- Delete for fast name clearing
- Esc to quickly deselect

### 5. **Verify Changes**
- Check table after each operation
- Use color coding to verify uniqueness
- Export and review before finalizing

---

## 📝 Summary

The Duplicate Management Mode provides a **comprehensive, efficient workflow** for managing duplicate road names:

✅ **Visual**: Clear highlighting of duplicate groups
✅ **Fast**: Keyboard navigation and shortcuts
✅ **Intuitive**: Simple click-to-select interface
✅ **Powerful**: Quick rename and clear operations
✅ **Integrated**: Works seamlessly with table and map
✅ **Efficient**: Handles large datasets smoothly

**Status**: ✅ **FULLY IMPLEMENTED AND READY TO USE**

---

## 🔗 Related Features

- **Duplicate Color Detection**: Automatically assigns unique colors to duplicate groups
- **Split Road Mode**: Split roads into segments before managing duplicates
- **OSM Export**: Export all changes back to OSM format
- **Table Editing**: Edit names directly in table
- **Street Name Capture**: Auto-fetch names from Yandex API

---

## 📞 Quick Reference Card

```
┌─────────────────────────────────────────────────────┐
│  🔍 DUPLICATE MANAGEMENT MODE - QUICK REFERENCE     │
├─────────────────────────────────────────────────────┤
│  ACTIVATION                                         │
│  • Click "🔍 Manage Duplicates" button              │
│                                                     │
│  SELECTION                                          │
│  • Click road → Select duplicate group              │
│  • Ctrl+Click → Quick rename                        │
│                                                     │
│  NAVIGATION                                         │
│  • ← → ↑ ↓ → Navigate between duplicates           │
│                                                     │
│  EDITING                                            │
│  • Delete → Clear road name                         │
│  • Ctrl+Click → Rename road                         │
│                                                     │
│  DESELECTION                                        │
│  • Esc → Clear selection                            │
│  • Click button → Exit mode                         │
└─────────────────────────────────────────────────────┘
```
