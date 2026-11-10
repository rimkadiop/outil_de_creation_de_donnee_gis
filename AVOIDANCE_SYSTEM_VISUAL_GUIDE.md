# Avoidance System - Visual Guide for Re-upload Process

## 🎯 HOW THE AVOIDANCE SYSTEM WORKS WITH TRIGGERS 35%, 50%, 65%

This guide explains exactly how the collision avoidance system interacts with the 3 trigger points during the duplicate road re-upload process.

---

## 📍 THE THREE TRIGGER POINTS

```
Road: 0% ──────────────────────────────────────────────────── 100%
      |        ↑         ↑         ↑         ↑        |
      |        |         |         |         |        |
   Excluded  25%       35%       50%       65%      75%   Excluded
   (0-25%)     ↑         ↑         ↑         ↑      (75-100%)
               |         |         |         |
               └─────────┴─────────┴─────────┘
                  ALLOWED RANGE (25%-75%)
                  
                  Trigger 1: 35%
                  Trigger 2: 50%
                  Trigger 3: 65%
```

---

## 🔄 COMPLETE FLOW: TRIGGER BY TRIGGER

### **TRIGGER 1: Position 35%**

#### Step 1: Calculate Initial Point at 35%

```
Road with 4 nodes:
Node1 ─────── Node2 ─────────── Node3 ─────── Node4
  0%           30%              60%            100%
  
Target: 35% of total road length

Calculation:
- Total length: 300 meters
- 35% = 105 meters from start
- Point falls between Node2 and Node3
- Exact coordinates: lat=14.7563, lon=-17.4393
```

#### Step 2: Check for Collision

```javascript
// Is this point within 30m of connected roads?
const hasCollision = this.isPointNearConnectedRoads(
    14.7563,        // lat at 35%
    -17.4393,       // lon at 35%
    currentRoad.nodes,
    roadsToAvoid,   // [roads with same name + connected roads]
    30              // threshold: 30 meters
);
```

**Scenario A: NO COLLISION** ✅

```
Road: ──────────────────────────────────────────────────
                  ↑
                 35%
                  
No connected roads within 30m
✅ Use this position as-is
Fetch street name from Yandex API
```

**Scenario B: COLLISION DETECTED** ⚠️

```
Road: ──────────────────────────────────────────────────
                  ↑
                 35%
                  ↓
            Collision! (12m away)
                  ↓
         Connected Road: "Rue B"
         
⚠️ Point is 12m from connected road
Need to find clear position!
```

#### Step 3: Avoidance System Activates (if collision)

```javascript
// Try different offsets to find clear position
const alongOffsets = [
    0,      // Try 35% + 0% = 35% first
    -0.05, +0.05,  // Try 30%, 40%
    -0.10, +0.10,  // Try 25%, 45%
    -0.15, +0.15,  // Try 20%, 50%
    // ... more offsets
];

for (const offset of alongOffsets) {
    const testPercentage = 0.35 + offset;
    
    // CRITICAL: Must stay within 25%-75% range
    if (testPercentage < 0.25 || testPercentage > 0.75) {
        continue; // Skip this offset
    }
    
    // Calculate point at this new position
    const testPoint = getPointAtPercentage(testPercentage);
    
    // Check if clear
    const isClear = !isPointNearConnectedRoads(testPoint);
    
    if (isClear) {
        return testPoint; // ✅ Found clear position!
    }
}
```

#### Visual: Avoidance Search from 35%

```
Road: 0% ──────────────────────────────────────────────────── 100%
      |    ↑   ↑   ↑   ↑   ↑   ↑   ↑   ↑   ↑   ↑   ↑    |
      |    |   |   |   |   |   |   |   |   |   |   |    |
   Excluded 25% 28% 30% 32% 35% 38% 40% 42% 45% 48% 50% ...
            ↑                   ↑
            |                   |
         Range              Initial
         Limit              Trigger
                              35%

Avoidance tries these positions (within 25%-75%):
1. 35% + 0%  = 35%  ❌ Collision (12m)
2. 35% + 5%  = 40%  ✅ Clear! (42m away)

✅ Use 40% instead of 35%
```

#### Step 4: Fetch Street Name

```javascript
// Update road coordinates to the clear position
road.lat = 14.7565;  // Coordinates at 40%
road.lon = -17.4395;

// Fetch street name from Yandex API
await this.fetchStreetNameForRoad(road);

// Result: road.name = "Avenue A"
```

#### Step 5: Validate Name

