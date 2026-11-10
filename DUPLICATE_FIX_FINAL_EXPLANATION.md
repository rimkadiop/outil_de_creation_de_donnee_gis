# Duplicate Fix System - Final Implementation

## 🎯 HOW IT WORKS

### Initial Trigger Points: 35%, 50%, 65%

The system tries 3 positions along each duplicate road:
- **35%** - Left of center
- **50%** - Middle (center)
- **65%** - Right of center

### Avoidance System: ±65% Range from Middle

For each trigger point, if there's a collision with connected roads, the avoidance system can move the point **anywhere within ±65% from the middle (50%)**:

- **Minimum position**: 50% - 65% = -15% → clamped to **0%** (start of road)
- **Maximum position**: 50% + 65% = 115% → clamped to **100%** (end of road)
- **Effective range**: **0% to 100%** (full road length)

---

## 📊 VISUAL REPRESENTATION

```
Road: 0% ──────────────────────────────────────────────────── 100%
      ↑              ↑         ↑         ↑                    ↑
      |              |         |         |                    |
   Start          Trigger   Trigger   Trigger               End
   (0%)            35%       50%       65%                 (100%)
      |              |         |         |                    |
      |←─────────────────────────────────────────────────────→|
                    Avoidance Range: 0% to 100%
                    (±65% from middle 50%)
```

---

## 🔄 COMPLETE FLOW

### Example: Road with duplicate name "Avenue A"

```
┌─────────────────────────────────────────────────────────────┐
│ STEP 1: Try Position 35%                                    │
└─────────────────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────────────────┐
│ Calculate point at 35% of road length                       │
│ Result: lat=14.7563, lon=-17.4393                           │
└─────────────────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────────────────┐
│ Check: Is this point near connected roads? (30m threshold)  │
│                                                              │
│ YES - Collision detected!                                   │
│ ⚠️ Connected road "Rue B" is 12m away                       │
└─────────────────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────────────────┐
│ AVOIDANCE SYSTEM ACTIVATES                                  │
│                                                              │
│ Try moving along the road to find clear position:           │
│ - Try 35% + 0%  = 35%  → Still collision (12m)              │
│ - Try 35% + 10% = 45%  → Clear! (42m away)                  │
│                                                              │
│ ✅ Found clear position at 45%                              │
│ New coordinates: lat=14.7565, lon=-17.4395                  │
└─────────────────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────────────────┐
│ Fetch street name from Yandex API                           │
│ Coordinates: -17.4395, 14.7565                              │
└─────────────────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────────────────┐
│ API Response: "Avenue A"                                    │
│                                                              │
│ Validate: "Avenue A" !== "Avenue A" → FALSE                 │
│ Same name, continue to next position...                     │
└─────────────────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────────────────┐
│ STEP 2: Try Position 50%                                    │
└─────────────────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────────────────┐
│ Calculate point at 50% of road length                       │
│ Result: lat=14.7565, lon=-17.4395                           │
└─────────────────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────────────────┐
│ Check: Is this point near connected roads?                  │
│                                                              │
│ NO - Clear! No connected roads within 30m                   │
│ ✅ Use this position as-is (50%)                            │
└─────────────────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────────────────┐
│ Fetch street name from Yandex API                           │
│ Coordinates: -17.4395, 14.7565                              │
└─────────────────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────────────────┐
│ API Response: "Avenue A"                                    │
│                                                              │
│ Validate: "Avenue A" !== "Avenue A" → FALSE                 │
│ Same name, continue to next position...                     │
└─────────────────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────────────────┐
│ STEP 3: Try Position 65%                                    │
└─────────────────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────────────────┐
│ Calculate point at 65% of road length                       │
│ Result: lat=14.7567, lon=-17.4397                           │
└─────────────────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────────────────┐
│ Check: Is this point near connected roads?                  │
│                                                              │
│ YES - Collision detected!                                   │
│ ⚠️ Connected road "Main Street" is 8m away                  │
└─────────────────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────────────────┐
│ AVOIDANCE SYSTEM ACTIVATES                                  │
│                                                              │
│ Try moving along the road to find clear position:           │
│ - Try 65% + 0%  = 65%  → Still collision (8m)               │
│ - Try 65% + 10% = 75%  → Clear! (38m away)                  │
│                                                              │
│ ✅ Found clear position at 75%                              │
│ New coordinates: lat=14.7569, lon=-17.4399                  │
└─────────────────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────────────────┐
│ Fetch street name from Yandex API                           │
│ Coordinates: -17.4399, 14.7569                              │
└─────────────────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────────────────┐
│ API Response: "Rue B"                                       │
│                                                              │
│ Validate: "Rue B" !== "Avenue A" → TRUE ✅                  │
│ DIFFERENT NAME! SUCCESS!                                    │
└─────────────────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────────────────┐
│ Update road:                                                 │
│ - Name: "Avenue A" → "Rue B"                                │
│ - Position: 38% → 75% (moved by avoidance)                  │
│ - Color: → Bright Green (#00FF00)                           │
│ - Highlight as changed                                       │
└─────────────────────────────────────────────────────────────┘
```

