const express = require('express');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const sharp = require('sharp');
const gdal = require('gdal-async');
// Tesseract.js removed – integrate your own OCR model in runOCR()

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'public/uploads/')
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname)
  }
});

const upload = multer({
  storage: storage,
  fileFilter: function (req, file, cb) {
    // Accept images and TIFF files
    const allowedTypes = /jpeg|jpg|png|gif|tiff|tif/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype) || file.mimetype === 'image/tiff';

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files and GeoTIFF files are allowed!'));
    }
  },
  limits: {
    fileSize: 100 * 1024 * 1024 // 100MB limit
  }
});

// Create uploads directory if it doesn't exist
const uploadsDir = 'public/uploads';
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Helper function to validate geoData
function isValidGeoData(geoData) {
  // Check that we have all required properties
  if (!geoData.bounds ||
    !geoData.projection ||
    !geoData.pixelSize ||
    !geoData.dimensions) {
    return false;
  }

  // Check bounds validity
  const bounds = geoData.bounds;
  if (bounds.north === undefined || bounds.south === undefined ||
    bounds.east === undefined || bounds.west === undefined) {
    return false;
  }

  // Additional validation
  if (geoData.projection.includes('EPSG')) {
    // For WGS84 (EPSG:4326), validate latitude range
    if (geoData.projection === 'EPSG:4326') {
      if (Math.abs(bounds.north) > 90 || Math.abs(bounds.south) > 90) {
        console.warn('Invalid latitude values in GeoTIFF');
        return false;
      }
    }
  }

  return true;
}

