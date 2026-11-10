# 🎨 Duplicate Management Mode - Visual Guide

## Interface Overview

```
┌─────────────────────────────────────────────────────────────────┐
│  Map View                                                       │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │                                                            │  │
│  │  ┌─────────────────────────┐                              │  │
│  │  │ 🔍 Duplicate Management │  ← Info Panel (Top-Left)     │  │
│  │  │ Selected: Main Street   │                              │  │
│  │  │ Position: 2 of 5        │                              │  │
│  │  │ ─────────────────────── │                              │  │
│  │  │ Keyboard Shortcuts:     │                              │  │
│  │  │ • ← → Navigate          │                              │  │
│  │  │ • Ctrl+Click Rename     │                              │  │
│  │  │ • Delete Clear name     │                              │  │
│  │  │ • Esc Deselect          │                              │  │
│  │  └─────────────────────────┘                              │  │
│  │                                                            │  │
│  │         ━━━━━━━━━━━━━━━━━  Main Street (Gold - Selected) │  │
│  │                                                            │  │
│  │    ━ ━ ━ ━ ━ ━ ━ ━ ━ ━ ━  Main Street (Dashed)          │  │
│  │                                                            │  │
│  │         ━━━━━━━━━━━━━━━━━  Main Street (Gold - Selected) │  │
│  │                                                            │  │
│  │    ━ ━ ━ ━ ━ ━ ━ ━ ━ ━ ━  Main Street (Dashed)          │  │
│  │                                                            │  │
│  │    ━ ━ ━ ━ ━ ━ ━ ━ ━ ━ ━  Main Street (Dashed)          │  │
│  │                                                            │  │
│  │    ─────  Oak Ave (Dimmed - Not in group)                │  │
│  │    ─────  Pine Rd (Dimmed - Not in group)                │  │
│  │                                                            │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│  OSM Road Panel (Right Side)                                    │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ 🛣️ OSM Streets & Roads Manager                           │  │
│  │ ──────────────────────────────────────────────────────── │  │
│  │ [📥 Import] [📂 Upload] [🎯 Auto-Capture]               │  │
│  │ [🔍 Manage Duplicates (Active)] [✂️ Split] [📤 Export]  │  │
│  │ ──────────────────────────────────────────────────────── │  │
│  │ Road ID │ Name         │ Type        │ Status           │  │
│  │ ─────────────────────────────────────────────────────── │  │
│  │ #1      │ Main Street  │ residential │ ⚠️ Duplicate (5x)│  │ ← Gold highlight
│  │ #2      │ Main Street  │ residential │ ⚠️ Duplicate (5x)│  │ ← Current (bold)
│  │ #3      │ Main Street  │ residential │ ⚠️ Duplicate (5x)│  │ ← Light gray
│  │ #4      │ Main Street  │ residential │ ⚠️ Duplicate (5x)│  │ ← Light gray
│  │ #5      │ Main Street  │ residential │ ⚠️ Duplicate (5x)│  │ ← Light gray
│  │ #6      │ Oak Avenue   │ residential │ ● Named          │  │ ← Dimmed (0.3)
│  │ #7      │ Pine Road    │ residential │ ● Named          │  │ ← Dimmed (0.3)
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

---

## State Transitions

### 1. Mode Inactive → Mode Active

```
BEFORE:
┌────────────────────────┐
│ [🔍 Manage Duplicates] │  ← Gray button
└────────────────────────┘
• All roads normal appearance
• No info panel
• Normal cursor

CLICK BUTTON ↓

AFTER:
┌──────────────────────────────────┐
│ [🔍 Manage Duplicates (Active)]  │  ← Blue button
└──────────────────────────────────┘
• Info panel appears
• Cursor changes to pointer
• Status: "Click on a road to highlight..."
```

### 2. No Selection → Group Selected

```
BEFORE:
Map: All roads normal
Info Panel: "None selected"

CLICK ON "Main Street" ↓

AFTER:
Map:
  ━━━━━━━━━━━━━━━━━  Main Street #1 (Gold, thick)
  ━ ━ ━ ━ ━ ━ ━ ━ ━  Main Street #2 (Dashed)
  ━ ━ ━ ━ ━ ━ ━ ━ ━  Main Street #3 (Dashed)
  ━ ━ ━ ━ ━ ━ ━ ━ ━  Main Street #4 (Dashed)
  ━ ━ ━ ━ ━ ━ ━ ━ ━  Main Street #5 (Dashed)
  ─────  Other roads (Dimmed)