```javascript
const oldName = "Avenue A";
const newName = road.name;  // "Avenue A"

if (newName !== oldName) {
    // ✅ Different name! Success!
    console.log(`✅ SUCCESS: "${oldName}" → "${newName}"`);
    break; // Stop trying other triggers
} else {
    // ❌ Same name, continue to next trigger
    console.log(`→ Got name: "${newName}" (same)`);
    // Continue to Trigger 2 (50%)
}
```

---

### **TRIGGER 2: Position 50%**

#### Step 1: Calculate Initial Point at 50%

```
Road with 4 nodes:
Node1 ─────── Node2 ─────────── Node3 ─────── Node4
  0%           30%              60%            100%
  
Target: 50% of total road length

Calculation:
- Total length: 300 meters
- 50% = 150 meters from start
- Point falls between Node2 and Node3
- Exact coordinates: lat=14.7565, lon=-17.4395
```

#### Step 2: Check for Collision

**Scenario A: NO COLLISION** ✅

```
Road: ──────────────────────────────────────────────────
                        ↑
                       50%
                        
No connected roads within 30m
✅ Use this position as-is
```

**Scenario B: COLLISION DETECTED** ⚠️

```
Road: ──────────────────────────────────────────────────
                        ↑
                       50%
                        ↓
                  Intersection!
                        ↓
         Connected Road: "Main Street"
         
⚠️ Point is 8m from connected road
Need to find clear position!
```

#### Step 3: Avoidance System Activates (if collision)

```javascript
// Try different offsets from 50%
const alongOffsets = [
    0,      // Try 50% + 0% = 50% first
    -0.05, +0.05,  // Try 45%, 55%
    -0.10, +0.10,  // Try 40%, 60%
    -0.15, +0.15,  // Try 35%, 65%
    -0.20, +0.20,  // Try 30%, 70%
    -0.25, +0.25,  // Try 25%, 75%
    // ... more offsets
];
```

#### Visual: Avoidance Search from 50%

```
Road: 0% ──────────────────────────────────────────────────── 100%
      |    ↑       ↑       ↑       ↑       ↑       ↑    |
      |    |       |       |       |       |       |    |
   Excluded 25%   35%     45%     50%     55%     65%   75%
            ↑                       ↑                    ↑
            |                       |                    |
         Range                  Initial               Range
         Limit                  Trigger               Limit
                                  50%

Avoidance tries these positions (within 25%-75%):
1. 50% + 0%  = 50%  ❌ Collision (8m)
2. 50% - 5%  = 45%  ❌ Still collision (15m)
3. 50% + 5%  = 55%  ❌ Still collision (18m)
4. 50% - 10% = 40%  ✅ Clear! (38m away)

✅ Use 40% instead of 50%
```

#### Step 4: Fetch Street Name

```javascript
road.lat = 14.7564;  // Coordinates at 40%
road.lon = -17.4394;

await this.fetchStreetNameForRoad(road);
// Result: road.name = "Avenue A"
```

#### Step 5: Validate Name

```javascript
if (newName !== oldName) {
    // ✅ Different name! Success!
    break;
} else {
    // ❌ Same name, continue to Trigger 3 (65%)
    console.log(`→ Got name: "${newName}" (same)`);
}
```

---

### **TRIGGER 3: Position 65%**

#### Step 1: Calculate Initial Point at 65%

```
Road with 4 nodes:
Node1 ─────── Node2 ─────────── Node3 ─────── Node4
  0%           30%              60%            100%
  
Target: 65% of total road length

Calculation:
- Total length: 300 meters
- 65% = 195 meters from start
- Point falls between Node3 and Node4
- Exact coordinates: lat=14.7567, lon=-17.4397
```

#### Step 2: Check for Collision

**Scenario A: NO COLLISION** ✅

```
Road: ──────────────────────────────────────────────────
                              ↑
                             65%
                              
No connected roads within 30m
✅ Use this position as-is
```

**Scenario B: COLLISION DETECTED** ⚠️

```
Road: ──────────────────────────────────────────────────
                              ↑
                             65%
                              ↓
                        Join street!
                              ↓
         Connected Road: "Oak Road"
         
⚠️ Point is 10m from connected road
Need to find clear position!
```

#### Step 3: Avoidance System Activates (if collision)

```javascript
// Try different offsets from 65%
const alongOffsets = [
    0,      // Try 65% + 0% = 65% first
    -0.05, +0.05,  // Try 60%, 70%
    -0.10, +0.10,  // Try 55%, 75%
    -0.15, +0.15,  // Try 50%, 80% (80% exceeds 75%, skip)
    // ... more offsets
];
```