---

## 🎯 KEY BEHAVIORS

### 1. Initial Trigger Points

```javascript
const positionsToTry = [
    0.35,  // 35% - left of center
    0.50,  // 50% - middle (center of street)
    0.65   // 65% - right of center
];
```

### 2. Avoidance System Range

For each trigger point, the avoidance system can search:

```javascript
const alongOffsets = [
    0,      // Try base position first
    -0.10, +0.10,  // ±10%
    -0.20, +0.20,  // ±20%
    -0.30, +0.30,  // ±30%
    -0.40, +0.40,  // ±40%
    -0.50, +0.50,  // ±50%
    -0.60, +0.60,  // ±60%
    -0.65, +0.65,  // ±65% (maximum)
    // ... fine-tune offsets
];

// Clamp to 0%-100% range
if (testPercentage < 0.0 || testPercentage > 1.0) continue;
```

### 3. Example Movements

**Trigger at 35%:**
- If collision at 35%, can move to: 0%, 5%, 15%, 25%, 45%, 55%, 65%, 75%, 85%, 95%, 100%
- Range: 35% - 65% = -30% (clamped to 0%) to 35% + 65% = 100%

**Trigger at 50%:**
- If collision at 50%, can move to: 0%, 10%, 20%, 30%, 40%, 60%, 70%, 80%, 90%, 100%
- Range: 50% - 65% = -15% (clamped to 0%) to 50% + 65% = 115% (clamped to 100%)

**Trigger at 65%:**
- If collision at 65%, can move to: 0%, 5%, 15%, 25%, 35%, 45%, 55%, 75%, 85%, 95%, 100%
- Range: 65% - 65% = 0% to 65% + 65% = 130% (clamped to 100%)

---

## 📝 CONSOLE OUTPUT EXAMPLES

### Example 1: Trigger 35% with Collision

```
🔄 Re-geocoding road 1/5: Avenue A
   🎯 Avoiding 2 roads: 1 with same name, 1 physically connected
   🔍 Trying position 35%...
   ⚠️ Collision with connected roads at 35%, searching 28 positions along road...
      🔗 1 CONNECTED roads within 30m: Rue B (12.3m)
      📏 Closest connected road: Rue B at 12.3m
   ✅ CLEAR POSITION at 45% (+10% forward) - ON road, away from connections
      → Got name: "Avenue A"
```

### Example 2: Trigger 50% No Collision

```
   🔍 Trying position 50%...
   ✅ Base point at 50% is clear (no connected roads nearby)
      → Got name: "Avenue A"
```

### Example 3: Trigger 65% with Collision → Success