Info Panel:
  Selected: Main Street
  Position: 1 of 5
```

### 3. Navigation Between Duplicates

```
POSITION 1/5:
━━━━━━━━━━━━━━━━━  Main Street #1 (Gold) ← Current
━ ━ ━ ━ ━ ━ ━ ━ ━  Main Street #2 (Dashed)
━ ━ ━ ━ ━ ━ ━ ━ ━  Main Street #3 (Dashed)

PRESS → ↓

POSITION 2/5:
━ ━ ━ ━ ━ ━ ━ ━ ━  Main Street #1 (Dashed)
━━━━━━━━━━━━━━━━━  Main Street #2 (Gold) ← Current
━ ━ ━ ━ ━ ━ ━ ━ ━  Main Street #3 (Dashed)

PRESS → ↓

POSITION 3/5:
━ ━ ━ ━ ━ ━ ━ ━ ━  Main Street #1 (Dashed)
━ ━ ━ ━ ━ ━ ━ ━ ━  Main Street #2 (Dashed)
━━━━━━━━━━━━━━━━━  Main Street #3 (Gold) ← Current
```

---

## Keyboard Shortcuts Visual

```
┌─────────────────────────────────────────────────────────┐
│  KEYBOARD SHORTCUTS (Mode Active Only)                  │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  ┌───┐  ┌───┐                                           │
│  │ ← │  │ → │  Navigate Previous/Next                   │
│  └───┘  └───┘                                           │
│                                                          │
│  ┌───┐  ┌───┐                                           │
│  │ ↑ │  │ ↓ │  Navigate Previous/Next                   │
│  └───┘  └───┘                                           │
│                                                          │
│  ┌────────┐                                             │
│  │ Delete │  Clear name from selected road              │
│  └────────┘                                             │
│                                                          │
│  ┌─────┐                                                │
│  │ Esc │  Deselect current group                        │
│  └─────┘                                                │
│                                                          │
│  ┌──────┐                                               │
│  │ Ctrl │ + Click  Quick rename road                    │
│  └──────┘                                               │
│                                                          │
└─────────────────────────────────────────────────────────┘
```

---

## Operation Flows

### Flow 1: Select and Navigate

```
Step 1: Click on road
┌─────────────────────────────────────┐
│ Click "Main Street"                 │
│         ↓                           │
│ All "Main Street" roads highlighted │
│ Position: 1/5                       │
└─────────────────────────────────────┘

Step 2: Navigate
┌─────────────────────────────────────┐
│ Press →                             │
│         ↓                           │
│ Move to next "Main Street"          │
│ Position: 2/5                       │
│ Map pans to show road               │
└─────────────────────────────────────┘

Step 3: Continue
┌─────────────────────────────────────┐
│ Press → → →                         │
│         ↓                           │
│ Position: 5/5                       │
│         ↓                           │
│ Press → (wraps around)              │
│ Position: 1/5                       │
└─────────────────────────────────────┘
```

### Flow 2: Quick Rename

```
Step 1: Ctrl+Click on road
┌─────────────────────────────────────┐
│ Ctrl+Click "Main Street"            │
│         ↓                           │
│ Group selected                      │
│ Rename dialog opens immediately     │
└─────────────────────────────────────┘

Step 2: Enter new name
┌─────────────────────────────────────┐
│ Prompt: "Rename road from           │
│          'Main Street' to:"         │
│         ↓                           │
│ Enter: "Main Street North"          │
│         ↓                           │
│ Click OK                            │
└─────────────────────────────────────┘

Step 3: Updated
┌─────────────────────────────────────┐
│ Road renamed                        │
│ Removed from duplicate group        │
│ 4 roads remain with "Main Street"   │
│ Colors updated                      │
└─────────────────────────────────────┘
```

### Flow 3: Clear Name

```
Step 1: Select road
┌─────────────────────────────────────┐
│ Click "Main Street"                 │
│         ↓                           │
│ Navigate to target road             │
│ Position: 3/5                       │
└─────────────────────────────────────┘