#### Visual: Avoidance Search from 65%

```
Road: 0% ──────────────────────────────────────────────────── 100%
      |            ↑       ↑       ↑       ↑       ↑    |
      |            |       |       |       |       |    |
   Excluded       45%     55%     60%     65%     70%   75%
                                           ↑            ↑
                                           |            |
                                       Initial       Range
                                       Trigger       Limit
                                         65%

Avoidance tries these positions (within 25%-75%):
1. 65% + 0%  = 65%  ❌ Collision (10m)
2. 65% + 5%  = 70%  ✅ Clear! (45m away)

✅ Use 70% instead of 65%
```

#### Step 4: Fetch Street Name

```javascript
road.lat = 14.7569;  // Coordinates at 70%
road.lon = -17.4399;

await this.fetchStreetNameForRoad(road);
// Result: road.name = "Rue B" (DIFFERENT!)
```

#### Step 5: Validate Name

```javascript
const oldName = "Avenue A";
const newName = "Rue B";

if (newName !== oldName) {
    // ✅ Different name! SUCCESS!
    console.log(`✅ SUCCESS at 70%: "${oldName}" → "${newName}"`);
    
    // Update road
    road.name = "Rue B";
    road.color = '#00FF00';  // Bright green
    
    break; // Stop! Don't try more triggers
}
```

---

## 🎨 COMPLETE VISUAL EXAMPLE

### Example: Road "Avenue A" with Multiple Collisions

```
┌─────────────────────────────────────────────────────────────┐
│ Road: "Avenue A" (duplicate)                                 │
│ Length: 300 meters                                           │
│ Nodes: 4                                                     │
└─────────────────────────────────────────────────────────────┘

Road Layout:
0% ──────────────────────────────────────────────────── 100%
|    ↑       ↑       ↑       ↑       ↑       ↑       ↑    |
|    |       |       |       |       |       |       |    |
|   25%     35%     45%     50%     55%     65%     75%   |
|    ↑       ↑               ↑               ↑       ↑    |
|    |       |               |               |       |    |
| Range   Trigger1        Trigger2        Trigger3  Range |
| Limit                                               Limit|

Connected Roads:
- "Rue B" crosses at 35% (12m away)
- "Main Street" crosses at 50% (8m away)
- "Oak Road" joins at 65% (10m away)


┌─────────────────────────────────────────────────────────────┐
│ TRIGGER 1: Try 35%                                           │
└─────────────────────────────────────────────────────────────┘

Step 1: Calculate point at 35%
        → lat=14.7563, lon=-17.4393

Step 2: Check collision
        → ⚠️ YES! "Rue B" is 12m away

Step 3: Avoidance activates
        Try 35% + 0%  = 35%  → ❌ Collision (12m)
        Try 35% + 5%  = 40%  → ✅ Clear! (42m)
        
        ✅ Use 40% instead

Step 4: Fetch name at 40%
        → API returns: "Avenue A"

Step 5: Validate
        → "Avenue A" === "Avenue A" ❌ Same name
        → Continue to Trigger 2


┌─────────────────────────────────────────────────────────────┐
│ TRIGGER 2: Try 50%                                           │
└─────────────────────────────────────────────────────────────┘

Step 1: Calculate point at 50%
        → lat=14.7565, lon=-17.4395

Step 2: Check collision
        → ⚠️ YES! "Main Street" is 8m away

Step 3: Avoidance activates
        Try 50% + 0%  = 50%  → ❌ Collision (8m)
        Try 50% - 5%  = 45%  → ❌ Collision (15m)
        Try 50% + 5%  = 55%  → ❌ Collision (18m)
        Try 50% - 10% = 40%  → ✅ Clear! (38m)
        
        ✅ Use 40% instead

Step 4: Fetch name at 40%
        → API returns: "Avenue A"

Step 5: Validate
        → "Avenue A" === "Avenue A" ❌ Same name
        → Continue to Trigger 3


┌─────────────────────────────────────────────────────────────┐
│ TRIGGER 3: Try 65%                                           │
└─────────────────────────────────────────────────────────────┘

Step 1: Calculate point at 65%
        → lat=14.7567, lon=-17.4397

Step 2: Check collision
        → ⚠️ YES! "Oak Road" is 10m away

Step 3: Avoidance activates
        Try 65% + 0%  = 65%  → ❌ Collision (10m)
        Try 65% + 5%  = 70%  → ✅ Clear! (45m)
        
        ✅ Use 70% instead

Step 4: Fetch name at 70%
        → API returns: "Rue B" 🎉

Step 5: Validate
        → "Rue B" !== "Avenue A" ✅ DIFFERENT!
        → ✅ SUCCESS!


┌─────────────────────────────────────────────────────────────┐
│ RESULT                                                       │
└─────────────────────────────────────────────────────────────┘

Road updated:
- Name: "Avenue A" → "Rue B"
- Position: 38% → 70%
- Color: → Bright Green (#00FF00)
- Status: Changed ✅

Final position on road:
0% ──────────────────────────────────────────────────── 100%
|    ↑       ↑       ↑       ↑       ↑       ↑   ✅   ↑    |
|    |       |       |       |       |       |   70%  |    |
|   25%     35%     45%     50%     55%     65%  (Rue B) 75%|
```

