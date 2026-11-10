# 🚀 Image Split Feature - Advanced Topics

**Document Type**: Advanced Technical Guide  
**Target Audience**: Senior Developers, Architects  
**Last Updated**: November 19, 2025

---

## 📋 TABLE OF CONTENTS

1. [Advanced Algorithms](#advanced-algorithms)
2. [Performance Optimization](#performance-optimization)
3. [Memory Management](#memory-management)
4. [Concurrent Processing](#concurrent-processing)
5. [Error Recovery](#error-recovery)
6. [Scalability Patterns](#scalability-patterns)
7. [Alternative Implementations](#alternative-implementations)

---

## 🧮 ADVANCED ALGORITHMS

### Multi-Point Split Algorithm

**Problem**: Current implementation only supports 1 split line (2 parts). What if we need to split into N parts?

**Solution**: Generalized multi-point split algorithm

```javascript
/**
 * Split image into N parts using N-1 split points
 * @param {string} filename - Input image filename
 * @param {Array<number>} splitRatios - Array of split ratios [0.33, 0.66] for 3 parts
 * @param {string} direction - 'horizontal' or 'vertical'
 * @returns {Promise<Array>} Array of part objects
 */
async function multiSplit(filename, splitRatios, direction) {
  // Validate ratios are sorted and in range
  const sorted = [...splitRatios].sort((a, b) => a - b);
  if (sorted.some(r => r <= 0 || r >= 1)) {
    throw new Error('Split ratios must be between 0 and 1');
  }
  
  // Load image metadata
  const metadata = await sharp(filename).metadata();
  const { width, height } = metadata;
  
  // Calculate regions for each part
  const regions = [];
  let prevRatio = 0;
  
  for (let i = 0; i <= splitRatios.length; i++) {
    const currentRatio = i < splitRatios.length ? splitRatios[i] : 1;
    
    if (direction === 'horizontal') {
      const startY = Math.floor(height * prevRatio);
      const endY = Math.floor(height * currentRatio);
      regions.push({
        left: 0,
        top: startY,
        width: width,
        height: endY - startY
      });
    } else {
      const startX = Math.floor(width * prevRatio);
      const endX = Math.floor(width * currentRatio);
      regions.push({
        left: startX,
        top: 0,
        width: endX - startX,
        height: height
      });
    }
    
    prevRatio = currentRatio;
  }
  
  // Extract all parts in parallel
  const timestamp = Date.now();
  const ext = path.extname(filename);
  const base = path.basename(filename, ext);
  
  const parts = await Promise.all(
    regions.map((region, index) => {
      const partFilename = `${base}_part${index + 1}_${timestamp}${ext}`;
      const partPath = path.join(__dirname, 'uploads', partFilename);
      
      return sharp(filename)
        .extract(region)
        .toFile(partPath)
        .then(() => ({
          filename: partFilename,
          path: `/uploads/${partFilename}`,
          region: region,
          index: index + 1
        }));
    })
  );
  
  return parts;
}

// Usage examples:
// Split into 3 equal parts
await multiSplit('map.png', [0.33, 0.66], 'horizontal');

// Split into 4 parts (25% each)
await multiSplit('map.png', [0.25, 0.5, 0.75], 'vertical');

// Split into unequal parts
await multiSplit('map.png', [0.2, 0.7], 'horizontal'); // 20%, 50%, 30%
```

### Grid-Based Split Algorithm

**Problem**: Need to split image into a grid (e.g., 3x3 = 9 parts)

**Solution**: 2D grid split algorithm

```javascript
/**
 * Split image into a grid of rows x cols parts
 * @param {string} filename - Input image filename
 * @param {number} rows - Number of rows
 * @param {number} cols - Number of columns
 * @returns {Promise<Array<Array>>} 2D array of part objects
 */
async function gridSplit(filename, rows, cols) {
  const metadata = await sharp(filename).metadata();
  const { width, height } = metadata;
  
  const cellWidth = Math.floor(width / cols);
  const cellHeight = Math.floor(height / rows);
  
  const timestamp = Date.now();
  const ext = path.extname(filename);
  const base = path.basename(filename, ext);
  
  const grid = [];
  
  for (let row = 0; row < rows; row++) {
    const rowParts = [];
    
    for (let col = 0; col < cols; col++) {
      const region = {
        left: col * cellWidth,
        top: row * cellHeight,
        width: col === cols - 1 ? width - (col * cellWidth) : cellWidth,
        height: row === rows - 1 ? height - (row * cellHeight) : cellHeight
      };
      
      const partFilename = `${base}_r${row + 1}c${col + 1}_${timestamp}${ext}`;
      const partPath = path.join(__dirname, 'uploads', partFilename);
      
      await sharp(filename)
        .extract(region)
        .toFile(partPath);
      
      rowParts.push({
        filename: partFilename,
        path: `/uploads/${partFilename}`,
        region: region,
        row: row + 1,
        col: col + 1
      });
    }
    
    grid.push(rowParts);
  }
  
  return grid;
}

// Usage:
const grid = await gridSplit('map.png', 3, 3); // 3x3 grid = 9 parts
// Access: grid[row][col]
```

### Smart Content-Aware Split

**Problem**: Split at arbitrary positions may cut through important features

**Solution**: Analyze image content to find optimal split points

```javascript
const cv = require('opencv4nodejs'); // OpenCV for image analysis

/**
 * Find optimal split points based on image content
 * @param {string} filename - Input image filename
 * @param {number} numSplits - Number of splits to make
 * @param {string} direction - 'horizontal' or 'vertical'
 * @returns {Promise<Array<number>>} Optimal split ratios
 */
async function findOptimalSplitPoints(filename, numSplits, direction) {
  // Load image with OpenCV
  const img = await cv.imreadAsync(filename);
  
  // Convert to grayscale
  const gray = img.bgrToGray();
  
  // Detect edges
  const edges = gray.canny(50, 150);
  
  // Calculate edge density along split axis
  const densities = [];
  const size = direction === 'horizontal' ? edges.rows : edges.cols;
  
  for (let i = 0; i < size; i++) {
    let edgeCount = 0;
    
    if (direction === 'horizontal') {
      // Count edges in this row
      for (let j = 0; j < edges.cols; j++) {
        if (edges.at(i, j) > 0) edgeCount++;
      }
    } else {
      // Count edges in this column
      for (let j = 0; j < edges.rows; j++) {
        if (edges.at(j, i) > 0) edgeCount++;
      }
    }
    
    densities.push(edgeCount);
  }
  
  // Find positions with minimum edge density (good split points)
  const splitPoints = [];
  const segmentSize = Math.floor(size / (numSplits + 1));
  
  for (let i = 1; i <= numSplits; i++) {
    const searchStart = i * segmentSize - segmentSize / 2;
    const searchEnd = i * segmentSize + segmentSize / 2;
    
    let minDensity = Infinity;
    let minPosition = i * segmentSize;
    
    for (let pos = searchStart; pos < searchEnd && pos < size; pos++) {
      if (densities[pos] < minDensity) {
        minDensity = densities[pos];
        minPosition = pos;
      }
    }
    
    splitPoints.push(minPosition / size);
  }
  
  return splitPoints;
}

// Usage:
const optimalPoints = await findOptimalSplitPoints('map.png', 2, 'horizontal');
// Returns ratios like [0.48, 0.52] instead of [0.5] if there's a natural boundary
await multiSplit('map.png', optimalPoints, 'horizontal');
```

---

## ⚡ PERFORMANCE OPTIMIZATION

### Parallel Processing with Worker Threads

**Problem**: Large images block the main thread

**Solution**: Use worker threads for CPU-intensive operations

```javascript
const { Worker } = require('worker_threads');

/**
 * Split image using worker thread
 * @param {Object} splitConfig - Split configuration
 * @returns {Promise} Worker result
 */
function splitInWorker(splitConfig) {
  return new Promise((resolve, reject) => {
    const worker = new Worker('./split-worker.js', {
      workerData: splitConfig
    });
    
    worker.on('message', resolve);
    worker.on('error', reject);
    worker.on('exit', (code) => {
      if (code !== 0) {
        reject(new Error(`Worker stopped with exit code ${code}`));
      }
    });
  });
}

// split-worker.js
const { parentPort, workerData } = require('worker_threads');
const sharp = require('sharp');

async function processSplit() {
  const { filename, splitRatio, direction, outputPath1, outputPath2 } = workerData;
  
  const metadata = await sharp(filename).metadata();
  const { width, height } = metadata;
  
  let part1Region, part2Region;
  
  if (direction === 'horizontal') {
    const splitY = Math.floor(height * splitRatio);
    part1Region = { left: 0, top: 0, width, height: splitY };
    part2Region = { left: 0, top: splitY, width, height: height - splitY };
  } else {
    const splitX = Math.floor(width * splitRatio);
    part1Region = { left: 0, top: 0, width: splitX, height };
    part2Region = { left: splitX, top: 0, width: width - splitX, height };
  }
  
  await Promise.all([
    sharp(filename).extract(part1Region).toFile(outputPath1),
    sharp(filename).extract(part2Region).toFile(outputPath2)
  ]);
  
  parentPort.postMessage({ success: true });
}

processSplit().catch(err => {
  parentPort.postMessage({ success: false, error: err.message });
});

// Usage in main thread:
app.post('/split-image', async (req, res) => {
  try {
    const result = await splitInWorker({
      filename: req.body.filename,
      splitRatio: req.body.splitRatio,
      direction: req.body.direction,
      outputPath1: 'part1.png',
      outputPath2: 'part2.png'
    });
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
```

### Streaming for Large Files

**Problem**: Loading entire large image into memory

**Solution**: Stream-based processing

```javascript
const stream = require('stream');
const { pipeline } = require('stream/promises');

/**
 * Split image using streams (memory efficient)
 * @param {string} inputPath - Input file path
 * @param {Object} region - Region to extract
 * @param {string} outputPath - Output file path
 * @returns {Promise}
 */
async function streamExtract(inputPath, region, outputPath) {
  const transformer = sharp()
    .extract(region)
    .png({ compressionLevel: 6 }); // Balance speed vs size
  
  await pipeline(
    fs.createReadStream(inputPath),
    transformer,
    fs.createWriteStream(outputPath)
  );
}

// Usage:
await Promise.all([
  streamExtract(inputPath, part1Region, part1Path),
  streamExtract(inputPath, part2Region, part2Path)
]);
```

### Caching and Memoization

**Problem**: Repeated metadata reads for same file

**Solution**: Cache metadata

```javascript
const NodeCache = require('node-cache');
const metadataCache = new NodeCache({ stdTTL: 600 }); // 10 min TTL

/**
 * Get image metadata with caching
 * @param {string} filename - Image filename
 * @returns {Promise<Object>} Metadata
 */
async function getCachedMetadata(filename) {
  const cacheKey = `metadata:${filename}`;
  
  // Check cache
  let metadata = metadataCache.get(cacheKey);
  
  if (!metadata) {
    // Load from file
    metadata = await sharp(filename).metadata();
    
    // Store in cache
    metadataCache.set(cacheKey, metadata);
  }
  
  return metadata;
}

// Usage:
const metadata = await getCachedMetadata(inputPath);
```

### Progressive Processing

**Problem**: User waits for entire operation to complete

**Solution**: Send progress updates via WebSocket

```javascript
const WebSocket = require('ws');
const wss = new WebSocket.Server({ port: 8080 });

/**
 * Split with progress updates
 * @param {Object} config - Split configuration
 * @param {WebSocket} ws - WebSocket connection
 * @returns {Promise}
 */
async function splitWithProgress(config, ws) {
  const { filename, splitRatio, direction } = config;
  
  // Step 1: Load metadata (10%)
  ws.send(JSON.stringify({ progress: 10, status: 'Loading image...' }));
  const metadata = await sharp(filename).metadata();
  
  // Step 2: Calculate regions (20%)
  ws.send(JSON.stringify({ progress: 20, status: 'Calculating regions...' }));
  const regions = calculateRegions(metadata, splitRatio, direction);
  
  // Step 3: Extract part 1 (60%)
  ws.send(JSON.stringify({ progress: 30, status: 'Extracting part 1...' }));
  await sharp(filename).extract(regions.part1).toFile('part1.png');
  ws.send(JSON.stringify({ progress: 60, status: 'Part 1 complete' }));
  
  // Step 4: Extract part 2 (90%)
  ws.send(JSON.stringify({ progress: 70, status: 'Extracting part 2...' }));
  await sharp(filename).extract(regions.part2).toFile('part2.png');
  ws.send(JSON.stringify({ progress: 90, status: 'Part 2 complete' }));
  
  // Step 5: Finalize (100%)
  ws.send(JSON.stringify({ progress: 100, status: 'Complete!' }));
}

// Client-side:
const ws = new WebSocket('ws://localhost:8080');
ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  updateProgressBar(data.progress);
  updateStatusText(data.status);
};
```


---

## 💾 MEMORY MANAGEMENT

### Memory Pool Pattern

**Problem**: Frequent allocation/deallocation causes fragmentation

**Solution**: Pre-allocate memory pools

```javascript
class ImageBufferPool {
  constructor(maxBuffers = 5, bufferSize = 100 * 1024 * 1024) {
    this.maxBuffers = maxBuffers;
    this.bufferSize = bufferSize;
    this.available = [];
    this.inUse = new Set();
    
    // Pre-allocate buffers
    for (let i = 0; i < maxBuffers; i++) {
      this.available.push(Buffer.allocUnsafe(bufferSize));
    }
  }
  
  acquire() {
    if (this.available.length === 0) {
      throw new Error('No buffers available');
    }
    
    const buffer = this.available.pop();
    this.inUse.add(buffer);
    return buffer;
  }
  
  release(buffer) {
    if (!this.inUse.has(buffer)) {
      throw new Error('Buffer not in use');
    }
    
    this.inUse.delete(buffer);
    this.available.push(buffer);
  }
  
  getStats() {
    return {
      total: this.maxBuffers,
      available: this.available.length,
      inUse: this.inUse.size
    };
  }
}

// Global pool
const bufferPool = new ImageBufferPool(5, 100 * 1024 * 1024);

// Usage:
async function splitWithPool(filename, config) {
  const buffer = bufferPool.acquire();
  
  try {
    // Use buffer for processing
    await processImage(filename, buffer, config);
  } finally {
    bufferPool.release(buffer);
  }
}
```

### Memory Monitoring

**Problem**: Need to track memory usage and prevent leaks

**Solution**: Comprehensive memory monitoring

```javascript
class MemoryMonitor {
  constructor(threshold = 0.8) {
    this.threshold = threshold; // 80% of available memory
    this.samples = [];
    this.maxSamples = 100;
  }
  
  getCurrentUsage() {
    const usage = process.memoryUsage();
    return {
      rss: usage.rss,
      heapTotal: usage.heapTotal,
      heapUsed: usage.heapUsed,
      external: usage.external,
      timestamp: Date.now()
    };
  }
  
  recordSample() {
    const sample = this.getCurrentUsage();
    this.samples.push(sample);
    
    if (this.samples.length > this.maxSamples) {
      this.samples.shift();
    }
    
    return sample;
  }
  
  isMemoryAvailable(requiredBytes) {
    const current = this.getCurrentUsage();
    const available = current.heapTotal - current.heapUsed;
    return available > requiredBytes;
  }
  
  shouldGarbageCollect() {
    const current = this.getCurrentUsage();
    const usageRatio = current.heapUsed / current.heapTotal;
    return usageRatio > this.threshold;
  }
  
  getMemoryTrend() {
    if (this.samples.length < 2) return 'stable';
    
    const recent = this.samples.slice(-10);
    const avgRecent = recent.reduce((sum, s) => sum + s.heapUsed, 0) / recent.length;
    const avgOld = this.samples.slice(0, 10).reduce((sum, s) => sum + s.heapUsed, 0) / 10;
    
    const change = (avgRecent - avgOld) / avgOld;
    
    if (change > 0.1) return 'increasing';
    if (change < -0.1) return 'decreasing';
    return 'stable';
  }
  
  formatBytes(bytes) {
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(2)} MB`;
  }
  
  getReport() {
    const current = this.getCurrentUsage();
    return {
      rss: this.formatBytes(current.rss),
      heapTotal: this.formatBytes(current.heapTotal),
      heapUsed: this.formatBytes(current.heapUsed),
      heapUsedPercent: ((current.heapUsed / current.heapTotal) * 100).toFixed(1) + '%',
      external: this.formatBytes(current.external),
      trend: this.getMemoryTrend()
    };
  }
}

// Global monitor
const memoryMonitor = new MemoryMonitor();

// Middleware to check memory before processing
app.use('/split-image', (req, res, next) => {
  const requiredMemory = 300 * 1024 * 1024; // 300 MB estimate
  
  if (!memoryMonitor.isMemoryAvailable(requiredMemory)) {
    return res.status(503).json({
      error: 'Insufficient memory available',
      memoryReport: memoryMonitor.getReport()
    });
  }
  
  next();
});

// Periodic monitoring
setInterval(() => {
  memoryMonitor.recordSample();
  
  if (memoryMonitor.shouldGarbageCollect() && global.gc) {
    console.log('Triggering garbage collection');
    global.gc();
  }
  
  const report = memoryMonitor.getReport();
  console.log('Memory report:', report);
}, 60000); // Every minute
```

### Automatic Cleanup

**Problem**: Temporary files not cleaned up on error

**Solution**: Automatic cleanup with finalizers

```javascript
class TempFileManager {
  constructor() {
    this.tempFiles = new Set();
    this.cleanupRegistry = new FinalizationRegistry((filename) => {
      this.cleanup(filename);
    });
  }
  
  register(filename, owner) {
    this.tempFiles.add(filename);
    this.cleanupRegistry.register(owner, filename);
  }
  
  async cleanup(filename) {
    if (!this.tempFiles.has(filename)) return;
    
    try {
      await fs.promises.unlink(filename);
      this.tempFiles.delete(filename);
      console.log(`Cleaned up: ${filename}`);
    } catch (error) {
      console.error(`Failed to cleanup ${filename}:`, error);
    }
  }
  
  async cleanupAll() {
    const promises = Array.from(this.tempFiles).map(f => this.cleanup(f));
    await Promise.allSettled(promises);
  }
}

// Global manager
const tempFileManager = new TempFileManager();

// Usage:
app.post('/split-image', async (req, res) => {
  const context = {}; // Owner object
  
  try {
    const part1Path = generateTempPath();
    const part2Path = generateTempPath();
    
    // Register for automatic cleanup
    tempFileManager.register(part1Path, context);
    tempFileManager.register(part2Path, context);
    
    // Process split
    await splitImage(req.body, part1Path, part2Path);
    
    res.json({ success: true });
  } catch (error) {
    // Cleanup happens automatically when context is garbage collected
    res.status(500).json({ error: error.message });
  }
});

// Cleanup on shutdown
process.on('SIGTERM', async () => {
  await tempFileManager.cleanupAll();
  process.exit(0);
});
```

---

## 🔄 CONCURRENT PROCESSING

### Queue-Based Processing

**Problem**: Multiple simultaneous split requests overwhelm server

**Solution**: Job queue with concurrency control

```javascript
const Queue = require('bull');
const splitQueue = new Queue('image-split', {
  redis: { host: 'localhost', port: 6379 }
});

// Configure queue
splitQueue.process(2, async (job) => {
  // Process max 2 splits concurrently
  const { filename, splitRatio, direction } = job.data;
  
  job.progress(10);
  const metadata = await sharp(filename).metadata();
  
  job.progress(30);
  const regions = calculateRegions(metadata, splitRatio, direction);
  
  job.progress(50);
  await sharp(filename).extract(regions.part1).toFile(job.data.output1);
  
  job.progress(80);
  await sharp(filename).extract(regions.part2).toFile(job.data.output2);
  
  job.progress(100);
  
  return {
    success: true,
    parts: [job.data.output1, job.data.output2]
  };
});

// API endpoint adds jobs to queue
app.post('/split-image', async (req, res) => {
  const job = await splitQueue.add({
    filename: req.body.filename,
    splitRatio: req.body.splitRatio,
    direction: req.body.direction,
    output1: generateOutputPath('part1'),
    output2: generateOutputPath('part2')
  });
  
  res.json({
    jobId: job.id,
    status: 'queued'
  });
});

// Check job status
app.get('/split-status/:jobId', async (req, res) => {
  const job = await splitQueue.getJob(req.params.jobId);
  
  if (!job) {
    return res.status(404).json({ error: 'Job not found' });
  }
  
  const state = await job.getState();
  const progress = job.progress();
  
  res.json({
    jobId: job.id,
    state: state,
    progress: progress,
    result: await job.finished()
  });
});
```

### Load Balancing

**Problem**: Single server can't handle load

**Solution**: Distribute across multiple workers

```javascript
const cluster = require('cluster');
const numCPUs = require('os').cpus().length;

if (cluster.isMaster) {
  console.log(`Master ${process.pid} is running`);
  
  // Fork workers
  for (let i = 0; i < numCPUs; i++) {
    cluster.fork();
  }
  
  cluster.on('exit', (worker, code, signal) => {
    console.log(`Worker ${worker.process.pid} died`);
    // Replace dead worker
    cluster.fork();
  });
  
} else {
  // Workers share the same port
  const app = express();
  
  app.post('/split-image', async (req, res) => {
    console.log(`Worker ${process.pid} handling request`);
    // ... split logic
  });
  
  app.listen(3000, () => {
    console.log(`Worker ${process.pid} started`);
  });
}
```

### Circuit Breaker Pattern

**Problem**: Cascading failures when service is overloaded

**Solution**: Circuit breaker to prevent overload

```javascript
class CircuitBreaker {
  constructor(threshold = 5, timeout = 60000) {
    this.failureThreshold = threshold;
    this.timeout = timeout;
    this.failures = 0;
    this.state = 'CLOSED'; // CLOSED, OPEN, HALF_OPEN
    this.nextAttempt = Date.now();
  }
  
  async execute(fn) {
    if (this.state === 'OPEN') {
      if (Date.now() < this.nextAttempt) {
        throw new Error('Circuit breaker is OPEN');
      }
      this.state = 'HALF_OPEN';
    }
    
    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }
  
  onSuccess() {
    this.failures = 0;
    this.state = 'CLOSED';
  }
  
  onFailure() {
    this.failures++;
    
    if (this.failures >= this.failureThreshold) {
      this.state = 'OPEN';
      this.nextAttempt = Date.now() + this.timeout;
      console.log(`Circuit breaker opened. Next attempt at ${new Date(this.nextAttempt)}`);
    }
  }
  
  getState() {
    return {
      state: this.state,
      failures: this.failures,
      nextAttempt: this.state === 'OPEN' ? new Date(this.nextAttempt) : null
    };
  }
}

// Global circuit breaker
const splitCircuitBreaker = new CircuitBreaker(5, 60000);

// Usage:
app.post('/split-image', async (req, res) => {
  try {
    const result = await splitCircuitBreaker.execute(async () => {
      return await performSplit(req.body);
    });
    
    res.json(result);
  } catch (error) {
    if (error.message === 'Circuit breaker is OPEN') {
      res.status(503).json({
        error: 'Service temporarily unavailable',
        circuitState: splitCircuitBreaker.getState()
      });
    } else {
      res.status(500).json({ error: error.message });
    }
  }
});
```

---

## 🛡️ ERROR RECOVERY

### Retry with Exponential Backoff

**Problem**: Transient failures cause operation to fail

**Solution**: Automatic retry with backoff

```javascript
class RetryStrategy {
  constructor(maxRetries = 3, baseDelay = 1000) {
    this.maxRetries = maxRetries;
    this.baseDelay = baseDelay;
  }
  
  async execute(fn, context = {}) {
    let lastError;
    
    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      try {
        return await fn();
      } catch (error) {
        lastError = error;
        
        if (attempt < this.maxRetries) {
          const delay = this.baseDelay * Math.pow(2, attempt);
          console.log(`Attempt ${attempt + 1} failed. Retrying in ${delay}ms...`);
          await this.sleep(delay);
        }
      }
    }
    
    throw new Error(`Failed after ${this.maxRetries + 1} attempts: ${lastError.message}`);
  }
  
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Usage:
const retry = new RetryStrategy(3, 1000);

app.post('/split-image', async (req, res) => {
  try {
    const result = await retry.execute(async () => {
      return await performSplit(req.body);
    });
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
```

### Checkpoint and Resume

**Problem**: Long operations fail partway through

**Solution**: Checkpoint progress and resume

```javascript
class CheckpointManager {
  constructor(checkpointDir = './checkpoints') {
    this.checkpointDir = checkpointDir;
    fs.mkdirSync(checkpointDir, { recursive: true });
  }
  
  async saveCheckpoint(jobId, state) {
    const checkpointPath = path.join(this.checkpointDir, `${jobId}.json`);
    await fs.promises.writeFile(checkpointPath, JSON.stringify(state));
  }
  
  async loadCheckpoint(jobId) {
    const checkpointPath = path.join(this.checkpointDir, `${jobId}.json`);
    
    try {
      const data = await fs.promises.readFile(checkpointPath, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      return null;
    }
  }
  
  async deleteCheckpoint(jobId) {
    const checkpointPath = path.join(this.checkpointDir, `${jobId}.json`);
    
    try {
      await fs.promises.unlink(checkpointPath);
    } catch (error) {
      // Ignore
    }
  }
}

const checkpointManager = new CheckpointManager();

async function splitWithCheckpoints(jobId, config) {
  // Try to resume from checkpoint
  let state = await checkpointManager.loadCheckpoint(jobId);
  
  if (!state) {
    state = {
      step: 0,
      config: config,
      results: {}
    };
  }
  
  try {
    // Step 1: Load metadata
    if (state.step < 1) {
      state.metadata = await sharp(config.filename).metadata();
      state.step = 1;
      await checkpointManager.saveCheckpoint(jobId, state);
    }
    
    // Step 2: Calculate regions
    if (state.step < 2) {
      state.regions = calculateRegions(state.metadata, config.splitRatio, config.direction);
      state.step = 2;
      await checkpointManager.saveCheckpoint(jobId, state);
    }
    
    // Step 3: Extract part 1
    if (state.step < 3) {
      await sharp(config.filename).extract(state.regions.part1).toFile(config.output1);
      state.results.part1 = config.output1;
      state.step = 3;
      await checkpointManager.saveCheckpoint(jobId, state);
    }
    
    // Step 4: Extract part 2
    if (state.step < 4) {
      await sharp(config.filename).extract(state.regions.part2).toFile(config.output2);
      state.results.part2 = config.output2;
      state.step = 4;
      await checkpointManager.saveCheckpoint(jobId, state);
    }
    
    // Complete - delete checkpoint
    await checkpointManager.deleteCheckpoint(jobId);
    
    return state.results;
    
  } catch (error) {
    // Checkpoint saved, can resume later
    throw error;
  }
}
```


---

## 📈 SCALABILITY PATTERNS

### Microservices Architecture

**Problem**: Monolithic server can't scale independently

**Solution**: Separate split service

```javascript
// split-service.js - Dedicated microservice
const express = require('express');
const app = express();

app.post('/split', async (req, res) => {
  // Only handles splitting
  const result = await performSplit(req.body);
  res.json(result);
});

app.listen(3001, () => {
  console.log('Split service running on port 3001');
});

// main-service.js - Main application
const express = require('express');
const axios = require('axios');
const app = express();

app.post('/split-image', async (req, res) => {
  try {
    // Delegate to split service
    const response = await axios.post('http://split-service:3001/split', req.body);
    res.json(response.data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(3000, () => {
  console.log('Main service running on port 3000');
});
```

### Serverless Implementation

**Problem**: Need to scale to zero when not in use

**Solution**: AWS Lambda function

```javascript
// lambda-split.js
const AWS = require('aws-sdk');
const sharp = require('sharp');
const s3 = new AWS.S3();

exports.handler = async (event) => {
  const { bucket, key, splitRatio, direction } = JSON.parse(event.body);
  
  try {
    // Download from S3
    const imageData = await s3.getObject({
      Bucket: bucket,
      Key: key
    }).promise();
    
    // Process with Sharp
    const metadata = await sharp(imageData.Body).metadata();
    const regions = calculateRegions(metadata, splitRatio, direction);
    
    // Extract parts
    const part1 = await sharp(imageData.Body)
      .extract(regions.part1)
      .png()
      .toBuffer();
    
    const part2 = await sharp(imageData.Body)
      .extract(regions.part2)
      .png()
      .toBuffer();
    
    // Upload to S3
    const timestamp = Date.now();
    const part1Key = `${key}_part1_${timestamp}.png`;
    const part2Key = `${key}_part2_${timestamp}.png`;
    
    await Promise.all([
      s3.putObject({
        Bucket: bucket,
        Key: part1Key,
        Body: part1,
        ContentType: 'image/png'
      }).promise(),
      s3.putObject({
        Bucket: bucket,
        Key: part2Key,
        Body: part2,
        ContentType: 'image/png'
      }).promise()
    ]);
    
    return {
      statusCode: 200,
      body: JSON.stringify({
        success: true,
        parts: [
          { key: part1Key, url: `https://${bucket}.s3.amazonaws.com/${part1Key}` },
          { key: part2Key, url: `https://${bucket}.s3.amazonaws.com/${part2Key}` }
        ]
      })
    };
    
  } catch (error) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: error.message })
    };
  }
};
```

### Distributed Processing

**Problem**: Single machine can't handle very large images

**Solution**: Distribute processing across multiple machines

```javascript
const Redis = require('ioredis');
const redis = new Redis();

/**
 * Coordinator: Splits work into chunks
 */
async function coordinateSplit(filename, rows, cols) {
  const jobId = generateJobId();
  const metadata = await sharp(filename).metadata();
  
  // Create work items for each grid cell
  const workItems = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      workItems.push({
        jobId,
        filename,
        row,
        col,
        totalRows: rows,
        totalCols: cols,
        width: metadata.width,
        height: metadata.height
      });
    }
  }
  
  // Push to Redis queue
  for (const item of workItems) {
    await redis.lpush('split:queue', JSON.stringify(item));
  }
  
  // Store job metadata
  await redis.hset(`split:job:${jobId}`, {
    totalParts: workItems.length,
    completedParts: 0,
    status: 'processing'
  });
  
  return jobId;
}

/**
 * Worker: Processes individual chunks
 */
async function worker() {
  while (true) {
    // Pop work item from queue
    const item = await redis.brpop('split:queue', 0);
    const workItem = JSON.parse(item[1]);
    
    try {
      // Calculate region for this cell
      const cellWidth = Math.floor(workItem.width / workItem.totalCols);
      const cellHeight = Math.floor(workItem.height / workItem.totalRows);
      
      const region = {
        left: workItem.col * cellWidth,
        top: workItem.row * cellHeight,
        width: cellWidth,
        height: cellHeight
      };
      
      // Extract and save
      const outputPath = `${workItem.jobId}_r${workItem.row}c${workItem.col}.png`;
      await sharp(workItem.filename)
        .extract(region)
        .toFile(outputPath);
      
      // Update progress
      await redis.hincrby(`split:job:${workItem.jobId}`, 'completedParts', 1);
      
      // Check if job complete
      const job = await redis.hgetall(`split:job:${workItem.jobId}`);
      if (parseInt(job.completedParts) === parseInt(job.totalParts)) {
        await redis.hset(`split:job:${workItem.jobId}`, 'status', 'complete');
      }
      
    } catch (error) {
      console.error('Worker error:', error);
      await redis.hset(`split:job:${workItem.jobId}`, 'status', 'failed');
    }
  }
}

// Start multiple workers
for (let i = 0; i < 4; i++) {
  worker().catch(console.error);
}
```

---

## 🔄 ALTERNATIVE IMPLEMENTATIONS

### Client-Side Processing with WebAssembly

**Problem**: Server processing adds latency and load

**Solution**: Process in browser with WASM

```javascript
// Compile C++ image processing to WASM
// image-split.cpp
#include <emscripten/bind.h>
#include <vector>

using namespace emscripten;

std::vector<uint8_t> extractRegion(
    const std::vector<uint8_t>& imageData,
    int width,
    int height,
    int left,
    int top,
    int regionWidth,
    int regionHeight
) {
    std::vector<uint8_t> result(regionWidth * regionHeight * 4);
    
    for (int y = 0; y < regionHeight; y++) {
        for (int x = 0; x < regionWidth; x++) {
            int srcIdx = ((top + y) * width + (left + x)) * 4;
            int dstIdx = (y * regionWidth + x) * 4;
            
            result[dstIdx + 0] = imageData[srcIdx + 0]; // R
            result[dstIdx + 1] = imageData[srcIdx + 1]; // G
            result[dstIdx + 2] = imageData[srcIdx + 2]; // B
            result[dstIdx + 3] = imageData[srcIdx + 3]; // A
        }
    }
    
    return result;
}

EMSCRIPTEN_BINDINGS(image_split) {
    register_vector<uint8_t>("VectorUint8");
    function("extractRegion", &extractRegion);
}

// JavaScript usage
const Module = await import('./image-split.wasm');

async function splitImageInBrowser(imageFile, splitRatio, direction) {
    // Load image
    const img = await loadImage(imageFile);
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    
    // Get image data
    const imageData = ctx.getImageData(0, 0, img.width, img.height);
    const pixels = new Uint8Array(imageData.data);
    
    // Calculate regions
    let region1, region2;
    if (direction === 'horizontal') {
        const splitY = Math.floor(img.height * splitRatio);
        region1 = { left: 0, top: 0, width: img.width, height: splitY };
        region2 = { left: 0, top: splitY, width: img.width, height: img.height - splitY };
    } else {
        const splitX = Math.floor(img.width * splitRatio);
        region1 = { left: 0, top: 0, width: splitX, height: img.height };
        region2 = { left: splitX, top: 0, width: img.width - splitX, height: img.height };
    }
    
    // Extract regions using WASM
    const part1Data = Module.extractRegion(
        pixels,
        img.width,
        img.height,
        region1.left,
        region1.top,
        region1.width,
        region1.height
    );
    
    const part2Data = Module.extractRegion(
        pixels,
        img.width,
        img.height,
        region2.left,
        region2.top,
        region2.width,
        region2.height
    );
    
    // Convert to images
    const part1 = createImageFromData(part1Data, region1.width, region1.height);
    const part2 = createImageFromData(part2Data, region2.width, region2.height);
    
    return { part1, part2 };
}
```

### GPU-Accelerated Processing

**Problem**: CPU processing is slow for very large images

**Solution**: Use GPU with WebGL

```javascript
// GPU-accelerated image split using WebGL
class GPUImageSplitter {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.gl = this.canvas.getContext('webgl2');
    this.initShaders();
  }
  
  initShaders() {
    const vertexShader = `
      attribute vec2 a_position;
      attribute vec2 a_texCoord;
      varying vec2 v_texCoord;
      
      void main() {
        gl_Position = vec4(a_position, 0.0, 1.0);
        v_texCoord = a_texCoord;
      }
    `;
    
    const fragmentShader = `
      precision mediump float;
      uniform sampler2D u_image;
      uniform vec4 u_region; // left, top, width, height (normalized)
      varying vec2 v_texCoord;
      
      void main() {
        vec2 coord = u_region.xy + v_texCoord * u_region.zw;
        gl_FragColor = texture2D(u_image, coord);
      }
    `;
    
    this.program = this.createProgram(vertexShader, fragmentShader);
  }
  
  async split(image, region) {
    const gl = this.gl;
    
    // Set canvas size to region size
    this.canvas.width = region.width;
    this.canvas.height = region.height;
    gl.viewport(0, 0, region.width, region.height);
    
    // Upload texture
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    
    // Set region uniform (normalized coordinates)
    const regionUniform = gl.getUniformLocation(this.program, 'u_region');
    gl.uniform4f(
      regionUniform,
      region.left / image.width,
      region.top / image.height,
      region.width / image.width,
      region.height / image.height
    );
    
    // Draw
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    
    // Read pixels
    const pixels = new Uint8Array(region.width * region.height * 4);
    gl.readPixels(0, 0, region.width, region.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    
    return pixels;
  }
  
  createProgram(vertexSource, fragmentSource) {
    // ... WebGL program creation code
  }
}

// Usage:
const splitter = new GPUImageSplitter();
const part1Pixels = await splitter.split(image, region1);
const part2Pixels = await splitter.split(image, region2);
```

### Hybrid Approach

**Problem**: Need flexibility for different scenarios

**Solution**: Adaptive processing based on image size and client capabilities

```javascript
class AdaptiveSplitter {
  constructor() {
    this.capabilities = this.detectCapabilities();
  }
  
  detectCapabilities() {
    return {
      hasWebGL: !!document.createElement('canvas').getContext('webgl2'),
      hasWASM: typeof WebAssembly !== 'undefined',
      hasWorkers: typeof Worker !== 'undefined',
      memory: navigator.deviceMemory || 4, // GB
      cores: navigator.hardwareConcurrency || 2
    };
  }
  
  async split(image, config) {
    const imageSize = image.width * image.height * 4; // bytes
    const sizeMB = imageSize / (1024 * 1024);
    
    // Decision tree
    if (sizeMB < 10 && this.capabilities.hasWebGL) {
      // Small image + WebGL available: Use GPU
      console.log('Using GPU acceleration');
      return this.splitWithGPU(image, config);
      
    } else if (sizeMB < 50 && this.capabilities.hasWASM) {
      // Medium image + WASM available: Use WASM
      console.log('Using WebAssembly');
      return this.splitWithWASM(image, config);
      
    } else if (sizeMB < 100 && this.capabilities.hasWorkers) {
      // Large image + Workers available: Use Web Workers
      console.log('Using Web Workers');
      return this.splitWithWorkers(image, config);
      
    } else {
      // Very large or limited capabilities: Use server
      console.log('Using server-side processing');
      return this.splitWithServer(image, config);
    }
  }
  
  async splitWithGPU(image, config) {
    // GPU implementation
  }
  
  async splitWithWASM(image, config) {
    // WASM implementation
  }
  
  async splitWithWorkers(image, config) {
    // Web Workers implementation
  }
  
  async splitWithServer(image, config) {
    // Server API call
  }
}

// Usage:
const splitter = new AdaptiveSplitter();
const result = await splitter.split(image, { splitRatio: 0.5, direction: 'horizontal' });
```

---

## 🎯 CONCLUSION

### Key Takeaways

1. **Multi-Point Splits**: Extend to N parts with generalized algorithm
2. **Grid Splits**: 2D splitting for tile-based processing
3. **Content-Aware**: Use computer vision to find optimal split points
4. **Parallel Processing**: Worker threads and streaming for performance
5. **Memory Management**: Pools, monitoring, and automatic cleanup
6. **Concurrency**: Queues, load balancing, and circuit breakers
7. **Error Recovery**: Retry strategies and checkpointing
8. **Scalability**: Microservices, serverless, and distributed processing
9. **Client-Side**: WebAssembly and GPU acceleration
10. **Adaptive**: Choose best approach based on context

### When to Use Each Approach

| Approach | Best For | Complexity | Performance |
|----------|----------|------------|-------------|
| **Basic Split** | Simple use cases | Low | Good |
| **Multi-Point** | Complex layouts | Medium | Good |
| **Grid Split** | Tiling systems | Medium | Excellent |
| **Content-Aware** | Automatic splitting | High | Good |
| **Worker Threads** | CPU-intensive | Medium | Excellent |
| **Queue-Based** | High concurrency | Medium | Excellent |
| **Microservices** | Large scale | High | Excellent |
| **Serverless** | Variable load | Medium | Good |
| **Client-Side** | Low latency | High | Excellent |
| **GPU** | Very large images | High | Excellent |

### Recommendations

**For Production**:
1. Start with basic implementation
2. Add queue-based processing for concurrency
3. Implement memory monitoring
4. Add circuit breaker for reliability
5. Consider client-side for small images
6. Use serverless for variable load

**For High Performance**:
1. Use worker threads for parallelization
2. Implement streaming for large files
3. Add GPU acceleration if available
4. Use distributed processing for very large images

**For Reliability**:
1. Implement retry with backoff
2. Add checkpointing for long operations
3. Use circuit breaker pattern
4. Monitor memory and resources

---

**END OF ADVANCED TOPICS**

*This document covers advanced implementation patterns for the image split feature. Use these techniques to build a production-grade, scalable system.*

