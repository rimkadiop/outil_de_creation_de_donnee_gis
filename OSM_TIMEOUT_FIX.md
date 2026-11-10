# 🔧 OSM Road Import Timeout Fix

## Problem
Getting 504 Gateway Timeout errors when importing roads from OpenStreetMap:
```
Error: Overpass API error: 504
```

## Root Cause
The Overpass API was timing out due to:
1. **Large query area** - Viewing a wide geographic region
2. **Server overload** - Single API endpoint being stressed
3. **Short timeout** - Original 25-second timeout was too short
4. **No retry logic** - Failed immediately on first error

## Solution Implemented

### 1. **Increased Timeout**
```javascript
[out:json][timeout:90];  // Increased from 25 to 90 seconds
```

### 2. **Multiple API Servers with Fallback**
Now tries 3 different Overpass API instances in sequence:
```javascript
const overpassUrls = [
    'https://overpass-api.de/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter',
    'https://overpass.openstreetmap.fr/api/interpreter'
];
```

### 3. **Area Size Warning**
Warns users before querying large areas:
```javascript
if (areaSize > 0.5) {
    // Show warning dialog with recommendations
}
```

### 4. **Automatic Retry with Delay**
- Tries each server in sequence
- 2-second delay between attempts
- Continues to next server if one fails
- Only fails after all 3 servers timeout

### 5. **Better Error Messages**
Provides specific guidance based on error type:
- **504/Timeout**: "Try zooming in to a smaller area"
- **429/Rate Limit**: "Wait a few minutes before trying again"
- **Network Error**: "Check your internet connection"

### 6. **User Feedback**
- Real-time status updates: "Fetching roads from OSM (attempt 1/3)..."
- Helpful alert dialogs with actionable solutions
- Console warnings for debugging

## How to Use

### ✅ Best Practices
1. **Zoom in** to a smaller area before importing
2. **Wait** if you get rate limited (429 error)
3. **Try again** during off-peak hours if servers are busy
4. **Import in sections** for large areas

### ⚠️ What to Avoid
1. Don't query entire cities at once
2. Don't spam the import button
3. Don't ignore the large area warning

## Technical Details

### Timeout Handling
```javascript
const controller = new AbortController();
const timeoutId = setTimeout(() => controller.abort(), 90000);

const response = await fetch(url, {
    method: 'POST',
    body: 'data=' + encodeURIComponent(query),
    signal: controller.signal
});

clearTimeout(timeoutId);
```

### Retry Logic
```javascript
for (let attempt = 0; attempt < overpassUrls.length; attempt++) {
    try {
        // Try fetching from server
        if (response.ok) {
            data = await response.json();
            break; // Success!
        } else if (response.status === 504 || response.status === 429) {
            // Try next server
            if (attempt < overpassUrls.length - 1) {
                await new Promise(resolve => setTimeout(resolve, 2000));
            }
            continue;
        }
    } catch (error) {
        // Log and retry with next server
    }
}
```

### Area Size Calculation
```javascript
const latDiff = north - south;
const lonDiff = east - west;
const areaSize = latDiff * lonDiff;

// Warn if area > 0.5 degrees² (roughly 50km x 50km at equator)
if (areaSize > 0.5) {
    // Show confirmation dialog
}
```

## Performance Impact

### Before Fix
- ❌ Single server, fails immediately on timeout
- ❌ No user guidance
- ❌ No retry mechanism
- ❌ 25-second timeout (too short)

### After Fix
- ✅ 3 server fallbacks for reliability
- ✅ Clear user guidance and warnings
- ✅ Automatic retry with 2s delay
- ✅ 90-second timeout per server
- ✅ Better error messages

## Success Metrics

### Expected Results
- **Small areas** (zoomed in): ~5-10 seconds, high success rate
- **Medium areas**: ~15-30 seconds, good success rate
- **Large areas**: 30-90 seconds, may timeout (shows warning)

### Fallback Behavior
If all 3 servers fail:
1. Shows detailed error message
2. Provides 4 specific solutions
3. Suggests zooming in
4. Logs details to console for debugging

## Testing

### Test Scenarios
1. ✅ Small area (city block) - Should load quickly
2. ✅ Medium area (neighborhood) - Should load within 30s
3. ✅ Large area (entire city) - Should show warning
4. ✅ Network disconnected - Should show network error
5. ✅ API overloaded - Should try alternate servers

## Future Improvements

Potential enhancements:
- Cache results by bounding box
- Show progress bar during long queries
- Allow canceling in-progress requests
- Implement query chunking for very large areas
- Add option to select specific road types only

## Status: ✅ FIXED

The timeout issue is now resolved with:
- 3.6x longer timeout (90s vs 25s)
- 3 server fallbacks
- Smart retry logic
- User-friendly error messages
- Area size warnings
