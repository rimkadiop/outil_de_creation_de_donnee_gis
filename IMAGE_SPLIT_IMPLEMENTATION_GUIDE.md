# 🛠️ Image Split Feature - Complete Implementation Guide

**Document Type**: Technical Implementation Guide  
**Target Audience**: Developers  
**Last Updated**: November 19, 2025

---

## 📋 TABLE OF CONTENTS

1. [Quick Start](#quick-start)
2. [Step-by-Step Implementation](#step-by-step-implementation)
3. [Code Examples](#code-examples)
4. [Testing Guide](#testing-guide)
5. [Deployment Checklist](#deployment-checklist)
6. [Troubleshooting](#troubleshooting)

---

## 🚀 QUICK START

### Prerequisites

```bash
# Required dependencies
npm install sharp@^0.33.5
npm install express@^4.18.2

# Optional (for testing)
npm install --save-dev jest supertest
```

### Minimal Working Example

**Server (server.js)**:
```javascript
const express = require('express');
const sharp = require('sharp');
const path = require('path');

const app = express();
app.use(express.json());

app.post('/split-image', async (req, res) => {
  try {
    const { filename, splitRatio, direction } = req.body;
    
    // Validate
    if (!filename || !splitRatio || !direction) {
      return res.status(400).json({ error: 'Missing parameters' });
    }
    
    // Load image
    const inputPath = path.join(__dirname, 'uploads', filename);
    const metadata = await sharp(inputPath).metadata();
    
    // Calculate regions
    let part1, part2;
    if (direction === 'horizontal') {
      const splitY = Math.floor(metadata.height * splitRatio);
      part1 = { left: 0, top: 0, width: metadata.width, height: splitY };
      part2 = { left: 0, top: splitY, width: metadata.width, height: metadata.height - splitY };
    } else {
      const splitX = Math.floor(metadata.width * splitRatio);
      part1 = { left: 0, top: 0, width: splitX, height: metadata.height };
      part2 = { left: splitX, top: 0, width: metadata.width - splitX, height: metadata.height };
    }
    
    // Generate filenames
    const timestamp = Date.now();
    const ext = path.extname(filename);
    const base = path.basename(filename, ext);
    const part1Name = `${base}_part1_${timestamp}${ext}`;
    const part2Name = `${base}_part2_${timestamp}${ext}`;
    
    // Extract and save
    await sharp(inputPath).extract(part1).toFile(path.join(__dirname, 'uploads', part1Name));
    await sharp(inputPath).extract(part2).toFile(path.join(__dirname, 'uploads', part2Name));
    
    res.json({
      success: true,
      parts: [
        { filename: part1Name, region: part1 },
        { filename: part2Name, region: part2 }
      ]
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(3000, () => console.log('Server running on port 3000'));
```

**Client (script.js)**:
```javascript
async function splitImage(filename, ratio, direction) {
  const response = await fetch('/split-image', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filename, splitRatio: ratio, direction })
  });
  
  return await response.json();
}

// Usage
const result = await splitImage('map.png', 0.5, 'horizontal');
console.log('Split complete:', result);
```

---

## 📖 STEP-BY-STEP IMPLEMENTATION

### Phase 1: Server-Side Setup

#### Step 1: Install Dependencies

```bash
npm install sharp express multer
```

#### Step 2: Create Upload Directory

```javascript
const fs = require('fs');
const path = require('path');

const uploadDir = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}
```

#### Step 3: Configure Multer (File Upload)

```javascript
const multer = require('multer');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'public/uploads/');
  },
  filename: (req, file, cb) => {
    const timestamp = Date.now();
    const ext = path.extname(file.originalname);
    const name = path.basename(file.originalname, ext);
    cb(null, `${name}_${timestamp}${ext}`);
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/png', 'image/jpeg', 'image/tiff'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type'));
    }
  }
});
```

#### Step 4: Implement Split Endpoint

```javascript
app.post('/split-image', express.json(), async (req, res) => {
  const startTime = Date.now();
  const tempFiles = [];
  
  try {
    // 1. VALIDATE INPUT
    const { filename, splitRatio, direction } = req.body;
    
    if (!filename) {
      return res.status(400).json({ 
        success: false, 
        error: 'Filename is required' 
      });
    }
    
    if (splitRatio === undefined || splitRatio < 0.1 || splitRatio > 0.9) {
      return res.status(400).json({ 
        success: false, 
        error: 'Split ratio must be between 0.1 and 0.9' 
      });
    }
    
    if (!['horizontal', 'vertical'].includes(direction)) {
      return res.status(400).json({ 
        success: false, 
        error: 'Direction must be horizontal or vertical' 
      });
    }
    
    // 2. SANITIZE FILENAME
    const sanitizedFilename = path.basename(filename);
    if (sanitizedFilename !== filename) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid filename' 
      });
    }
    
    // 3. VERIFY FILE EXISTS
    const inputPath = path.join(__dirname, 'public', 'uploads', sanitizedFilename);
    
    try {
      await fs.promises.access(inputPath, fs.constants.R_OK);
    } catch (err) {
      return res.status(404).json({ 
        success: false, 
        error: 'File not found' 
      });
    }
    
    // 4. CHECK FILE SIZE
    const stats = await fs.promises.stat(inputPath);
    const MAX_SIZE = 100 * 1024 * 1024; // 100MB
    if (stats.size > MAX_SIZE) {
      return res.status(413).json({ 
        success: false, 
        error: 'File too large' 
      });
    }
    
    // 5. LOAD IMAGE METADATA
    const metadata = await sharp(inputPath).metadata();
    const { width, height, format } = metadata;
    
    console.log(`Processing ${width}x${height} ${format} image`);
    
    // 6. CALCULATE REGIONS
    let part1Region, part2Region;
    
    if (direction === 'vertical') {
      const splitX = Math.floor(width * splitRatio);
      part1Region = { left: 0, top: 0, width: splitX, height };
      part2Region = { left: splitX, top: 0, width: width - splitX, height };
    } else {
      const splitY = Math.floor(height * splitRatio);
      part1Region = { left: 0, top: 0, width, height: splitY };
      part2Region = { left: 0, top: splitY, width, height: height - splitY };
    }
    
    // 7. GENERATE FILENAMES
    const timestamp = Date.now();
    const ext = path.extname(sanitizedFilename);
    const nameBody = path.basename(sanitizedFilename, ext);
    
    const part1Filename = `${nameBody}_part1_${timestamp}${ext}`;
    const part2Filename = `${nameBody}_part2_${timestamp}${ext}`;
    
    const part1Path = path.join(__dirname, 'public', 'uploads', part1Filename);
    const part2Path = path.join(__dirname, 'public', 'uploads', part2Filename);
    
    tempFiles.push(part1Path, part2Path);
    
    console.log(`Splitting ${direction}ly at ${(splitRatio * 100).toFixed(1)}%`);
    console.log(`Part 1: ${part1Region.width}x${part1Region.height}`);
    console.log(`Part 2: ${part2Region.width}x${part2Region.height}`);
    
    // 8. EXTRACT IMAGES (PARALLEL)
    await Promise.all([
      sharp(inputPath).extract(part1Region).toFile(part1Path),
      sharp(inputPath).extract(part2Region).toFile(part2Path)
    ]);
    
    // 9. VERIFY OUTPUT FILES
    await Promise.all([
      fs.promises.access(part1Path, fs.constants.R_OK),
      fs.promises.access(part2Path, fs.constants.R_OK)
    ]);
    
    const processingTime = ((Date.now() - startTime) / 1000).toFixed(2);
    
    // 10. RETURN SUCCESS
    res.json({
      success: true,
      parts: [
        {
          filename: part1Filename,
          path: `/uploads/${part1Filename}`,
          region: part1Region,
          size: `${part1Region.width}x${part1Region.height}`
        },
        {
          filename: part2Filename,
          path: `/uploads/${part2Filename}`,
          region: part2Region,
          size: `${part2Region.width}x${part2Region.height}`
        }
      ],
      processingTime: `${processingTime}s`,
      originalSize: `${width}x${height}`
    });
    
  } catch (error) {
    console.error('Split error:', error);
    
    // Cleanup temp files on error
    for (const file of tempFiles) {
      try {
        await fs.promises.unlink(file);
      } catch (cleanupError) {
        console.error('Cleanup error:', cleanupError);
      }
    }
    
    res.status(500).json({ 
      success: false, 
      error: 'Failed to split image' 
    });
  }
});
```


### Phase 2: Client-Side Implementation

#### Step 1: Create UI Components

**HTML**:
```html
<!-- Split Mode Button -->
<button id="toggleSplitMode" class="btn btn-secondary">
  ✂️ Split Mode
</button>

<!-- Split Toolbar (hidden by default) -->
<div id="splitToolbar" style="display: none;">
  <div class="toolbar-header">
    <h4>✂️ Split Image</h4>
    <button id="closeSplitMode" class="close-btn">×</button>
  </div>
  
  <div class="toolbar-content">
    <div class="split-info">
      <p id="splitDirection">Direction: <strong>-</strong></p>
      <p id="splitPosition">Position: <strong>-</strong></p>
    </div>
    
    <div class="split-actions">
      <button id="confirmSplit" class="btn btn-success" disabled>
        ✓ Confirm Split
      </button>
      <button id="cancelSplit" class="btn btn-secondary">
        ✗ Cancel
      </button>
    </div>
  </div>
</div>
```

**CSS**:
```css
/* Split Mode Styles */
.split-mode-active {
  cursor: crosshair !important;
}

.split-line {
  stroke: #ff0000;
  stroke-width: 3;
  stroke-dasharray: 10, 10;
  opacity: 0.8;
  pointer-events: none;
}

#splitToolbar {
  position: fixed;
  top: 100px;
  right: 20px;
  background: white;
  padding: 15px;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.3);
  z-index: 10000;
  min-width: 250px;
}

.split-info {
  margin-bottom: 15px;
  font-size: 13px;
}

.split-info p {
  margin: 5px 0;
}

.split-actions {
  display: flex;
  gap: 8px;
}

.split-actions button {
  flex: 1;
}
```

#### Step 2: Implement Split Mode Logic

```javascript
class ImageSplitManager {
  constructor(map, overlayLayer) {
    this.map = map;
    this.overlayLayer = overlayLayer;
    this.splitMode = false;
    this.splitLine = null;
    this.splitStartPoint = null;
    this.splitDirection = null;
    this.splitRatio = null;
    
    this.initEventListeners();
  }
  
  initEventListeners() {
    // Toggle split mode
    document.getElementById('toggleSplitMode').addEventListener('click', () => {
      this.toggleSplitMode();
    });
    
    // Confirm split
    document.getElementById('confirmSplit').addEventListener('click', () => {
      this.confirmSplit();
    });
    
    // Cancel split
    document.getElementById('cancelSplit').addEventListener('click', () => {
      this.cancelSplit();
    });
    
    // Close toolbar
    document.getElementById('closeSplitMode').addEventListener('click', () => {
      this.exitSplitMode();
    });
  }
  
  toggleSplitMode() {
    if (!this.overlayLayer) {
      alert('Please upload an image first');
      return;
    }
    
    this.splitMode = !this.splitMode;
    
    if (this.splitMode) {
      this.enterSplitMode();
    } else {
      this.exitSplitMode();
    }
  }
  
  enterSplitMode() {
    // Update UI
    document.getElementById('toggleSplitMode').classList.add('active');
    document.getElementById('splitToolbar').style.display = 'block';
    this.map.getContainer().classList.add('split-mode-active');
    
    // Add map listeners
    this.map.on('mousedown', this.onMouseDown, this);
    this.map.on('mousemove', this.onMouseMove, this);
    this.map.on('mouseup', this.onMouseUp, this);
    
    this.updateStatus('✂️ Split Mode: Click and drag to draw split line');
  }
  
  exitSplitMode() {
    this.splitMode = false;
    
    // Update UI
    document.getElementById('toggleSplitMode').classList.remove('active');
    document.getElementById('splitToolbar').style.display = 'none';
    this.map.getContainer().classList.remove('split-mode-active');
    
    // Remove map listeners
    this.map.off('mousedown', this.onMouseDown, this);
    this.map.off('mousemove', this.onMouseMove, this);
    this.map.off('mouseup', this.onMouseUp, this);
    
    // Cleanup
    this.clearSplitLine();
    this.splitStartPoint = null;
    this.splitDirection = null;
    this.splitRatio = null;
    
    this.updateStatus('Split mode deactivated');
  }
  
  onMouseDown(e) {
    if (!this.splitMode) return;
    
    this.splitStartPoint = e.latlng;
    
    // Create split line
    this.splitLine = L.polyline([e.latlng, e.latlng], {
      color: '#ff0000',
      weight: 3,
      dashArray: '10, 10',
      opacity: 0.8,
      interactive: false,
      className: 'split-line'
    }).addTo(this.map);
  }
  
  onMouseMove(e) {
    if (!this.splitMode || !this.splitStartPoint || !this.splitLine) return;
    
    const start = this.splitStartPoint;
    const current = e.latlng;
    const bounds = this.overlayLayer.getBounds();
    
    // Calculate drag distances
    const dx = Math.abs(current.lng - start.lng);
    const dy = Math.abs(current.lat - start.lat);
    
    // Determine direction
    if (dx > dy) {
      // Vertical split
      this.splitDirection = 'vertical';
      const avgLng = (start.lng + current.lng) / 2;
      
      // Snap to vertical line
      this.splitLine.setLatLngs([
        [bounds.getNorth(), avgLng],
        [bounds.getSouth(), avgLng]
      ]);
      
      // Calculate ratio
      const totalWidth = bounds.getEast() - bounds.getWest();
      const offset = avgLng - bounds.getWest();
      this.splitRatio = Math.max(0.1, Math.min(0.9, offset / totalWidth));
      
    } else {
      // Horizontal split
      this.splitDirection = 'horizontal';
      const avgLat = (start.lat + current.lat) / 2;
      
      // Snap to horizontal line
      this.splitLine.setLatLngs([
        [avgLat, bounds.getWest()],
        [avgLat, bounds.getEast()]
      ]);
      
      // Calculate ratio
      const totalHeight = bounds.getNorth() - bounds.getSouth();
      const offset = avgLat - bounds.getSouth();
      this.splitRatio = Math.max(0.1, Math.min(0.9, offset / totalHeight));
    }
    
    // Update UI
    this.updateSplitInfo();
  }
  
  onMouseUp(e) {
    if (!this.splitMode || !this.splitLine) return;
    
    // Enable confirm button
    document.getElementById('confirmSplit').disabled = false;
  }
  
  updateSplitInfo() {
    const directionText = this.splitDirection === 'horizontal' ? 'Horizontal' : 'Vertical';
    const positionText = `${(this.splitRatio * 100).toFixed(1)}%`;
    
    document.getElementById('splitDirection').innerHTML = 
      `Direction: <strong>${directionText}</strong>`;
    document.getElementById('splitPosition').innerHTML = 
      `Position: <strong>${positionText}</strong>`;
  }
  
  clearSplitLine() {
    if (this.splitLine) {
      this.map.removeLayer(this.splitLine);
      this.splitLine = null;
    }
  }
  
  async confirmSplit() {
    if (!this.splitDirection || !this.splitRatio) {
      alert('Please draw a split line first');
      return;
    }
    
    const percent = (this.splitRatio * 100).toFixed(1);
    const message = `Split image ${this.splitDirection}ly at ${percent}%?\n\n` +
                    `This will create 2 new files.\n` +
                    `Original layer will be removed.\n\n` +
                    `Continue?`;
    
    if (!confirm(message)) {
      return;
    }
    
    try {
      this.updateStatus('Processing split... Please wait.');
      
      const result = await this.executeSplit();
      
      if (result.success) {
        this.handleSplitSuccess(result);
      } else {
        this.handleSplitError(result.error);
      }
      
    } catch (error) {
      this.handleSplitError(error.message);
    }
  }
  
  async executeSplit() {
    const response = await fetch('/split-image', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        filename: this.overlayLayer.filename,
        splitRatio: this.splitRatio,
        direction: this.splitDirection
      })
    });
    
    return await response.json();
  }
  
  handleSplitSuccess(result) {
    console.log('Split successful:', result);
    
    // Remove original overlay
    this.map.removeLayer(this.overlayLayer);
    
    // Calculate bounds for each part
    const originalBounds = this.overlayLayer.getBounds();
    const part1Bounds = this.calculatePartBounds(originalBounds, result.parts[0]);
    const part2Bounds = this.calculatePartBounds(originalBounds, result.parts[1]);
    
    // Add new overlays
    this.addOverlay(result.parts[0], part1Bounds);
    this.addOverlay(result.parts[1], part2Bounds);
    
    // Exit split mode
    this.exitSplitMode();
    
    this.updateStatus(`✅ Split complete in ${result.processingTime}`);
  }
  
  calculatePartBounds(originalBounds, part) {
    const north = originalBounds.getNorth();
    const south = originalBounds.getSouth();
    const east = originalBounds.getEast();
    const west = originalBounds.getWest();
    
    if (this.splitDirection === 'horizontal') {
      const totalHeight = north - south;
      const splitLat = south + (totalHeight * this.splitRatio);
      
      if (part.region.top === 0) {
        // Top part
        return L.latLngBounds([south, west], [splitLat, east]);
      } else {
        // Bottom part
        return L.latLngBounds([splitLat, west], [north, east]);
      }
    } else {
      const totalWidth = east - west;
      const splitLng = west + (totalWidth * this.splitRatio);
      
      if (part.region.left === 0) {
        // Left part
        return L.latLngBounds([south, west], [north, splitLng]);
      } else {
        // Right part
        return L.latLngBounds([south, splitLng], [north, east]);
      }
    }
  }
  
  addOverlay(part, bounds) {
    const overlay = L.imageOverlay(part.path, bounds).addTo(this.map);
    overlay.filename = part.filename;
    // Store reference for layer management
  }
  
  handleSplitError(error) {
    console.error('Split error:', error);
    alert(`Failed to split image: ${error}`);
    this.updateStatus('Split failed');
  }
  
  cancelSplit() {
    this.clearSplitLine();
    this.splitStartPoint = null;
    this.splitDirection = null;
    this.splitRatio = null;
    document.getElementById('confirmSplit').disabled = true;
    this.updateStatus('Split cancelled');
  }
  
  updateStatus(message) {
    const statusElement = document.getElementById('statusText');
    if (statusElement) {
      statusElement.textContent = message;
    }
  }
}

// Initialize
const splitManager = new ImageSplitManager(map, currentOverlay);
```


---

## 🧪 TESTING GUIDE

### Unit Tests

```javascript
const request = require('supertest');
const sharp = require('sharp');
const fs = require('fs').promises;
const path = require('path');
const app = require('./server');

describe('Image Split Endpoint', () => {
  let testImagePath;
  
  beforeAll(async () => {
    // Create test image
    testImagePath = path.join(__dirname, 'uploads', 'test.png');
    await sharp({
      create: {
        width: 1000,
        height: 1000,
        channels: 4,
        background: { r: 255, g: 0, b: 0, alpha: 1 }
      }
    })
    .png()
    .toFile(testImagePath);
  });
  
  afterAll(async () => {
    // Cleanup test files
    try {
      await fs.unlink(testImagePath);
    } catch (err) {
      // Ignore
    }
  });
  
  describe('Input Validation', () => {
    test('should reject missing filename', async () => {
      const response = await request(app)
        .post('/split-image')
        .send({ splitRatio: 0.5, direction: 'horizontal' });
      
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Filename');
    });
    
    test('should reject invalid split ratio', async () => {
      const response = await request(app)
        .post('/split-image')
        .send({ 
          filename: 'test.png', 
          splitRatio: 1.5, 
          direction: 'horizontal' 
        });
      
      expect(response.status).toBe(400);
      expect(response.body.error).toContain('ratio');
    });
    
    test('should reject invalid direction', async () => {
      const response = await request(app)
        .post('/split-image')
        .send({ 
          filename: 'test.png', 
          splitRatio: 0.5, 
          direction: 'diagonal' 
        });
      
      expect(response.status).toBe(400);
      expect(response.body.error).toContain('direction');
    });
    
    test('should reject path traversal attempts', async () => {
      const response = await request(app)
        .post('/split-image')
        .send({ 
          filename: '../../../etc/passwd', 
          splitRatio: 0.5, 
          direction: 'horizontal' 
        });
      
      expect(response.status).toBe(400);
    });
  });
  
  describe('Horizontal Split', () => {
    test('should split image horizontally at 50%', async () => {
      const response = await request(app)
        .post('/split-image')
        .send({ 
          filename: 'test.png', 
          splitRatio: 0.5, 
          direction: 'horizontal' 
        });
      
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.parts).toHaveLength(2);
      
      // Verify dimensions
      const part1 = response.body.parts[0];
      const part2 = response.body.parts[1];
      
      expect(part1.region.width).toBe(1000);
      expect(part1.region.height).toBe(500);
      expect(part2.region.width).toBe(1000);
      expect(part2.region.height).toBe(500);
      
      // Verify files exist
      const part1Path = path.join(__dirname, 'uploads', part1.filename);
      const part2Path = path.join(__dirname, 'uploads', part2.filename);
      
      await expect(fs.access(part1Path)).resolves.toBeUndefined();
      await expect(fs.access(part2Path)).resolves.toBeUndefined();
      
      // Cleanup
      await fs.unlink(part1Path);
      await fs.unlink(part2Path);
    });
    
    test('should split at 30%', async () => {
      const response = await request(app)
        .post('/split-image')
        .send({ 
          filename: 'test.png', 
          splitRatio: 0.3, 
          direction: 'horizontal' 
        });
      
      expect(response.status).toBe(200);
      
      const part1 = response.body.parts[0];
      const part2 = response.body.parts[1];
      
      expect(part1.region.height).toBe(300);
      expect(part2.region.height).toBe(700);
      
      // Cleanup
      await fs.unlink(path.join(__dirname, 'uploads', part1.filename));
      await fs.unlink(path.join(__dirname, 'uploads', part2.filename));
    });
  });
  
  describe('Vertical Split', () => {
    test('should split image vertically at 50%', async () => {
      const response = await request(app)
        .post('/split-image')
        .send({ 
          filename: 'test.png', 
          splitRatio: 0.5, 
          direction: 'vertical' 
        });
      
      expect(response.status).toBe(200);
      
      const part1 = response.body.parts[0];
      const part2 = response.body.parts[1];
      
      expect(part1.region.width).toBe(500);
      expect(part1.region.height).toBe(1000);
      expect(part2.region.width).toBe(500);
      expect(part2.region.height).toBe(1000);
      
      // Cleanup
      await fs.unlink(path.join(__dirname, 'uploads', part1.filename));
      await fs.unlink(path.join(__dirname, 'uploads', part2.filename));
    });
  });
  
  describe('Performance', () => {
    test('should complete within 5 seconds for 5000x5000 image', async () => {
      // Create large test image
      const largePath = path.join(__dirname, 'uploads', 'large.png');
      await sharp({
        create: {
          width: 5000,
          height: 5000,
          channels: 4,
          background: { r: 0, g: 255, b: 0, alpha: 1 }
        }
      })
      .png()
      .toFile(largePath);
      
      const startTime = Date.now();
      
      const response = await request(app)
        .post('/split-image')
        .send({ 
          filename: 'large.png', 
          splitRatio: 0.5, 
          direction: 'horizontal' 
        });
      
      const endTime = Date.now();
      const duration = endTime - startTime;
      
      expect(response.status).toBe(200);
      expect(duration).toBeLessThan(5000);
      
      // Cleanup
      await fs.unlink(largePath);
      await fs.unlink(path.join(__dirname, 'uploads', response.body.parts[0].filename));
      await fs.unlink(path.join(__dirname, 'uploads', response.body.parts[1].filename));
    }, 10000); // 10 second timeout
  });
  
  describe('Error Handling', () => {
    test('should return 404 for non-existent file', async () => {
      const response = await request(app)
        .post('/split-image')
        .send({ 
          filename: 'nonexistent.png', 
          splitRatio: 0.5, 
          direction: 'horizontal' 
        });
      
      expect(response.status).toBe(404);
      expect(response.body.error).toContain('not found');
    });
    
    test('should handle corrupted image gracefully', async () => {
      // Create corrupted file
      const corruptPath = path.join(__dirname, 'uploads', 'corrupt.png');
      await fs.writeFile(corruptPath, 'not an image');
      
      const response = await request(app)
        .post('/split-image')
        .send({ 
          filename: 'corrupt.png', 
          splitRatio: 0.5, 
          direction: 'horizontal' 
        });
      
      expect(response.status).toBe(500);
      
      // Cleanup
      await fs.unlink(corruptPath);
    });
  });
});
```

### Integration Tests

```javascript
describe('Image Split Integration', () => {
  test('complete workflow: upload → split → verify', async () => {
    // 1. Upload image
    const uploadResponse = await request(app)
      .post('/upload')
      .attach('file', 'test-fixtures/map.png');
    
    expect(uploadResponse.status).toBe(200);
    const filename = uploadResponse.body.filename;
    
    // 2. Split image
    const splitResponse = await request(app)
      .post('/split-image')
      .send({ 
        filename, 
        splitRatio: 0.5, 
        direction: 'horizontal' 
      });
    
    expect(splitResponse.status).toBe(200);
    expect(splitResponse.body.parts).toHaveLength(2);
    
    // 3. Verify both parts
    const part1Meta = await sharp(
      path.join(__dirname, 'uploads', splitResponse.body.parts[0].filename)
    ).metadata();
    
    const part2Meta = await sharp(
      path.join(__dirname, 'uploads', splitResponse.body.parts[1].filename)
    ).metadata();
    
    expect(part1Meta).toBeDefined();
    expect(part2Meta).toBeDefined();
    
    // 4. Verify combined dimensions
    const originalMeta = await sharp(
      path.join(__dirname, 'uploads', filename)
    ).metadata();
    
    expect(part1Meta.height + part2Meta.height).toBe(originalMeta.height);
  });
});
```

### Manual Testing Checklist

```markdown
## Manual Test Cases

### Basic Functionality
- [ ] Upload 1000x1000px PNG image
- [ ] Activate split mode
- [ ] Draw horizontal line at center
- [ ] Verify line snaps to horizontal
- [ ] Confirm split
- [ ] Verify two 1000x500px images created
- [ ] Verify both images display correctly

### Edge Cases
- [ ] Split at minimum (10%)
- [ ] Split at maximum (90%)
- [ ] Split very small image (100x100px)
- [ ] Split very large image (10000x10000px)
- [ ] Split non-square image (2000x1000px)

### Error Handling
- [ ] Try to split without image loaded
- [ ] Cancel split after drawing line
- [ ] Close split mode without confirming
- [ ] Network error during split
- [ ] Server timeout on large image

### Performance
- [ ] Measure time for 5000x5000px image
- [ ] Verify memory usage stays reasonable
- [ ] Check server remains responsive
- [ ] Test multiple concurrent splits

### UI/UX
- [ ] Cursor changes to crosshair
- [ ] Line follows mouse smoothly
- [ ] Direction indicator updates
- [ ] Position percentage displays
- [ ] Confirm button enables/disables correctly
- [ ] Status messages are clear
```


---

## 🚀 DEPLOYMENT CHECKLIST

### Pre-Deployment

```markdown
## Code Review
- [ ] All validation checks implemented
- [ ] Error handling comprehensive
- [ ] Security measures in place
- [ ] Performance optimizations applied
- [ ] Code follows style guide
- [ ] Comments and documentation added

## Testing
- [ ] All unit tests passing
- [ ] Integration tests passing
- [ ] Manual testing completed
- [ ] Performance benchmarks met
- [ ] Security audit completed
- [ ] Cross-browser testing done

## Configuration
- [ ] Environment variables set
- [ ] File size limits configured
- [ ] Rate limiting enabled
- [ ] Logging configured
- [ ] Monitoring set up
- [ ] Backup strategy in place
```

### Environment Variables

```bash
# .env file
NODE_ENV=production
PORT=3000
MAX_FILE_SIZE=104857600  # 100MB in bytes
UPLOAD_DIR=./public/uploads
SPLIT_TIMEOUT=30000      # 30 seconds
RATE_LIMIT_WINDOW=900000 # 15 minutes
RATE_LIMIT_MAX=5         # 5 splits per window
```

### Server Configuration

```javascript
// config.js
module.exports = {
  server: {
    port: process.env.PORT || 3000,
    env: process.env.NODE_ENV || 'development'
  },
  upload: {
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE) || 100 * 1024 * 1024,
    uploadDir: process.env.UPLOAD_DIR || './public/uploads',
    allowedFormats: ['png', 'jpeg', 'jpg', 'tiff']
  },
  split: {
    timeout: parseInt(process.env.SPLIT_TIMEOUT) || 30000,
    minRatio: 0.1,
    maxRatio: 0.9,
    parallelProcessing: true
  },
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW) || 15 * 60 * 1000,
    max: parseInt(process.env.RATE_LIMIT_MAX) || 5
  }
};
```

### Production Optimizations

```javascript
// Production-ready server.js
const express = require('express');
const sharp = require('sharp');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const compression = require('compression');
const config = require('./config');

const app = express();

// Security middleware
app.use(helmet());

// Compression
app.use(compression());

// Rate limiting
const splitLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  message: 'Too many split requests, please try again later',
  standardHeaders: true,
  legacyHeaders: false
});

// Apply rate limiter to split endpoint
app.post('/split-image', splitLimiter, express.json(), async (req, res) => {
  // ... split logic with timeout
  const timeoutPromise = new Promise((_, reject) => 
    setTimeout(() => reject(new Error('Operation timeout')), config.split.timeout)
  );
  
  try {
    const result = await Promise.race([
      performSplit(req.body),
      timeoutPromise
    ]);
    
    res.json(result);
  } catch (error) {
    if (error.message === 'Operation timeout') {
      res.status(504).json({ 
        success: false, 
        error: 'Split operation timed out' 
      });
    } else {
      res.status(500).json({ 
        success: false, 
        error: 'Failed to split image' 
      });
    }
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString() 
  });
});

// Start server
app.listen(config.server.port, () => {
  console.log(`Server running on port ${config.server.port}`);
  console.log(`Environment: ${config.server.env}`);
});
```

### Monitoring & Logging

```javascript
// logger.js
const winston = require('winston');

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' })
  ]
});

if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.simple()
  }));
}

module.exports = logger;

// Usage in split endpoint
const logger = require('./logger');

app.post('/split-image', async (req, res) => {
  const startTime = Date.now();
  
  try {
    logger.info('Split request received', {
      filename: req.body.filename,
      direction: req.body.direction,
      ratio: req.body.splitRatio
    });
    
    // ... split logic
    
    const duration = Date.now() - startTime;
    logger.info('Split completed', {
      filename: req.body.filename,
      duration,
      parts: result.parts.length
    });
    
  } catch (error) {
    logger.error('Split failed', {
      filename: req.body.filename,
      error: error.message,
      stack: error.stack
    });
  }
});
```

### Backup Strategy

```javascript
// backup.js
const fs = require('fs').promises;
const path = require('path');

async function backupOriginal(filename) {
  const sourcePath = path.join(__dirname, 'uploads', filename);
  const backupDir = path.join(__dirname, 'backups');
  const backupPath = path.join(backupDir, `${Date.now()}_${filename}`);
  
  // Ensure backup directory exists
  await fs.mkdir(backupDir, { recursive: true });
  
  // Copy file
  await fs.copyFile(sourcePath, backupPath);
  
  return backupPath;
}

// Use in split endpoint
app.post('/split-image', async (req, res) => {
  try {
    // Backup original before splitting
    const backupPath = await backupOriginal(req.body.filename);
    logger.info('Original backed up', { backupPath });
    
    // ... proceed with split
    
  } catch (error) {
    // ...
  }
});
```

---

## 🔧 TROUBLESHOOTING

### Common Issues

#### Issue 1: "File not found" Error

**Symptoms**:
```json
{
  "success": false,
  "error": "File not found"
}
```

**Causes**:
- File doesn't exist in uploads directory
- Incorrect filename
- Path traversal in filename

**Solutions**:
```javascript
// 1. Verify file exists
const fs = require('fs');
const filePath = path.join(__dirname, 'uploads', filename);
console.log('File exists:', fs.existsSync(filePath));

// 2. List directory contents
const files = await fs.promises.readdir(path.join(__dirname, 'uploads'));
console.log('Available files:', files);

// 3. Check file permissions
const stats = await fs.promises.stat(filePath);
console.log('File permissions:', stats.mode);
```

#### Issue 2: "Operation timeout" Error

**Symptoms**:
- Request takes >30 seconds
- Server returns 504 error

**Causes**:
- Image too large
- Server overloaded
- Slow disk I/O

**Solutions**:
```javascript
// 1. Increase timeout
const TIMEOUT = 60000; // 60 seconds

// 2. Check image size before processing
const stats = await fs.promises.stat(inputPath);
if (stats.size > 200 * 1024 * 1024) { // 200MB
  return res.status(413).json({ error: 'Image too large' });
}

// 3. Use streaming for large files
const stream = sharp(inputPath, { limitInputPixels: false });
```

#### Issue 3: Memory Issues

**Symptoms**:
- Server crashes with "Out of memory"
- Slow performance
- High memory usage

**Causes**:
- Processing multiple large images simultaneously
- Memory leaks
- Insufficient server resources

**Solutions**:
```javascript
// 1. Limit concurrent operations
const pLimit = require('p-limit');
const limit = pLimit(2); // Max 2 concurrent splits

// 2. Monitor memory usage
const used = process.memoryUsage();
console.log('Memory usage:', {
  rss: `${Math.round(used.rss / 1024 / 1024)}MB`,
  heapTotal: `${Math.round(used.heapTotal / 1024 / 1024)}MB`,
  heapUsed: `${Math.round(used.heapUsed / 1024 / 1024)}MB`
});

// 3. Force garbage collection (development only)
if (global.gc) {
  global.gc();
}
```

#### Issue 4: Incorrect Bounds Calculation

**Symptoms**:
- Split images don't align properly
- Geographic coordinates wrong

**Causes**:
- Incorrect ratio calculation
- Bounds not preserved
- Coordinate system mismatch

**Solutions**:
```javascript
// 1. Verify ratio calculation
console.log('Split ratio:', splitRatio);
console.log('Original bounds:', originalBounds);
console.log('Calculated bounds:', calculatedBounds);

// 2. Test with known values
const testBounds = {
  north: 15.0,
  south: 14.0,
  east: -17.0,
  west: -18.0
};

const splitLat = testBounds.south + 
  ((testBounds.north - testBounds.south) * 0.5);
console.log('Expected split lat:', 14.5);
console.log('Actual split lat:', splitLat);

// 3. Validate bounds
function validateBounds(bounds) {
  if (bounds.north <= bounds.south) {
    throw new Error('Invalid bounds: north must be > south');
  }
  if (bounds.east <= bounds.west) {
    throw new Error('Invalid bounds: east must be > west');
  }
}
```

### Debug Mode

```javascript
// Enable debug logging
const DEBUG = process.env.DEBUG === 'true';

function debugLog(...args) {
  if (DEBUG) {
    console.log('[DEBUG]', new Date().toISOString(), ...args);
  }
}

// Use in split endpoint
app.post('/split-image', async (req, res) => {
  debugLog('Request body:', req.body);
  
  const metadata = await sharp(inputPath).metadata();
  debugLog('Image metadata:', metadata);
  
  debugLog('Part 1 region:', part1Region);
  debugLog('Part 2 region:', part2Region);
  
  // ...
});
```

### Performance Profiling

```javascript
// profile.js
const { performance } = require('perf_hooks');

class Profiler {
  constructor() {
    this.marks = new Map();
  }
  
  start(label) {
    this.marks.set(label, performance.now());
  }
  
  end(label) {
    const start = this.marks.get(label);
    if (!start) {
      console.warn(`No start mark for ${label}`);
      return;
    }
    
    const duration = performance.now() - start;
    console.log(`[PROFILE] ${label}: ${duration.toFixed(2)}ms`);
    this.marks.delete(label);
  }
}

// Usage
const profiler = new Profiler();

app.post('/split-image', async (req, res) => {
  profiler.start('total');
  
  profiler.start('validation');
  // ... validation
  profiler.end('validation');
  
  profiler.start('load-metadata');
  const metadata = await sharp(inputPath).metadata();
  profiler.end('load-metadata');
  
  profiler.start('extract-part1');
  await sharp(inputPath).extract(part1Region).toFile(part1Path);
  profiler.end('extract-part1');
  
  profiler.start('extract-part2');
  await sharp(inputPath).extract(part2Region).toFile(part2Path);
  profiler.end('extract-part2');
  
  profiler.end('total');
});
```

---

## 📚 ADDITIONAL RESOURCES

### Documentation
- [Sharp Documentation](https://sharp.pixelplumbing.com/)
- [Express.js Guide](https://expressjs.com/en/guide/routing.html)
- [Leaflet API Reference](https://leafletjs.com/reference.html)

### Tools
- [Postman](https://www.postman.com/) - API testing
- [Artillery](https://artillery.io/) - Load testing
- [PM2](https://pm2.keymetrics.io/) - Process management

### Best Practices
- Always validate user input
- Implement rate limiting
- Use timeouts for long operations
- Log all errors with context
- Monitor performance metrics
- Backup original files
- Test with various image sizes
- Handle edge cases gracefully

---

**END OF IMPLEMENTATION GUIDE**

