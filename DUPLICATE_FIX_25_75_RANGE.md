# Duplicate Fix System - 25%-75% Range Restriction

## 🎯 FINAL CONFIGURATION

### Initial Trigger Points: 35%, 50%, 65%

The system tries 3 positions along each duplicate road:
- **35%** - Left of center
- **50%** - Middle (center)
- **65%** - Right of center

### Avoidance Range: **25%-75% ONLY**

The avoidance system is **RESTRICTED** to the middle 50% of the road:
- **Minimum position**: 25% (1/4 of road)
- **Maximum position**: 75% (3/4 of road)
- **Excluded**: First 25% and last 25% of road (unreliable areas)

### Try Only 3 Times

If all 3 positions return the same name → **Move to next road** (no more attempts)

---

## 📊 VISUAL REPRESENTATION

```
Road: 0% ──────────────────────────────────────────────────── 100%
      ↑              ↑         ↑         ↑              ↑
      |              |         |         |              |
    Start         25%       50%       75%            End
   (excluded)      ↑         ↑         ↑         (excluded)
                   |         |         |
              ┌────┴─────────┴─────────┴────┐
              │  ALLOWED AVOIDANCE RANGE   │
              │        25% to 75%           │
              └─────────────────────────────┘
                   ↑         ↑         ↑
                   |         |         |
                Trigger   Trigger   Trigger
                 35%       50%       65%
```

---

## 🔄 HOW IT WORKS

### Step-by-Step Process

```
┌─────────────────────────────────────────────────────────────┐
│ STEP 1: Try Position 35%                                    │
└─────────────────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────────────────┐
│ Calculate point at 35% of road length                       │
└─────────────────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────────────────┐
│ Check: Is this point near connected roads?                  │
│                                                              │
│ YES - Collision detected!                                   │
└─────────────────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────────────────┐
│ AVOIDANCE SYSTEM ACTIVATES                                  │
│                                                              │
│ Search for clear position within 25%-75% range:             │
│ - Try 35% + 0%  = 35%  → Collision                          │
│ - Try 35% + 5%  = 40%  → Clear! ✅                          │
│                                                              │
│ Found clear position at 40% (within 25%-75% range)          │
└─────────────────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────────────────┐
│ Fetch street name from Yandex API                           │
│ Result: "Avenue A" (same name)                              │
└─────────────────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────────────────┐
│ STEP 2: Try Position 50%                                    │
└─────────────────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────────────────┐
│ Calculate point at 50% of road length                       │
│ No collision → Use 50% as-is                                │
│ Fetch street name: "Avenue A" (same name)                   │
└─────────────────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────────────────┐
│ STEP 3: Try Position 65%                                    │
└─────────────────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────────────────┐
│ Calculate point at 65% of road length                       │
│ Collision detected!                                         │
│ Avoidance moves to 70% (within 25%-75% range)               │
│ Fetch street name: "Rue B" (different name!) ✅             │
└─────────────────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────────────────┐
│ SUCCESS! Road renamed to "Rue B" at position 70%            │
│ Highlight in bright green                                   │
└─────────────────────────────────────────────────────────────┘
```

---

## 🎯 AVOIDANCE SYSTEM DETAILS

### Allowed Offsets (within 25%-75% range)

```javascript
const alongOffsets = [
    0,      // Try base position first
    -0.05, +0.05,  // ±5%
    -0.10, +0.10,  // ±10%
    -0.15, +0.15,  // ±15%
    -0.20, +0.20,  // ±20%
    -0.25, +0.25,  // ±25%
    -0.03, +0.03,  // Fine-tune ±3%
    -0.08, +0.08,  // Fine-tune ±8%
    -0.12, +0.12,  // Fine-tune ±12%
    -0.18, +0.18,  // Fine-tune ±18%
    -0.22, +0.22   // Fine-tune ±22%
];

// CRITICAL: Clamp to 25%-75% range
if (testPercentage < 0.25 || testPercentage > 0.75) continue;
```

### Example Movements

**Trigger at 35%:**
- Can move to: 25%, 28%, 30%, 32%, 37%, 40%, 42%, 45%, 47%, 50%, 52%, 55%, 57%, 60%
- Range: 35% - 25% = 10% to 35% + 25% = 60% (clamped to 25%-75%)
- **Cannot go below 25%** or **above 75%**

