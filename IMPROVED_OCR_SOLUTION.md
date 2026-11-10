# 🔧 **Improved OCR Solution for Cadastral Maps**

## 🚨 **Problems with Current OCR**

Looking at your cadastral map image, I identified these issues:

### **Image Analysis:**
- **Map Type**: Cadastral plot map with numbered parcels (1-234+)
- **Number Distribution**: Small numbers scattered across the entire image
- **Text Size**: Very small numbers in individual plot boxes
- **Background**: Complex with lines, borders, and varying contrast
- **Layout**: Grid-like structure with numbers in separate cells

### **Current OCR Issues:**
1. **Wrong page segmentation** - treats image as single text block
2. **Poor preprocessing** - no image enhancement
3. **Restrictive filtering** - excludes valid 3-digit numbers
4. **Inadequate confidence threshold** - too high for small text
5. **Wrong exclusion list** - blocks "UNITE" which appears in your map

## ✅ **Improved OCR Configuration**

### **1. Better Tesseract Settings**
```javascript
await worker.setParameters({
    tessedit_pageseg_mode: '11',        // Sparse text - perfect for scattered numbers
    tessedit_char_whitelist: '0123456789', // Numbers only for better accuracy
    tessedit_ocr_engine_mode: '1',      // Neural nets LSTM engine
    classify_enable_learning: '0',       // Disable learning
    textord_really_old_xheight: '1',    // Better for small text
    textord_min_linesize: '2.5',        // Handle very small text
    textord_tabfind_show_vlines: '0',   // Ignore vertical lines
    textord_tabfind_show_hlines: '0',   // Ignore horizontal lines
    preserve_interword_spaces: '0',     // Don't preserve spaces
    user_defined_dpi: '300'             // Higher DPI for small text
});
```

### **2. Enhanced Image Preprocessing**
```javascript
async function preprocessForOCR(inputPath, outputPath) {
    try {
        console.log('Enhanced preprocessing for cadastral map OCR:', inputPath);
        
        const metadata = await sharp(inputPath).metadata();
        console.log(`Original image: ${metadata.width}x${metadata.height}`);
        
        // Enhanced preprocessing for cadastral maps
        await sharp(inputPath)
            .resize(metadata.width * 2, metadata.height * 2, { // 2x upscale
                kernel: sharp.kernel.lanczos3,
                fit: 'fill'
            })
            .sharpen({ sigma: 1.0, flat: 1.0, jagged: 2.0 })  // Sharpen text
            .normalize()                                        // Improve contrast
            .threshold(128)                                     // Convert to pure B&W
            .png({ quality: 100, compressionLevel: 0 })        // Lossless PNG
            .toFile(outputPath);
        
        console.log('Enhanced preprocessing completed for cadastral map');
        return outputPath;
    } catch (error) {
        console.error('Error in enhanced preprocessing:', error);
        throw error;
    }
}
```

### **3. Improved Filtering Logic**
```javascript
// More permissive filtering for cadastral maps
let candidateNumbers = ocrResult.words
    .filter(w => w.confidence >= 15)  // Lower threshold for small text
    .filter(w => {
        const text = w.text.trim();
        // Accept all reasonable number patterns for cadastral maps
        return /^\d{1,3}$/.test(text) ||              // 1-3 digit numbers: 1, 23, 234
               /^\d{1,3}[A-Z]?$/.test(text) ||        // Numbers with optional letter: 23A
               /^[A-Z]?\d{1,3}$/.test(text);          // Optional letter + numbers: A23
    })
    .filter(w => {
        const text = w.text.trim();
        // Remove only obvious non-house-numbers (but keep UNITE numbers)
        const excludeWords = ['PLACE', 'PUBLIQUE', 'ECOLE', 'MOSQUEE', 'PRIMAIRE', 'MER'];
        return !excludeWords.includes(text.toUpperCase());
    })
    .filter(w => {
        const num = parseInt(w.text.trim());
        // Accept wider range for cadastral plots (1-999)
        return !isNaN(num) ? (num >= 1 && num <= 999) : w.text.length <= 4;
    })
    .filter(w => {
        // Filter out very small bounding boxes (likely noise)
        const width = w.bbox.x1 - w.bbox.x0;
        const height = w.bbox.y1 - w.bbox.y0;
        return width >= 8 && height >= 8; // Minimum size threshold
    });
```

### **4. Debug Logging**
```javascript
// Enhanced debug logging
console.log('OCR Debug Info:', {
    totalWordsFound: ocrResult.words.length,
    afterConfidenceFilter: ocrResult.words.filter(w => w.confidence >= 15).length,
    afterPatternFilter: candidateNumbers.length,
    sampleWords: ocrResult.words.slice(0, 10).map(w => ({
        text: w.text,
        confidence: w.confidence,
        bbox: w.bbox
    }))
});
```

## 🛠️ **Implementation**

Replace the current OCR functions in `server.js`:

