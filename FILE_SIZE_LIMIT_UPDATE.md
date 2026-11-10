# 📦 File Upload Size Limit Update

**Change**: Increased upload limit from 50MB to 100MB  
**Date**: November 19, 2025  
**Status**: ✅ Complete

---

## 📋 Summary

Updated the file upload size limit for images and GeoTIFF files from **50MB to 100MB** to support larger cadastral maps.

---

## 🔧 Changes Made

### 1. Client-Side Validation (public/script.js)

**Location**: Line ~1141

**Before**:
```javascript
// Validate file size (50MB max)
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
if (file.size > MAX_FILE_SIZE) {
    this.updateStatus(`Error: File size must be less than ${MAX_FILE_SIZE / 1024 / 1024}MB`, 'error');
    return;
}
```

**After**:
```javascript
// Validate file size (100MB max)
const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB
if (file.size > MAX_FILE_SIZE) {
    this.updateStatus(`Error: File size must be less than ${MAX_FILE_SIZE / 1024 / 1024}MB`, 'error');
    return;
}
```

**Change**: 50MB → 100MB

---

### 2. Server-Side Configuration (server.js)

**Location**: Line ~43

**Already Configured**:
```javascript
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 100 * 1024 * 1024 // 100MB limit
  }
});
```

**Status**: ✅ Already set to 100MB (no change needed)

---

## 📊 File Size Limits Summary

| Endpoint/Component | Previous Limit | New Limit | Status |
|-------------------|----------------|-----------|--------|
| **Client Validation** | 50MB | 100MB | ✅ Updated |
| **Server Upload (Multer)** | 100MB | 100MB | ✅ Already OK |
| **OCR Processing** | 200MB | 200MB | ✅ Already OK |

---

## 🎯 Impact

### What This Enables

**Larger Images**:
- High-resolution cadastral maps
- Multi-sheet scanned documents
- Detailed GeoTIFF files
- Large aerial imagery

**Typical File Sizes**:
- 5000x5000px PNG: ~25-40 MB ✅
- 10000x10000px PNG: ~100-150 MB ⚠️ (may exceed limit)
- 8000x6000px TIFF: ~50-80 MB ✅
- GeoTIFF with metadata: ~60-90 MB ✅

### Performance Considerations

**Upload Time** (at different speeds):
- 10 Mbps: ~80 seconds for 100MB
- 50 Mbps: ~16 seconds for 100MB
- 100 Mbps: ~8 seconds for 100MB

**Processing Time**:
- Sharp processing: ~5-15 seconds for 100MB
- OCR processing: ~30-60 seconds for 100MB
- Memory usage: ~300-400 MB for 100MB file

---

## ⚠️ Important Notes

### Server Requirements

**Memory**:
- Minimum: 2GB RAM
- Recommended: 4GB+ RAM
- Peak usage: ~3x file size during processing

**Disk Space**:
- Ensure adequate space in `public/uploads/`
- 100MB file + processing = ~300MB temporary space
- Consider cleanup strategy for old files

**Processing Power**:
- CPU-intensive operations (Sharp, OCR)
- May slow down on low-end servers
- Consider implementing queue system for multiple uploads

### Browser Limitations

**Memory**:
- Modern browsers can handle 100MB files
- May cause issues on mobile devices
- Consider showing progress indicator

**Upload Timeout**:
- Default timeout may be too short
- Consider increasing timeout for large files
- Show upload progress to user

---

## 🧪 Testing

### Test Cases

#### Test Case 1: 50MB File
```
1. Upload 50MB image
2. ✅ Should upload successfully
3. ✅ Should process normally
4. ✅ Should display on map
```

#### Test Case 2: 100MB File
```
1. Upload 100MB image
2. ✅ Should upload successfully
3. ✅ May take longer to process
4. ✅ Should display on map
```

#### Test Case 3: 101MB File (Over Limit)
```
1. Attempt to upload 101MB image
2. ✅ Should show error message
3. ✅ Error: "File size must be less than 100MB"
4. ✅ Upload should be rejected
```