**Trigger at 50%:**
- Can move to: 25%, 28%, 30%, 32%, 35%, 37%, 40%, 42%, 45%, 47%, 52%, 55%, 57%, 60%, 62%, 65%, 67%, 70%, 72%, 75%
- Range: 50% - 25% = 25% to 50% + 25% = 75%
- **Full range available** (25%-75%)

**Trigger at 65%:**
- Can move to: 40%, 42%, 45%, 47%, 50%, 52%, 55%, 57%, 60%, 62%, 67%, 70%, 72%, 75%
- Range: 65% - 25% = 40% to 65% + 25% = 90% (clamped to 25%-75%)
- **Cannot go above 75%**

---

## 📝 CONSOLE OUTPUT EXAMPLES

### Example 1: Success on Position 3

```
🔄 Re-geocoding road 1/5: Avenue A
   🎯 Avoiding 2 roads: 1 with same name, 1 physically connected
   
   🔍 Trying position 35%...
   ⚠️ Collision with connected roads at 35%, searching 22 positions along road...
      🔗 1 CONNECTED roads within 30m: Rue B (12.3m)
   ✅ CLEAR POSITION at 40% (+5% forward) - ON road, away from connections
      → Got name: "Avenue A"
   
   🔍 Trying position 50%...
   ✅ Base point at 50% is clear (no connected roads nearby)
      → Got name: "Avenue A"
   
   🔍 Trying position 65%...
   ⚠️ Collision with connected roads at 65%, searching 22 positions along road...
      🔗 1 CONNECTED roads within 30m: Main Street (8.5m)
   ✅ CLEAR POSITION at 70% (+5% forward) - ON road, away from connections
      → Got name: "Rue B"
   ✅ SUCCESS at 70%: "Avenue A" → "Rue B"
```

### Example 2: All 3 Positions Return Same Name

```
🔄 Re-geocoding road 2/5: Main Street
   🎯 Avoiding 3 roads: 2 with same name, 1 physically connected
   
   🔍 Trying position 35%...
   ✅ Base point at 35% is clear (no connected roads nearby)
      → Got name: "Main Street"
   
   🔍 Trying position 50%...
   ✅ Base point at 50% is clear (no connected roads nearby)
      → Got name: "Main Street"
   
   🔍 Trying position 65%...
   ✅ Base point at 65% is clear (no connected roads nearby)
      → Got name: "Main Street"
   
   ⚠️ Unchanged after trying 3 positions (35%, 50%, 65% within 25%-75% range): "Main Street"
   → Moving to next duplicate road...
```

### Example 3: Success on First Position

```
🔄 Re-geocoding road 3/5: Park Road
   🎯 Avoiding 1 roads: 1 with same name
   
   🔍 Trying position 35%...
   ⚠️ Collision with connected roads at 35%, searching 22 positions along road...
   ✅ CLEAR POSITION at 30% (-5% backward) - ON road, away from connections
      → Got name: "Oak Avenue"
   ✅ SUCCESS at 30%: "Park Road" → "Oak Avenue"
   
   (Positions 50% and 65% not tried - stopped early)
```

---

## 🎨 VISUAL EXAMPLES

### Scenario A: Trigger 35% Moves to 40%

```
Road: 0% ──────────────────────────────────────────────────── 100%
      |        ↑     ↑                                  |
      |        |     |                                  |
   Excluded   25%  Initial                          Excluded
   (0-25%)         Trigger                          (75-100%)
                    35%
                    ↓
                 Collision!
                    ↓
                 Avoidance
                 moves to
                    40%
                    ↓
                  Clear! ✅
```

### Scenario B: Trigger 50% Stays at 50%

```
Road: 0% ──────────────────────────────────────────────────── 100%
      |              ↑         ↑         ↑              |
      |              |         |         |              |
   Excluded        25%      Initial     75%         Excluded
                            Trigger
                             50%
                             ↓
                        No collision
                        Stays at 50% ✅
```

### Scenario C: Trigger 65% Moves to 70%

```
Road: 0% ──────────────────────────────────────────────────── 100%
      |                        ↑    ↑    ↑              |
      |                        |    |    |              |
   Excluded                  Initial|   75%         Excluded
                            Trigger |
                              65%   |
                               ↓    |
                           Collision|
                               ↓    |
                           Avoidance|
                           moves to |
                              70% ←─┘
                               ↓
                            Clear! ✅
```

---

## 🔑 KEY BEHAVIORS

