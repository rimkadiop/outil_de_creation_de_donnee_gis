# 🚀 Multi-Layer System - Quick Start Guide

## 30-Second Overview

Upload multiple cadastral maps simultaneously and manage them as independent layers with full control over visibility, opacity, position, and rotation.

---

## ⚡ Quick Start (3 Steps)

### **Step 1: Upload Multiple Files**
```
Click "📁 Upload Maps" → Select multiple files → Open
```
- Hold Ctrl/Cmd to select multiple files
- Or drag & drop multiple files onto the map
- Each file becomes a separate layer

### **Step 2: Manage Layers**
```
📚 Overlay Layers panel appears automatically
```
- **Click layer** to make it active (blue highlight)
- **Checkbox** to show/hide layer
- **Slider** to adjust opacity
- **× button** to delete layer

### **Step 3: Adjust Active Layer**
```
Click layer → Click "🔧 Adjust" → Drag handles → Click "🔒 Lock"
```
- Only the active (blue) layer is adjusted
- Other layers remain unchanged
- Lock when satisfied with position

---

## 🎯 Common Tasks

### **Compare Two Maps**
```
1. Upload map1.tif and map2.tif
2. Both appear in layer panel
3. Click checkbox to toggle visibility
4. Use opacity slider to see through layers
5. Compare differences
```

### **Align Multiple Cadastral Sheets**
```
1. Upload all sheets at once (10+ files OK)
2. GeoTIFFs auto-position
3. Click each layer to adjust if needed
4. Use opacity to check overlaps
5. Lock all when aligned
```

### **Run OCR on Specific Layer**
```
1. Click the layer you want to process
2. Layer highlights in blue (active)
3. Click "🔎 Run OCR"
4. OCR processes only that layer
5. Switch to next layer and repeat
```

---

## 🎨 Visual Guide

### **Layer Panel**
```
📚 Overlay Layers (3)              [Clear All]
┌─────────────────────────────────────────┐
│ [✓] 🌍 map_2024.tif    [====] [×]      │ ← Active (Blue)
│ [✓] 🖼️ map_2023.png    [====] [×]      │
│ [ ] 🌍 map_2022.tif    [====] [×]      │ ← Hidden
└─────────────────────────────────────────┘
```

### **Layer Controls**
```
[✓] = Visibility toggle
🌍 = GeoTIFF layer
🖼️ = Image layer
[====] = Opacity slider (0-100%)
[×] = Delete layer
Blue background = Active layer
```

---

## ⌨️ Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `A` | Enter adjustment mode (for active layer) |
| `L` | Lock active layer |
| `Esc` | Exit adjustment mode |

---

## 💡 Pro Tips

1. **Upload all files at once** - Faster than one-by-one
2. **GeoTIFFs auto-position** - No manual alignment needed
3. **Use opacity for alignment** - Set to 50% to see through
4. **Toggle visibility for comparison** - Quick on/off switching
5. **Lock layers when done** - Prevents accidental changes
6. **Active layer = blue** - Always check which layer is selected
7. **Newest on top** - Latest upload appears first in list

---

## 🎬 Example Workflow

**Scenario**: Compare 3 years of cadastral data

```
1. Upload:
   - cadastral_2024.tif
   - cadastral_2023.tif  
   - cadastral_2022.tif

2. All appear in layer panel (auto-positioned)

3. Click 2024 layer (make active)

4. Adjust opacity to 70%

5. Uncheck 2023 and 2022 (hide them)

6. Place pins on 2024 layer

7. Toggle 2023 visibility to compare

8. Toggle 2022 visibility to see changes

9. Export pin data

Total time: ~5 minutes ⚡
```

---

## ❓ FAQ

**Q: How many layers can I upload?**
A: No hard limit, but 10-20 layers is practical for performance.

**Q: Do layers persist after refresh?**
A: Position/rotation saved, but files must be re-uploaded.

**Q: Can I reorder layers?**
A: Not yet - newest appears on top automatically.

**Q: Which layer does OCR process?**
A: The active layer (blue highlight).

**Q: Can I adjust multiple layers at once?**
A: No - select one layer at a time for adjustment.

**Q: What happens if I delete the active layer?**
A: Automatically switches to another layer.

**Q: Can I export layer configuration?**
A: Not yet - planned for future release.

---

## 🐛 Quick Troubleshooting

| Problem | Solution |
|---------|----------|
| Layer not adjusting | Click layer to make it active (blue) |
| Can't see layer | Check visibility checkbox |
| Opacity not working | Ensure layer is visible first |
| Wrong layer adjusting | Check which layer is blue (active) |
| Panel not showing | Upload at least one file |

---

## 🎓 Remember

- **Blue = Active** - Only active layer can be adjusted
- **Checkbox = Visibility** - Quick show/hide
- **Slider = Opacity** - See through layers
- **× = Delete** - Remove unwanted layers
- **Click = Select** - Make layer active

---

## 📚 Full Documentation

For complete details, see:
- `MULTI_LAYER_SYSTEM.md` - Full feature documentation
- `DEEP_IMAGE_GEOTIFF_ANALYSIS.md` - Technical deep dive
- `IMAGE_ADJUSTMENT_SYSTEM_ANALYSIS.md` - Adjustment system details

---

**Ready to use multiple layers? Upload your files and start! 🚀**

