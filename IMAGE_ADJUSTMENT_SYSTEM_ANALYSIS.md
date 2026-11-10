# Image Adjustment System - Technical Analysis

## Overview
The cadastral mapping application features a sophisticated image adjustment system that allows users to manipulate overlay images through interactive handles. This document provides a detailed technical analysis of how the system works.

## System Architecture

### Core Components

#### 1. **Transform Handles**
The system creates interactive markers on the map that users can drag to manipulate the image:

- **Corner Handles** (4): Blue/green circles at each corner
- **Side Handles** (4): Smaller circles at midpoints of each edge  
- **Move Handle** (1): Central handle for translating the entire image
- **Rotation Handle** (1): Handle above the image for rotation
- **Rotation Line**: Visual guide connecting center to rotation handle

#### 2. **Coordinate Systems**
The system works with multiple coordinate systems:

- **Geographic Coordinates** (lat/lng): WGS84 coordinates for map positioning
- **Pixel Coordinates**: Screen-space coordinates for handle positioning
- **Bounds**: Leaflet LatLngBounds defining the image rectangle

### Adjustment Modes

## 1. Corner Dragging (Resize/Skew)

### Non-Rotated Images
```javascript
transformOverlayCorner(cornerIndex, newPos) {
    // Uses opposite corner as anchor point
    const opposite = this.dragOppositeLatLng;
    
    // Calculate new bounds
    let north = Math.max(newPos.lat, opposite.lat);
    let south = Math.min(newPos.lat, opposite.lat);
    let east = Math.max(newPos.lng, opposite.lng);
    let west = Math.min(newPos.lng, opposite.lng);
    
    // Apply bounds with validation
    const newBounds = L.latLngBounds([south, west], [north, east]);
    this.imageOverlay.setBounds(newBounds);
}
```

**How it works:**
1. When user drags a corner, the opposite corner stays fixed
2. New bounds are calculated from dragged corner to opposite corner
3. Min/max operations ensure bounds don't invert
4. Minimum span prevents collapse to zero area (1e-7 degrees)

### Rotated Images
```javascript
transformRotatedCornerStable(cornerIndex, newPos) {
    // Uses pixel-space geometry for stable scaling
    const centerPt = this.map.latLngToLayerPoint(centerLL);
    
    // Map corners to pixel space
    const pxCorners = [nw, ne, se, sw].map(ll => 
        this.map.latLngToLayerPoint(ll)
    );
    
    // Calculate scale factor from center
    // Apply rotation-aware transformation
    // Convert back to geographic coordinates
}
```

**How it works:**
1. Converts geographic coordinates to pixel space
2. Calculates transformation relative to image center
3. Applies scaling while preserving rotation
4. Converts back to geographic coordinates

## 2. Side Dragging (Edge Adjustment)

### Non-Rotated Images
```javascript
transformOverlaySide(sideIndex, newPos) {
    // Adjust only one edge of the bounds
    switch (sideIndex) {
        case 0: north = newPos.lat; break;  // Top
        case 1: east = newPos.lng; break;   // Right
        case 2: south = newPos.lat; break;  // Bottom
        case 3: west = newPos.lng; break;   // Left
    }
    
    // Prevent edge crossing
    if (north - south < MIN_LAT_SPAN) { /* adjust */ }
    if (east - west < MIN_LNG_SPAN) { /* adjust */ }
}
```

**How it works:**
1. Only the dragged edge moves
2. Opposite edge remains fixed
3. Adjace