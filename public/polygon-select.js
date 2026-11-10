/**
 * Polygon Selection Extension for Enhanced Cadastral Mapping App
 * 
 * This file contains the polygon selection functionality that extends
 * the main EnhancedCadastralMappingApp class.
 * 
 * Note: This functionality is already integrated into script.js
 * This file serves as documentation and reference.
 */

// Polygon Selection Methods Extension
class PolygonSelectionExtension {
    
    constructor() {
        // Properties that should be added to the main class constructor:
        this.polygonSelectMode = false;
        this.drawnItems = null;
        this.drawControl = null;
    }

    /**
     * Initialize polygon select mode UI
     */
    initPolygonSelectMode() {
        const polygonSelectBtn = document.getElementById('polygonSelectMode');
        if (!polygonSelectBtn) return;

        polygonSelectBtn.addEventListener('click', () => {
            this.togglePolygonSelectMode();
        });
    }

    /**
     * Toggle polygon select mode on/off
     */
    togglePolygonSelectMode() {
        this.polygonSelectMode = !this.polygonSelectMode;
        const polygonSelectBtn = document.getElementById('polygonSelectMode');
        
        if (this.polygonSelectMode) {
            // Enable polygon drawing mode
            polygonSelectBtn.classList.remove('btn-secondary');
            polygonSelectBtn.classList.add('btn-success');
            polygonSelectBtn.textContent = '🔷 Polygon Select (Active)';
            
            // Initialize the feature group for drawn items
            if (!this.drawnItems) {
                this.drawnItems = new L.FeatureGroup();
                this.map.addLayer(this.drawnItems);
            }

            // Initialize the draw control
            if (!this.drawControl) {
                this.drawControl = new L.Control.Draw({
                    edit: {
                        featureGroup: this.drawnItems
                    },
                    draw: {
                        polyline: false,
                        polygon: {
                            allowIntersection: false,
                            drawError: {
                                color: '#e1e100',
                                message: '<strong>Error:</strong> polygon edges cannot intersect!'
                            },
                            shapeOptions: {
                                color: '#9700a3',
                                weight: 3,
                                opacity: 0.8,
                                fillOpacity: 0.2,
                                dashArray: '10,10'
                            }
                        },
                        rectangle: false,
                        circle: false,
                        marker: false,
                        circlemarker: false
                    }
                });
                this.map.addControl(this.drawControl);
            }

            // Add event listener for when a polygon is created
            this.map.on(L.Draw.Event.CREATED, (e) => {
                const layer = e.layer;
                this.drawnItems.addLayer(layer);

                // Get the polygon coordinates
                if (e.layerType === 'polygon') {
                    const polygon = layer.toGeoJSON();
                    this.selectPinsInPolygon(polygon);
                }
            });

            this.updateStatus('🔷 Polygon Select Mode activated. Click to start drawing a polygon. Click on the first point to finish.');
        } else {
            // Disable polygon drawing mode
            polygonSelectBtn.classList.remove('btn-success');
            polygonSelectBtn.classList.add('btn-secondary');
            polygonSelectBtn.textContent = '🔷 Polygon Select';

            // Remove the draw control
            if (this.drawControl) {
                this.map.removeControl(this.drawControl);
                this.drawControl = null;
            }

            // Remove the drawn items
            if (this.drawnItems) {
                this.map.removeLayer(this.drawnItems);
                this.drawnItems = null;
            }

            this.updateStatus('Polygon Select Mode deactivated.');
        }
    }

    /**
     * Select pins within a polygon using custom point-in-polygon algorithm
     * (No Turf.js dependency required)
     */
    selectPinsInPolygon(polygon) {
        console.log('Polygon selection started - using custom algorithm');
        
        // Get all house pins
        const pins = this.houseData;
        const selectedPins = [];

        // Check each pin to see if it's inside the polygon
        pins.forEach(pin => {
            // Use custom point-in-polygon algorithm (no external dependencies)
            const isInside = this.isPointInPolygon([pin.lng, pin.lat], polygon.geometry.coordinates[0]);
            
            if (isInside) {
                selectedPins.push(pin);
            }
        });

        // Highlight selected pins
        this.highlightSelectedPins(selectedPins);

        // Update status
        console.log(`Polygon selection completed: ${selectedPins.length} pins selected out of ${pins.length} total pins`);
        this.updateStatus(`Selected ${selectedPins.length} pins inside the polygon.`);

        // Remove the polygon after selection
        if (this.drawnItems) {
            this.drawnItems.clearLayers();
        }
    }

    /**
     * Point-in-polygon algorithm using ray casting method
     * This replaces the need for Turf.js dependency
     */
    isPointInPolygon(point, polygon) {
        if (!point || !polygon || polygon.length < 3) {
            return false;
        }
        
        const x = point[0]; // longitude
        const y = point[1]; // latitude
        let inside = false;
        
        // Ray casting algorithm
        for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
            const xi = polygon[i][0];
            const yi = polygon[i][1];
            const xj = polygon[j][0];
            const yj = polygon[j][1];
            
            if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) {
                inside = !inside;
            }
        }
        
        return inside;
    }

    /**
     * Highlight selected pins
     */
    highlightSelectedPins(selectedPins) {
        // Store selected pins for export functionality
        this.selectedPinsForExport = selectedPins;
        
        // Reset all pins to normal style
        this.houseData.forEach(house => {
            if (house.marker) {
                house.marker.setIcon(this.pinIcon);
            }
        });

        // Highlight selected pins
        selectedPins.forEach(pin => {
            if (pin.marker) {
                pin.marker.setIcon(this.pinIconSelected);
            }
        });
    }
}

// Export for use in other modules (if using ES6 modules)
// export default PolygonSelectionExtension;

// For direct integration into existing class, add these methods to EnhancedCadastralMappingApp:
/*
Usage Instructions:

1. Add these properties to the main class constructor:
   this.polygonSelectMode = false;
   this.drawnItems = null;
   this.drawControl = null;
   this.selectedPinsForExport = [];

2. Add these methods to the main class:
   - initPolygonSelectMode()
   - togglePolygonSelectMode()
   - selectPinsInPolygon(polygon)
   - isPointInPolygon(point, polygon)
   - highlightSelectedPins(selectedPins)

3. Call initPolygonSelectMode() in the main class initialization:
   app.initPolygonSelectMode();

Note: This functionality is already integrated into script.js
This file serves as documentation and reference only.
*/