// Helper function to extract GeoTIFF metadata using gdal-async
async function extractGeoTiffMetadata(filePath) {
  let dataset;
  try {
    console.log('Processing GeoTIFF file:', filePath);

    // Check if file exists and is readable
    try {
      await fs.promises.access(filePath, fs.constants.R_OK);
    } catch (err) {
      console.error('File access error:', err);
      throw new Error(`Cannot access file: ${err.message}`);
    }

    // Get file stats for debugging
    const stats = await fs.promises.stat(filePath);
    console.log(`File stats - Size: ${stats.size} bytes, Modified: ${stats.mtime}`);

    if (stats.size === 0) {
      throw new Error('File is empty (0 bytes)');
    }

    // Open the dataset with GDAL
    console.log('Opening file with GDAL...');
    try {
      dataset = await gdal.openAsync(filePath);
      if (!dataset) {
        throw new Error('GDAL failed to open the file');
      }
    } catch (gdalError) {
      console.error('GDAL open error:', gdalError);
      throw new Error(`GDAL cannot open file: ${gdalError.message}`);
    }

    // Get basic metadata with error handling
    let width, height, bandCount;
    try {
      width = dataset.rasterSize.x;
      height = dataset.rasterSize.y;
      bandCount = dataset.bands.count();

      if (!width || !height || isNaN(width) || isNaN(height)) {
        throw new Error(`Invalid dimensions: ${width}x${height}`);
      }

      console.log(`GeoTIFF dimensions: ${width}x${height}, ${bandCount} bands`);
    } catch (sizeError) {
      console.error('Error reading image dimensions:', sizeError);
      throw new Error(`Failed to read image dimensions: ${sizeError.message}`);
    }

    // Get the spatial reference system (projection)
    let projectionName = 'UNKNOWN';
    let srs;
    try {
      srs = dataset.srs;
      if (srs) {
        const authName = srs.getAuthorityName() || 'EPSG';
        const authCode = srs.getAuthorityCode() || '4326';
        projectionName = `${authName}:${authCode}`;
      } else {
        console.warn('No spatial reference system found in GeoTIFF, defaulting to EPSG:4326');
        projectionName = 'EPSG:4326';
      }
      console.log('Projection:', projectionName);
    } catch (srsError) {
      console.warn('Error reading spatial reference system:', srsError);
      projectionName = 'EPSG:4326'; // Default to WGS84
    }

    // Get the geotransform (affine transformation coefficients)
    let geoTransform;
    try {
      geoTransform = dataset.geoTransform;
      if (!geoTransform || !Array.isArray(geoTransform) || geoTransform.length !== 6) {
        throw new Error('Invalid geoTransform array');
      }
      console.log('GeoTransform:', geoTransform);
    } catch (transformError) {
      console.error('Error reading geoTransform:', transformError);
      throw new Error(`Invalid geoTransform data: ${transformError.message}`);
    }

    // Calculate the bounds based on the geotransform
    let bounds;
    try {
      // Initial bounds calculation (non-rotated case)
      bounds = {
        west: geoTransform[0],
        east: geoTransform[0] + width * geoTransform[1],
        north: geoTransform[3],
        south: geoTransform[3] + height * geoTransform[5]
      };

      // Check for rotation or skew in the geotransform
      if (Math.abs(geoTransform[2]) > 1e-10 || Math.abs(geoTransform[4]) > 1e-10) {
        console.log('GeoTIFF has rotation/skew component. Calculating accurate bounds.');

        // For rotated/skewed images, calculate the actual corner coordinates
        const corners = [
          // Top-left
          [0, 0],
          // Top-right
          [width, 0],
          // Bottom-right
          [width, height],
          // Bottom-left
          [0, height]
        ].map(point => {
          const [pixel, line] = point;
          const x = geoTransform[0] + pixel * geoTransform[1] + line * geoTransform[2];
          const y = geoTransform[3] + pixel * geoTransform[4] + line * geoTransform[5];
          return [x, y];
        });

        // Recalculate bounds from corners
        bounds = {
          west: Math.min(...corners.map(c => c[0])),
          east: Math.max(...corners.map(c => c[0])),
          north: Math.max(...corners.map(c => c[1])),
          south: Math.min(...corners.map(c => c[1]))
        };
      }

      console.log('Calculated bounds:', JSON.stringify(bounds, null, 2));

      // Validate bounds
      if (Math.abs(bounds.north - bounds.south) < 1e-10 ||
        Math.abs(bounds.east - bounds.west) < 1e-10) {
        throw new Error('Degenerate bounds - image may be too small or invalid');
      }

    } catch (boundsError) {
      console.error('Error calculating bounds:', boundsError);
      throw new Error(`Failed to calculate image bounds: ${boundsError.message}`);
    }

    // Get metadata tags - simplified to avoid driver metadata issues
    const metadata = {};
    try {
      // Try to get basic metadata directly from the dataset
      try {
        const description = dataset.getDescription();
        if (description) metadata.description = description;
      } catch (e) { /* Ignore */ }

      // Try to get metadata from common domains
      const commonDomains = ['', 'IMAGE_STRUCTURE', 'SUBDATASETS'];

      for (const domain of commonDomains) {
        try {
          const tags = dataset.getMetadata(domain);
          if (tags && Object.keys(tags).length > 0) {
            metadata[domain || 'DEFAULT'] = tags;
          }
        } catch (e) { /* Ignore */ }
      }

      if (Object.keys(metadata).length > 0) {
        console.log('Extracted metadata:', JSON.stringify(metadata, null, 2));
      } else {
        console.log('No metadata found in GeoTIFF');
      }

    } catch (metaError) {
      console.warn('Error reading metadata:', metaError);
      // Continue even if metadata reading fails
    }

    // Return the complete geoData object
    const geoData = {
      bounds: bounds,
      projection: projectionName,
      pixelSize: {
        x: Math.abs(geoTransform[1]),
        y: Math.abs(geoTransform[5])
      },
      dimensions: {
        width: width,
        height: height
      },
      geoTransform: geoTransform,
      isGeoreferenced: true,
      format: 'tiff',
      metadata: metadata
    };

    console.log('Successfully extracted GeoTIFF metadata');

    // Close the dataset to free resources
    try {
      if (dataset) {
        dataset.close();
        console.log('Closed GDAL dataset');
      }
    } catch (closeError) {
      console.warn('Error closing GDAL dataset:', closeError);
      // Continue even if close fails
    }

    // Validate the extracted data
    if (!isValidGeoData(geoData)) {
      const errorMsg = 'Extracted GeoTIFF data failed validation';
      console.warn(errorMsg);
      throw new Error(errorMsg);
    }

    return geoData;

  } catch (error) {
    console.error('Error in extractGeoTiffMetadata:', error);

    // Ensure dataset is closed even if an error occurred
    try {
      if (dataset) {
        dataset.close();
        console.log('Closed GDAL dataset after error');
      }
    } catch (closeError) {
      console.warn('Error closing GDAL dataset after error:', closeError);
    }

    // Re-throw the error with more context
    const errorMessage = error instanceof Error ? error.message : String(error);
    throw new Error(`Failed to process GeoTIFF: ${errorMessage}`);
  }
}