Step 2: Press Delete
┌─────────────────────────────────────┐
│ Press Delete                        │
│         ↓                           │
│ Confirmation dialog:                │
│ "Clear the name from this road?"    │
│ Current name: "Main Street"         │
└─────────────────────────────────────┘

Step 3: Confirm
┌─────────────────────────────────────┐
│ Click OK                            │
│         ↓                           │
│ Name cleared → "Unnamed Road"       │
│ Removed from group                  │
│ 4 roads remain                      │
└─────────────────────────────────────┘
```

---

## Color Legend

### Map Colors

```
┌──────────────────────────────────────────────────────┐
│  ROAD APPEARANCE IN DUPLICATE MANAGEMENT MODE        │
├──────────────────────────────────────────────────────┤
│                                                       │
│  ━━━━━━━━━━━━━━━━━  Currently Selected Road          │
│  Color: Gold (#FFD700)                               │
│  Weight: 6 (thick)                                   │
│  Opacity: 1.0 (solid)                                │
│  Pattern: Solid line                                 │
│                                                       │
│  ━ ━ ━ ━ ━ ━ ━ ━ ━  Other Duplicates in Group       │
│  Color: Original (Purple/Pink/Cyan)                  │
│  Weight: 4 (medium)                                  │
│  Opacity: 1.0 (solid)                                │
│  Pattern: Dashed (5, 5)                              │
│                                                       │
│  ─────────────────  Non-Duplicate Roads              │
│  Color: Original                                     │
│  Weight: 1 (thin)                                    │
│  Opacity: 0.2 (dimmed)                               │
│  Pattern: Solid line                                 │
│                                                       │
└──────────────────────────────────────────────────────┘
```

### Table Colors

```
┌──────────────────────────────────────────────────────┐
│  TABLE ROW APPEARANCE                                │
├──────────────────────────────────────────────────────┤
│                                                       │
│  ┌────────────────────────────────────────────────┐ │
│  │ Currently Selected Road                        │ │
│  │ Background: Gold (#fff3cd)                     │ │
│  │ Font: Bold                                     │ │
│  │ Border: 2px solid gold                         │ │
│  └────────────────────────────────────────────────┘ │
│                                                       │
│  ┌────────────────────────────────────────────────┐ │
│  │ Other Duplicates in Group                      │ │
│  │ Background: Light Gray (#f8f9fa)               │ │
│  │ Font: Normal                                   │ │
│  └────────────────────────────────────────────────┘ │
│                                                       │
│  ┌────────────────────────────────────────────────┐ │
│  │ Non-Duplicate Roads                            │ │
│  │ Opacity: 0.3 (dimmed)                          │ │
│  └────────────────────────────────────────────────┘ │
│                                                       │
└──────────────────────────────────────────────────────┘
```

---

## Example Scenarios

### Scenario 1: 5 Roads Named "Main Street"

```
INITIAL STATE:
┌─────────────────────────────────────────────────────┐
│ Map View                                            │
│ ━━━━━━━━━━━━━━━━━  Main Street #1                  │
│ ━━━━━━━━━━━━━━━━━  Main Street #2                  │
│ ━━━━━━━━━━━━━━━━━  Main Street #3                  │
│ ━━━━━━━━━━━━━━━━━  Main Street #4                  │
│ ━━━━━━━━━━━━━━━━━  Main Street #5                  │
│ All shown in Purple (duplicate color)               │
└─────────────────────────────────────────────────────┘

AFTER CLICKING ON ONE:
┌─────────────────────────────────────────────────────┐
│ Map View                                            │
│ ━━━━━━━━━━━━━━━━━  Main Street #1 (Gold, selected) │
│ ━ ━ ━ ━ ━ ━ ━ ━ ━  Main Street #2 (Purple, dashed)│
│ ━ ━ ━ ━ ━ ━ ━ ━ ━  Main Street #3 (Purple, dashed)│
│ ━ ━ ━ ━ ━ ━ ━ ━ ━  Main Street #4 (Purple, dashed)│
│ ━ ━ ━ ━ ━ ━ ━ ━ ━  Main Street #5 (Purple, dashed)│
│                                                     │
│ Info: Selected "Main Street" - Position 1/5        │
└─────────────────────────────────────────────────────┘

AFTER RENAMING #3 TO "Main Street North":
┌─────────────────────────────────────────────────────┐
│ Map View                                            │
│ ━━━━━━━━━━━━━━━━━  Main Street #1 (Gold, selected) │
│ ━ ━ ━ ━ ━ ━ ━ ━ ━  Main Street #2 (Purple, dashed)│
│ ─────────────────  Main Street North (Green, dim)  │
│ ━ ━ ━ ━ ━ ━ ━ ━ ━  Main Street #4 (Purple, dashed)│
│ ━ ━ ━ ━ ━ ━ ━ ━ ━  Main Street #5 (Purple, dashed)│
│                                                     │
│ Info: Selected "Main Street" - Position 1/4        │
│ (Group now has 4 roads)                             │
└─────────────────────────────────────────────────────┘
```

### Scenario 2: Unique Road (No Duplicates)

```
CLICK ON "Oak Avenue" (unique):
┌─────────────────────────────────────────────────────┐
│ Status Message:                                     │
│ ℹ️ "Oak Avenue" is unique (no duplicates)          │
│                                                     │
│ Map: No highlighting applied                        │
│ Info Panel: "None selected"                         │
└─────────────────────────────────────────────────────┘
```

### Scenario 3: Unnamed Road

```
CLICK ON unnamed road:
┌─────────────────────────────────────────────────────┐
│ Status Message:                                     │
│ ⚠️ Cannot select unnamed roads in Duplicate         │
│    Management Mode                                  │
│                                                     │
│ Map: No highlighting applied                        │
│ Info Panel: "None selected"                         │
└─────────────────────────────────────────────────────┘
```

---

## Quick Reference

```
╔═══════════════════════════════════════════════════════╗
║  DUPLICATE MANAGEMENT MODE - VISUAL QUICK REFERENCE   ║
╠═══════════════════════════════════════════════════════╣
║                                                       ║
║  BUTTON STATE:                                        ║
║  • Inactive: Gray "🔍 Manage Duplicates"              ║
║  • Active: Blue "🔍 Manage Duplicates (Active)"       ║
║                                                       ║
║  ROAD APPEARANCE:                                     ║
║  • Selected: ━━━━━━━━━━━━━━━━━ (Gold, thick)         ║
║  • Duplicates: ━ ━ ━ ━ ━ ━ ━ ━ (Color, dashed)      ║
║  • Others: ───────────────── (Dimmed)                ║
║                                                       ║
║  TABLE ROWS:                                          ║
║  • Selected: Gold background, bold, border            ║
║  • Duplicates: Light gray background                  ║
║  • Others: Dimmed (opacity 0.3)                       ║
║                                                       ║
║  INFO PANEL:                                          ║
║  • Shows: Selected name, Position (X/Y)               ║
║  • Location: Top-left corner                          ║
║  • Closeable: × button                                ║
║                                                       ║
╚═══════════════════════════════════════════════════════╝
```

---

## Status Messages

```
┌─────────────────────────────────────────────────────┐
│ MODE ACTIVATION:                                    │
│ "🔍 Duplicate Management Mode: Click on a road to   │
│  highlight all roads with the same name..."         │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│ GROUP SELECTED:                                     │
│ "🔍 Selected 'Main Street' - 5 roads found (1/5)"   │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│ NAVIGATION:                                         │
│ "🔍 Navigating 'Main Street' (3/5)"                 │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│ NAME CLEARED:                                       │
│ "✅ Cleared name from road. 4 roads remaining       │
│  with name 'Main Street'"                           │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│ RENAMED:                                            │
│ "✅ Renamed to 'Main Street North'. 4 roads         │
│  remaining with name 'Main Street'"                 │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│ UNIQUE ROAD:                                        │
│ "ℹ️ 'Oak Avenue' is unique (no duplicates)"        │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│ UNNAMED ROAD:                                       │
│ "⚠️ Cannot select unnamed roads in Duplicate        │
│  Management Mode"                                   │
└─────────────────────────────────────────────────────┘
```

---

This visual guide provides a comprehensive overview of how the Duplicate Management Mode looks and behaves in different states!
