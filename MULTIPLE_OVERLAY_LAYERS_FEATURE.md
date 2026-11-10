# Multiple Overlay Layers Feature

## Overview
The cadastral mapping application now supports uploading and managing multiple image/GeoTIFF overlay layers simultaneously.

## Key Features

### 1. **Multiple File Upload**
- Select multiple files at once using the file picker
- Supports mixed uploads (images + GeoTIFFs)
- Each file becomes a separate manageable layer
- Progress tracking for batch uploads

### 2. **Layer Management Panel**
Located in the data panel, shows:
- Total layer count
- List of all overlay layers
- Layer type indicator (🗺️ GeoTIFF / 🖼️ Image)
- Layer name (filename)
- Visibility toggle button
- Delete button
- Active layer highlighting

### 3. **Layer Operations**

**Select Layer:**
- Click on any layer to make it active
- Active layer is highlighted in blue
- All editing operations apply to active layer

**Toggle Visibility:**
- Click the eye icon (👁️) to show/hide layer
- Hidden layers remain in memory
- Useful for comparing different maps

**Delete Layer:**
- Click trash icon (🗑️) to remove layer
- Confirmation not required for single delete
- Layer is removed from map and memory

**Clear All:**
- Button to delete all layers at once
- Requires confirmation
- Clears entire overlay stack


## Technical Implementation

### Data Structure
```javascript
overlayLayers = [
  {
    id: 1,                    // Unique layer ID
    name: "map1.tif",         // Display name
    overlay: L.imageOverlay,  // Leaflet overlay object
    bounds: L.latLngBounds,   // Geographic bounds
    isGeoTiff: true,          // File type flag
    geoData: {...},           // GeoTIFF metadata
    visible: true,            // Visibility state
    locked: false,            // Lock state
    opacity: 0.6,             // Current opacity
    rotation: 0,              // Rotation angle
    ocrFilename: "map1.png"   // OCR-ready filename
  }
]
```

### Key Functions

**handleMultipleFileUpload(event)**
- Processes file input change event
- Validates file sizes and types
- Separates OSM files from images
- Calls uploadMultipleFiles()

**uploadMultipleFiles(files)**
- Async batch upload handler
- Validates TIFF signatures
- Uploads files sequentially
- Tracks success/error counts
- Updates UI after completion

**addOverlayLayer(config)**
- Creates new layer from upload response
- Calculates appropriate bounds
- Creates Leaflet overlay
- Adds to layer array
- Updates UI and sets as active

**selectLayer(layerId)**
- Makes specified layer active
- Updates legacy references
- Updates OCR target
- Refreshes UI

**toggleLayerVisibility(layerId)**
- Shows/hides layer on map
- Maintains layer in memory
- Updates visibility button

**deleteLayer(layerId)**
- Removes layer from map
- Removes from array
- Selects new active layer if needed


## Usage Guide

### Uploading Multiple Files

1. Click "📁 Upload Map" button
2. In file picker, select multiple files:
   - Hold Ctrl (Windows) or Cmd (Mac) to select multiple
   - Or drag-select multiple files
3. Click "Open"
4. Files upload sequentially with progress updates
5. Layer panel appears showing all layers

### Managing Layers

**To switch between layers:**
- Click on layer name in the panel
- Active layer shows blue background
- Adjustment tools apply to active layer

**To compare layers:**
- Toggle visibility of different layers
- Use opacity slider to blend layers
- Useful for alignment verification

**To edit a specific layer:**
1. Select the layer (click on it)
2. Click "🔧 Adjust" button
3. Use transform handles
4. Click "🔒 Lock" when done

**To remove layers:**
- Single: Click 🗑️ on specific layer
- All: Click "Clear All" button (requires confirmation)

### Best Practices

1. **Naming:** Use descriptive filenames before upload
2. **Order:** Upload base map first, then overlays
3. **Visibility:** Hide layers you're not actively editing
4. **Performance:** Limit to 5-10 layers for best performance
5. **GeoTIFF:** Auto-positioned layers load faster

### Keyboard Shortcuts

- **A** - Enter adjustment mode for active layer
- **L** - Lock active layer
- **U** - Unlock active layer
- **M** - Toggle base map layer
- **Esc** - Exit adjustment mode


## Backward Compatibility

The implementation maintains full backward compatibility:

- **Legacy properties preserved:**
  - `this.imageOverlay` - Points to active layer's overlay
  - `this.overlayBounds` - Points to active layer's bounds
  - `this.isGeoTiff` - Reflects active layer's type
  - `this.geoTiffData` - Points to active layer's geoData

- **Legacy functions redirected:**
  - `addImageOverlay()` → `addOverlayLayer()`
  - `addGeoTiffOverlay()` → `addOverlayLayer()`
  - `handleFileUpload()` → `handleMultipleFileUpload()`

- **Existing features work unchanged:**
  - OCR processing
  - Pin placement
  - Transform handles
  - Opacity control
  - Lock/unlock
  - Export functions

## Performance Considerations

**Memory Usage:**
- Each layer stores: overlay object + bounds + metadata
- Typical layer: ~2-5MB in memory
- Hidden layers remain in memory
- Delete unused layers to free memory

**Rendering:**
- Leaflet handles multiple overlays efficiently
- Visible layers render in order (bottom to top)
- Transform handles only on active layer
- No performance impact from hidden layers

**Upload Speed:**
- Sequential upload prevents server overload
- Each file validated before upload
- Failed uploads don't block others
- Progress feedback for each file

## Limitations

1. **File size:** 100MB per file (server limit)
2. **Recommended layers:** 5-10 for optimal performance
3. **Transform handles:** Only active layer at a time
4. **OCR:** Runs on active layer only
5. **Rotation:** Per-layer, not synchronized