// Helper function to convert GeoTIFF to web-compatible format
async function processGeoTiffForWeb(inputPath, outputPath) {
  try {
    console.log('Converting GeoTIFF to web format:', inputPath, '->', outputPath);

    // Convert TIFF to PNG for web display while preserving quality
    await sharp(inputPath)
      .png({ quality: 90, compressionLevel: 6 })
      .toFile(outputPath);

    console.log('Successfully converted GeoTIFF to PNG');
    return true;
  } catch (error) {
    console.error('Error converting GeoTIFF:', error);
    return false;
  }
}

// Helper function to preprocess image for better OCR accuracy
async function preprocessForOCR(inputPath, outputPath) {
  try {
    console.log('Preprocessing for cadastral map OCR (no upscaling):', inputPath, '->', outputPath);

    const metadata = await sharp(inputPath).metadata();
    console.log(`Original image: ${metadata.width}x${metadata.height}`);

    // Preprocessing without resizing/upscaling to match displayed image size
    await sharp(inputPath)
      .sharpen({ sigma: 1.0, flat: 1.0, jagged: 2.0 })  // Sharpen text
      .normalize()                                        // Improve contrast
      .png({ quality: 100, compressionLevel: 0 })        // Lossless PNG
      .toFile(outputPath);

    console.log('Preprocessing completed (no upscaling) for cadastral map');
    return outputPath;
  } catch (error) {
    console.error('Error in enhanced preprocessing:', error);
    throw error;
  }
}

// Lazy initializer for Guten OCR (Node)
let gutenOcr = null;
async function getGutenOcr() {
  if (gutenOcr) return gutenOcr;
  try {
    // Dynamic import to work in CommonJS
    const mod = await import('@gutenye/ocr-node');
    const Ocr = mod?.default || mod;
    const isDebug = String(process.env.GUTEN_OCR_DEBUG || '').toLowerCase();
    const debug = isDebug === '1' || isDebug === 'true' || isDebug === 'yes';
    const debugDir = process.env.GUTEN_OCR_DEBUG_DIR;
    gutenOcr = await Ocr.create({
      isDebug: debug,
      debugOutputDir: debugDir
    });
    console.log('Guten OCR initialized');
    return gutenOcr;
  } catch (err) {
    console.error('Failed to initialize Guten OCR:', err);
    throw err;
  }
}

// Helper function to run OCR on an image and extract house numbers
// If targetSize is provided, bbox scaling will map detections to that size.
async function runOCR(imagePath, targetSize /* { width, height } */) {
  try {
    const ocr = await getGutenOcr();
    // Run detection on the preprocessed image path
    const result = await ocr.detect(imagePath);

    // Read image size to rescale boxes
    const meta = await sharp(imagePath).metadata();
    const baseW = targetSize?.width || meta.width || 0;
    const baseH = targetSize?.height || meta.height || 0;
    const resizedW = result?.resizedImageWidth || baseW;
    const resizedH = result?.resizedImageHeight || baseH;
    const scaleX = resizedW ? (baseW / resizedW) : 1;
    const scaleY = resizedH ? (baseH / resizedH) : 1;

    const words = (result?.texts || []).map((line) => {
      const left = line?.frame?.left || 0;
      const top = line?.frame?.top || 0;
      const width = line?.frame?.width || 0;
      const height = line?.frame?.height || 0;
      const x0 = left * scaleX;
      const y0 = top * scaleY;
      const x1 = (left + width) * scaleX;
      const y1 = (top + height) * scaleY;
      return {
        text: String(line?.text || '').trim(),
        confidence: Math.round(((line?.score ?? 0) * 100)),
        approach: 1,
        bbox: { x0, y0, x1, y1 }
      };
    });

    console.log(`Guten OCR completed with ${words.length} detections`);
    return { words };
  } catch (error) {
    console.error('Error running Guten OCR:', error);
    throw error;
  }
}

// Routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Helper function to clean up temporary files
const cleanupFiles = async (filePaths) => {
  for (const filePath of filePaths) {
    try {
      if (fs.existsSync(filePath)) {
        await fs.promises.unlink(filePath);
        console.log('Cleaned up temporary file:', filePath);
      }
    } catch (err) {
      console.error('Error cleaning up file', filePath, ':', err);
    }
  }
};