### 1. Range Restriction: 25%-75%

**Why restrict to middle 50%?**
- **First 25%**: Road start area, names may be unreliable (intersections, merges)
- **Middle 50%** (25%-75%): Most reliable area for street names
- **Last 25%**: Road end area, names may be unreliable (intersections, splits)

### 2. Three Attempts Only

```
Position 1 (35%) → Same name? → Try Position 2
Position 2 (50%) → Same name? → Try Position 3
Position 3 (65%) → Same name? → STOP, move to next road
```

**No more attempts after 3 tries** - this prevents wasting API requests on roads that truly have the same name everywhere.

### 3. Avoidance Within Range

Each trigger point can move within the 25%-75% range:
- **35%** can move from **25%** to **60%** (limited by range)
- **50%** can move from **25%** to **75%** (full range available)
- **65%** can move from **40%** to **75%** (limited by range)

### 4. Early Stopping

If any position finds a different name → **STOP immediately**
- Saves API requests
- Faster processing
- More efficient

---

## 💡 PRACTICAL EXAMPLES

### Example 1: Road with Intersection at 35%

```
Initial triggers: 35%, 50%, 65% (restricted to 25%-75%)

Position 35%:
  - Collision at 35%
  - Avoidance moves to 40% (within 25%-75%)
  - API returns: "Avenue A" (same name)
  
Position 50%:
  - No collision at 50%
  - API returns: "Avenue A" (same name)
  
Position 65%:
  - Collision at 65%
  - Avoidance moves to 70% (within 25%-75%)
  - API returns: "Rue B" (different name!)
  - ✅ SUCCESS!

Final: Road renamed to "Rue B" at position 70%
```

### Example 2: Road with Same Name Everywhere

```
Initial triggers: 35%, 50%, 65% (restricted to 25%-75%)

Position 35%:
  - No collision at 35%
  - API returns: "Main Street" (same name)
  
Position 50%:
  - No collision at 50%
  - API returns: "Main Street" (same name)
  
Position 65%:
  - No collision at 65%
  - API returns: "Main Street" (same name)
  
Final: Road unchanged (all 3 positions return same name)
       → Move to next duplicate road
```

### Example 3: Avoidance Hits Range Limit

```
Initial triggers: 35%, 50%, 65% (restricted to 25%-75%)

Position 35%:
  - Collision at 35%
  - Try 30% → Still collision
  - Try 25% → Still collision (at range limit!)
  - Try 40% → Clear! ✅
  - API returns: "Avenue A" (same name)
  
Position 50%:
  - No collision at 50%
  - API returns: "Rue B" (different name!)
  - ✅ SUCCESS!

Final: Road renamed to "Rue B" at position 50%
```

---

## 📊 COMPARISON: Before vs After

### Before (0%-100% range)

```
Road: 0% ──────────────────────────────────────────────────── 100%
      ↑                                                        ↑
      |←──────────────────────────────────────────────────────→|
                    Full range available
                    (unreliable at ends)
```

### After (25%-75% range)

```
Road: 0% ──────────────────────────────────────────────────── 100%
      |        ↑                                  ↑        |
      |        |←─────────────────────────────────→|        |
   Excluded  25%        Reliable range          75%    Excluded
   (0-25%)                                            (75-100%)
```

**Benefits:**
- ✅ More reliable street names (middle section)
- ✅ Avoids problematic road ends
- ✅ Faster processing (smaller search space)
- ✅ Better success rate (focused on good area)

---

## ✅ SUMMARY

### Configuration

1. **Initial triggers**: 35%, 50%, 65%
2. **Avoidance range**: 25%-75% (middle 50% of road)
3. **Attempts**: Maximum 3 per road
4. **Collision threshold**: 30 meters
5. **Movement**: Along road only (no perpendicular)

### Behavior

1. Try position 35% (with avoidance within 25%-75%)
2. If same name → Try position 50% (with avoidance within 25%-75%)
3. If same name → Try position 65% (with avoidance within 25%-75%)
4. If still same name → **Move to next road** (no more attempts)

### Benefits

- ✅ Focused on reliable middle section (25%-75%)
- ✅ Avoids unreliable road ends
- ✅ Maximum 3 API requests per road
- ✅ Early stopping when different name found
- ✅ Efficient processing (no wasted attempts)

The system now intelligently searches within the most reliable section of each road while respecting the 25%-75% range restriction!