```
   🔍 Trying position 65%...
   ⚠️ Collision with connected roads at 65%, searching 28 positions along road...
      🔗 1 CONNECTED roads within 30m: Main Street (8.5m)
      📏 Closest connected road: Main Street at 8.5m
   ✅ CLEAR POSITION at 75% (+10% forward) - ON road, away from connections
      → Got name: "Rue B"
   ✅ SUCCESS at 75%: "Avenue A" → "Rue B"
```

---

## 🎨 VISUAL EXAMPLES

### Scenario A: Trigger 35% Moves to 45%

```
Road: 0% ──────────────────────────────────────────────────── 100%
              ↑         ↑
              |         |
           Initial    Moved by
           35%      avoidance
                      45%
              
      Crossed street at 35%
      Avoidance moved +10% forward to 45%
```

### Scenario B: Trigger 50% Stays at 50%

```
Road: 0% ──────────────────────────────────────────────────── 100%
                        ↑
                        |
                     Initial
                      50%
                   (No collision,
                    stays here)
```

### Scenario C: Trigger 65% Moves to 70%

```
Road: 0% ──────────────────────────────────────────────────── 100%
                              ↑    ↑
                              |    |
                           Initial Moved by
                            65%  avoidance
                                   70%
              
      Join street at 65%
      Avoidance moved +5% forward to 70%
```

---

## 🔑 KEY POINTS

### 1. Three Initial Triggers
- **35%** - Left of center
- **50%** - Middle
- **65%** - Right of center

### 2. Avoidance Range: ±65% from Middle (50%)
- Can move anywhere from **0% to 100%** (full road)
- Searches in increments: ±10%, ±20%, ±30%, ±40%, ±50%, ±60%, ±65%

### 3. Collision Detection
- Checks if point is within **30 meters** of connected roads
- Only checks **physically connected roads** (using `areRoadsConnected()`)

### 4. Avoidance Movement
- Moves **along the road** (no perpendicular offset)
- Tries to find clear position away from intersections
- Stops as soon as clear position found

### 5. Name Validation
- Fetches street name from Yandex API
- Compares: `newName !== oldName`
- If different → Success, stop trying
- If same → Continue to next trigger point

---

## 💡 PRACTICAL EXAMPLES

### Example 1: Road with Intersection at 35%

```
Initial triggers: 35%, 50%, 65%

Position 35%:
  - Collision at 35% (crossed street)
  - Avoidance moves to 45%
  - API returns: "Avenue A" (same name)
  
Position 50%:
  - No collision at 50%
  - API returns: "Avenue A" (same name)
  
Position 65%:
  - Collision at 65% (join street)
  - Avoidance moves to 75%
  - API returns: "Rue B" (different name!)
  - ✅ SUCCESS!

Final: Road renamed to "Rue B" at position 75%
```

### Example 2: Road with No Collisions

```
Initial triggers: 35%, 50%, 65%

Position 35%:
  - No collision at 35%
  - API returns: "Avenue A" (same name)
  
Position 50%:
  - No collision at 50%
  - API returns: "Avenue A" (same name)
  
Position 65%:
  - No collision at 65%
  - API returns: "Avenue A" (same name)
  
Final: Road unchanged (all positions return same name)
```

### Example 3: Success on First Trigger

```
Initial triggers: 35%, 50%, 65%

Position 35%:
  - Collision at 35%
  - Avoidance moves to 25%
  - API returns: "Rue B" (different name!)
  - ✅ SUCCESS!

Position 50%: NOT TRIED (stopped early)
Position 65%: NOT TRIED (stopped early)

Final: Road renamed to "Rue B" at position 25%
```

---

## ✅ SUMMARY

The duplicate fix system now works as you requested:

1. **Initial triggers**: 35%, 50%, 65%
2. **Avoidance range**: ±65% from middle (50%) = 0% to 100% (full road)
3. **Collision detection**: 30m threshold for connected roads
4. **Movement**: Along the road only, no perpendicular offset
5. **Validation**: Simple name comparison (different = success)

The avoidance system intelligently moves each trigger point to avoid intersections while staying on the road, giving you the best chance of finding a unique street name!