app.post('/upload', upload.single('cadastralMap'), async (req, res) => {
  const startTime = Date.now();
  const tempFiles = [];
  let originalFilePath;

  try {
    // Log the upload request
    console.log('Upload request received, file:', req.file?.filename);

    // Validate file exists in the request
    if (!req.file) {
      console.error('No file in upload request');
      return res.status(400).json({
        success: false,
        error: 'No file uploaded. Please select a file to upload.'
      });
    }

    // Set up file paths
    originalFilePath = path.join(__dirname, 'public', 'uploads', req.file.filename);
    tempFiles.push(originalFilePath);

    // Auto-detect GeoTIFF if not explicitly specified
    let isGeoTiff = req.body.isGeoTiff === 'true' ||
      req.file.originalname.toLowerCase().endsWith('.tif') ||
      req.file.originalname.toLowerCase().endsWith('.tiff') ||
      req.file.mimetype === 'image/tiff';

    console.log(`Processing ${isGeoTiff ? 'GeoTIFF' : 'image'} file:`, {
      filename: req.file.filename,
      originalname: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size
    });

    // Verify file exists and is accessible
    try {
      const stats = await fs.promises.stat(originalFilePath);
      if (stats.size === 0) {
        throw new Error('Uploaded file is empty');
      }
      console.log(`File verified: ${stats.size} bytes, last modified: ${stats.mtime}`);
    } catch (err) {
      console.error('File verification failed:', err);
      return res.status(500).json({
        success: false,
        error: `File verification failed: ${err.message}`
      });
    }

    let geoData = null;
    let displayPath = `/uploads/${req.file.filename}`;
    let processedFilePath;

    // Process GeoTIFF files
    if (isGeoTiff) {
      try {
        console.log('Starting GeoTIFF processing...');
        const processStart = Date.now();

        // Extract GeoTIFF metadata
        geoData = await extractGeoTiffMetadata(originalFilePath);

        if (!geoData) {
          throw new Error('Failed to extract GeoTIFF metadata');
        }

        console.log('GeoTIFF metadata extracted successfully:', {
          dimensions: geoData.dimensions,
          bounds: geoData.bounds,
          projection: geoData.projection,
          processingTime: `${(Date.now() - processStart) / 1000}s`
        });

        // Convert GeoTIFF to PNG for web display
        const pngFileName = req.file.filename.replace(/\.(tif|tiff)$/i, '.png');
        const pngFilePath = path.join(__dirname, 'public', 'uploads', pngFileName);

        try {
          // Process the GeoTIFF and convert to PNG
          const conversionSuccess = await processGeoTiffForWeb(originalFilePath, pngFilePath);

          if (conversionSuccess) {
            console.log('Successfully converted GeoTIFF to PNG:', pngFilePath);
            displayPath = `/uploads/${pngFileName}`;
            processedFilePath = pngFilePath;
            tempFiles.push(pngFilePath);
          } else {
            console.warn('GeoTIFF conversion failed, using original file format');
            isGeoTiff = false;
          }
        } catch (conversionError) {
          console.warn('Error during GeoTIFF conversion:', conversionError);
          isGeoTiff = false;
        }

      } catch (geoError) {
        console.error('Error processing GeoTIFF:', geoError);
        // If GeoTIFF processing fails, fall back to regular image handling
        isGeoTiff = false;
        geoData = null;
      }
    }

    try {
      // Prepare the response
      const response = {
        success: true,
        filename: req.file.filename,
        path: displayPath,
        originalPath: `/uploads/${req.file.filename}`,
        isGeoTiff: isGeoTiff && geoData !== null,
        geoData: geoData,
        processingTime: `${(Date.now() - startTime) / 1000}s`
      };

      // Send the response
      res.json(response);

      // Clean up original file if we have a processed version
      if (processedFilePath && processedFilePath !== originalFilePath) {
        setTimeout(() => cleanupFiles([originalFilePath]), 5000);
      }

    } catch (error) {
      console.error('Error sending response:', error);
      throw error; // Will be caught by the outer catch
    }

  } catch (error) {
    console.error('Upload processing error:', error);
    // Clean up any temporary files on error
    await cleanupFiles(tempFiles);

    const statusCode = error.statusCode || 500;
    const errorMessage = error.message || 'Internal server error';

    res.status(statusCode).json({
      success: false,
      error: errorMessage,
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// Split image endpoint - Enhanced with parallel processing and better validation
app.post('/split-image', express.json(), async (req, res) => {
  const startTime = Date.now();
  const tempFiles = [];

  try {
    console.log('Split image request received:', req.body);

    const { filename, splitRatio, direction, bounds, rotation } = req.body;

    // Enhanced validation
    if (!filename || splitRatio === undefined || !direction) {
      return res.status(400).json({
        success: false,
        error: 'Missing required parameters: filename, splitRatio, direction'
      });
    }

    // Sanitize filename to prevent path traversal
    const sanitizedFilename = path.basename(filename);
    if (sanitizedFilename !== filename) {
      return res.status(400).json({
        success: false,
        error: 'Invalid filename'
      });
    }

    // Validate split ratio
    if (splitRatio < 0.05 || splitRatio > 0.95) {
      return res.status(400).json({
        success: false,
        error: 'Split ratio must be between 0.05 and 0.95'
      });
    }

    // Validate direction
    if (!['horizontal', 'vertical'].includes(direction)) {
      return res.status(400).json({
        success: false,
        error: 'Direction must be horizontal or vertical'
      });
    }

    const inputPath = path.join(__dirname, 'public', 'uploads', sanitizedFilename);

    // Verify input file exists and check size
    let stats;
    try {
      await fs.promises.access(inputPath, fs.constants.R_OK);
      stats = await fs.promises.stat(inputPath);

      // Check file size (max 200MB)
      const MAX_FILE_SIZE = 200 * 1024 * 1024;
      if (stats.size > MAX_FILE_SIZE) {
        return res.status(413).json({
          success: false,
          error: 'File too large (max 200MB)'
        });
      }
    } catch (err) {
      return res.status(404).json({
        success: false,
        error: 'Input file not found'
      });
    }

    // Get image metadata
    const metadata = await sharp(inputPath).metadata();
    const width = metadata.width;
    const height = metadata.height;

    console.log(`Original image dimensions: ${width}x${height}`);
    console.log(`Split ratio: ${splitRatio}, Direction: ${direction}`);

    // Calculate split dimensions
    let part1Region, part2Region;

    if (direction === 'vertical') {
      // Split vertically (left/right)
      const splitX = Math.floor(width * splitRatio);

      part1Region = { left: 0, top: 0, width: splitX, height: height };
      part2Region = { left: splitX, top: 0, width: width - splitX, height: height };
    } else {
      // Split horizontally (top/bottom)
      const splitY = Math.floor(height * splitRatio);

      part1Region = { left: 0, top: 0, width: width, height: splitY };
      part2Region = { left: 0, top: splitY, width: width, height: height - splitY };
    }

    // Generate new filenames with descriptive names
    const timestamp = Date.now();
    const ext = path.extname(sanitizedFilename);
    const nameBody = path.basename(sanitizedFilename, ext);

    const directionLabel = direction === 'horizontal' ? 'top' : 'left';
    const directionLabel2 = direction === 'horizontal' ? 'bottom' : 'right';

    const part1Filename = `${nameBody}_${directionLabel}_${timestamp}${ext}`;
    const part2Filename = `${nameBody}_${directionLabel2}_${timestamp}${ext}`;

    const part1Path = path.join(__dirname, 'public', 'uploads', part1Filename);
    const part2Path = path.join(__dirname, 'public', 'uploads', part2Filename);

    // Track temp files for cleanup on error
    tempFiles.push(part1Path, part2Path);

    console.log(`Splitting image...`);
    console.log(`Part 1 (${directionLabel}): ${JSON.stringify(part1Region)} -> ${part1Filename}`);
    console.log(`Part 2 (${directionLabel2}): ${JSON.stringify(part2Region)} -> ${part2Filename}`);

    // PARALLEL PROCESSING - Extract both parts simultaneously (40-50% faster)
    await Promise.all([
      sharp(inputPath)
        .extract(part1Region)
        .toFile(part1Path),
      sharp(inputPath)
        .extract(part2Region)
        .toFile(part2Path)
    ]);

    const processingTime = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`✅ Split complete in ${processingTime}s`);

    res.json({
      success: true,
      parts: [
        {
          filename: part1Filename,
          path: `/uploads/${part1Filename}`,
          originalPath: `/uploads/${part1Filename}`,
          region: part1Region,
          label: directionLabel,
          dimensions: { width: part1Region.width, height: part1Region.height }
        },
        {
          filename: part2Filename,
          path: `/uploads/${part2Filename}`,
          originalPath: `/uploads/${part2Filename}`,
          region: part2Region,
          label: directionLabel2,
          dimensions: { width: part2Region.width, height: part2Region.height }
        }
      ],
      originalBounds: bounds || null,
      originalRotation: rotation || 0,
      processingTime: `${processingTime}s`,
      originalDimensions: { width, height }
    });

  } catch (error) {
    console.error('Split image error:', error);

    // Cleanup partial files on error
    for (const file of tempFiles) {
      try {
        await fs.promises.unlink(file);
        console.log(`Cleaned up: ${file}`);
      } catch (cleanupError) {
        // Ignore cleanup errors
      }
    }

    res.status(500).json({
      success: false,
      error: 'Failed to split image. Please try again.'
    });
  }
});

// OCR endpoint for on-demand processing
app.post('/ocr', express.json(), async (req, res) => {
  const startTime = Date.now();
  const tempFiles = [];

  try {
    console.log('OCR request received:', req.body);

    const { filename } = req.body;
    if (!filename) {
      return res.status(400).json({
        success: false,
        error: 'Filename is required'
      });
    }

    // Construct file paths
    const inputPath = path.join(__dirname, 'public', 'uploads', filename);
    const ocrPrepPath = inputPath.replace(/\.(tif|tiff|png|jpe?g)$/i, '_ocr.png');
    tempFiles.push(ocrPrepPath);

    console.log('Looking for input file:', inputPath);
    console.log('Filename received:', filename);

    // Verify input file exists
    try {
      await fs.promises.access(inputPath, fs.constants.R_OK);
      console.log('Input file found and accessible');
    } catch (err) {
      console.error('Input file not accessible:', inputPath);
      console.error('Error details:', err.message);

      // List available files for debugging
      try {
        const uploadsDir = path.join(__dirname, 'public', 'uploads');
        const files = await fs.promises.readdir(uploadsDir);
        console.log('Available files in uploads directory:', files.filter(f => f.includes('UNITE17')).slice(0, 5));
      } catch (listErr) {
        console.error('Could not list uploads directory:', listErr.message);
      }

      return res.status(404).json({
        success: false,
        error: 'Input file not found or not accessible'
      });
    }

    console.log('Processing OCR for file:', inputPath);

    // Preprocess image for better OCR
    await preprocessForOCR(inputPath, ocrPrepPath);

    // Get image metadata
    const metadata = await sharp(ocrPrepPath).metadata();
    const imageSize = {
      width: metadata.width,
      height: metadata.height
    };

    // Robust detection with retries on smaller sizes if needed
    async function detectWithRetries(prepPath, origSize) {
      const MAX_SIDE = 2048; // tighter safety cap for reliability
      const attempts = [];
      // Attempt 0: cap at MAX_SIDE
      const capScale = Math.min(
        (origSize.width && origSize.width > 0) ? MAX_SIDE / origSize.width : 1,
        (origSize.height && origSize.height > 0) ? MAX_SIDE / origSize.height : 1
      );
      attempts.push(Math.min(1, capScale));
      // Additional smaller scales
      attempts.push(0.5, 0.33, 0.25, 0.2);

      let lastError = null;
      for (let i = 0; i < attempts.length; i++) {
        try {
          const scale = attempts[i];
          let detPath = prepPath;
          if (scale < 1) {
            const w = Math.max(1, Math.round(origSize.width * scale));
            const h = Math.max(1, Math.round(origSize.height * scale));
            const smallPath = prepPath.replace(/_ocr\.png$/i, `_ocr_try${i}_${w}x${h}.png`);
            await sharp(prepPath)
              .resize({ width: w, height: h, fit: 'inside', withoutEnlargement: true })
              .png({ quality: 100, compressionLevel: 0 })
              .toFile(smallPath);
            tempFiles.push(smallPath);
            detPath = smallPath;
            console.log(`OCR attempt ${i + 1}/${attempts.length}: resized to ${w}x${h}`);
          } else {
            console.log(`OCR attempt ${i + 1}/${attempts.length}: using original preprocessed size ${origSize.width}x${origSize.height}`);
          }
          const res = await runOCR(detPath, { width: origSize.width, height: origSize.height });
          return res;
        } catch (err) {
          lastError = err;
          const msg = (err && err.message) ? err.message : String(err);
          console.warn(`OCR attempt ${i + 1} failed: ${msg}`);
          // Retry on size-related errors
          if (/invalid array length/i.test(msg) || /onnx/i.test(msg)) {
            continue;
          }
          // Other errors: no further retries
          break;
        }
      }
      throw lastError || new Error('OCR failed after retries');
    }

    // Run OCR with retries and scale mapping back to original preprocessed size
    const ocrResult = await detectWithRetries(ocrPrepPath, imageSize);

    // ULTRA-PERMISSIVE filtering for cadastral maps
    let candidateNumbers = ocrResult.words
      .filter(w => w.confidence >= 1)  // Accept almost any confidence
      .filter(w => {
        const text = w.text.trim();
        // Accept anything that contains digits
        return /\d/.test(text) && text.length <= 5;  // Contains at least one digit, max 5 chars
      })
      .filter(w => {
        const text = w.text.trim();
        // Remove only obvious non-numbers
        const excludeWords = ['MER', 'VILLE', 'DAKAR', 'COMMUNE', 'ARRONDISSEMENT', 'PARCELLES', 'ASSAINIES', 'DESIGN', 'DIRECTIQUE'];
        return !excludeWords.includes(text.toUpperCase());
      })
      .filter(w => {
        // Accept very small bounding boxes too
        const width = w.bbox.x1 - w.bbox.x0;
        const height = w.bbox.y1 - w.bbox.y0;
        return width >= 3 && height >= 3; // Very small minimum
      });

    // Remove duplicates that are too close to each other
    const houseNumbers = candidateNumbers.filter(w => {
      const text = w.text.trim();
      const center = { x: (w.bbox.x0 + w.bbox.x1) / 2, y: (w.bbox.y0 + w.bbox.y1) / 2 };

      // Check if there's already a similar number nearby
      const existingIndex = candidateNumbers.findIndex(existing => {
        if (existing === w) return false; // Skip self
        const existingCenter = { x: (existing.bbox.x0 + existing.bbox.x1) / 2, y: (existing.bbox.y0 + existing.bbox.y1) / 2 };
        return existing.text.trim() === text &&
          Math.abs(existingCenter.x - center.x) < 30 &&
          Math.abs(existingCenter.y - center.y) < 30;
      });

      return existingIndex === -1 || candidateNumbers.indexOf(w) < existingIndex; // Keep first occurrence
    })
      .map(w => ({
        text: w.text.toUpperCase(),
        confidence: Math.round(w.confidence),
        bbox: w.bbox,
        center: {
          x: (w.bbox.x0 + w.bbox.x1) / 2,
          y: (w.bbox.y0 + w.bbox.y1) / 2
        }
      }));

    console.log(`AGGRESSIVE OCR found ${ocrResult.words.length} words, ${houseNumbers.length} potential house numbers`);

    // AGGRESSIVE OCR debug logging
    console.log('AGGRESSIVE OCR Debug Info:', {
      totalWordsFound: ocrResult.words.length,
      afterConfidenceFilter: ocrResult.words.filter(w => w.confidence >= 1).length,
      afterPatternFilter: candidateNumbers.length,
      finalHouseNumbers: houseNumbers.length,
      approachBreakdown: {
        approach1: ocrResult.words.filter(w => w.approach === 1).length,
        approach2: ocrResult.words.filter(w => w.approach === 2).length,
        approach3: ocrResult.words.filter(w => w.approach === 3).length,
        approach4: ocrResult.words.filter(w => w.approach === 4).length
      },
      sampleDetections: ocrResult.words.slice(0, 30).map(w => ({
        text: w.text,
        confidence: w.confidence,
        approach: w.approach,
        size: `${w.bbox.x1 - w.bbox.x0}x${w.bbox.y1 - w.bbox.y0}`
      }))
    });

    // Log performance stats for mass processing
    console.log(`Mass processing stats:
      - Image size: ${imageSize.width}x${imageSize.height}
      - Processing time: ${(Date.now() - startTime) / 1000}s
      - Detection rate: ${(houseNumbers.length / (metadata.width * metadata.height) * 1000000).toFixed(2)} numbers per megapixel
      - Efficiency: ${houseNumbers.length > 0 ? ((houseNumbers.length / ocrResult.words.length) * 100).toFixed(1) : 0}% valid detections`);

    // Send response
    res.json({
      success: true,
      words: ocrResult.words,
      houseNumbers: houseNumbers,
      imageSize: imageSize,
      processingTime: `${(Date.now() - startTime) / 1000}s`,
      stats: {
        totalWords: ocrResult.words.length,
        houseNumbers: houseNumbers.length,
        avgConfidence: houseNumbers.length > 0
          ? Math.round(houseNumbers.reduce((sum, w) => sum + w.confidence, 0) / houseNumbers.length)
          : 0
      }
    });

    // Clean up temporary files after a delay
    setTimeout(() => {
      tempFiles.forEach(file => {
        try {
          if (fs.existsSync(file)) {
            fs.unlinkSync(file);
            console.log('Cleaned up OCR temp file:', file);
          }
        } catch (err) {
          console.warn('Error cleaning up OCR temp file:', file, err);
        }
      });
    }, 30000); // 30 seconds delay

  } catch (error) {
    console.error('OCR processing error:', error);

    // Clean up temp files on error
    tempFiles.forEach(file => {
      try {
        if (fs.existsSync(file)) {
          fs.unlinkSync(file);
        }
      } catch (err) {
        console.warn('Error cleaning up temp file on error:', file, err);
      }
    });

    res.status(500).json({
      success: false,
      error: error.message || 'OCR processing failed',
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Proxy endpoint for Yandex Geocoding API to avoid CORS issues
app.get('/api/geocode', async (req, res) => {
  try {
    const { apikey, lat, lng } = req.query;

    if (!apikey || !lat || !lng) {
      return res.status(400).json({
        success: false,
        error: 'Missing required parameters: apikey, lat, lng'
      });
    }

    // Construct Yandex API URL
    const url = `https://geocode-maps.yandex.ru/1.x/?apikey=${apikey}&geocode=${lng},${lat}&format=json&kind=street&results=1`;

    console.log(`Proxying geocode request for lat=${lat}, lng=${lng}`);

    // Make request to Yandex API from server (no CORS issues)
    const fetch = (await import('node-fetch')).default;
    const response = await fetch(url);

    if (!response.ok) {
      return res.status(response.status).json({
        success: false,
        error: `Yandex API error: ${response.statusText}`
      });
    }

    const data = await response.json();
    res.json(data);

  } catch (error) {
    console.error('Geocoding proxy error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch geocoding data'
    });
  }
});

// Endpoint to get used OSM IDs
app.get('/api/osm-ids', (req, res) => {
  const idsPath = path.join(__dirname, 'used_osm_ids.json');
  if (fs.existsSync(idsPath)) {
    fs.readFile(idsPath, 'utf8', (err, data) => {
      if (err) {
        console.error('Error reading used_osm_ids.json:', err);
        return res.status(500).json({ error: 'Failed to read IDs' });
      }
      try {
        const ids = JSON.parse(data);
        res.json(ids);
      } catch (parseErr) {
        console.error('Error parsing used_osm_ids.json:', parseErr);
        res.json([]); // Return empty if corrupt
      }
    });
  } else {
    res.json([]);
  }
});

// Endpoint to save new OSM IDs
app.post('/api/osm-ids', (req, res) => {
  const newIds = req.body.ids;
  if (!Array.isArray(newIds)) {
    return res.status(400).json({ error: 'Invalid data format. Expected array of IDs.' });
  }

  const idsPath = path.join(__dirname, 'used_osm_ids.json');
  let currentIds = [];

  if (fs.existsSync(idsPath)) {
    try {
      const fileContent = fs.readFileSync(idsPath, 'utf8');
      currentIds = JSON.parse(fileContent);
    } catch (err) {
      console.error('Error reading existing IDs:', err);
      // Proceed with empty array if read fails
    }
  }

  // Merge and deduplicate
  const updatedIds = [...new Set([...currentIds, ...newIds])];

  fs.writeFile(idsPath, JSON.stringify(updatedIds), (err) => {
    if (err) {
      console.error('Error writing used_osm_ids.json:', err);
      return res.status(500).json({ error: 'Failed to save IDs' });
    }
    res.json({ success: true, count: updatedIds.length });
  });
});

// Error handling middleware
app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File too large. Maximum size is 50MB.' });
    }
  }

  console.error('Server error:', error);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`🗺️  Enhanced Cadastral Map Georeferencer Server`);
  console.log(`📍 Server running on http://localhost:${PORT}`);
  console.log(`🌍 GeoTIFF support enabled with Sharp processing`);
  console.log(`📁 Upload directory: ${uploadsDir}`);
});