---

## 🔑 KEY POINTS

### 1. Sequential Processing

The triggers are tried **one at a time**, not simultaneously:
```
Trigger 1 (35%) → Same name? → Try Trigger 2
Trigger 2 (50%) → Same name? → Try Trigger 3
Trigger 3 (65%) → Same name? → STOP (move to next road)
```

### 2. Avoidance for Each Trigger

Each trigger has its own avoidance search:
- **Trigger 35%**: Can move within 25%-60% (limited by range)
- **Trigger 50%**: Can move within 25%-75% (full range)
- **Trigger 65%**: Can move within 40%-75% (limited by range)

### 3. Range Restriction: 25%-75%

All positions must stay within this range:
```javascript
if (testPercentage < 0.25 || testPercentage > 0.75) {
    continue; // Skip this position
}
```

### 4. Collision Detection

Checks if point is within **30 meters** of:
- Roads with the **same name**
- Roads that are **physically connected** (share nodes or endpoints within 10m)

### 5. Early Stopping

As soon as a different name is found → **STOP**
- Don't try remaining triggers
- Save API requests
- Faster processing

---

## 📊 AVOIDANCE MOVEMENT EXAMPLES

### Example 1: Trigger 35% Moves Forward

```
Before Avoidance:
0% ──────────────────────────────────────────────────── 100%
     ↑       ↑
    25%     35% ← Collision!
             ↓
        Connected road

After Avoidance:
0% ──────────────────────────────────────────────────── 100%
     ↑       ↑   ↑
    25%     35% 40% ← Moved here (clear!)
                 ✅
```

### Example 2: Trigger 50% Moves Backward

```
Before Avoidance:
0% ──────────────────────────────────────────────────── 100%
             ↑       ↑
            45%     50% ← Collision!
                     ↓
                Intersection

After Avoidance:
0% ──────────────────────────────────────────────────── 100%
             ↑       ↑
            45% ←   50%
             ✅
         Moved here (clear!)
```

### Example 3: Trigger 65% Hits Range Limit

```
Before Avoidance:
0% ──────────────────────────────────────────────────── 100%
                             ↑       ↑
                            65%     75% ← Range limit
                             ↓
                        Collision!

After Avoidance:
0% ──────────────────────────────────────────────────── 100%
                         ↑   ↑       ↑
                        60% 65%     75%
                         ✅
                    Moved here (clear!)
                    
Cannot move beyond 75% (range limit)
```

---

## ✅ SUMMARY

### How Avoidance Works with Triggers

1. **Trigger 35%**:
   - Calculate point at 35%
   - If collision → Search within 25%-60% range
   - Find clear position
   - Fetch street name
   - If same → Continue to Trigger 50%

2. **Trigger 50%**:
   - Calculate point at 50%
   - If collision → Search within 25%-75% range (full range)
   - Find clear position
   - Fetch street name
   - If same → Continue to Trigger 65%

3. **Trigger 65%**:
   - Calculate point at 65%
   - If collision → Search within 40%-75% range
   - Find clear position
   - Fetch street name
   - If same → STOP (move to next road)

### Avoidance Strategy

- **Collision threshold**: 30 meters
- **Search increments**: ±5%, ±10%, ±15%, ±20%, ±25%
- **Range restriction**: 25%-75% (middle 50% of road)
- **Movement**: Along road only (no perpendicular)
- **Early stopping**: As soon as clear position found

The avoidance system intelligently moves each trigger point away from intersections while staying within the reliable 25%-75% range!