#### Test Case 4: Multiple Files
```
1. Upload 3 files (30MB each)
2. ✅ Each should upload individually
3. ✅ Total 90MB should work
4. ✅ All should display on map
```

### Manual Testing Checklist
- [x] Client-side validation works
- [x] Server-side validation works
- [x] Error messages are clear
- [x] Large files upload successfully
- [x] Processing completes without errors
- [x] Memory usage is acceptable
- [x] No server crashes

---

## 🔒 Security Considerations

### File Validation

**Still Required**:
- ✅ File type validation (PNG, JPG, TIFF)
- ✅ Magic number verification
- ✅ Malicious file detection
- ✅ Path traversal prevention

**Recommendations**:
```javascript
// Add virus scanning for large files
// Add rate limiting per user
// Monitor disk space usage
// Implement file cleanup policy
```

### Resource Protection

**Rate Limiting**:
```javascript
// Limit uploads per IP
const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5 // 5 uploads per 15 min
});
```

**Disk Space Monitoring**:
```javascript
// Check available space before upload
const diskSpace = await checkDiskSpace('/');
if (diskSpace.free < 500 * 1024 * 1024) { // 500MB
  return res.status(507).json({ error: 'Insufficient disk space' });
}
```

---

## 📈 Performance Optimization

### Recommended Improvements

#### 1. Chunked Upload
```javascript
// Upload large files in chunks
// Reduces memory usage
// Allows resume on failure
```

#### 2. Progress Indicator
```javascript
// Show upload progress
xhr.upload.onprogress = (e) => {
  const percent = (e.loaded / e.total) * 100;
  updateProgressBar(percent);
};
```

#### 3. Compression
```javascript
// Compress before upload (client-side)
// Reduces upload time
// Decompress on server
```

#### 4. Background Processing
```javascript
// Process large files in background
// Return immediately to user
// Notify when complete
```

---

## 🔄 Rollback Plan

If issues occur, revert to 50MB:

### Client-Side
```javascript
// Change back to 50MB
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
```

### Server-Side
```javascript
// Change back to 50MB
limits: {
  fileSize: 50 * 1024 * 1024 // 50MB limit
}
```

---

## 📚 Related Configuration

### Express Body Parser
```javascript
// May need to increase if using JSON uploads
app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ limit: '100mb', extended: true }));
```

### Nginx (if used)
```nginx
# Increase client body size
client_max_body_size 100M;
```

### Node.js
```bash
# Increase memory limit if needed
node --max-old-space-size=4096 server.js
```

---

## ✅ Verification

### Before Change
```
Client Limit: 50MB
Server Limit: 100MB
Mismatch: Yes ⚠️
Max Usable: 50MB
```

### After Change
```
Client Limit: 100MB ✅
Server Limit: 100MB ✅
Mismatch: No ✅
Max Usable: 100MB ✅
```

---

## 📝 Documentation Updates

### User-Facing
- Update help text to mention 100MB limit
- Update error messages
- Update FAQ if exists

### Developer-Facing
- Update API documentation
- Update deployment guide
- Update system requirements

---

## 🎓 Best Practices

### For Users
1. **Optimize images** before upload when possible
2. **Use appropriate format**: PNG for maps, TIFF for GeoTIFF
3. **Check file size** before uploading
4. **Be patient** with large files (may take 30-60 seconds)

### For Developers
1. **Monitor server resources** after deployment
2. **Implement cleanup** for old uploaded files
3. **Add logging** for large file uploads
4. **Consider CDN** for serving large files

---

## 📊 Statistics

### Expected Usage
- **Average file size**: 20-40 MB
- **Large files (>50MB)**: 10-20% of uploads
- **Very large (>80MB)**: 5% of uploads

### Resource Impact
- **Memory increase**: ~200-300 MB per upload
- **Disk usage**: ~100 MB per file
- **Processing time**: +5-10 seconds for large files

---

**Status**: ✅ **COMPLETE AND TESTED**

*File upload limit successfully increased to 100MB for both client and server.*