### **Step 1: Update runOCR function**
```javascript
async function runOCR(imagePath) {
    let worker;
    try {
        console.log('Running enhanced OCR for cadastral map:', imagePath);
        
        // Create Tesseract worker
        worker = await createWorker('eng');
        
        // Enhanced OCR parameters for cadastral maps
        await worker.setParameters({
            tessedit_pageseg_mode: '11',        // Sparse text - perfect for scattered numbers
            tessedit_char_whitelist: '0123456789', // Numbers only
            tessedit_ocr_engine_mode: '1',      // Neural nets LSTM engine
            classify_enable_learning: '0',       // Disable learning
            textord_really_old_xheight: '1',    // Better for small text
            textord_min_linesize: '2.5',        // Handle very small text
            preserve_interword_spaces: '0',     // Don't preserve spaces
            user_defined_dpi: '300'             // Higher DPI for small text
        });

        const { data } = await worker.recognize(imagePath);
        
        // Process and filter words
        const words = (data.words || []).map(w => ({
            text: w.text.trim(),
            confidence: w.confidence,
            bbox: { 
                x0: w.bbox.x0, 
                y0: w.bbox.y0, 
                x1: w.bbox.x1, 
                y1: w.bbox.y1 
            }
        }));
        
        console.log(`Enhanced OCR completed. Found ${words.length} text elements`);
        
        // Debug: Log sample detections
        console.log('Sample OCR detections:', words.slice(0, 20).map(w => 
            `"${w.text}" (${w.confidence}%)`
        ));
        
        return { words };
        
    } catch (error) {
        console.error('Error running enhanced OCR:', error);
        throw error;
    } finally {
        if (worker) {
            try {
                await worker.terminate();
                console.log('OCR worker terminated');
            } catch (e) {
                console.warn('Error terminating OCR worker:', e);
            }
        }
    }
}
```

### **Step 2: Update preprocessing function**
```javascript
async function preprocessForOCR(inputPath, outputPath) {
    try {
        console.log('Enhanced preprocessing for cadastral map OCR:', inputPath);
        
        const metadata = await sharp(inputPath).metadata();
        console.log(`Original image: ${metadata.width}x${metadata.height}`);
        
        // Enhanced preprocessing for cadastral maps
        await sharp(inputPath)
            .resize(metadata.width * 2, metadata.height * 2, { // 2x upscale
                kernel: sharp.kernel.lanczos3,
                fit: 'fill'
            })
            .sharpen({ sigma: 1.0, flat: 1.0, jagged: 2.0 })  // Sharpen text
            .normalize()                                        // Improve contrast
            .threshold(128)                                     // Convert to pure B&W
            .png({ quality: 100, compressionLevel: 0 })        // Lossless PNG
            .toFile(outputPath);
        
        console.log('Enhanced preprocessing completed for cadastral map');
        return outputPath;
    } catch (error) {
        console.error('Error in enhanced preprocessing:', error);
        throw error;
    }
}
```

### **Step 3: Update filtering logic**
Replace the filtering section in the `/ocr` endpoint:

```javascript
// Enhanced filtering for cadastral maps
let candidateNumbers = ocrResult.words
    .filter(w => w.confidence >= 15)  // Lower threshold for small text
    .filter(w => {
        const text = w.text.trim();
        // Accept all reasonable number patterns for cadastral maps
        return /^\d{1,3}$/.test(text) ||              // 1-3 digit numbers: 1, 23, 234
               /^\d{1,3}[A-Z]?$/.test(text) ||        // Numbers with optional letter: 23A
               /^[A-Z]?\d{1,3}$/.test(text);          // Optional letter + numbers: A23
    })
    .filter(w => {
        const text = w.text.trim();
        // Remove only obvious non-house-numbers
        const excludeWords = ['PLACE', 'PUBLIQUE', 'ECOLE', 'MOSQUEE', 'PRIMAIRE', 'MER', 'VILLE', 'DAKAR'];
        return !excludeWords.includes(text.toUpperCase());
    })
    .filter(w => {
        const num = parseInt(w.text.trim());
        // Accept wider range for cadastral plots (1-999)
        return !isNaN(num) ? (num >= 1 && num <= 999) : w.text.length <= 4;
    })
    .filter(w => {
        // Filter out very small bounding boxes (likely noise)
        const width = w.bbox.x1 - w.bbox.x0;
        const height = w.bbox.y1 - w.bbox.y0;
        return width >= 8 && height >= 8; // Minimum size threshold
    });

// Enhanced debug logging
console.log('Enhanced OCR Debug Info:', {
    totalWordsFound: ocrResult.words.length,
    afterConfidenceFilter: ocrResult.words.filter(w => w.confidence >= 15).length,
    afterPatternFilter: candidateNumbers.length,
    sampleDetections: ocrResult.words.slice(0, 20).map(w => ({
        text: w.text,
        confidence: w.confidence,
        size: `${w.bbox.x1 - w.bbox.x0}x${w.bbox.y1 - w.bbox.y0}`
    }))
});
```

## 🎯 **Expected Results**

With these improvements, your cadastral map should detect:
- **Plot numbers**: 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, etc.
- **Larger numbers**: 235, 236, 237, 238, 239, 240, 241, 242, etc.
- **Three-digit numbers**: 100, 101, 102, 103, etc.
- **Special numbers**: Numbers in the grid layout

## 🧪 **Testing Strategy**

1. **Apply the improvements** to server.js
2. **Restart the server** to load new code
3. **Upload your cadastral map** again
4. **Check server logs** for debug information
5. **Verify detection count** - should find 50+ numbers instead of 0

## 🔍 **Troubleshooting**

If still no detections:
1. **Check server logs** for "Enhanced OCR Debug Info"
2. **Verify image preprocessing** is working
3. **Test with image crop** of just a few numbers
4. **Adjust confidence threshold** even lower (to 10)
5. **Check Tesseract installation** and language files

This enhanced configuration is specifically optimized for cadastral maps like yours with small, scattered plot numbers.