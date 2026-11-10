# 🎨 Image Split Feature - Visual Guide

**Document Type**: Visual Reference Guide  
**Purpose**: Understand image splitting through diagrams and examples  
**Last Updated**: November 19, 2025

---

## 📋 TABLE OF CONTENTS

1. [Visual Overview](#visual-overview)
2. [Split Directions](#split-directions)
3. [Coordinate Mapping](#coordinate-mapping)
4. [User Interface Flow](#user-interface-flow)
5. [Processing Pipeline](#processing-pipeline)
6. [Real-World Examples](#real-world-examples)

---

## 🎯 VISUAL OVERVIEW

### What is Image Splitting?

```
┌─────────────────────────────────────────────────────────┐
│                                                         │
│                   ORIGINAL IMAGE                        │
│                   (5000x5000px)                         │
│                                                         │
│                                                         │
│                                                         │
└─────────────────────────────────────────────────────────┘
                          ↓
                    [SPLIT OPERATION]
                          ↓
┌──────────────────────────┐  ┌──────────────────────────┐
│                          │  │                          │
│      PART 1              │  │      PART 2              │
│   (5000x2500px)          │  │   (5000x2500px)          │
│                          │  │                          │
└──────────────────────────┘  └──────────────────────────┘
```

### Key Concept: TRUE Image Splitting

```
❌ NOT THIS (Bounds Adjustment):
┌─────────────────────────────────┐
│  ┌─────────────┐                │
│  │  Visible    │  Hidden        │
│  │  Area       │  Area          │
│  └─────────────┘                │
│  Same file, different view      │
└─────────────────────────────────┘

✅ THIS (True Split):
┌─────────────────┐  ┌─────────────────┐
│                 │  │                 │
│   File 1        │  │   File 2        │
│   (New PNG)     │  │   (New PNG)     │
│                 │  │                 │
└─────────────────┘  └─────────────────┘
   Separate files, physically cut
```

---

## 🔀 SPLIT DIRECTIONS

### Horizontal Split (Top/Bottom)

```
BEFORE:
┌─────────────────────────────────┐
│                                 │
│                                 │
│         Original Image          │
│         4000x3000px             │
│                                 │
│                                 │
└─────────────────────────────────┘

USER DRAWS LINE:
┌─────────────────────────────────┐
│                                 │
│         Top Section             │
│                                 │
├─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┤ ← Red dashed line at 50%
│                                 │
│       Bottom Section            │
│                                 │
└─────────────────────────────────┘

AFTER SPLIT:
┌─────────────────────────────────┐
│         Part 1 (Top)            │
│         4000x1500px             │
│         map_part1_123.png       │
└─────────────────────────────────┘

┌─────────────────────────────────┐
│       Part 2 (Bottom)           │
│         4000x1500px             │
│         map_part2_123.png       │
└─────────────────────────────────┘
```

### Vertical Split (Left/Right)

```
BEFORE:
┌─────────────────────────────────┐
│                                 │
│         Original Image          │
│         6000x4000px             │
│                                 │
└─────────────────────────────────┘

USER DRAWS LINE:
┌──────────────┬──────────────────┐
│              ┆                  │
│   Left       ┆      Right       │
│   Section    ┆      Section     │
│              ┆                  │
└──────────────┴──────────────────┘
               ↑
        Red dashed line at 40%

AFTER SPLIT:
┌──────────────┐  ┌──────────────────┐
│              │  │                  │
│   Part 1     │  │     Part 2       │
│   (Left)     │  │     (Right)      │
│  2400x4000px │  │   3600x4000px    │
│              │  │                  │
└──────────────┘  └──────────────────┘
```

### Split Ratio Examples

```
10% Split (Minimum):
┌─┬─────────────────────────────────┐
│ │                                 │
│ │          90% of image           │
│ │                                 │
└─┴─────────────────────────────────┘
10%

50% Split (Center):
┌─────────────────┬─────────────────┐
│                 │                 │
│      50%        │       50%       │
│                 │                 │
└─────────────────┴─────────────────┘

90% Split (Maximum):
┌─────────────────────────────────┬─┐
│                                 │ │
│          90% of image           │ │
│                                 │ │
└─────────────────────────────────┴─┘
                                  10%
```

---

## 🗺️ COORDINATE MAPPING

### Geographic Bounds Calculation

```
ORIGINAL IMAGE BOUNDS:
┌─────────────────────────────────┐ North: 14.7
│                                 │
│                                 │
│         Cadastral Map           │
│                                 │
│                                 │
└─────────────────────────────────┘ South: 14.6
West: -17.5                  East: -17.4

HORIZONTAL SPLIT AT 50%:
┌─────────────────────────────────┐ North: 14.7
│         Part 1 (Top)            │
│                                 │
├─────────────────────────────────┤ Split: 14.65
│         Part 2 (Bottom)         │
│                                 │
└─────────────────────────────────┘ South: 14.6

Calculation:
splitLat = south + (north - south) * ratio
splitLat = 14.6 + (14.7 - 14.6) * 0.5
splitLat = 14.6 + 0.05
splitLat = 14.65

Part 1 Bounds: {north: 14.7, south: 14.65, east: -17.4, west: -17.5}
Part 2 Bounds: {north: 14.65, south: 14.6, east: -17.4, west: -17.5}
```

### Pixel to Geographic Mapping

```
IMAGE SPACE:                    GEOGRAPHIC SPACE:
(0,0) ────────────► (width,0)   (north,west) ──► (north,east)
  │                    │              │                │
  │                    │              │                │
  │                    │              │                │
  ▼                    ▼              ▼                ▼
(0,height) ──► (width,height)   (south,west) ──► (south,east)

Transformation:
lat = south + (north - south) * (1 - y/height)
lng = west + (east - west) * (x/width)

Example:
Image: 4000x3000px
Bounds: {north: 15.0, south: 14.0, east: -17.0, west: -18.0}

Pixel (2000, 1500) maps to:
lat = 14.0 + (15.0 - 14.0) * (1 - 1500/3000)
lat = 14.0 + 1.0 * 0.5
lat = 14.5

lng = -18.0 + (-17.0 - (-18.0)) * (2000/4000)
lng = -18.0 + 1.0 * 0.5
lng = -17.5

Result: (14.5, -17.5)
```

---

## 🖱️ USER INTERFACE FLOW

### Step-by-Step Interaction

```
STEP 1: Activate Split Mode
┌─────────────────────────────────┐
│  [📍 Add Pin]  [✂️ Split Mode]  │ ← Click this button
│                                 │
│                                 │
│         Map View                │
│                                 │
│                                 │
└─────────────────────────────────┘

STEP 2: Cursor Changes
┌─────────────────────────────────┐
│  [📍 Add Pin]  [✂️ Split Mode]  │
│                                 │
│              ✛                  │ ← Crosshair cursor
│         Map View                │
│                                 │
│                                 │
└─────────────────────────────────┘
Status: "Click and drag to draw split line"

STEP 3: Draw Line (Click and Drag)
┌─────────────────────────────────┐
│  [📍 Add Pin]  [✂️ Split Mode]  │
│                                 │
│              ●                  │ ← Click here
│              │                  │
│              ▼                  │ ← Drag down
│              ●                  │
└─────────────────────────────────┘

STEP 4: Line Snaps
┌─────────────────────────────────┐
│  [📍 Add Pin]  [✂️ Split Mode]  │
│                                 │
│                                 │
├─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┤ ← Red dashed line
│                                 │
│                                 │
└─────────────────────────────────┘
Direction: Horizontal
Position: 50%

STEP 5: Confirmation Dialog
┌─────────────────────────────────┐
│  ┌───────────────────────────┐  │
│  │ Split image horizontally  │  │
│  │ at 50%?                   │  │
│  │                           │  │
│  │ This will create 2 files  │  │
│  │ Original will be removed  │  │
│  │                           │  │
│  │  [✓ Confirm]  [✗ Cancel] │  │
│  └───────────────────────────┘  │
└─────────────────────────────────┘

STEP 6: Processing
┌─────────────────────────────────┐
│  [📍 Add Pin]  [✂️ Split Mode]  │
│                                 │
│         ⏳ Processing...        │
│      Please wait (2-5s)         │
│                                 │
│                                 │
└─────────────────────────────────┘

STEP 7: Result
┌─────────────────────────────────┐
│  [📍 Add Pin]  [✂️ Split Mode]  │
│  ┌─────────────────────────┐   │
│  │   Part 1 (Top Half)     │   │
│  └─────────────────────────┘   │
│  ┌─────────────────────────┐   │
│  │  Part 2 (Bottom Half)   │   │
│  └─────────────────────────┘   │
└─────────────────────────────────┘
Status: "✅ Split complete in 2.3s"
```


---

## ⚙️ PROCESSING PIPELINE

### Complete Data Flow

```
┌─────────────────────────────────────────────────────────┐
│                    CLIENT BROWSER                        │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  1. User draws split line                              │
│     ↓                                                   │
│  2. Calculate split ratio (0.0-1.0)                    │
│     ↓                                                   │
│  3. Prepare request payload                            │
│     {                                                   │
│       filename: "map.png",                             │
│       splitRatio: 0.5,                                 │
│       direction: "horizontal"                          │
│     }                                                   │
│     ↓                                                   │
│  4. Send POST /split-image                             │
│                                                         │
└─────────────────────────────────────────────────────────┘
                          ↓ HTTP
┌─────────────────────────────────────────────────────────┐
│                    EXPRESS SERVER                        │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  5. Validate input parameters                          │
│     ✓ filename exists                                  │
│     ✓ ratio in range [0.1, 0.9]                       │
│     ✓ direction is valid                              │
│     ↓                                                   │
│  6. Load image with Sharp                              │
│     metadata = sharp(file).metadata()                  │
│     ↓                                                   │
│  7. Calculate pixel regions                            │
│     if (horizontal):                                   │
│       splitY = height * ratio                          │
│       part1 = {0, 0, width, splitY}                   │
│       part2 = {0, splitY, width, height-splitY}       │
│     ↓                                                   │
│  8. Extract image parts (PARALLEL)                     │
│     Promise.all([                                      │
│       sharp(file).extract(part1).toFile(out1),        │
│       sharp(file).extract(part2).toFile(out2)         │
│     ])                                                  │
│     ↓                                                   │
│  9. Return file paths                                  │
│     {                                                   │
│       success: true,                                   │
│       parts: [                                         │
│         {filename: "map_part1_123.png", ...},         │
│         {filename: "map_part2_123.png", ...}          │
│       ]                                                 │
│     }                                                   │
│                                                         │
└─────────────────────────────────────────────────────────┘
                          ↓ HTTP Response
┌─────────────────────────────────────────────────────────┐
│                    CLIENT BROWSER                        │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  10. Receive response                                  │
│      ↓                                                  │
│  11. Calculate geographic bounds for each part         │
│      part1Bounds = calculateBounds(originalBounds, 0.5)│
│      part2Bounds = calculateBounds(originalBounds, 0.5)│
│      ↓                                                  │
│  12. Remove original overlay from map                  │
│      map.removeLayer(originalOverlay)                  │
│      ↓                                                  │
│  13. Add new overlays to map                           │
│      L.imageOverlay(part1.path, part1Bounds).addTo(map)│
│      L.imageOverlay(part2.path, part2Bounds).addTo(map)│
│      ↓                                                  │
│  14. Update UI                                         │
│      Show success message                              │
│      Exit split mode                                   │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

### Sharp Processing Internals

```
┌─────────────────────────────────────────────────────────┐
│                    SHARP LIBRARY                         │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  Input: image file path                                │
│    ↓                                                    │
│  ┌─────────────────────────────────────────────┐      │
│  │  1. Load Image Header                       │      │
│  │     - Read file signature                   │      │
│  │     - Parse metadata (width, height, format)│      │
│  │     - Validate image integrity              │      │
│  └─────────────────────────────────────────────┘      │
│    ↓                                                    │
│  ┌─────────────────────────────────────────────┐      │
│  │  2. Memory Map Image Data                   │      │
│  │     - Map file to memory (efficient)        │      │
│  │     - No full load (streaming)              │      │
│  └─────────────────────────────────────────────┘      │
│    ↓                                                    │
│  ┌─────────────────────────────────────────────┐      │
│  │  3. Extract Region                          │      │
│  │     Input: {left, top, width, height}       │      │
│  │     Process:                                │      │
│  │       - Calculate byte offsets              │      │
│  │       - Copy pixel data row by row          │      │
│  │       - Create new image buffer             │      │
│  └─────────────────────────────────────────────┘      │
│    ↓                                                    │
│  ┌─────────────────────────────────────────────┐      │
│  │  4. Encode Output                           │      │
│  │     - Compress to PNG/JPG                   │      │
│  │     - Apply quality settings                │      │
│  │     - Generate file header                  │      │
│  └─────────────────────────────────────────────┘      │
│    ↓                                                    │
│  ┌─────────────────────────────────────────────┐      │
│  │  5. Write to Disk                           │      │
│  │     - Stream to output file                 │      │
│  │     - Flush buffers                         │      │
│  │     - Close file handles                    │      │
│  └─────────────────────────────────────────────┘      │
│    ↓                                                    │
│  Output: new image file                                │
│                                                         │
└─────────────────────────────────────────────────────────┘

Performance:
- Memory: ~3x image size (input + output + buffer)
- Speed: ~100-500 MB/s (CPU dependent)
- Quality: Lossless extraction (no recompression)
```

### Pixel-Level Extraction

```
ORIGINAL IMAGE (4x4 pixels):
┌────┬────┬────┬────┐
│ R1 │ R2 │ R3 │ R4 │  Row 0
├────┼────┼────┼────┤
│ R5 │ R6 │ R7 │ R8 │  Row 1
├────┼────┼────┼────┤
│ R9 │R10 │R11 │R12 │  Row 2
├────┼────┼────┼────┤
│R13 │R14 │R15 │R16 │  Row 3
└────┴────┴────┴────┘

EXTRACT REGION: {left: 1, top: 1, width: 2, height: 2}
                 (middle 2x2 section)

EXTRACTION PROCESS:
1. Calculate start position: row 1, column 1
2. Copy pixels:
   Row 1: R6, R7
   Row 2: R10, R11

OUTPUT IMAGE (2x2 pixels):
┌────┬────┐
│ R6 │ R7 │  Row 0
├────┼────┤
│R10 │R11 │  Row 1
└────┴────┘

Memory Operations:
- Source offset: (row * sourceWidth + col) * bytesPerPixel
- Dest offset: (destRow * destWidth + destCol) * bytesPerPixel
- Copy: memcpy(dest, source, width * bytesPerPixel)
```

---

## 🌍 REAL-WORLD EXAMPLES

### Example 1: Urban Cadastral Map

```
SCENARIO: Large city map needs to be split by district

ORIGINAL:
┌─────────────────────────────────────────────────────────┐
│                                                         │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐            │
│  │District A│  │District B│  │District C│            │
│  │  5000     │  │  3000    │  │  2000    │            │
│  │ houses   │  │ houses   │  │ houses   │            │
│  └──────────┘  └──────────┘  └──────────┘            │
│                                                         │
│  Image: 15000x10000px (450 MB)                         │
│  Bounds: {north: 14.8, south: 14.6, east: -17.3, west: -17.6}│
└─────────────────────────────────────────────────────────┘

SPLIT 1: Vertical at 33% (separate District A)
┌──────────┐  ┌─────────────────────────────────────────┐
│District A│  │  District B  │  District C              │
│  5000px  │  │    10000px                              │
└──────────┘  └─────────────────────────────────────────┘

SPLIT 2: Vertical at 60% (separate District B from C)
┌──────────┐  ┌──────────┐  ┌──────────┐
│District A│  │District B│  │District C│
│  5000px  │  │  6000px  │  │  4000px  │
└──────────┘  └──────────┘  └──────────┘

RESULT:
- 3 manageable images
- Each district independently editable
- Faster OCR processing per district
- Easier data management
```

### Example 2: Multi-Sheet Alignment

```
SCENARIO: Two overlapping cadastral sheets need alignment

SHEET 1:                    SHEET 2:
┌─────────────────────┐    ┌─────────────────────┐
│                     │    │                     │
│   Unique Area 1     │    │   Unique Area 2     │
│                     │    │                     │
│   ┌─────────────┐   │    │   ┌─────────────┐   │
│   │  Overlap    │   │    │   │  Overlap    │   │
│   │   Region    │   │    │   │   Region    │   │
│   └─────────────┘   │    │   └─────────────┘   │
└─────────────────────┘    └─────────────────────┘

STEP 1: Split Sheet 1 at 80% (remove overlap)
┌─────────────────────┐
│                     │
│   Unique Area 1     │
│   (Keep this)       │
│                     │
└─────────────────────┘
        ↓
┌─────────────────────┐    ┌─────────────┐
│   Unique Area 1     │    │  Overlap    │
│   80% of sheet      │    │  (Discard)  │
└─────────────────────┘    └─────────────┘

STEP 2: Split Sheet 2 at 20% (remove overlap)
┌─────────────┐    ┌─────────────────────┐
│  Overlap    │    │   Unique Area 2     │
│  (Discard)  │    │   80% of sheet      │
└─────────────┘    └─────────────────────┘

STEP 3: Align the two unique areas
┌─────────────────────┬─────────────────────┐
│   Unique Area 1     │   Unique Area 2     │
│   (from Sheet 1)    │   (from Sheet 2)    │
└─────────────────────┴─────────────────────┘

RESULT:
- No duplicate data
- Perfect alignment
- Continuous coverage
- Clean dataset
```

### Example 3: Selective OCR Processing

```
SCENARIO: Large map, only need to process one neighborhood

ORIGINAL MAP:
┌─────────────────────────────────────────────────────────┐
│  Neighborhood A  │  Neighborhood B  │  Neighborhood C  │
│    (Not needed)  │   (TARGET)       │   (Not needed)   │
│                  │                  │                  │
│  10000x10000px total                                   │
│  OCR time: ~30 minutes for full map                    │
└─────────────────────────────────────────────────────────┘

SPLIT STRATEGY:
1. Vertical split at 33% → Separate A from B+C
2. Vertical split at 66% → Separate B from C

RESULT:
┌──────────┐  ┌──────────┐  ┌──────────┐
│    A     │  │    B     │  │    C     │
│ (Ignore) │  │ (PROCESS)│  │ (Ignore) │
│          │  │          │  │          │
│          │  │ 3333x    │  │          │
│          │  │ 10000px  │  │          │
└──────────┘  └──────────┘  └──────────┘

BENEFITS:
- OCR time: ~10 minutes (3x faster)
- Better accuracy (less noise)
- Focused results
- Lower computational cost
```

---

## 📊 PERFORMANCE VISUALIZATION

### Processing Time by Image Size

```
Processing Time (seconds)
    ↑
 10 │                                    ●
    │                               ●
  8 │                          ●
    │                     ●
  6 │                ●
    │           ●
  4 │      ●
    │  ●
  2 │●
    │
  0 └─────┬─────┬─────┬─────┬─────┬─────┬─────→
        1K    2K    3K    5K    7K   10K   15K
                Image Size (pixels)

Legend:
● = Actual processing time
Line shows linear relationship
```

### Memory Usage Pattern

```
Memory (MB)
    ↑
800 │                                    ┌─┐
    │                                    │ │
600 │                               ┌─┐ │ │
    │                               │ │ │ │
400 │                          ┌─┐  │ │ │ │
    │                     ┌─┐  │ │  │ │ │ │
200 │                ┌─┐  │ │  │ │  │ │ │ │
    │           ┌─┐  │ │  │ │  │ │  │ │ │ │
  0 └───────────┴─┴──┴─┴──┴─┴──┴─┴──┴─┴──┴─┴──→
              1K   2K   3K   5K   7K  10K  15K
                    Image Size (pixels)

Pattern: ~3x image file size
- Input buffer
- Processing buffer
- Output buffer
```

### Split Direction Comparison

```
HORIZONTAL SPLIT:
Time: ████████░░ 80%
Memory: ████████░░ 80%
Complexity: Low

VERTICAL SPLIT:
Time: ██████████ 100%
Memory: ██████████ 100%
Complexity: Medium

Reason: Vertical splits require more row-by-row operations
```

---

## 🎯 BEST PRACTICES VISUALIZATION

### DO's and DON'Ts

```
✅ DO: Split large images for better performance
┌─────────────────────────────────┐
│     15000x10000px (450 MB)      │  →  Split into 3 parts
│     Slow, laggy                 │      Fast, responsive
└─────────────────────────────────┘

❌ DON'T: Split small images unnecessarily
┌─────────┐
│ 500x500 │  →  No need to split
│  (75 KB)│      Already fast
└─────────┘

✅ DO: Use appropriate split ratios
┌─────────────────┬─────────────────┐
│      50%        │       50%       │  Balanced
└─────────────────┴─────────────────┘

❌ DON'T: Split too close to edges
┌┬──────────────────────────────────┐
││          95% of image            │  Unbalanced
└┴──────────────────────────────────┘
 5%

✅ DO: Backup originals before splitting
Original → [Backup] → Split → Parts

❌ DON'T: Split without confirmation
Original → Split → ❌ Can't undo!
```

---

**END OF VISUAL GUIDE**

*This guide provides visual representations of the image split feature to help understand its operation and use cases.*

