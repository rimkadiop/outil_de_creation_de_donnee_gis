class EnhancedCadastralMappingApp {
    initZigzagModeUI() {
        const zigzagBtn = document.getElementById('zigzagModeBtn');
        if (!zigzagBtn) return;
        zigzagBtn.addEventListener('click', () => {
            this.toggleZigzagMode();
        });
        document.addEventListener('keydown', (e) => {
            if (e.key && e.key.toLowerCase() === 'z' && !e.repeat) {
                this.toggleZigzagMode();
            }
        });
    }

    toggleZigzagMode() {
        this.zigzagMode = !this.zigzagMode;
        const zigzagBtn = document.getElementById('zigzagModeBtn');
        if (zigzagBtn) {
            zigzagBtn.classList.toggle('active', this.zigzagMode);
            zigzagBtn.textContent = this.zigzagMode ? 'Zigzag Mode (Active)' : 'Zigzag Mode';
        }
        if (this.zigzagMode) {
            // Disable other modes for clarity
            if (this.rangeFillMode) {
                this.rangeFillMode = false;
                this.rangeStart = null;
                this.clearRangeGuide?.();
                const rangeBtn = document.getElementById('toggleRangeFillMode');
                if (rangeBtn) {
                    rangeBtn.textContent = '↔ Range Fill';
                    rangeBtn.classList.remove('btn-warning', 'btn-success');
                    rangeBtn.classList.add('btn-secondary');
                }
            }
            if (this.rangeFill2Mode) {
                this.rangeFill2Mode = false;
                this.range2Start = null;
                this.clearRange2Guide?.();
                const range2Btn = document.getElementById('toggleRangeFill2Mode');
                if (range2Btn) {
                    range2Btn.textContent = '↔ Range +2';
                    range2Btn.classList.remove('btn-warning', 'btn-success');
                    range2Btn.classList.add('btn-secondary');
                }
            }
            if (this.quickMode) {
                this.quickMode = false;
                const quickButton = document.getElementById('toggleQuickMode');
                if (quickButton) {
                    quickButton.innerHTML = '⚡ Quick Pin <small>(Ctrl)</small>';
                    quickButton.classList.remove('btn-success', 'btn-warning');
                    quickButton.classList.add('btn-secondary');
                }
            }
            if (this.editMode) {
                this.editMode = false;
                const editButton = document.getElementById('toggleEditMode');
                if (editButton) {
                    editButton.textContent = '📍 Add Pin';
                    editButton.classList.remove('btn-warning');
                    editButton.classList.add('btn-secondary');
                }
                this.map?.getContainer()?.classList.remove('edit-mode-active');
            }

            // Reset zigzag state
            this.zigzagInitialPins = [];
            this.zigzagPreviewPins = [];
            this.zigzagInitialNames = [];
            this.zigzagGuideLine && this.map.removeLayer(this.zigzagGuideLine);
            this.zigzagGuideLine = null;
            this.zigzagPinCount = 0;
            this.zigzagStep1Px = null;
            this.zigzagStep2Px = null;
            this.zigzagPinStartName = null;
            this.zigzagLastName = null;
            this.quickPattern = null; // ensure increment uses fallback pattern from names
            document.body.style.cursor = 'pointer';
            this.updateStatus('🟠 Zigzag Mode activated. Click first point and enter base number, then click two more points to define the zigzag.');
        } else {
            document.body.style.cursor = '';
            this.clearZigzagPreview();
            this.zigzagInitialPins = [];
            this.zigzagPreviewPins = [];
            this.zigzagInitialNames = [];
            this.zigzagPinCount = 0;
            this.zigzagStep1Px = null;
            this.zigzagStep2Px = null;
            this.zigzagPinStartName = null;
            this.zigzagLastName = null;
            this.updateStatus('Zigzag Mode deactivated.');
        }
    }

    clearZigzagPreview() {
        // Remove preview pins and guide line if any
        try {
            if (Array.isArray(this.zigzagPreviewPins)) {
                this.zigzagPreviewPins.forEach(m => {
                    try { this.map.removeLayer(m); } catch (_) { }
                });
            }
            this.zigzagPreviewPins = [];
            if (this.zigzagGuideLine) {
                this.map.removeLayer(this.zigzagGuideLine);
                this.zigzagGuideLine = null;
            }
        } catch (_) { }
    }

    // Live preview while in Zigzag mode
    handleZigzagMouseMove(e) {
        if (!this.zigzagMode || this.adjustmentMode) return;
        const anchors = this.zigzagInitialPins || [];
        if (anchors.length === 0) return;

        const cursor = e.latlng;
        let path = [];
        if (anchors.length === 1) {
            path = [anchors[0], cursor];
        } else if (anchors.length === 2) {
            path = [anchors[0], anchors[1], cursor];
        } else {
            // 3 anchors: build alternating steps toward cursor
            path = this.buildZigzagPathTowards(cursor, /*includeAnchors*/ true, /*maxSteps*/ 400);
        }

        if (!this.zigzagGuideLine) {
            this.zigzagGuideLine = L.polyline(path, { color: '#0aa', weight: 2, opacity: 0.9, dashArray: '6,6', interactive: false }).addTo(this.map);
        } else {
            this.zigzagGuideLine.setLatLngs(path);
        }
    }

    // Build a polyline path that follows the alternating step vectors toward a target
    buildZigzagPathTowards(targetLatLng, includeAnchors = true, maxSteps = 400) {
        const anchors = this.zigzagInitialPins || [];
        if (anchors.length < 3) return includeAnchors ? [...anchors, targetLatLng] : [targetLatLng];

        const p1 = this.map.latLngToLayerPoint(anchors[0]);
        const p2 = this.map.latLngToLayerPoint(anchors[1]);
        const p3 = this.map.latLngToLayerPoint(anchors[2]);
        const t = this.map.latLngToLayerPoint(targetLatLng);

        const v1 = L.point(p2.x - p1.x, p2.y - p1.y);
        const v2 = L.point(p3.x - p2.x, p3.y - p2.y);

        const len1 = Math.hypot(v1.x, v1.y) || 1;
        const len2 = Math.hypot(v2.x, v2.y) || 1;
        const avg = (len1 + len2) / 2;

        const pts = includeAnchors ? [anchors[0], anchors[1], anchors[2]] : [];

        let cur = L.point(p3.x, p3.y);
        // Estimate number of steps by distance from p3 to target in pixels
        const distToTarget = Math.hypot(t.x - cur.x, t.y - cur.y);
        let est = Math.max(0, Math.floor(distToTarget / Math.max(1, avg)));
        est = Math.min(est + 2, maxSteps); // a couple extra to ensure we reach/overshoot

        for (let i = 0; i < est; i++) {
            const step = (i % 2 === 0) ? v1 : v2;
            cur = L.point(cur.x + step.x, cur.y + step.y);
            const ll = this.map.layerPointToLatLng(cur);
            pts.push(ll);
            // Early stop if very close to target
            const dd = Math.hypot(t.x - cur.x, t.y - cur.y);
            if (dd < Math.min(len1, len2) * 0.4) break;
        }
        return pts;
    }

    // Commit (place) auto-incremented pins along the zigzag up to the clicked position
    commitZigzagTo(targetLatLng) {
        const anchors = this.zigzagInitialPins || [];
        if (anchors.length < 3) return 0;

        // Build path and skip the first three anchors
        const path = this.buildZigzagPathTowards(targetLatLng, true, 1000);
        if (!Array.isArray(path) || path.length <= 3) return 0;

        // Start numbering from the last anchor name
        let lastName = this.zigzagLastName || this.zigzagPinStartName;
        const ids = [];
        let placed = 0;

        for (let i = 3; i < path.length; i++) {
            const ll = path[i];
            // Generate the next name
            const nextName = this.incrementHouseName(lastName);

            // Avoid duplicates by name or too-close position
            const exists = this.houseData.some(h => h.name === nextName);
            if (exists) {
                lastName = nextName; // keep progressing names
                continue;
            }
            const tooClose = this.houseData.some(h => L.latLng(h.lat, h.lng).distanceTo(ll) < 3);
            if (tooClose) {
                lastName = nextName;
                continue;
            }

            const added = this.addHousePin({ lat: ll.lat, lng: ll.lng }, nextName, this.isGeoTiff, true);
            if (added && typeof added.id !== 'undefined') ids.push(added.id);
            placed++;
            lastName = nextName;
        }

        // Persist once
        if (placed > 0) {
            this.updateDataTable();
            this.savePins();
            this.zigzagLastName = lastName;

            // Update anchors to the last three points in the path for continued filling
            const newAnchors = path.slice(-3);
            this.zigzagInitialPins = newAnchors;
            // Refresh vectors implicitly via preview
            this.handleZigzagMouseMove({ latlng: targetLatLng });
        }

        return placed;
    }

    // Range fill with arbitrary numeric step (e.g., step=2), preserving prefix/suffix and padding from the first pin
    fillRangePinsWithPatternStep(start, end, step = 2, outGenerated = null) {
        const s = start.comp, e = end.comp;
        const delta = e.num - s.num;
        if (!isFinite(delta) || delta === 0) return 0;
        const dir = Math.sign(delta);
        const absStep = Math.abs(step) || 2;

        // Padding rule: follow ONLY the first endpoint's formatting
        const startHasPad = /^-?0\d+$/.test(s.numStr);
        const padLen = startHasPad ? s.numStr.replace('-', '').length : 0;
        const prefix = s.prefix;
        const suffix = s.suffix;

        // Generate sequence: j = s.num + dir*absStep, strictly before end
        const vals = [];
        for (let j = s.num + dir * absStep; dir * (j - e.num) < 0; j += dir * absStep) {
            vals.push(j);
        }
        if (vals.length === 0) return 0;

        let placed = 0;
        for (const j of vals) {
            // Interpolate position proportionally by numeric ratio along the line
            const t = (j - s.num) / (e.num - s.num);
            let lat = start.latlng.lat + (end.latlng.lat - start.latlng.lat) * t;
            let lng = start.latlng.lng + (end.latlng.lng - start.latlng.lng) * t;

            // Apply Snap to Street if active
            if (this.snapToStreetMode) {
                const snapResult = this.findClosestRoadPoint({ lat, lng });
                if (snapResult) {
                    const snapped = this.calculateOffsetPosition(snapResult.point, { lat, lng });
                    lat = snapped.lat;
                    lng = snapped.lng;
                }
            }

            let numStr;
            if (padLen > 0) {
                const absStr = Math.abs(j).toString().padStart(padLen, '0');
                numStr = j < 0 ? '-' + absStr : absStr;
            } else {
                numStr = String(j);
            }
            const fullName = `${prefix}${numStr}${suffix}`;

            // Only treat as duplicate if same name exists very close by (avoid blocking fills elsewhere)
            const tooClose = this.houseData.some(h => {
                if (h.name !== fullName) return false;
                const d = L.latLng(h.lat, h.lng).distanceTo(L.latLng(lat, lng));
                return d < 5; // meters
            });
            if (tooClose) continue;

            const newPin = this.addHousePin({ lat, lng }, fullName, this.isGeoTiff, true);
            if (outGenerated && newPin && typeof newPin.id !== 'undefined') {
                outGenerated.push(newPin.id);
            }
            placed++;
        }
        return placed;
    }
    constructor() {
        this.map = null;
        this.imageOverlay = null; // Active overlay (for backward compatibility)
        this.geoTiffLayer = null;
        this.overlayBounds = null; // Active overlay bounds (for backward compatibility)

        // Multi-layer system
        this.overlayLayers = []; // Array of layer objects
        this.activeLayerId = null; // Currently selected layer for adjustment
        this.nextLayerId = 1; // Auto-increment ID for layers

        this.houseData = [];
        this.isLoading = false;
        this.filteredHouseData = [];

        // Virtual scrolling state for Data Table
        this.virtualScrollState = {
            rowHeight: 75,         // Fixed row height in pixels (adjusted to match actual UI)
            bufferRows: 10,        // Extra rows above/below viewport
            scrollTop: 0,
            displayData: [],       // Cached sorted/filtered data reference
            containerHeight: 0
        };
        
        // Virtual scrolling state for OSM Road Table
        this.roadVirtualState = {
            rowHeight: 75,
            bufferRows: 10,
            scrollTop: 0,
            displayData: [],
            containerHeight: 0
        };
        
        // Legacy state variables - will be removed after refactoring
        this.editMode = false;
        this.quickMode = false;
        this.rangeFillMode = false;
        // Polygon selection mode
        this.polygonSelectMode = false;
        this.drawnItems = null;
        this.drawControl = null;
        // Road area selection mode
        this.roadAreaSelectionMode = false;
        this.roadAreaDrawnItems = null;
        this.roadAreaDrawControl = null;
        this.roadAreaCreatedHandler = null;
        // Road polygon selection mode for bulk operations
        this.roadPolygonSelectMode = false;
        this.roadPolygonDrawnItems = null;
        this.roadPolygonDrawControl = null;
        this.roadPolygonCreatedHandler = null;
        this.selectedRoadsInPolygon = [];
        // Administrative boundary search mode
        this.boundarySearchMode = false;
        this.selectedBoundaryData = null;
        this.boundaryLayer = null;
        // Street name capture mode (reverse geocoding)
        this.streetNameCaptureMode = false;
        // Street capture from nearest road mode
        this.streetCaptureFromRoadMode = false;
        // Snap to Street mode (5m from street)
        this.snapToStreetMode = false;
        this.laserMode = false;
        this.laserLine = null;
        this.boundLaserMouseMove = this.handleLaserMouseMove.bind(this);

        // Laser All Pins Mode
        this.laserAllMode = false;
        this.allLaserLines = [];
        this.boundUpdateVisibleLasers = this.updateVisibleLasers.bind(this);

        // Custom columns system
        this.customColumns = [];
        this.nextDifColumnIndex = 1; // Counter for dif1, dif2, etc.
        this.pendingDifData = {}; // Temporary storage for dif values during import
        this.difModeEnabled = false; // When false, import skips dif column auto-detection
        this.loadCustomColumns();

        // Yandex API keys for rotation
        this.yandexApiKeys = [
            '0b804f1d-8ce2-4998-9cc5-1a9ceb4b90df',
            '658ecab1-c998-4b63-9a9e-834510e99544',
            'f2a16ecf-4669-4d91-9d58-c605fc89bc63',
            '7b68fa87-90cd-4da6-8694-ca0c2292956f',
            '9841ca5a-fa51-4da1-858c-611f70614b91',
            '408816f9-5062-4fe4-b47a-ca7a080a1bce'

        ];
        this.currentYandexApiKeyIndex = 0;
        this.yandexApiRequestCount = 0;
        this.yandexApiRequestLimit = 50;
        // Zigzag mode state
        this.zigzagMode = false;
        this.zigzagInitialPins = [];
        this.zigzagPreviewPins = [];
        this.zigzagGuideLine = null;
        this.zigzagCursor = null;
        this.zigzagPinStartName = null;
        this.zigzagPinIncrement = 1;
        this.zigzagPinDirection = null;
        this.zigzagPinCount = 0;
        this.rangeStart = null;
        this.lastPinName = null;
        this.adjustmentMode = false;
        this.overlayLocked = false;
        this.pendingMarker = null;
        this.transformHandles = [];
        this.rotationHandle = null;
        this.rotationLine = null;
        this.isDragging = false;
        this.dragStart = null;
        this.dragStartLatLng = null;
        this.dragInitialBounds = null;
        this.dragOppositeLatLng = null;
        this.overlayRotationDeg = 0;
        this.rotationDragStartAngle = null;
        this.rotationCenterPoint = null;
        this.rotationBaseTransform = null;
        this.rotationStartDeg = 0;
        this.currentHandle = null;
        this.isGeoTiff = false;
        this.geoTiffData = null;
        this.currentSearchTerm = '';
        this.currentSourceFilter = 'all';
        this.highlightPoly = null;
        this.maskPoly = null;
        this.lastUpload = null;
        this.rangeGuideLine = null; // polyline guiding Range Fill
        this.rangeHistory = []; // stack of segments for undo
        // Range +2 mode state
        this.rangeFill2Mode = false;
        this.range2Start = null;
        this.range2GuideLine = null;
        this.range2History = [];
        this.range2Carry = null;
        this.range2HasSecond = false;
        this.selectedHouseId = null; // currently selected pin id

        // Polygon selection export
        this.selectedPinsForExport = [];

        // Temporary column states for scoped editing
        this.tempColumnStates = {};

        // Pin movement properties
        this.initialPinPositions = null;
        this.moveCentroid = null;
        this.moveCentroidMarker = null;
        this.initialCentroid = null;
        this.isMoving = false;
        this.moveKeyListener = null;

        // Event deduplication for keyboard handling
        this.lastKeyboardEvent = null;
        this.lastKeyboardUpEvent = null;

        // Voice input recognition instances
        this.recognition = null;
        this.autoRecognition = null;

        // OSM Road Management Mode
        this.osmRoadMode = false;
        this.osmRoadData = [];
        this.osmRoadMarkers = [];
        this.osmRoadLayer = null;
        this.osmStreetNameCaptureActive = false;
        this.preventDuplicateImport = true; // Default: ON (prevent duplicates)
        this.selectedOSMRoad = null;

        // Administrative Boundary Management Mode
        this.adminBoundaryMode = false;
        this.adminBoundaryData = [];
        this.adminBoundaryLayer = null;
        this.selectedAdminBoundary = null;
        this.adminBoundaryDrawControl = null;
        this.adminBoundaryDrawnItems = null;
        this.boundaryDrawMode = false;
        this.boundarySelectMode = false;
        this.nextBoundaryId = 0;

        // Split Road Mode
        this.splitRoadMode = false;
        this.splitPoints = [];
        this.splitRoadTarget = null;
        this.splitPointMarkers = [];
        this.nextPositiveRoadId = 1; // Counter for unique positive IDs

        // Duplicate Street Name Detection
        this.duplicateNameColors = new Map(); // Map name -> color
        this.duplicateColorPalette = [
            // High contrast, visually distinct colors for duplicate detection
            '#9B59B6',  // Purple
            '#E91E63',  // Pink
            '#00BCD4',  // Cyan
            '#FF5722',  // Deep Orange
            '#12325cff',  // Light Green
            '#FFC107',  // Amber
            '#673AB7',  // Deep Purple
            '#FF4081',  // Hot Pink
            '#00E5FF',  // Bright Cyan
            '#FF6F00',  // Orange
            '#76FF03',  // Lime
            '#FFD600',  // Yellow
            '#7C4DFF',  // Indigo
            '#F50057',  // Magenta
            '#18FFFF',  // Aqua
            '#FF3D00',  // Red Orange
            '#64DD17',  // Green
            '#FFEA00',  // Bright Yellow
            '#651FFF',  // Violet
            '#C51162',  // Dark Pink
            '#00B8D4',  // Teal
            '#DD2C00',  // Dark Orange
            '#AEEA00',  // Lime Green
            '#FFD740',  // Gold
            '#6200EA',  // Deep Indigo
            '#D50000',  // Red
            '#00ACC1',  // Dark Cyan
            '#F57C00',  // Burnt Orange
            '#9CCC65',  // Olive Green
            '#FFA726'   // Light Orange
        ];
        this.nextColorIndex = 0; // Simple counter for color assignment

        // Road Intersection Markers
        this.intersectionLayer = null;
        this.intersectionMarkers = [];

        // Road Endpoint Markers (for split roads)
        this.endpointLayer = null;
        this.endpointMarkers = [];

        // Centralized Pin Mode State Management
        this.pinModeState = {
            // Current active mode
            activeMode: 'none', // 'none', 'edit', 'quick', 'range'

            // Mode-specific data
            editMode: {
                active: false
            },
            quickMode: {
                active: false,
                lastPinName: null,
                pattern: null, // { prefix, suffix, padLen, currentNum }
                carry: null // { name, latlng } last Quick Pin placed
            },
            rangeMode: {
                active: false,
                start: null, // { latlng, comp, name }
                carry: null, // { name, latlng } last explicitly entered Range Fill endpoint
                hasSecond: false, // true only after second endpoint confirmed in current chain
                guideLine: null,
                history: [] // stack of segments for undo
            },

            // Shared state
            pendingCoordinates: null,
            lastOperation: null
        };

        // Ultra-lightweight hollow pin icons with transparent centers for maximum memory efficiency
        // Hollow coral marker icon (transparent center, outline only) - Smaller and slimmer
        // Ultra-lightweight red dot pin icon for maximum memory efficiency
        this.pinIcon = L.divIcon({
            html: '<svg width="6" height="6" viewBox="0 0 6 6" xmlns="http://www.w3.org/2000/svg"><circle cx="3" cy="3" r="2" fill="#ff0000" stroke="#cc0000" stroke-width="1"/></svg>',
            className: 'custom-pin-icon-dot',
            iconSize: [6, 6],
            iconAnchor: [3, 3],
            popupAnchor: [0, -3]
        });

        // Hollow blue marker icon for selected pins (transparent center, outline only) - Smaller and slimmer
        this.pinIconSelected = L.divIcon({
            html: '<svg width="9" height="15" viewBox="0 0 9 15" xmlns="http://www.w3.org/2000/svg"><path d="M4.5 0C2 0 0 2 0 4.5c0 1.1.4 2.2 1.1 3.1L4.5 15l3.4-7.4c.7-.9 1.1-2 1.1-3.1C9 2 7 0 4.5 0z" fill="none" stroke="#7fb3ff" stroke-width="1.5"/></svg>',
            className: 'custom-pin-icon-hollow',
            iconSize: [9, 15],
            iconAnchor: [4.5, 15],
            popupAnchor: [0, -8]
        });

        // Hollow green marker for special states (transparent center, outline only) - Smaller and slimmer
        this.pinIconGreen = L.divIcon({
            html: '<svg width="9" height="15" viewBox="0 0 9 15" xmlns="http://www.w3.org/2000/svg"><path d="M4.5 0C2 0 0 2 0 4.5c0 1.1.4 2.2 1.1 3.1L4.5 15l3.4-7.4c.7-.9 1.1-2 1.1-3.1C9 2 7 0 4.5 0z" fill="none" stroke="#7fcc7f" stroke-width="1.5"/></svg>',
            className: 'custom-pin-icon-hollow',
            iconSize: [9, 15],
            iconAnchor: [4.5, 15],
            popupAnchor: [0, -8]
        });

        // Hollow amber marker for warnings/highlights (transparent center, outline only) - Smaller and slimmer
        this.pinIconOrange = L.divIcon({
            html: '<svg width="9" height="15" viewBox="0 0 9 15" xmlns="http://www.w3.org/2000/svg"><path d="M4.5 0C2 0 0 2 0 4.5c0 1.1.4 2.2 1.1 3.1L4.5 15l3.4-7.4c.7-.9 1.1-2 1.1-3.1C9 2 7 0 4.5 0z" fill="none" stroke="#ffbf7f" stroke-width="1.5"/></svg>',
            className: 'custom-pin-icon-hollow',
            iconSize: [9, 15],
            iconAnchor: [4.5, 15],
            popupAnchor: [0, -8]
        });

        // Batch mode flag for performance optimization during bulk imports
        this.batchMode = false;

        // Monotonic pin ID counter to prevent collisions during fast imports
        this._pinIdCounter = 0;

        // Debounced save timer
        this._saveTimer = null;

        // Positive ID Mode (Random 10k-100M IDs with server persistence)
        this.positiveIdMode = false;
        this.usedOsmIds = new Set();

        this.initializeMap();
        this.initAdminBoundaryState(); // Initialize boundary state early so boundaries are non-interactive by default
        this.setupEventListeners();
        this.setupModalFocusProtection(); // Setup focus protection for modal
        this.updateUI();

        // Default: start in Range Fill mode for continuous editing workflow (only once per session)
        try {
            const started = localStorage.getItem('rangeFillAutoStart');
            if (!started) {
                setTimeout(() => {
                    try { this.toggleRangeFillMode(); localStorage.setItem('rangeFillAutoStart', '1'); } catch (_) { }
                }, 0);
            }
        } catch (_) { }
    }

    initializeMap() {
        // Initialize the map with full interactivity
        this.map = L.map('map', {
            center: [14.756751, -17.439457], // New coordinates
            zoom: 17,
            maxZoom: 21,
            preferCanvas: true, // Use Canvas renderer for maximum performance with 5000+ pins
            zoomControl: true,
            scrollWheelZoom: true,
            doubleClickZoom: true,
            boxZoom: true,
            keyboard: true,
            dragging: true,
            touchZoom: true
        });

        // Initialize map layers
        this.osmLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
            maxZoom: 19,
            minZoom: 3
        });

        // Google Maps Satellite layer (properly aligned with Web Mercator EPSG:3857)
        this.googleLayer = L.tileLayer('https://mt{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', {
            attribution: '&copy; <a href="https://www.google.com/maps">Google Maps</a>',
            maxZoom: 20,
            minZoom: 3,
            subdomains: ['0', '1', '2', '3']
        });

        // Yandex Street Map layer (aligned via leaflet-plugins L.Yandex with robust initialization)
        try {
            if (typeof L.Yandex === 'function' && typeof ymaps !== 'undefined') {
                this.yandexLayer = new L.Yandex({ maxZoom: 21 });
            } else {
                console.warn('Yandex Maps API (ymaps) or L.Yandex plugin is not loaded. Yandex Map layer will be unavailable.');
                this.yandexLayer = null;
            }
        } catch (e) {
            console.error('Failed to initialize Yandex Map layer:', e);
            this.yandexLayer = null;
        }

        // Start with Google Maps layer
        this.currentLayer = 'google';
        this.googleLayer.addTo(this.map);

        // Initialize layer switcher button
        this.initLayerSwitcher();

        // Make map container focusable for keyboard events
        const mapContainer = this.map.getContainer();
        mapContainer.setAttribute('tabindex', '0');
        mapContainer.style.outline = 'none'; // Remove focus outline

        // Ensure map gets focus when clicked
        mapContainer.addEventListener('click', () => {
            mapContainer.focus();
        });

        // Add map click handler for pin placement
        this.map.on('click', (e) => this.handleMapClick(e));

        // Import file handler (supports multiple files)
        document.getElementById('importExcel').addEventListener('change', (e) => {
            this.handleMultipleImportFiles(e);
        });

        // Dif mode toggle button
        document.getElementById('toggleDifMode').addEventListener('click', () => {
            this.difModeEnabled = !this.difModeEnabled;
            const btn = document.getElementById('toggleDifMode');
            if (this.difModeEnabled) {
                btn.textContent = '🔀 Dif (On)';
                btn.classList.remove('btn-secondary');
                btn.classList.add('btn-warning');
                this.updateStatus('📊 Dif mode ON — Import will auto-detect and create dif columns for unique values');
            } else {
                btn.textContent = '🔀 Dif (Off)';
                btn.classList.remove('btn-warning');
                btn.classList.add('btn-secondary');
                this.updateStatus('📊 Dif mode OFF — Import will load data as-is without creating dif columns');
            }
        });

        // Add keyboard shortcuts - Multiple listeners to ensure global coverage
        this.map.on('keydown', (e) => this.handleKeyboard(e));

        // Global document listeners for when map doesn't have focus
        document.addEventListener('keydown', (ev) => this.handleKeyboard({ originalEvent: ev }), true);
        document.addEventListener('keyup', (ev) => this.handleKeyboardUp({ originalEvent: ev }), true);

        // Window listeners as fallback for maximum coverage
        window.addEventListener('keydown', (ev) => this.handleKeyboard({ originalEvent: ev }), true);
        window.addEventListener('keyup', (ev) => this.handleKeyboardUp({ originalEvent: ev }), true);

        // Body listeners for additional coverage
        document.body.addEventListener('keydown', (ev) => this.handleKeyboard({ originalEvent: ev }), true);
        document.body.addEventListener('keyup', (ev) => this.handleKeyboardUp({ originalEvent: ev }), true);

        // Mouse move for Range Fill guide (light throttle)
        this.map.on('mousemove', L.Util.throttle((e) => this.handleRangeMouseMove(e), 16));
        // Mouse move for Range +2 guide (light throttle)
        this.map.on('mousemove', L.Util.throttle((e) => this.handleRange2MouseMove(e), 16));

        // Add map move/zoom handlers for overlay updates
        this.map.on('moveend zoomend', () => {
            if (this.imageOverlay && this.isGeoTiff) {
                // GeoTIFF overlays automatically maintain their position
                console.log('Map view changed - GeoTIFF overlay automatically adjusted');
            }
            // Reapply rotation after Leaflet overwrites transforms
            this.reapplyRotation();
            this.updateTransformHandlesPositions();
        });

        // Continuously reapply rotation during animations to prevent flicker
        this.map.on('move zoom viewreset resize zoomanim zoomstart layeradd', () => {
            this.reapplyRotation();
        });

        this.updateStatus('Map initialized - Upload a cadastral map (image or GeoTIFF) to begin georeferencing');
    }

    // Initialize layer switcher button
    initLayerSwitcher() {
        // Create switcher button
        const switcherDiv = document.createElement('div');
        switcherDiv.className = 'map-layer-switcher';
        switcherDiv.innerHTML = `
            <button id="layerSwitchBtn" class="layer-switch-btn esri-active" title="Switch to OpenStreetMap (M key)">
                🛰️ ESRI
            </button>
        `;

        // Add to map container
        document.getElementById('map').appendChild(switcherDiv);

        // Add click handler
        document.getElementById('layerSwitchBtn').addEventListener('click', () => {
            this.switchMapLayer();
        });
    }

    // Switch between map layers (cycles through Google → OSM → Yandex → Google)
    switchMapLayer() {
        const btn = document.getElementById('layerSwitchBtn');

        if (this.currentLayer === 'google') {
            // Switch to OpenStreetMap
            this.map.removeLayer(this.googleLayer);
            if (this.yandexLayer) {
                this.map.removeLayer(this.yandexLayer); // Ensure other layers are removed
            }
            this.osmLayer.addTo(this.map);
            this.currentLayer = 'osm';

            btn.textContent = '🗺️ OSM';
            btn.className = 'layer-switch-btn osm-active';
            btn.title = this.yandexLayer ? 'Switch to Yandex Maps (M key)' : 'Switch to Google Maps (M key)';

            this.updateStatus('Switched to OpenStreetMap');
        } else if (this.currentLayer === 'osm') {
            // Switch to Yandex if available, otherwise switch directly to Google
            if (this.yandexLayer) {
                this.map.removeLayer(this.osmLayer);
                this.map.removeLayer(this.googleLayer);
                this.yandexLayer.addTo(this.map);
                this.currentLayer = 'yandex';

                btn.textContent = '🌍 Yandex';
                btn.className = 'layer-switch-btn yandex-active';
                btn.title = 'Switch to Google Maps (M key)';

                this.updateStatus('Switched to Yandex Maps');
            } else {
                this.map.removeLayer(this.osmLayer);
                this.googleLayer.addTo(this.map);
                this.currentLayer = 'google';

                btn.textContent = '🌎 Google';
                btn.className = 'layer-switch-btn google-active';
                btn.title = 'Switch to OpenStreetMap (M key)';

                this.updateStatus('Switched to Google Maps (Yandex Maps unavailable)');
            }
        } else {
            // Switch to Google Maps
            if (this.yandexLayer) {
                this.map.removeLayer(this.yandexLayer);
            }
            this.map.removeLayer(this.osmLayer);
            this.googleLayer.addTo(this.map);
            this.currentLayer = 'google';

            btn.textContent = '🌎 Google';
            btn.className = 'layer-switch-btn google-active';
            btn.title = 'Switch to OpenStreetMap (M key)';

            this.updateStatus('Switched to Google Maps Satellite');
        }
    }

    // Save pins to server
    async savePins() {
        // Debounce: cancel any pending save and schedule a new one
        if (this._saveTimer) clearTimeout(this._saveTimer);
        this._saveTimer = setTimeout(() => this._doSavePins(), 500);
    }

    async _doSavePins() {
        if (this.isLoading) return;
        this.isLoading = true;

        try {
            // Prepare data for saving (include street names, custom data, and importedFromFile flag)
            const pinsToSave = this.houseData.map(pin => {
                const pinData = {
                    id: pin.id,
                    name: pin.name,
                    lat: pin.lat,
                    lng: pin.lng,
                    isFromGeoTiff: pin.isFromGeoTiff,
                    createdAt: pin.createdAt
                };

                // Preserve original OSM ID if it exists
                if (pin.osmId) {
                    pinData.osmId = pin.osmId;
                }

                // Preserve importedFromFile flag so default values/templates never apply to imported pins even across reloads
                if (pin.importedFromFile) {
                    pinData.importedFromFile = true;
                }

                // Include street name if it exists
                if (pin.streetName) {
                    pinData.streetName = pin.streetName;
                }

                // Include custom column data if it exists
                if (pin.customData) {
                    pinData.customData = pin.customData;
                }

                return pinData;
            });

            // Use requestIdleCallback to serialize off the critical path
            const json = JSON.stringify(pinsToSave);
            if (typeof requestIdleCallback !== 'undefined') {
                requestIdleCallback(() => {
                    try { localStorage.setItem('cadastral_pins', json); } catch(e) { console.error('Save error:', e); }
                });
            } else {
                localStorage.setItem('cadastral_pins', json);
            }

            this.updateStatus(`Pins saved successfully (${pinsToSave.length} pins)`);
        } catch (error) {
            console.error('Error saving pins:', error);
            this.updateStatus('Error saving pins: ' + error.message, true);
        } finally {
            this.isLoading = false;
        }
    }

    // Load pins from localStorage
    async loadPins() {
        if (this.isLoading) return;
        this.isLoading = true;

        try {
            // Load from localStorage instead of server
            const savedPins = localStorage.getItem('cadastral_pins');
            if (!savedPins) {
                this.updateStatus('No saved pins found');
                return;
            }

            const pins = JSON.parse(savedPins);

            // Clear existing pins
            this.houseData.forEach(house => {
                if (house.marker) {
                    this.map.removeLayer(house.marker);
                }
            });

            // Add loaded pins with batch mode to prevent table rebuilds
            this.houseData = [];
            this.batchMode = true;
            for (const pin of pins) {
                const added = this.addHousePin(
                    { lat: pin.lat, lng: pin.lng },
                    pin.name,
                    pin.isFromGeoTiff,
                    true, // Skip save to prevent recursion
                    true  // Skip defaults so loaded pins remain exactly as saved without auto-applying defaults
                );
                if (added) {
                    // Preserve the saved internal ID to maintain stability across reloads
                    if (pin.id) added.id = pin.id;

                    // Preserve original OSM ID if it exists
                    if (pin.osmId) added.osmId = pin.osmId;

                    // Preserve importedFromFile flag
                    if (pin.importedFromFile) added.importedFromFile = true;

                    // Preserve creation time if provided; fallback to id or now
                    added.createdAt = Number(pin.createdAt) || Number(pin.id) || added.createdAt || Date.now();

                    // Add street name if it exists in the loaded data
                    if (pin.streetName) {
                        added.streetName = pin.streetName;
                    }

                    // Add custom column data if it exists
                    if (pin.customData) {
                        added.customData = pin.customData;
                    }
                }
            }
            this.batchMode = false;

            this.updateDataTable();
            this.updateStatus(`Loaded ${pins.length} pins from local storage`);
        } catch (error) {
            console.error('Error loading pins:', error);
            this.updateStatus('Error loading pins: ' + error.message, true);
        } finally {
            this.isLoading = false;
        }
    }

    setupEventListeners() {
        // Virtual Scrolling Listener for House Data Table
        const vsc = document.getElementById('virtualScrollContainer');
        if (vsc) {
            vsc.addEventListener('scroll', () => {
                // Simple throttle using requestAnimationFrame
                if (this._scrollTicking) return;
                this._scrollTicking = true;
                requestAnimationFrame(() => {
                    this.renderVisibleRows();
                    this._scrollTicking = false;
                });
            });
        }

        // Virtual Scrolling Listener for OSM Road Table
        const roadVsc = document.getElementById('roadVirtualScrollContainer');
        if (roadVsc) {
            roadVsc.addEventListener('scroll', () => {
                if (this._roadScrollTicking) return;
                this._roadScrollTicking = true;
                requestAnimationFrame(() => {
                    this.renderVisibleRoadRows();
                    this._roadScrollTicking = false;
                });
            });
        }

        // Fast Naming via Hover - Global Key Listener
        document.addEventListener('keydown', (e) => {
            // Only proceed if we are hovering a road AND it has a hitArea
            if (!this.hoveredRoad || !this.hoveredHitArea) return;

            // Don't interfere if user is typing in an input field (search, modal, etc.)
            if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;

            // Handle 'Enter' -> Commit
            if (e.key === 'Enter') {
                e.preventDefault();
                e.stopImmediatePropagation();
                // Commit change if different
                if (this.hoveredRoadDraftName !== (this.hoveredRoad.name || '')) {
                    this.hoveredRoad.name = this.hoveredRoadDraftName;
                    this.updateStatus(`✅ Renamed road to: ${this.hoveredRoadDraftName}`);
                    this.updateAllRoadColors(); // Refresh colors/status

                    // Flash success in tooltip
                    if (this.hoveredHitArea.getTooltip()) {
                        this.hoveredHitArea.setTooltipContent(`✅ ${this.hoveredRoadDraftName}`);
                        setTimeout(() => {
                            // Revert to normal display if still hovering
                            if (this.hoveredHitArea && this.hoveredRoad === this.hoveredRoad) {
                                this.hoveredHitArea.setTooltipContent(this.hoveredRoad.name);
                            }
                        }, 800);
                    }

                    // UPDATE POPUP (Fixes the sync issue)
                    const roadData = this.hoveredRoad;
                    const hasName = roadData.name && roadData.name !== 'Unnamed Road';
                    const lineColor = hasName ? '#27ae60' : '#e67e22';
                    this.hoveredHitArea.setPopupContent(`
                        <div style="font-size: 13px;">
                            <strong>${roadData.name}</strong><br>
                            <small>Type: ${roadData.type}</small><br>
                            <small>ID: ${roadData.osmId}</small><br>
                            <small>Status: ${hasName ? '✅ Named' : '⚠️ Unnamed'}</small><br>
                            <small style="color: ${lineColor};">● ${hasName ? 'Green (has name)' : 'Orange (no name)'}</small>
                        </div>
                    `);
                }
                return;
            }

            // Handle 'Escape' -> Cancel draft
            if (e.key === 'Escape') {
                e.preventDefault();
                e.stopImmediatePropagation();
                this.hoveredRoadDraftName = this.hoveredRoad.name || '';
                if (this.hoveredHitArea.getTooltip()) {
                    this.hoveredHitArea.setTooltipContent(this.hoveredRoad.name); // Revert to original
                }
                return;
            }

            // Handle Typing (Letters, Numbers, Space, dash, Backspace)
            // Allow basic text characters
            if (e.key.length === 1 || e.key === 'Backspace') {
                // BLOCK ALL OTHER SHORTCUTS
                e.stopImmediatePropagation();

                // Prevent Backspace from navigating back (if browser allows)
                if (e.key === 'Backspace') e.preventDefault();

                if (e.key === 'Backspace') {
                    this.hoveredRoadDraftName = this.hoveredRoadDraftName.slice(0, -1);
                } else {
                    this.hoveredRoadDraftName += e.key;
                }

                // Update Tooltip Real-time
                if (this.hoveredHitArea.getTooltip()) {
                    // Show "Writing" state with pencil and caret
                    this.hoveredHitArea.setTooltipContent(`✏️ ${this.hoveredRoadDraftName}|`);
                }
            }
        });

        // Quick pin mode toggle
        document.getElementById('toggleQuickMode').addEventListener('click', () => {
            this.toggleQuickMode();
        });

        // Range fill mode toggle
        const rangeBtn = document.getElementById('toggleRangeFillMode');
        if (rangeBtn) {
            rangeBtn.addEventListener('click', () => this.toggleRangeFillMode());
        }

        // Range +2 fill mode toggle
        const range2Btn = document.getElementById('toggleRangeFill2Mode');
        if (range2Btn) {
            range2Btn.addEventListener('click', () => this.toggleRangeFill2Mode());
        }

        // File upload
        document.getElementById('fileInput').addEventListener('change', (e) => {
            this.handleFileUpload(e);
        });

        // Clear all layers button
        document.getElementById('clearAllLayers').addEventListener('click', () => {
            this.clearAllLayers();
        });

        // Search functionality with debounce + persistence
        const searchInput = document.getElementById('searchInput');
        const onSearchInput = (e) => {
            this.currentSearchTerm = (e.target.value || '').trim();
            // Persist search term
            try { localStorage.setItem('searchTerm', this.currentSearchTerm); } catch (_) { }
            this.debouncedApplyFilters();
        };
        searchInput.addEventListener('input', onSearchInput);

        // Source filter with persistence
        // Source filter removed from UI; keep value 'all'
        this.currentSourceFilter = 'all';

        // Clear filters
        document.getElementById('clearFilters').addEventListener('click', () => {
            searchInput.value = '';
            this.currentSearchTerm = '';
            this.currentSourceFilter = 'all';
            try { localStorage.removeItem('searchTerm'); localStorage.removeItem('sourceFilter'); } catch (_) { }
            this.applyFilters();
        });

        // Opacity sliders (both main and toolbar)
        const opacitySlider = document.getElementById('opacitySlider');
        const toolbarOpacitySlider = document.getElementById('toolbarOpacitySlider');

        opacitySlider.addEventListener('input', (e) => {
            this.updateOpacity(e.target.value);
        });

        toolbarOpacitySlider.addEventListener('input', (e) => {
            this.updateOpacity(e.target.value);
        });

        // Control buttons
        document.getElementById('toggleAdjustmentMode').addEventListener('click', () => {
            this.enterAdjustmentMode();
        });

        document.getElementById('lockOverlay').addEventListener('click', () => {
            this.lockOverlay();
        });

        document.getElementById('unlockOverlay').addEventListener('click', () => {
            this.unlockOverlay();
        });

        document.getElementById('toggleEditMode').addEventListener('click', () => {
            this.toggleEditMode();
        });

        document.getElementById('clearPins').addEventListener('click', () => {
            this.clearAllPins();
        });

        document.getElementById('downloadExcel').addEventListener('click', () => {
            this.downloadExcel();
        });

        document.getElementById('downloadCSV').addEventListener('click', () => {
            this.downloadCSV();
        });

        document.getElementById('exportOSM').addEventListener('click', () => {
            this.exportOSM();
        });

        // Toolbar buttons
        document.getElementById('closeAdjustment').addEventListener('click', () => {
            this.exitAdjustmentMode();
        });

        document.getElementById('resetTransform').addEventListener('click', () => {
            this.resetOverlayTransform();
        });

        document.getElementById('fitToView').addEventListener('click', () => {
            this.fitOverlayToView();
        });

        // Initialize Split Mode UI
        this.initSplitModeUI();

        // Modal handlers
        document.getElementById('confirmName').addEventListener('click', () => {
            this.confirmHouseName();
        });

        document.getElementById('cancelName').addEventListener('click', () => {
            this.cancelHouseName();
        });

        // Custom column modal handlers
        document.getElementById('addCustomColumnBtn').addEventListener('click', () => {
            this.showCustomColumnModal();
        });

        document.getElementById('confirmCustomColumn').addEventListener('click', () => {
            this.confirmCustomColumn();
        });

        document.getElementById('cancelCustomColumn').addEventListener('click', () => {
            this.hideCustomColumnModal();
        });

        // Edit column modal handlers
        document.getElementById('confirmEditColumn').addEventListener('click', () => {
            this.confirmEditColumn();
        });

        document.getElementById('cancelEditColumn').addEventListener('click', () => {
            this.hideEditColumnModal();
        });

        // Custom column modal keyboard shortcuts
        document.getElementById('customColumnName').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                document.getElementById('customColumnValue').focus();
            }
        });

        document.getElementById('customColumnValue').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                this.confirmCustomColumn();
            }
        });

        // Edit column modal keyboard shortcuts
        document.getElementById('editColumnName').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                document.getElementById('editColumnValue').focus();
            }
        });

        document.getElementById('editColumnValue').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                this.confirmEditColumn();
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && document.getElementById('customColumnModal').style.display === 'block') {
                e.preventDefault();
                this.hideCustomColumnModal();
            }
            if (e.key === 'Escape' && document.getElementById('editColumnModal').style.display === 'block') {
                e.preventDefault();
                this.hideEditColumnModal();
            }
        });

        // Click outside modal to close
        document.getElementById('customColumnModal').addEventListener('click', (e) => {
            if (e.target.id === 'customColumnModal') {
                this.hideCustomColumnModal();
            }
        });

        document.getElementById('editColumnModal').addEventListener('click', (e) => {
            if (e.target.id === 'editColumnModal') {
                this.hideEditColumnModal();
            }
        });

        // Voice input handler
        document.getElementById('voiceInputBtn').addEventListener('click', () => {
            this.startVoiceInput();
        });

        // Enter key in modal
        const nameInput = document.getElementById('houseName');
        nameInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                this.confirmHouseName();
            }
        });
        nameInput.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                this.cancelHouseName();
            }
        });

        // Close modal on outside click
        document.getElementById('nameModal').addEventListener('click', (e) => {
            if (e.target.id === 'nameModal') {
                this.cancelHouseName();
            }
        });

        // Mouse events for overlay transformation
        document.addEventListener('mousedown', (e) => this.handleMouseDown(e));
        // Use Leaflet's mousemove for better latlng stability
        this.map.on('mousemove', L.Util.throttle((e) => this.handleMouseMove(e), 16));
        document.addEventListener('mouseup', (e) => this.handleMouseUp(e));
        // Create debounced function (150 ms) for search apply
        this.debouncedApplyFilters = this.debounce(() => this.applyFilters(), 150);

        // Restore persisted filters
        this.restoreFiltersFromStorage();

        // OSM Road Management event listeners
        document.getElementById('toggleOSMRoadMode').addEventListener('click', () => {
            this.toggleOSMRoadMode();
        });

        document.getElementById('closeOSMRoadPanel').addEventListener('click', () => {
            this.toggleOSMRoadMode();
        });

        document.getElementById('importOSMRoadsBtn').addEventListener('click', () => {
            this.importOSMRoadsFromView();
        });

        document.getElementById('importOSMRoadsPolygonBtn').addEventListener('click', () => {
            this.toggleRoadAreaSelectionMode();
        });

        document.getElementById('importOSMRoadsBoundaryBtn').addEventListener('click', () => {
            this.toggleRoadImportBoundaryMode();
        });

        document.getElementById('searchBoundaryBtn').addEventListener('click', () => {
            this.searchRoadImportBoundary();
        });

        document.getElementById('cancelBoundarySearchBtn').addEventListener('click', () => {
            this.cancelRoadImportBoundarySearch();
        });

        document.getElementById('confirmBoundaryImportBtn').addEventListener('click', () => {
            this.confirmRoadImportBoundary();
        });

        document.getElementById('clearBoundaryBtn').addEventListener('click', () => {
            this.clearRoadImportBoundary();
        });

        document.getElementById('boundarySearchInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.searchRoadImportBoundary();
            }
        });

        document.getElementById('uploadOSMFileBtn').addEventListener('click', () => {
            document.getElementById('osmFileInput').click();
        });

        document.getElementById('osmFileInput').addEventListener('change', (e) => {
            this.uploadOSMFile(e);
        });

        document.getElementById('toggleStreetNameCapture').addEventListener('click', () => this.toggleStreetNameCapture());
        document.getElementById('toggleStreetCaptureFromRoad').addEventListener('click', () => this.toggleStreetCaptureFromRoadMode());
        document.getElementById('toggleSnapToStreet').addEventListener('click', () => this.toggleSnapToStreetMode());
        document.getElementById('toggleLaserMode').addEventListener('click', () => this.toggleLaserMode());

        // Positive ID Mode Toggle
        const positiveIdBtn = document.getElementById('togglePositiveIdMode');
        if (positiveIdBtn) {
            positiveIdBtn.addEventListener('click', () => this.togglePositiveIdMode());
        }

        document.getElementById('osmStreetNameCapture').addEventListener('click', () => {
            this.toggleOSMStreetNameCapture();
        });

        document.getElementById('preventDuplicateImportBtn').addEventListener('click', () => {
            this.togglePreventDuplicateImport();
        });

        document.getElementById('duplicateManagementModeBtn').addEventListener('click', () => {
            this.toggleDuplicateManagementMode();
        });

        const wipeSelectedBtn = document.getElementById('wipeSelectedDuplicatesBtn');
        if (wipeSelectedBtn) {
            wipeSelectedBtn.addEventListener('click', () => this.wipeSelectedDuplicateNames());
        }

        const deleteSelectedBtn = document.getElementById('deleteSelectedDuplicatesBtn');
        if (deleteSelectedBtn) {
            deleteSelectedBtn.addEventListener('click', () => this.deleteSelectedDuplicateRoads());
        }

        document.getElementById('regeocodeDuplicatesBtn').addEventListener('click', () => {
            this.regeocodeDuplicateRoads();
        });

        document.getElementById('splitRoadModeBtn').addEventListener('click', () => {
            this.toggleSplitRoadMode();
        });

        document.getElementById('roadPolygonSelectMode').addEventListener('click', () => {
            this.toggleRoadPolygonSelectMode();
        });

        document.getElementById('exportRoadsToOSM').addEventListener('click', () => {
            this.exportOSMRoads();
        });

        document.getElementById('clearOSMRoads').addEventListener('click', () => {
            this.clearOSMRoads();
        });

        document.getElementById('exportCombinedOSM').addEventListener('click', () => {
            this.exportCombinedOSM();
        });

        // Administrative Boundary Management event listeners
        document.getElementById('toggleAdminBoundaryMode').addEventListener('click', () => {
            this.toggleAdminBoundaryMode();
        });

        document.getElementById('closeAdminBoundaryPanel').addEventListener('click', () => {
            this.toggleAdminBoundaryMode();
        });

        document.getElementById('importBoundaryViewportBtn').addEventListener('click', () => {
            this.importBoundariesFromViewport();
        });

        document.getElementById('importBoundarySearchBtn').addEventListener('click', () => {
            this.toggleAdminBoundarySearch();
        });

        document.getElementById('uploadBoundaryFileBtn').addEventListener('click', () => {
            document.getElementById('boundaryFileInput').click();
        });



        document.getElementById('drawBoundaryBtn').addEventListener('click', () => {
            this.toggleBoundaryDrawMode();
        });

        document.getElementById('boundarySelectModeBtn').addEventListener('click', () => {
            this.toggleBoundarySelectMode();
        });

        document.getElementById('editBoundaryTagsBtn').addEventListener('click', () => {
            this.showBoundaryTagsModal();
        });

        document.getElementById('exportBoundariesBtn').addEventListener('click', () => {
            this.exportBoundaries();
        });

        document.getElementById('exportAllWithBoundariesBtn').addEventListener('click', () => {
            this.exportAllWithBoundaries();
        });

        document.getElementById('clearBoundariesBtn').addEventListener('click', () => {
            this.clearAllBoundaries();
        });

        document.getElementById('searchAdminBoundaryBtn').addEventListener('click', () => {
            this.searchAdminBoundary();
        });

        document.getElementById('cancelAdminBoundarySearchBtn').addEventListener('click', () => {
            this.cancelAdminBoundarySearch();
        });

        document.getElementById('adminBoundarySearchInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.searchAdminBoundary();
            }
        });

        document.getElementById('zoomToSelectedBoundaryBtn').addEventListener('click', () => {
            this.zoomToSelectedBoundary();
        });

        document.getElementById('deselectBoundaryBtn').addEventListener('click', () => {
            this.deselectBoundary();
        });

        // Boundary tags modal event listeners
        document.getElementById('addBoundaryTagBtn').addEventListener('click', () => {
            this.addBoundaryTag();
        });

        document.getElementById('saveBoundaryTags').addEventListener('click', () => {
            this.saveBoundaryTags();
        });

        document.getElementById('cancelBoundaryTags').addEventListener('click', () => {
            this.hideBoundaryTagsModal();
        });

        // Keyboard shortcuts for Duplicate Management Mode
        document.addEventListener('keydown', (e) => {
            this.handleDuplicateManagementKeyboard(e);
        });

        // Close button for duplicate management info panel
        const closeDuplicateInfoBtn = document.getElementById('closeDuplicateInfo');
        if (closeDuplicateInfoBtn) {
            closeDuplicateInfoBtn.addEventListener('click', () => {
                if (this.duplicateManagementMode) {
                    this.toggleDuplicateManagementMode();
                }
            });
        }
        // Create the custom "Laser All" control
        const LaserAllControl = L.Control.extend({
            options: {
                position: 'topleft' // Same position as zoom control
            },
            onAdd: (map) => {
                const container = L.DomUtil.create('div', 'leaflet-bar leaflet-control leaflet-control-laser-all');
                const button = L.DomUtil.create('a', '', container);
                button.href = '#';
                button.title = 'Laser All Pins';
                button.innerHTML = '🔦';
                button.role = 'button';
                button.ariaLabel = 'Laser All Pins';

                L.DomEvent.disableClickPropagation(button);
                L.DomEvent.on(button, 'click', (e) => {
                    L.DomEvent.stop(e);
                    this.toggleLaserAllMode(button);
                });

                return container;
            }
        });

        // Add the control to the map
        this.map.addControl(new LaserAllControl());
    }

    handleFileUpload(event) {
        const files = Array.from(event.target.files);
        if (!files || files.length === 0) return;

        // Process multiple files
        console.log(`Processing ${files.length} file(s)`);
        files.forEach((file, index) => {
            setTimeout(() => this.processFile(file), index * 100); // Stagger uploads
        });
    }

    processFile(file) {
        if (!file) return;

        // Validate file size (100MB max)
        const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB
        if (file.size > MAX_FILE_SIZE) {
            this.updateStatus(`Error: File size must be less than ${MAX_FILE_SIZE / 1024 / 1024}MB`, 'error');
            return;
        }

        console.log('File selected:', file.name, file.type, file.size);

        // Check file type
        const isGeoTiff = file.name.toLowerCase().endsWith('.tif') ||
            file.name.toLowerCase().endsWith('.tiff') ||
            file.type === 'image/tiff';

        const isOSM = file.name.toLowerCase().endsWith('.osm') ||
            file.type === 'application/xml' ||
            file.type === 'text/xml';

        // Show loading state
        const statusElement = document.getElementById('statusText');
        const originalStatus = statusElement.textContent;

        if (isOSM) {
            this.updateStatus('Processing OSM file...');
            this.handleOSMFile(file);
            return;
        } else {
            this.updateStatus(`Processing ${isGeoTiff ? 'GeoTIFF' : 'image'} file...`);
        }

        // Validate file signature for GeoTIFF
        if (isGeoTiff) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const arr = new Uint8Array(e.target.result);
                // Check for TIFF header (II for little-endian, MM for big-endian)
                if (arr.length >= 4 &&
                    !((arr[0] === 0x49 && arr[1] === 0x49 && arr[2] === 0x2A && arr[3] === 0x00) || // II*\0
                        (arr[0] === 0x4D && arr[1] === 0x4D && arr[2] === 0x00 && arr[3] === 0x2A))) {  // MM\0*
                    this.updateStatus('Error: Not a valid TIFF/GeoTIFF file', 'error');
                    return;
                }
                this.uploadFile(file, isGeoTiff);
            };
            reader.onerror = () => {
                this.updateStatus('Error reading file', 'error');
            };
            // Only read first 4 bytes for signature check
            reader.readAsArrayBuffer(file.slice(0, 4));
        } else {
            this.uploadFile(file, false);
        }
    }

    uploadFile(file, isGeoTiff) {
        const formData = new FormData();
        formData.append('cadastralMap', file);
        formData.append('isGeoTiff', isGeoTiff);

        // Show progress
        const progressElement = document.createElement('div');
        progressElement.style.marginTop = '5px';
        progressElement.style.width = '100%';
        progressElement.style.height = '4px';
        progressElement.style.backgroundColor = '#e0e0e0';
        progressElement.style.borderRadius = '2px';
        progressElement.style.overflow = 'hidden';

        const progressBar = document.createElement('div');
        progressBar.style.height = '100%';
        progressBar.style.width = '0%';
        progressBar.style.backgroundColor = '#3498db';
        progressBar.style.transition = 'width 0.3s ease';
        progressElement.appendChild(progressBar);

        const statusContainer = document.getElementById('statusText').parentNode;
        statusContainer.appendChild(progressElement);

        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/upload', true);

        xhr.upload.onprogress = (e) => {
            if (e.lengthComputable) {
                const percentComplete = Math.round((e.loaded / e.total) * 100);
                progressBar.style.width = percentComplete + '%';
                this.updateStatus(`Uploading: ${percentComplete}%`);
            }
        };

        xhr.onload = () => {
            statusContainer.removeChild(progressElement);

            if (xhr.status === 200) {
                try {
                    const data = JSON.parse(xhr.responseText);
                    this.handleUploadResponse(data);
                } catch (e) {
                    console.error('Error parsing server response:', e);
                    this.updateStatus('Error parsing server response', 'error');
                }
            } else {
                let errorMsg = 'Upload failed';
                try {
                    const errorData = JSON.parse(xhr.responseText);
                    errorMsg = errorData.error || errorMsg;
                } catch (e) {
                    errorMsg = `Server error: ${xhr.status} ${xhr.statusText}`;
                }
                this.updateStatus(errorMsg, 'error');
            }
        };

        xhr.onerror = () => {
            statusContainer.removeChild(progressElement);
            this.updateStatus('Network error during upload', 'error');
        };

        xhr.send(formData);
    }

    handleUploadResponse(data) {
        console.log('Upload response data:', data);
        if (data.success) {
            // Store upload information for OCR processing
            // For GeoTIFF files, use the display path (PNG version) for OCR
            const ocrFilename = data.isGeoTiff && data.path !== data.originalPath
                ? data.path.split('/').pop() // Extract filename from path
                : data.filename;

            this.lastUpload = {
                filename: data.filename,
                ocrFilename: ocrFilename,
                originalPath: data.originalPath,
                isGeoTiff: data.isGeoTiff,
                geoData: data.geoData || null
            };

            // Add as new layer instead of replacing
            if (data.isGeoTiff && data.geoData) {
                this.addLayerGeoTiff(data.path, data.geoData, ocrFilename);
            } else {
                this.addLayerImage(data.path, ocrFilename);
            }

            this.showFileTypeIndicator(data.isGeoTiff);
            this.updateStatus(`Successfully loaded ${data.isGeoTiff ? 'GeoTIFF' : 'image'} file (${this.overlayLayers.length} layers)`);

            // Show OCR buttons and set up click handlers
            const ocrBtn = document.getElementById('runOcr');
            const clearOcrBtn = document.getElementById('clearOcrPins');

            ocrBtn.style.display = 'inline-block';
            clearOcrBtn.style.display = 'inline-block';

            ocrBtn.onclick = () => this.runOCRAndPlacePins();
            clearOcrBtn.onclick = () => this.clearOCRPins();

        } else {
            console.error('Upload failed:', data.error);
            this.updateStatus('Error: ' + (data.error || 'Unknown error'), 'error');
        }
    }

    async handleOSMFile(file) {
        try {
            this.updateStatus('📂 Reading Unified OSM file...');
            const text = await this.readFileAsText(file);
            const parser = new DOMParser();
            const xmlDoc = parser.parseFromString(text, 'text/xml');

            if (xmlDoc.getElementsByTagName('parsererror').length > 0) {
                throw new Error('Invalid XML file');
            }

            // 0. Ensure Layers Visuals are Ready
            if (!this.adminBoundaryLayer) this.adminBoundaryLayer = L.layerGroup().addTo(this.map);
            if (!this.osmRoadLayer) this.osmRoadLayer = L.layerGroup().addTo(this.map);
            if (!this.intersectionLayer) this.intersectionLayer = L.layerGroup().addTo(this.map);
            if (!this.endpointLayer) this.endpointLayer = L.layerGroup().addTo(this.map);

            // 1. Process BOUNDARIES (via AdminBoundaryManager)
            if (this.parseOSMContent) {
                this.updateStatus('🏗️ Importing Boundaries (Pass 1/3)...');
                try {
                    // parseOSMContent parses the text independently. 
                    this.parseOSMContent(text);
                } catch (e) {
                    console.error("Boundary import failed", e);
                }
            }

            // 2. Process ROADS (via new helper)
            this.updateStatus('🛣️ Importing Roads (Pass 2/3)...');
            const roadResult = await this.importOSMRoadsFromXML(xmlDoc);

            // 3. Process PINS (Existing logic)
            this.updateStatus('📍 Importing House Pins (Pass 3/3)...');
            const osmData = this.parseOSMFile(text);

            if (!osmData || osmData.length === 0) {
                this.updateStatus('No specific House Pins found (Notes/Addr).');
            } else {
                this.updateStatus(`Processing ${osmData.length} House Pins...`);
            }

            // Continue with existing Pin Import Logic...


            // Auto-detect and create custom columns from OSM tags
            await this.autoDetectOSMColumns(osmData);

            let successCount = 0;
            let errorCount = 0;

            // Process OSM nodes in chunks
            const chunkSize = 50;
            const totalChunks = Math.ceil(osmData.length / chunkSize);

            // Enable batch mode to prevent table rebuilds on each pin
            this.batchMode = true;

            for (let i = 0; i < osmData.length; i += chunkSize) {
                const chunk = osmData.slice(i, i + chunkSize);
                const currentChunk = Math.floor(i / chunkSize) + 1;

                this.updateStatus(`Processing OSM chunk ${currentChunk} of ${totalChunks}...`);

                for (const nodeData of chunk) {
                    try {
                        // Create pin from OSM node
                        const newPin = this.addHousePin(
                            { lat: nodeData.lat, lng: nodeData.lon },
                            nodeData.name || nodeData.housenumber || `Node ${nodeData.id}`,
                            false, // Not from GeoTIFF
                            true,  // Skip individual saves
                            true   // Skip default values during file import
                        );

                        if (newPin) {
                            // Preserve original OSM node ID
                            if (nodeData.id) {
                                newPin.osmId = nodeData.id;
                            }

                            // Add street name if available
                            if (nodeData.street) {
                                newPin.streetName = nodeData.street;
                            }

                            // Add all OSM tags as custom data
                            if (nodeData.tags && Object.keys(nodeData.tags).length > 0) {
                                if (!newPin.customData) newPin.customData = {};

                                // Map OSM tags to custom columns
                                this.customColumns.forEach(column => {
                                    const tagValue = nodeData.tags[column.osmTag];
                                    if (tagValue !== undefined && tagValue !== null) {
                                        newPin.customData[column.id] = String(tagValue).trim();
                                    } else {
                                        newPin.customData[column.id] = '';
                                    }
                                });
                            }

                            successCount++;
                        } else {
                            errorCount++;
                        }
                    } catch (error) {
                        console.error('Error processing OSM node:', nodeData.id, error);
                        errorCount++;
                    }
                }

                // Small delay to prevent UI blocking
                await new Promise(resolve => setTimeout(resolve, 1));
            }

            // Disable batch mode and trigger single table rebuild
            this.batchMode = false;
            this.applyFilters();

            // Save all pins at once after import
            if (successCount > 0) {
                this.updateStatus(`Saving ${successCount} OSM pins...`);
                await this.savePins();
            }

            // Final status update
            if (successCount > 0) {
                this.updateStatus(`Successfully imported ${successCount} OSM nodes${errorCount > 0 ? ` (${errorCount} errors)` : ''}`);
            } else {
                this.updateStatus('Failed to import any OSM nodes. Please check the file format.');
            }

            this.updateStatus(`✅ Unified Import Complete for ${file.name}`);

            // Summarize all imports
            const msg = [
                `✅ Unified Import Complete:`,
                `- Boundaries: Checked`,
                `- Roads: ${roadResult.imported} imported (${roadResult.skipped} skipped)`,
                `- Pins: ${successCount} imported`
            ].join('\n');

            this.updateStatus(msg);
            console.log(msg);

        } catch (error) {
            console.error('Unified OSM file processing error:', error);
            this.updateStatus(`Error processing Unified OSM file: ${error.message}`, 'error');
        }
    }

    readFileAsText(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = (e) => reject(new Error('Failed to read file'));
            reader.readAsText(file, 'utf-8');
        });
    }

    parseOSMFile(xmlText) {
        try {
            const parser = new DOMParser();
            const xmlDoc = parser.parseFromString(xmlText, 'text/xml');

            // Check for parsing errors
            const parserError = xmlDoc.querySelector('parsererror');
            if (parserError) {
                throw new Error('Invalid XML format');
            }

            const nodes = xmlDoc.querySelectorAll('node');
            const osmData = [];

            nodes.forEach(node => {
                const id = node.getAttribute('id');
                const lat = parseFloat(node.getAttribute('lat'));
                const lon = parseFloat(node.getAttribute('lon'));

                if (isNaN(lat) || isNaN(lon)) {
                    console.warn(`Skipping node ${id}: Invalid coordinates`);
                    return;
                }

                // Extract all tags
                const tags = {};
                const tagElements = node.querySelectorAll('tag');
                tagElements.forEach(tag => {
                    const key = tag.getAttribute('k');
                    const value = tag.getAttribute('v');
                    if (key && value) {
                        tags[key] = value;
                    }
                });

                // Extract common fields
                const nodeData = {
                    id: id,
                    lat: lat,
                    lon: lon,
                    tags: tags,
                    name: tags.name || tags['addr:housenumber'] || tags.ref,
                    housenumber: tags['addr:housenumber'],
                    street: tags['addr:street'],
                    building: tags.building,
                    buildingMaterial: tags['building:material'],
                    buildingLevels: tags['building:levels'],
                    buildingCondition: tags['building:condition'],
                    country: tags['addr:country'],
                    region: tags['addr:region'],
                    county: tags['addr:county'],
                    city: tags['addr:city'],
                    suburb: tags['addr:suburb'],
                    neighbourhood: tags['addr:neighbourhood'],
                    place: tags['addr:place'],
                    ref: tags.ref
                };

                osmData.push(nodeData);
            });

            console.log(`Parsed ${osmData.length} OSM nodes`);
            return osmData;

        } catch (error) {
            console.error('Error parsing OSM file:', error);
            throw new Error('Failed to parse OSM file: ' + error.message);
        }
    }

    async autoDetectOSMColumns(osmData) {
        if (!osmData || osmData.length === 0) return;

        // Collect all unique tag keys from all nodes
        const allTags = new Set();
        osmData.forEach(node => {
            if (node.tags) {
                Object.keys(node.tags).forEach(key => allTags.add(key));
            }
        });

        // Define standard OSM tags that should become custom columns
        const osmTagMappings = {
            'building': 'Building Type',
            'building:material': 'Building Material',
            'building:levels': 'Building Levels',
            'building:condition': 'Building Condition',
            'addr:country': 'Country',
            'addr:region': 'Region',
            'addr:county': 'County',
            'addr:city': 'City',
            'addr:suburb': 'Suburb',
            'addr:neighbourhood': 'Neighbourhood',
            'addr:place': 'Place',
            'ref': 'Reference'
        };

        const columnsToCreate = [];

        // Check which OSM tags should become custom columns
        for (const [osmTag, columnName] of Object.entries(osmTagMappings)) {
            if (allTags.has(osmTag) && !this.customColumns.some(col => col.name.toLowerCase() === columnName.toLowerCase())) {
                // Analyze values to determine default
                const values = osmData.map(node => node.tags[osmTag]).filter(val => val && val.trim() !== '');
                const defaultValue = this.getMostCommonValue(values) || '';

                columnsToCreate.push({
                    osmTag: osmTag,
                    name: columnName,
                    defaultValue: defaultValue
                });
            }
        }

        if (columnsToCreate.length === 0) {
            console.log('No new OSM columns to create');
            return;
        }

        console.log('Creating OSM custom columns:', columnsToCreate.map(c => c.name));
        this.updateStatus(`Auto-detecting ${columnsToCreate.length} OSM columns: ${columnsToCreate.map(c => c.name).join(', ')}`);

        // Create custom columns
        for (const columnInfo of columnsToCreate) {
            const columnId = Date.now() + Math.random();

            const newColumn = {
                id: columnId,
                name: columnInfo.name,
                defaultValue: columnInfo.defaultValue,
                osmTag: columnInfo.osmTag // Store OSM tag for mapping
            };

            this.customColumns.push(newColumn);
            console.log(`Created OSM column: ${columnInfo.name} (OSM tag: ${columnInfo.osmTag}, default: "${columnInfo.defaultValue}")`);
        }

        // Save new custom columns
        this.saveCustomColumns();

        // Apply defaults to existing pins
        if (columnsToCreate.length > 0) {
            this.houseData.forEach(house => {
                if (!house.customData) house.customData = {};

                columnsToCreate.forEach(columnInfo => {
                    const column = this.customColumns.find(col => col.osmTag === columnInfo.osmTag);
                    if (column && house.customData[column.id] === undefined) {
                        house.customData[column.id] = column.defaultValue;
                    }
                });
            });
        }

        // Update UI
        this.updateDataTable();
        this.updateStatus(`Created ${columnsToCreate.length} new custom columns from OSM tags`);
    }

    showFileTypeIndicator(isGeoTiff) {
        const indicator = document.getElementById('fileTypeIndicator');
        const text = document.getElementById('fileTypeText');

        if (isGeoTiff) {
            text.innerHTML = '🌍 <strong>GeoTIFF Loaded</strong> - Automatically positioned using geographic coordinates';
            indicator.className = 'file-type-indicator geotiff-indicator';
        } else {
            text.innerHTML = '🖼️ <strong>Regular Image</strong> - Manual positioning required';
            indicator.className = 'file-type-indicator image-indicator';
        }

        indicator.style.display = 'block';

        // Hide after 5 seconds
        setTimeout(() => {
            indicator.style.display = 'none';
        }, 5000);
    }

    async addGeoTiffOverlay(imagePath, geoData) {
        console.log('Adding GeoTIFF overlay with geographic data:', geoData);

        // Remove existing overlay if present
        if (this.imageOverlay) {
            this.map.removeLayer(this.imageOverlay);
            this.clearTransformHandles();
        }
        if (this.geoTiffLayer) {
            this.map.removeLayer(this.geoTiffLayer);
        }

        this.isGeoTiff = true;
        this.geoTiffData = geoData;

        // Convert Web Mercator (EPSG:3857) to WGS84 (EPSG:4326) if needed
        if (geoData.projection === 'EPSG:3857') {
            console.log('Converting Web Mercator (EPSG:3857) to WGS84 (EPSG:4326)');

            // Function to convert Web Mercator to WGS84 (simplified)
            const toWGS84 = (x, y) => {
                // Convert meters to radians (approximate for Web Mercator)
                const lng = x * 180 / 20037508.34;
                const lat = Math.atan(Math.exp(y * Math.PI / 20037508.34)) * 360 / Math.PI - 90;
                return [lat, lng];
            };

            // Convert bounds corners from Web Mercator to WGS84
            const southWest = toWGS84(geoData.bounds.west, geoData.bounds.south);
            const northEast = toWGS84(geoData.bounds.east, geoData.bounds.north);

            this.overlayBounds = L.latLngBounds(
                [southWest[0], southWest[1]],
                [northEast[0], northEast[1]]
            );

            console.log('Converted Web Mercator to WGS84 bounds:', this.overlayBounds);
        } else if (geoData.projection === 'EPSG:4326') {
            // Already in WGS84
            this.overlayBounds = L.latLngBounds(
                [geoData.bounds.south, geoData.bounds.west],
                [geoData.bounds.north, geoData.bounds.east]
            );
        } else {
            // For other projections, show a warning and use the center of the map
            console.warn('Unsupported projection:', geoData.projection);
            this.updateStatus('Warning: Unsupported projection: ' + geoData.projection + '. Using map center.');

            const center = this.map.getCenter();
            const bounds = this.map.getBounds();
            const latSpan = (bounds.getNorth() - bounds.getSouth()) * 0.5;
            const lngSpan = (bounds.getEast() - bounds.getWest()) * 0.5;

            this.overlayBounds = L.latLngBounds(
                [center.lat - latSpan / 2, center.lng - lngSpan / 2],
                [center.lat + latSpan / 2, center.lng + lngSpan / 2]
            );
        }

        // Create image overlay with geographic positioning
        this.imageOverlay = L.imageOverlay(imagePath, this.overlayBounds, {
            opacity: 0.6,
            interactive: false,
            className: 'cadastral-overlay geotiff-overlay',
            crossOrigin: 'anonymous'
        });

        // Add comprehensive error handling
        this.imageOverlay.on('load', () => {
            console.log('GeoTIFF overlay loaded successfully');
            this.updateStatus('GeoTIFF loaded and positioned based on embedded geographic coordinates');

            // Fit map to GeoTIFF bounds with padding
            this.map.fitBounds(this.overlayBounds, {
                padding: [20, 20],
                maxZoom: 18
            });
        });

        this.imageOverlay.on('error', (e) => {
            console.error('GeoTIFF overlay failed to load:', e);
            this.updateStatus('Error loading GeoTIFF overlay - ' + (e.message || 'Unknown error'));

            // Try to provide more specific error information
            const img = new Image();
            img.onload = () => {
                console.log('Image loads fine outside of Leaflet');
                this.updateStatus('Image file is valid but failed to load as overlay - trying alternative method');
                this.retryGeoTiffLoad(imagePath, geoData);
            };
            img.onerror = () => {
                console.error('Image file itself is corrupted or inaccessible');
                this.updateStatus('Image file is corrupted or cannot be accessed');
            };
            img.src = imagePath;
        });

        // Add to map
        this.imageOverlay.addTo(this.map);

        // Attempt to restore previous overlay state (bounds/rotation)
        this.restoreOverlayState();

        // Show adjustment controls (for fine-tuning)
        document.getElementById('adjustmentControls').style.display = 'flex';
        document.getElementById('toggleAdjustmentMode').style.display = 'inline-block';

        this.overlayLocked = false;
        this.updateOverlayControls();
        this.updateAdjustmentInfo(true);

        // Highlight the overlay area for OCR
        this.highlightOverlayArea();
    }

    retryGeoTiffLoad(imagePath, geoData) {
        console.log('Retrying GeoTIFF load with alternative method');

        // Remove the failed overlay
        if (this.imageOverlay) {
            this.map.removeLayer(this.imageOverlay);
        }

        // Try creating a new image overlay with different options
        this.imageOverlay = L.imageOverlay(imagePath, this.overlayBounds, {
            opacity: 0.6,
            interactive: false,
            className: 'cadastral-overlay geotiff-overlay',
            crossOrigin: null // Remove CORS restriction
        });

        this.imageOverlay.on('load', () => {
            console.log('GeoTIFF overlay loaded successfully on retry');
            this.updateStatus('GeoTIFF loaded successfully - Ready for pin placement');
        });

        this.imageOverlay.on('error', (e) => {
            console.error('GeoTIFF overlay failed to load on retry:', e);
            this.updateStatus('Failed to load GeoTIFF - Please try uploading the file again or use a different format');
        });

        this.imageOverlay.addTo(this.map);
    }

    addImageOverlay(imagePath) {
        console.log('Adding regular image overlay:', imagePath);

        // Remove existing overlay if present
        if (this.imageOverlay) {
            this.map.removeLayer(this.imageOverlay);
            this.clearTransformHandles();
        }
        if (this.geoTiffLayer) {
            this.map.removeLayer(this.geoTiffLayer);
        }

        this.isGeoTiff = false;
        this.geoTiffData = null;

        // Get current map bounds for initial placement
        const bounds = this.map.getBounds();
        const center = bounds.getCenter();
        const latSpan = (bounds.getNorth() - bounds.getSouth()) * 0.3;
        const lngSpan = (bounds.getEast() - bounds.getWest()) * 0.3;

        this.overlayBounds = L.latLngBounds(
            [center.lat - latSpan / 2, center.lng - lngSpan / 2],
            [center.lat + latSpan / 2, center.lng + lngSpan / 2]
        );

        // Create image overlay with initial opacity
        this.imageOverlay = L.imageOverlay(imagePath, this.overlayBounds, {
            opacity: 0.6,
            interactive: false,
            className: 'cadastral-overlay regular-overlay'
        });

        // Add error handling for image loading
        this.imageOverlay.on('load', () => {
            console.log('Image overlay loaded successfully');
            this.updateStatus('Image loaded - OCR ready! Click "Run OCR" to detect house numbers or "Adjust" to reposition overlay');
        });

        this.imageOverlay.on('error', (e) => {
            console.error('Image overlay failed to load:', e);
            this.updateStatus('Error loading image overlay');
        });

        // Add to map
        this.imageOverlay.addTo(this.map);

        // Attempt to restore previous overlay state (bounds/rotation)
        this.restoreOverlayState();

        // Show adjustment controls
        document.getElementById('adjustmentControls').style.display = 'flex';
        document.getElementById('toggleAdjustmentMode').style.display = 'inline-block';

        this.overlayLocked = false;
        this.updateOverlayControls();
        this.updateAdjustmentInfo(false);

        // Highlight the overlay area for OCR
        this.highlightOverlayArea();
    }

    updateAdjustmentInfo(isGeoTiff) {
        const adjustmentInfo = document.getElementById('adjustmentInfo');
        if (isGeoTiff) {
            adjustmentInfo.innerHTML = 'GeoTIFF is auto-positioned<br>Fine-tune alignment if needed';
        } else {
            adjustmentInfo.innerHTML = 'Drag corners to move/resize the overlay';
        }
    }

    // ==================== MULTI-LAYER SYSTEM ====================

    addLayerImage(imagePath, filename) {
        console.log('Adding image layer:', filename);

        // Get current map bounds for initial placement
        const bounds = this.map.getBounds();
        const center = bounds.getCenter();
        const latSpan = (bounds.getNorth() - bounds.getSouth()) * 0.3;
        const lngSpan = (bounds.getEast() - bounds.getWest()) * 0.3;

        const layerBounds = L.latLngBounds(
            [center.lat - latSpan / 2, center.lng - lngSpan / 2],
            [center.lat + latSpan / 2, center.lng + lngSpan / 2]
        );

        // Create image overlay
        const overlay = L.imageOverlay(imagePath, layerBounds, {
            opacity: 0.6,
            interactive: false,
            className: 'cadastral-overlay regular-overlay'
        });

        // Create layer object
        const layer = {
            id: this.nextLayerId++,
            name: filename,
            type: 'image',
            overlay: overlay,
            bounds: layerBounds,
            rotation: 0,
            opacity: 0.6,
            visible: true,
            locked: false,
            visible: true,
            locked: false,
            imagePath: imagePath,
            filename: filename, // Store filename explicitly
            isGeoTiff: false
        };

        // Add error handling
        overlay.on('load', () => {
            console.log('Layer loaded:', layer.name);
            this.updateLayersList();
        });

        overlay.on('error', (e) => {
            console.error('Layer failed to load:', layer.name, e);
            this.updateStatus(`Error loading layer: ${layer.name}`);
        });

        // Add to map and layer list
        overlay.addTo(this.map);
        this.overlayLayers.push(layer);

        // Set as active layer
        this.setActiveLayer(layer.id);

        // Update UI
        this.updateLayersList();
        this.showOverlayLayersPanel();

        return layer;
    }

    addLayerGeoTiff(imagePath, geoData, filename) {
        console.log('Adding GeoTIFF layer:', filename, geoData);

        // Calculate bounds from geoData
        let layerBounds;

        if (geoData.projection === 'EPSG:3857') {
            // Web Mercator - convert to WGS84
            const toWGS84 = (x, y) => {
                const lng = (x / 20037508.34) * 180;
                let lat = (y / 20037508.34) * 180;
                lat = (180 / Math.PI) * (2 * Math.atan(Math.exp((lat * Math.PI) / 180)) - Math.PI / 2);
                return [lat, lng];
            };

            const southWest = toWGS84(geoData.bounds.west, geoData.bounds.south);
            const northEast = toWGS84(geoData.bounds.east, geoData.bounds.north);

            layerBounds = L.latLngBounds(
                [southWest[0], southWest[1]],
                [northEast[0], northEast[1]]
            );
        } else if (geoData.projection === 'EPSG:4326') {
            // Already in WGS84
            layerBounds = L.latLngBounds(
                [geoData.bounds.south, geoData.bounds.west],
                [geoData.bounds.north, geoData.bounds.east]
            );
        } else {
            // Unsupported projection - use map center
            console.warn('Unsupported projection:', geoData.projection);
            const center = this.map.getCenter();
            const bounds = this.map.getBounds();
            const latSpan = (bounds.getNorth() - bounds.getSouth()) * 0.5;
            const lngSpan = (bounds.getEast() - bounds.getWest()) * 0.5;

            layerBounds = L.latLngBounds(
                [center.lat - latSpan / 2, center.lng - lngSpan / 2],
                [center.lat + latSpan / 2, center.lng + lngSpan / 2]
            );
        }

        // Create image overlay
        const overlay = L.imageOverlay(imagePath, layerBounds, {
            opacity: 0.6,
            interactive: false,
            className: 'cadastral-overlay geotiff-overlay',
            crossOrigin: 'anonymous'
        });

        // Create layer object
        const layer = {
            id: this.nextLayerId++,
            name: filename,
            type: 'geotiff',
            overlay: overlay,
            bounds: layerBounds,
            rotation: 0,
            opacity: 0.6,
            visible: true,
            locked: false,
            visible: true,
            locked: false,
            imagePath: imagePath,
            filename: filename, // Store filename explicitly
            isGeoTiff: true,
            geoData: geoData
        };

        // Add error handling
        overlay.on('load', () => {
            console.log('GeoTIFF layer loaded:', layer.name);
            this.updateLayersList();
            // Fit map to first GeoTIFF
            if (this.overlayLayers.length === 1) {
                this.map.fitBounds(layerBounds, { padding: [20, 20], maxZoom: 18 });
            }
        });

        overlay.on('error', (e) => {
            console.error('GeoTIFF layer failed to load:', layer.name, e);
            this.updateStatus(`Error loading GeoTIFF layer: ${layer.name}`);
        });

        // Add to map and layer list
        overlay.addTo(this.map);
        this.overlayLayers.push(layer);

        // Set as active layer
        this.setActiveLayer(layer.id);

        // Update UI
        this.updateLayersList();
        this.showOverlayLayersPanel();

        return layer;
    }

    setActiveLayer(layerId) {
        const layer = this.overlayLayers.find(l => l.id === layerId);
        if (!layer) return;

        // Skip if already active
        if (this.activeLayerId === layerId) return;

        this.activeLayerId = layerId;

        // Update backward compatibility properties
        this.imageOverlay = layer.overlay;
        this.overlayBounds = layer.bounds;
        this.overlayRotationDeg = layer.rotation;
        this.isGeoTiff = layer.isGeoTiff;
        this.geoTiffData = layer.geoData || null;
        this.overlayLocked = layer.locked;

        // Update UI with smooth transition
        this.updateLayersListSmooth();
        this.updateOverlayControls();

        // Update main opacity sliders to match active layer
        this.syncOpacitySlidersToActiveLayer();

        console.log('Active layer set to:', layer.name);
    }

    getActiveLayer() {
        return this.overlayLayers.find(l => l.id === this.activeLayerId);
    }

    updateLayersList() {
        const panel = document.getElementById('overlayLayersPanel');
        const list = document.getElementById('overlayLayersList');
        const countSpan = document.getElementById('layerCount');

        if (!list) return;

        // Update count
        countSpan.textContent = this.overlayLayers.length;

        // Clear list
        list.innerHTML = '';

        // Add each layer (reverse order - newest on top)
        [...this.overlayLayers].reverse().forEach((layer, index) => {
            const layerItem = this.createLayerItem(layer);
            list.appendChild(layerItem);
        });
    }

    updateLayersListSmooth() {
        const list = document.getElementById('overlayLayersList');
        if (!list) return;

        // Update existing items instead of recreating
        const items = list.querySelectorAll('.layer-item');
        const reversedLayers = [...this.overlayLayers].reverse();

        items.forEach((item, index) => {
            const layer = reversedLayers[index];
            if (!layer) return;

            const isActive = layer.id === this.activeLayerId;

            // Smooth background transition
            item.style.background = isActive ? '#e3f2fd' : 'white';
            item.style.borderColor = isActive ? '#2196f3' : '#ddd';

            // Update checkbox
            const checkbox = item.querySelector('input[type="checkbox"]');
            if (checkbox) checkbox.checked = layer.visible;

            // Update opacity slider
            const slider = item.querySelector('input[type="range"]');
            if (slider) slider.value = layer.opacity * 100;
        });
    }

    createLayerItem(layer) {
        const layerItem = document.createElement('div');
        layerItem.className = 'layer-item';
        layerItem.dataset.layerId = layer.id;

        const isActive = layer.id === this.activeLayerId;

        layerItem.style.cssText = `
            padding: 6px 8px;
            margin-bottom: 4px;
            background: ${isActive ? '#e3f2fd' : 'white'};
            border: 1px solid ${isActive ? '#2196f3' : '#ddd'};
            border-radius: 4px;
            display: flex;
            align-items: center;
            gap: 6px;
            font-size: 11px;
            cursor: pointer;
            transition: all 0.2s ease;
        `;

        // Visibility checkbox
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = layer.visible;
        checkbox.style.cursor = 'pointer';
        checkbox.onclick = (e) => {
            e.stopPropagation();
            this.toggleLayerVisibility(layer.id);
        };

        // Layer name
        const nameSpan = document.createElement('span');
        nameSpan.style.cssText = 'flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;';
        nameSpan.title = layer.name;
        nameSpan.textContent = `${layer.isGeoTiff ? '🌍' : '🖼️'} ${layer.name}`;

        // Opacity slider with real-time updates
        const opacitySlider = document.createElement('input');
        opacitySlider.type = 'range';
        opacitySlider.min = '0';
        opacitySlider.max = '100';
        opacitySlider.value = layer.opacity * 100;
        opacitySlider.style.cssText = 'width: 60px; cursor: pointer;';
        opacitySlider.className = 'layer-opacity-slider';

        // Update slider background to show progress
        this.updateSliderBackground(opacitySlider, layer.opacity * 100);

        // Real-time opacity update with oninput
        opacitySlider.oninput = (e) => {
            e.stopPropagation();
            const value = e.target.value;
            this.setLayerOpacityRealtime(layer.id, value / 100);
            this.updateSliderBackground(e.target, value);
        };

        // Final opacity update on change
        opacitySlider.onchange = (e) => {
            e.stopPropagation();
            const value = e.target.value;
            this.setLayerOpacity(layer.id, value / 100);
            this.updateSliderBackground(e.target, value);
        };

        opacitySlider.onclick = (e) => e.stopPropagation();

        // Delete button
        const deleteBtn = document.createElement('button');
        deleteBtn.textContent = '×';
        deleteBtn.style.cssText = 'background: #e74c3c; color: white; border: none; padding: 2px 6px; border-radius: 3px; cursor: pointer; font-size: 10px; transition: all 0.2s;';
        deleteBtn.onclick = (e) => {
            e.stopPropagation();
            this.deleteLayer(layer.id);
        };

        // Assemble layer item
        layerItem.appendChild(checkbox);
        layerItem.appendChild(nameSpan);
        layerItem.appendChild(opacitySlider);
        layerItem.appendChild(deleteBtn);

        // Click to select layer
        layerItem.onclick = () => this.setActiveLayer(layer.id);

        return layerItem;
    }

    showOverlayLayersPanel() {
        const panel = document.getElementById('overlayLayersPanel');
        if (panel && this.overlayLayers.length > 0) {
            panel.style.display = 'block';
        }
    }

    hideOverlayLayersPanel() {
        const panel = document.getElementById('overlayLayersPanel');
        if (panel && this.overlayLayers.length === 0) {
            panel.style.display = 'none';
        }
    }

    toggleLayerVisibility(layerId) {
        const layer = this.overlayLayers.find(l => l.id === layerId);
        if (!layer) return;

        layer.visible = !layer.visible;

        if (layer.visible) {
            // Fade in effect
            layer.overlay.setOpacity(0);
            layer.overlay.addTo(this.map);

            // Animate to target opacity
            const targetOpacity = layer.opacity;
            const steps = 10;
            const increment = targetOpacity / steps;
            let currentOpacity = 0;

            const fadeIn = setInterval(() => {
                currentOpacity += increment;
                if (currentOpacity >= targetOpacity) {
                    currentOpacity = targetOpacity;
                    clearInterval(fadeIn);
                }
                layer.overlay.setOpacity(currentOpacity);
            }, 20);
        } else {
            // Fade out effect
            const startOpacity = layer.overlay.options.opacity;
            const steps = 10;
            const decrement = startOpacity / steps;
            let currentOpacity = startOpacity;

            const fadeOut = setInterval(() => {
                currentOpacity -= decrement;
                if (currentOpacity <= 0) {
                    currentOpacity = 0;
                    layer.overlay.setOpacity(currentOpacity);
                    this.map.removeLayer(layer.overlay);
                    clearInterval(fadeOut);
                } else {
                    layer.overlay.setOpacity(currentOpacity);
                }
            }, 20);
        }

        // Update checkbox state immediately
        this.updateLayersListSmooth();
    }

    setLayerOpacityRealtime(layerId, opacity) {
        // Real-time opacity update without UI refresh (for smooth dragging)
        const layer = this.overlayLayers.find(l => l.id === layerId);
        if (!layer) return;

        layer.opacity = opacity;
        layer.overlay.setOpacity(opacity);

        // Update main opacity sliders if this is the active layer
        if (layerId === this.activeLayerId) {
            this.updateOpacityDisplays(opacity);
        }
    }

    setLayerOpacity(layerId, opacity) {
        const layer = this.overlayLayers.find(l => l.id === layerId);
        if (!layer) return;

        layer.opacity = opacity;
        layer.overlay.setOpacity(opacity);

        // Update main opacity slider if this is the active layer
        if (layerId === this.activeLayerId) {
            this.updateOpacityDisplays(opacity);
        }
    }

    updateOpacityDisplays(opacity) {
        const opacitySlider = document.getElementById('opacitySlider');
        const toolbarOpacitySlider = document.getElementById('toolbarOpacitySlider');
        const opacityValue = document.getElementById('opacityValue');
        const toolbarOpacityValue = document.getElementById('toolbarOpacityValue');

        const percentValue = Math.round(opacity * 100);

        if (opacitySlider) opacitySlider.value = percentValue;
        if (toolbarOpacitySlider) toolbarOpacitySlider.value = percentValue;
        if (opacityValue) opacityValue.textContent = percentValue + '%';
        if (toolbarOpacityValue) toolbarOpacityValue.textContent = percentValue + '%';
    }

    syncOpacitySlidersToActiveLayer() {
        const layer = this.getActiveLayer();
        if (!layer) return;

        this.updateOpacityDisplays(layer.opacity);
    }

    updateSliderBackground(slider, value) {
        // Update slider background to show filled portion
        const percentage = value;
        slider.style.background = `linear-gradient(to right, #2196f3 0%, #2196f3 ${percentage}%, #ddd ${percentage}%, #ddd 100%)`;
    }

    selectPreviousLayer() {
        if (this.overlayLayers.length === 0) return;

        const currentIndex = this.overlayLayers.findIndex(l => l.id === this.activeLayerId);
        const prevIndex = currentIndex > 0 ? currentIndex - 1 : this.overlayLayers.length - 1;

        this.setActiveLayer(this.overlayLayers[prevIndex].id);
        this.updateStatus(`Selected layer: ${this.overlayLayers[prevIndex].name}`);
    }

    selectNextLayer() {
        if (this.overlayLayers.length === 0) return;

        const currentIndex = this.overlayLayers.findIndex(l => l.id === this.activeLayerId);
        const nextIndex = currentIndex < this.overlayLayers.length - 1 ? currentIndex + 1 : 0;

        this.setActiveLayer(this.overlayLayers[nextIndex].id);
        this.updateStatus(`Selected layer: ${this.overlayLayers[nextIndex].name}`);
    }

    decreaseActiveLayerOpacity() {
        const layer = this.getActiveLayer();
        if (!layer) return;

        const newOpacity = Math.max(0, layer.opacity - 0.1);
        this.setLayerOpacity(layer.id, newOpacity);
        this.updateLayersListSmooth();
        this.updateStatus(`Opacity: ${Math.round(newOpacity * 100)}%`);
    }

    increaseActiveLayerOpacity() {
        const layer = this.getActiveLayer();
        if (!layer) return;

        const newOpacity = Math.min(1, layer.opacity + 0.1);
        this.setLayerOpacity(layer.id, newOpacity);
        this.updateLayersListSmooth();
        this.updateStatus(`Opacity: ${Math.round(newOpacity * 100)}%`);
    }

    deleteLayer(layerId) {
        const layer = this.overlayLayers.find(l => l.id === layerId);
        if (!layer) return;

        // Confirm deletion
        if (!confirm(`Delete layer "${layer.name}"?`)) return;

        // Remove from map
        this.map.removeLayer(layer.overlay);

        // Remove from array
        this.overlayLayers = this.overlayLayers.filter(l => l.id !== layerId);

        // If this was the active layer, set a new active layer
        if (this.activeLayerId === layerId) {
            if (this.overlayLayers.length > 0) {
                this.setActiveLayer(this.overlayLayers[this.overlayLayers.length - 1].id);
            } else {
                this.activeLayerId = null;
                this.imageOverlay = null;
                this.overlayBounds = null;
                this.hideOverlayLayersPanel();

                // Hide adjustment controls
                document.getElementById('adjustmentControls').style.display = 'none';

                // Update overlay controls (hides all buttons when no layers)
                this.updateOverlayControls();
            }
        }

        this.updateLayersList();
        this.updateStatus(`Layer "${layer.name}" deleted`);
    }

    clearAllLayers() {
        if (this.overlayLayers.length === 0) return;

        if (!confirm(`Delete all ${this.overlayLayers.length} layers?`)) return;

        // Remove all layers from map
        this.overlayLayers.forEach(layer => {
            this.map.removeLayer(layer.overlay);
        });

        // Clear array
        this.overlayLayers = [];
        this.activeLayerId = null;
        this.imageOverlay = null;
        this.overlayBounds = null;

        // Update UI
        this.updateLayersList();
        this.hideOverlayLayersPanel();

        // Hide adjustment controls
        document.getElementById('adjustmentControls').style.display = 'none';

        // Update overlay controls (hides all buttons when no layers)
        this.updateOverlayControls();

        this.updateStatus('All layers cleared');
    }

    // ==================== END MULTI-LAYER SYSTEM ====================

    enterAdjustmentMode() {
        if (!this.imageOverlay) {
            this.updateStatus('Please upload a cadastral map first');
            return;
        }

        console.log('Entering adjustment mode');
        this.adjustmentMode = true;
        this.editMode = false; // Disable pin mode during adjustment
        this.rangeFillMode = false; // Disable range fill while adjusting
        this.clearRangeGuide();
        // Disable Range +2 while adjusting
        if (this.rangeFill2Mode) {
            this.rangeFill2Mode = false;
            this.range2Start = null;
            this.clearRange2Guide();
            const range2Btn = document.getElementById('toggleRangeFill2Mode');
            if (range2Btn) {
                range2Btn.textContent = '↔ Range +2';
                range2Btn.classList.remove('btn-warning');
                range2Btn.classList.add('btn-secondary');
            }
        }

        // Show adjustment toolbar
        document.getElementById('adjustmentToolbar').style.display = 'block';

        // Create transform handles
        this.createTransformHandles();

        // Update UI
        this.updateOverlayControls();

        if (this.isGeoTiff) {
            this.updateStatus('Fine-tuning mode active for GeoTIFF - Make small adjustments if needed');
        } else {
            this.updateStatus('Adjustment mode active - Drag corners to move/resize the overlay');
        }

        // Disable map interaction during adjustment
        this.map.dragging.disable();
        this.map.scrollWheelZoom.disable();
    }

    exitAdjustmentMode() {
        console.log('Exiting adjustment mode');
        this.adjustmentMode = false;

        // Hide adjustment toolbar
        document.getElementById('adjustmentToolbar').style.display = 'none';

        // Remove transform handles
        this.clearTransformHandles();

        // Re-enable map interaction
        this.map.dragging.enable();
        this.map.scrollWheelZoom.enable();

        this.updateOverlayControls();
        this.updateStatus('Adjustment mode disabled - Overlay position saved');
    }

    // ==================== SPLIT IMAGE FEATURE ====================

    initSplitModeUI() {
        // Toggle Split Mode Button
        document.getElementById('toggleSplitMode').addEventListener('click', () => {
            if (this.splitMode) {
                this.exitSplitMode();
            } else {
                this.enterSplitMode();
            }
        });

        // Split Toolbar Buttons
        document.getElementById('splitVerticalBtn').addEventListener('click', () => {
            this.setSplitDirection('vertical');
        });

        document.getElementById('splitHorizontalBtn').addEventListener('click', () => {
            this.setSplitDirection('horizontal');
        });

        document.getElementById('cancelSplitBtn').addEventListener('click', () => {
            this.exitSplitMode();
        });

        document.getElementById('confirmSplitBtn').addEventListener('click', () => {
            this.executeSplit();
        });
    }

    enterSplitMode() {
        if (!this.imageOverlay) {
            this.updateStatus('Please upload a cadastral map first');
            return;
        }

        // Exit other modes
        if (this.adjustmentMode) this.exitAdjustmentMode();
        this.editMode = false;
        this.rangeFillMode = false;

        console.log('Entering split mode');
        this.splitMode = true;
        this.splitDirection = 'vertical'; // Default
        this.splitRatio = 0.5; // Default center
        this.splitLine = null;
        this.splitLineLocked = false; // NEW: Track if line is locked in place

        // Show split toolbar
        document.getElementById('splitToolbar').style.display = 'block';
        document.getElementById('toggleSplitMode').classList.remove('btn-secondary');
        document.getElementById('toggleSplitMode').classList.add('btn-warning');
        document.getElementById('toggleSplitMode').textContent = '❌ Exit Split';

        // Update UI state
        this.setSplitDirection('vertical');

        // Add map event listeners for split line
        this.map.on('mousemove', this.handleSplitMouseMove, this);
        this.map.on('click', this.handleSplitClick, this);

        this.updateStatus('Split Mode: Move mouse to position split line, Click to lock position');
    }

    exitSplitMode() {
        console.log('Exiting split mode');
        this.splitMode = false;
        this.splitRatio = null;
        this.splitLineLocked = false; // Reset lock state

        // Remove split line
        if (this.splitLine) {
            this.map.removeLayer(this.splitLine);
            this.splitLine = null;
        }

        // Hide toolbar
        document.getElementById('splitToolbar').style.display = 'none';
        document.getElementById('toggleSplitMode').classList.remove('btn-warning');
        document.getElementById('toggleSplitMode').classList.add('btn-secondary');
        document.getElementById('toggleSplitMode').textContent = '✂️ Split';

        // Reset buttons
        const confirmBtn = document.getElementById('confirmSplitBtn');
        if (confirmBtn) {
            confirmBtn.disabled = true;
            confirmBtn.textContent = 'Confirm';
        }

        // Remove map event listeners
        this.map.off('mousemove', this.handleSplitMouseMove, this);
        this.map.off('click', this.handleSplitClick, this);

        this.updateStatus('Split mode disabled');
    }

    setSplitDirection(direction) {
        this.splitDirection = direction;

        // Update UI buttons
        const vBtn = document.getElementById('splitVerticalBtn');
        const hBtn = document.getElementById('splitHorizontalBtn');

        if (direction === 'vertical') {
            vBtn.classList.remove('btn-secondary');
            vBtn.classList.add('btn-primary');
            hBtn.classList.remove('btn-primary');
            hBtn.classList.add('btn-secondary');
        } else {
            hBtn.classList.remove('btn-secondary');
            hBtn.classList.add('btn-primary');
            vBtn.classList.remove('btn-primary');
            vBtn.classList.add('btn-secondary');
        }

        // Unlock the line when changing direction (allow repositioning)
        this.splitLineLocked = false;
        document.getElementById('confirmSplitBtn').disabled = true;

        // Reset status indicators
        const statusIcon = document.getElementById('splitStatusIcon');
        const statusText = document.getElementById('splitStatusText');
        if (statusIcon) statusIcon.textContent = '🔴';
        if (statusText) statusText.textContent = 'Move mouse to position split line';

        // Redraw line if exists
        if (this.splitLine) {
            this.updateSplitLineVisual();
        }

        this.updateStatus(`Split direction: ${direction}. Move mouse to position, click to lock.`);
    }

    handleSplitMouseMove(e) {
        if (!this.splitMode || !this.overlayBounds) return;

        // IMPORTANT: If line is locked, don't update position
        if (this.splitLineLocked) return;

        const latlng = e.latlng;

        // Check if inside bounds
        if (!this.overlayBounds.contains(latlng)) return;

        // Calculate ratio based on mouse position relative to bounds
        const bounds = this.overlayBounds;

        if (this.splitDirection === 'vertical') {
            const width = bounds.getEast() - bounds.getWest();
            const offset = latlng.lng - bounds.getWest();
            this.splitRatio = Math.max(0.05, Math.min(0.95, offset / width)); // Clamp 5-95%
        } else {
            const height = bounds.getNorth() - bounds.getSouth();
            const offset = bounds.getNorth() - latlng.lat; // Latitude decreases downwards
            this.splitRatio = Math.max(0.05, Math.min(0.95, offset / height));
        }

        this.updateSplitLineVisual();
    }

    handleSplitClick(e) {
        if (!this.splitMode || !this.overlayBounds) return;

        if (this.overlayBounds.contains(e.latlng)) {
            // LOCK the split line in place - it will no longer follow the mouse
            this.splitLineLocked = true;

            // Enable confirm button
            document.getElementById('confirmSplitBtn').disabled = false;

            // Update toolbar status indicators
            const statusIcon = document.getElementById('splitStatusIcon');
            const statusText = document.getElementById('splitStatusText');
            if (statusIcon) statusIcon.textContent = '🟢';
            if (statusText) {
                const percent = (this.splitRatio * 100).toFixed(1);
                const direction = this.splitDirection === 'vertical' ? 'vertically' : 'horizontally';
                statusText.textContent = `Position locked at ${percent}% ${direction}`;
            }

            // Update main status bar
            const percent = (this.splitRatio * 100).toFixed(1);
            const direction = this.splitDirection === 'vertical' ? 'vertically' : 'horizontally';
            this.updateStatus(`✅ Split position locked at ${percent}% ${direction}. Click "Confirm" to execute.`);

            // Visual feedback - change line to GREEN and make it SOLID to show it's locked
            if (this.splitLine) {
                this.splitLine.setStyle({
                    color: '#2ecc71',  // Green
                    weight: 3,         // Thicker
                    dashArray: null,   // Solid line (not dashed)
                    opacity: 1         // Full opacity
                });
            }
        }
    }

    updateSplitLineVisual() {
        if (!this.overlayBounds) return;

        if (this.splitLine) {
            this.map.removeLayer(this.splitLine);
        }

        const bounds = this.overlayBounds;
        let p1, p2;

        if (this.splitDirection === 'vertical') {
            const lng = bounds.getWest() + (bounds.getEast() - bounds.getWest()) * this.splitRatio;
            p1 = [bounds.getNorth(), lng];
            p2 = [bounds.getSouth(), lng];
        } else {
            const lat = bounds.getNorth() - (bounds.getNorth() - bounds.getSouth()) * this.splitRatio;
            p1 = [lat, bounds.getWest()];
            p2 = [lat, bounds.getEast()];
        }

        // Style depends on whether line is locked
        const lineStyle = this.splitLineLocked ? {
            color: '#2ecc71',  // Green when locked
            weight: 3,
            dashArray: null,   // Solid line when locked
            opacity: 1
        } : {
            color: '#e74c3c',  // Red when following mouse
            weight: 2,
            dashArray: '5, 5', // Dashed when following mouse
            opacity: 0.8
        };

        this.splitLine = L.polyline([p1, p2], lineStyle).addTo(this.map);
    }

    async executeSplit() {
        if (!this.activeLayerId) return;

        const layer = this.getActiveLayer();
        if (!layer) return;

        // Confirmation dialog with details
        const percent = (this.splitRatio * 100).toFixed(1);
        const directionLabel = this.splitDirection === 'horizontal' ? 'horizontally' : 'vertically';
        const confirmMsg = `Split image ${directionLabel} at ${percent}%?\n\nThis will:\n• Create 2 new layers\n• Remove the original layer\n• Preserve rotation and adjustments\n\nContinue?`;

        if (!confirm(confirmMsg)) {
            return;
        }

        this.updateStatus('Splitting image... please wait');
        document.getElementById('confirmSplitBtn').disabled = true;
        document.getElementById('confirmSplitBtn').textContent = 'Processing...';

        try {
            // Prepare request with enhanced data
            const response = await fetch('/split-image', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    filename: layer.filename || layer.name,
                    splitRatio: this.splitRatio,
                    direction: this.splitDirection,
                    bounds: {
                        north: layer.bounds.getNorth(),
                        south: layer.bounds.getSouth(),
                        east: layer.bounds.getEast(),
                        west: layer.bounds.getWest()
                    },
                    rotation: layer.rotation || 0
                })
            });

            const data = await response.json();

            if (data.success) {
                console.log('Split successful:', data);
                this.updateStatus(`Processing complete in ${data.processingTime}`);

                // Calculate new bounds for the two parts
                const originalBounds = layer.bounds;
                const north = originalBounds.getNorth();
                const south = originalBounds.getSouth();
                const east = originalBounds.getEast();
                const west = originalBounds.getWest();

                let bounds1, bounds2;

                if (this.splitDirection === 'vertical') {
                    const splitLng = west + (east - west) * this.splitRatio;
                    bounds1 = [[north, west], [south, splitLng]];
                    bounds2 = [[north, splitLng], [south, east]];
                } else {
                    const splitLat = north - (north - south) * this.splitRatio;
                    bounds1 = [[north, west], [splitLat, east]];
                    bounds2 = [[splitLat, west], [south, east]];
                }

                // Preserve original layer properties
                const originalOpacity = layer.opacity || 0.8;
                const originalRotation = layer.rotation || 0;
                const originalName = layer.name;

                // Remove original layer
                this.deleteLayer(this.activeLayerId);

                // Add new layers with preserved properties
                const layer1 = await this.addSplitLayer(
                    data.parts[0],
                    bounds1,
                    originalOpacity,
                    originalRotation,
                    `${originalName} (${data.parts[0].label})`
                );

                const layer2 = await this.addSplitLayer(
                    data.parts[1],
                    bounds2,
                    originalOpacity,
                    originalRotation,
                    `${originalName} (${data.parts[1].label})`
                );

                // Set first part as active
                this.setActiveLayer(layer1.id);

                // EXIT SPLIT MODE FIRST - this cleans up UI
                this.exitSplitMode();

                // Update overlay controls to show proper buttons for new layers
                this.updateOverlayControls();

                // Update layer list UI
                this.updateLayerList();

                // Success message
                this.updateStatus(`✅ Split complete: Created 2 layers (${data.parts[0].dimensions.width}x${data.parts[0].dimensions.height} + ${data.parts[1].dimensions.width}x${data.parts[1].dimensions.height})`);

                // Show success notification with next steps
                setTimeout(() => {
                    this.updateStatus('✨ Split layers ready! Select a layer to adjust, or continue working with pins.');
                }, 3000);
            } else {
                throw new Error(data.error || 'Split failed');
            }
        } catch (error) {
            console.error('Split error:', error);
            this.updateStatus('❌ Error splitting image: ' + error.message);

            // Reset button state on error
            const confirmBtn = document.getElementById('confirmSplitBtn');
            if (confirmBtn) {
                confirmBtn.disabled = false;
                confirmBtn.textContent = 'Confirm';
            }

            // Unlock the line so user can try again
            this.splitLineLocked = false;
            if (this.splitLine) {
                this.splitLine.setStyle({
                    color: '#e74c3c',
                    weight: 2,
                    dashArray: '5, 5',
                    opacity: 0.8
                });
            }
        }
    }

    async addSplitLayer(partData, bounds, opacity = 0.8, rotation = 0, customName = null) {
        return new Promise((resolve, reject) => {
            const img = new Image();

            img.onload = () => {
                const overlay = L.imageOverlay(partData.path, bounds, {
                    opacity: opacity,
                    interactive: true
                }).addTo(this.map);

                const layerId = this.nextLayerId++;

                const newLayer = {
                    id: layerId,
                    name: customName || partData.filename,
                    filename: partData.filename,
                    type: 'image',
                    overlay: overlay,
                    opacity: opacity,
                    bounds: L.latLngBounds(bounds),
                    rotation: rotation,
                    visible: true,
                    locked: false,
                    isGeoTiff: false,
                    imagePath: partData.path,
                    dimensions: partData.dimensions || null,
                    label: partData.label || null
                };

                this.overlayLayers.push(newLayer);

                // Apply rotation if specified
                if (rotation !== 0) {
                    this.applyRotationToLayer(layerId, rotation);
                }

                this.updateLayersList();
                this.showOverlayLayersPanel();

                console.log(`✅ Added split layer: ${newLayer.name} (${newLayer.dimensions?.width}x${newLayer.dimensions?.height})`);
                resolve(newLayer);
            };

            img.onerror = () => {
                console.error('Failed to load split image:', partData.path);
                reject(new Error('Failed to load split image'));
            };

            img.src = partData.path;
        });
    }

    applyRotationToLayer(layerId, degrees) {
        const layer = this.overlayLayers.find(l => l.id === layerId);
        if (!layer || !layer.overlay) return;

        const element = layer.overlay.getElement();
        if (!element) return;

        layer.rotation = degrees;
        element.style.transform = `rotate(${degrees}deg)`;
        element.style.transformOrigin = 'center center';
    }

    lockOverlay() {
        this.overlayLocked = true;
        this.exitAdjustmentMode();
        this.updateOverlayControls();

        if (this.isGeoTiff) {
            this.updateStatus('GeoTIFF overlay locked - Ready for accurate pin placement');
        } else {
            this.updateStatus('Overlay locked in position - You can now place pins accurately');
        }
    }

    unlockOverlay() {
        this.overlayLocked = false;
        this.updateOverlayControls();
        this.updateStatus('Overlay unlocked - Click "Enter Adjustment Mode" to make changes');
    }

    createTransformHandles() {
        if (!this.imageOverlay || !this.overlayBounds) {
            console.log('Cannot create transform handles - missing overlay or bounds');
            return;
        }

        console.log('Creating transform handles');
        this.clearTransformHandles();

        const bounds = this.overlayBounds;
        const corners = [
            [bounds.getNorth(), bounds.getWest()], // Top-left
            [bounds.getNorth(), bounds.getEast()], // Top-right
            [bounds.getSouth(), bounds.getEast()], // Bottom-right
            [bounds.getSouth(), bounds.getWest()]  // Bottom-left
        ];

        // Create corner handles
        corners.forEach((corner, index) => {
            const handle = L.circleMarker(corner, {
                radius: 8,
                fillColor: this.isGeoTiff ? '#27ae60' : '#3498db',
                color: this.isGeoTiff ? '#229954' : '#2980b9',
                weight: 2,
                fillOpacity: 0.8,
                className: `transform-handle corner-handle-${index}`,
                interactive: true
            }).addTo(this.map);

            handle.handleType = 'corner';
            handle.handleIndex = index;
            this.transformHandles.push(handle);

            // Add click handler to prevent map interaction
            handle.on('mousedown', (e) => {
                L.DomEvent.stopPropagation(e);
                this.startDrag(handle, e);
            });
        });

        // Create side (edge) handles at midpoints for single-axis resizing
        const midLat = (bounds.getNorth() + bounds.getSouth()) / 2;
        const midLng = (bounds.getWest() + bounds.getEast()) / 2;

        const sides = [
            [bounds.getNorth(), midLng], // 0 Top (adjust north)
            [midLat, bounds.getEast()],  // 1 Right (adjust east)
            [bounds.getSouth(), midLng], // 2 Bottom (adjust south)
            [midLat, bounds.getWest()]   // 3 Left (adjust west)
        ];

        sides.forEach((pos, index) => {
            const sideHandle = L.circleMarker(pos, {
                radius: 7,
                fillColor: '#8e44ad',
                color: '#6c3483',
                weight: 2,
                fillOpacity: 0.9,
                className: `transform-handle side-handle-${index}`,
                interactive: true
            }).addTo(this.map);

            sideHandle.handleType = 'side';
            sideHandle.handleIndex = index; // 0 top, 1 right, 2 bottom, 3 left
            this.transformHandles.push(sideHandle);

            sideHandle.on('mousedown', (e) => {
                L.DomEvent.stopPropagation(e);
                this.startDrag(sideHandle, e);
            });
        });

        // Create rotation handle and connector
        const center = L.latLng((bounds.getNorth() + bounds.getSouth()) / 2, (bounds.getWest() + bounds.getEast()) / 2);
        const topCenter = L.latLng(bounds.getNorth() + (bounds.getNorth() - bounds.getSouth()) * 0.1, (bounds.getWest() + bounds.getEast()) / 2);

        // Create center move handle for translating the overlay without resizing
        const moveHandle = L.circleMarker(center, {
            radius: 7,
            fillColor: '#f1c40f',
            color: '#d4ac0d',
            weight: 2,
            fillOpacity: 0.9,
            className: 'transform-handle move-handle',
            interactive: true
        }).addTo(this.map);
        moveHandle.handleType = 'move';
        this.transformHandles.push(moveHandle);

        moveHandle.on('mousedown', (e) => {
            L.DomEvent.stopPropagation(e);
            this.startDrag(moveHandle, e);
        });

        this.rotationHandle = L.circleMarker(topCenter, {
            radius: 6,
            fillColor: '#e74c3c',
            color: '#c0392b',
            weight: 2,
            fillOpacity: 0.9,
            className: 'rotation-handle',
            interactive: true
        }).addTo(this.map);
        this.rotationHandle.handleType = 'rotation';
        this.transformHandles.push(this.rotationHandle);

        this.rotationLine = L.polyline([center, topCenter], {
            color: '#e74c3c',
            weight: 2,
            opacity: 0.6,
            className: 'rotation-line',
            interactive: false
        }).addTo(this.map);
        this.transformHandles.push(this.rotationLine);

        // Use pointerdown to support touch; stop map drag during rotation
        this.rotationHandle.on('mousedown', (e) => { L.DomEvent.stopPropagation(e); this.startDrag(this.rotationHandle, e); });

        console.log('Transform handles created:', this.transformHandles.length);
    }

    startDrag(handle, e) {
        this.isDragging = true;
        this.currentHandle = handle;
        this.dragStart = e.latlng;
        this.dragStartLatLng = e.latlng;
        // Capture initial bounds and opposite anchor for stability
        if (this.overlayBounds) {
            const b = this.overlayBounds;
            this.dragInitialBounds = L.latLngBounds([b.getSouth(), b.getWest()], [b.getNorth(), b.getEast()]);
            if ((handle.handleType === 'corner' || handle.handleType === 'side') && typeof handle.handleIndex === 'number') {
                const corners = [
                    L.latLng(b.getNorth(), b.getWest()), // 0 NW
                    L.latLng(b.getNorth(), b.getEast()), // 1 NE
                    L.latLng(b.getSouth(), b.getEast()), // 2 SE
                    L.latLng(b.getSouth(), b.getWest()), // 3 SW
                ];
                if (handle.handleType === 'corner') {
                    const oppositeIndex = (handle.handleIndex + 2) % 4;
                    this.dragOppositeLatLng = corners[oppositeIndex];
                } else {
                    // Side handle anchoring: anchor to the opposite side midpoint
                    switch (handle.handleIndex) {
                        case 0: // top -> anchor bottom midpoint
                            this.dragOppositeLatLng = L.latLng(b.getSouth(), (b.getWest() + b.getEast()) / 2);
                            break;
                        case 1: // right -> anchor left midpoint
                            this.dragOppositeLatLng = L.latLng((b.getNorth() + b.getSouth()) / 2, b.getWest());
                            break;
                        case 2: // bottom -> anchor top midpoint
                            this.dragOppositeLatLng = L.latLng(b.getNorth(), (b.getWest() + b.getEast()) / 2);
                            break;
                        case 3: // left -> anchor right midpoint
                            this.dragOppositeLatLng = L.latLng((b.getNorth() + b.getSouth()) / 2, b.getEast());
                            break;
                    }

                    // Capture unrotated pixel-space rectangle metrics at drag start for strict anchoring
                    const centerPt = this.map.latLngToLayerPoint(this.dragInitialBounds.getCenter());
                    const nw = this.map.latLngToLayerPoint(L.latLng(this.dragInitialBounds.getNorth(), this.dragInitialBounds.getWest()));
                    const ne = this.map.latLngToLayerPoint(L.latLng(this.dragInitialBounds.getNorth(), this.dragInitialBounds.getEast()));
                    const sw = this.map.latLngToLayerPoint(L.latLng(this.dragInitialBounds.getSouth(), this.dragInitialBounds.getWest()));
                    const halfW0 = Math.abs(ne.x - nw.x) / 2;
                    const halfH0 = Math.abs(sw.y - nw.y) / 2;
                    this.dragAxisInfo = {
                        centerPt,
                        halfW0,
                        halfH0,
                        leftX0: centerPt.x - halfW0,
                        rightX0: centerPt.x + halfW0,
                        topY0: centerPt.y - halfH0,
                        bottomY0: centerPt.y + halfH0
                    };
                }
            } else if (handle.handleType === 'rotation') {
                // For rotation, store center point in container pixel coords and start angle
                const centerLatLng = L.latLng((b.getNorth() + b.getSouth()) / 2, (b.getWest() + b.getEast()) / 2);
                // Use layerPoint for stability relative to map container
                this.rotationCenterPoint = this.map.latLngToLayerPoint(centerLatLng);
                const startPoint = this.map.latLngToLayerPoint(e.latlng);
                const dx = startPoint.x - this.rotationCenterPoint.x;
                const dy = startPoint.y - this.rotationCenterPoint.y;
                this.rotationDragStartAngle = Math.atan2(dy, dx);
                // Cache existing CSS transform to preserve scaling after Leaflet updates
                const imgEl = this.imageOverlay && this.imageOverlay.getElement ? this.imageOverlay.getElement() : null;
                this.rotationBaseTransform = imgEl ? (imgEl.style.transform || '') : '';
                // Store the current rotation angle as the starting point for this drag
                this.rotationStartDeg = this.overlayRotationDeg || 0;
            } else {
                this.dragOppositeLatLng = null;
            }
        }
        console.log('Started dragging handle:', handle.handleType);
    }

    clearTransformHandles() {
        console.log('Clearing transform handles');
        this.transformHandles.forEach(handle => {
            if (this.map.hasLayer(handle)) {
                this.map.removeLayer(handle);
            }
        });
        this.transformHandles = [];
        this.rotationHandle = null;
    }

    handleMouseDown(e) {
        // This is handled by individual handle events now
    }

    handleMouseMove(e) {
        if (!this.isDragging || !this.currentHandle || !this.adjustmentMode) return;

        // Ensure visual rotation is applied during drag so movement aligns with rotated angle
        this.reapplyRotation(true);

        const currentPos = e.latlng || this.map.mouseEventToLatLng(e);

        if (this.currentHandle.handleType === 'corner') {
            this.transformOverlayCorner(this.currentHandle.handleIndex, currentPos);
        } else if (this.currentHandle.handleType === 'side') {
            this.transformOverlaySide(this.currentHandle.handleIndex, currentPos);
        } else if (this.currentHandle.handleType === 'move') {
            this.moveOverlay(currentPos);
        } else if (this.currentHandle.handleType === 'rotation') {
            this.rotateOverlay(currentPos);
        }
    }

    handleMouseUp(e) {
        if (this.isDragging) {
            console.log('Stopped dragging');
            this.isDragging = false;
            this.currentHandle = null;
            this.dragStart = null;
            this.dragStartLatLng = null;
            this.dragInitialBounds = null;
            this.dragOppositeLatLng = null;
            this.rotationDragStartAngle = null;
            this.rotationCenterPoint = null;

            // Clear any pending rotation throttle
            if (this.rotationThrottle) {
                clearTimeout(this.rotationThrottle);
                this.rotationThrottle = null;
            }

            // Apply final rotation after drag is complete
            this.reapplyRotation();

            // Persist current transform as base for subsequent rotations
            const imgEl = this.imageOverlay && this.imageOverlay.getElement ? this.imageOverlay.getElement() : null;
            if (imgEl) {
                this.rotationBaseTransform = imgEl.style.transform || '';
            }
            // Clear rotation start state
            this.rotationStartDeg = 0;
        }
    }

    // Check if bounds are valid (not null, not inverted, and within reasonable geographic limits)
    isValidBounds(bounds) {
        if (!bounds || !bounds.isValid || !bounds.getNorthWest || !bounds.getSouthEast()) {
            console.warn('Invalid bounds object:', bounds);
            return false;
        }
        const nw = bounds.getNorthWest();
        const se = bounds.getSouthEast();
        if (!isFinite(nw.lat) || !isFinite(nw.lng) || !isFinite(se.lat) || !isFinite(se.lng)) {
            console.warn('Non-finite bounds');
            return false;
        }
        // Check for valid latitude (-90 to 90)
        if (Math.abs(nw.lat) > 90 || Math.abs(se.lat) > 90) {
            console.warn('Latitude out of range:', nw.lat, se.lat);
            return false;
        }
        // Check for valid longitude (-180 to 180)
        if (Math.abs(nw.lng) > 180 || Math.abs(se.lng) > 180) {
            console.warn('Longitude out of range:', nw.lng, se.lng);
            return false;
        }
        // Check that bounds are not inverted or too small
        if (nw.lat <= se.lat || nw.lng >= se.lng) {
            console.warn('Invalid bounds range:', bounds.toBBoxString());
            return false;
        }
        return true;
    }

    transformOverlayCorner(cornerIndex, newPos) {
        if (!this.dragInitialBounds || !this.dragOppositeLatLng) return;

        // For rotated images, use improved stable scaling
        if (Math.abs(this.overlayRotationDeg) > 0.1) {
            this.transformRotatedCornerStable(cornerIndex, newPos);
            return;
        }

        // Standard non-rotated transform
        const opposite = this.dragOppositeLatLng;

        let north = Math.max(newPos.lat, opposite.lat);
        let south = Math.min(newPos.lat, opposite.lat);
        let east = Math.max(newPos.lng, opposite.lng);
        let west = Math.min(newPos.lng, opposite.lng);

        // Prevent collapsing to zero area
        const MIN_LAT_SPAN = 1e-7;
        const MIN_LNG_SPAN = 1e-7;
        if (north - south < MIN_LAT_SPAN) {
            const mid = (north + south) / 2;
            north = mid + MIN_LAT_SPAN / 2; south = mid - MIN_LAT_SPAN / 2;
        }
        if (east - west < MIN_LNG_SPAN) {
            const mid = (east + west) / 2;
            east = mid + MIN_LNG_SPAN / 2; west = mid - MIN_LNG_SPAN / 2;
        }

        const newBounds = L.latLngBounds([south, west], [north, east]);

        if (this.isValidBounds(newBounds)) {
            this.overlayBounds = newBounds;
            if (this.imageOverlay) {
                this.imageOverlay.setBounds(newBounds);
            }
            this.updateTransformHandlesPositions();
            this.scheduleSaveOverlayState();
        }
    }

    transformOverlaySide(sideIndex, newPos) {
        if (!this.dragInitialBounds) return;

        // For rotated images, use intuitive scaling
        if (Math.abs(this.overlayRotationDeg) > 0.1) {
            this.transformRotatedSideStable(sideIndex, newPos);
            return;
        }

        // Standard non-rotated transform
        const b = this.dragInitialBounds;
        let north = b.getNorth();
        let south = b.getSouth();
        let east = b.getEast();
        let west = b.getWest();

        switch (sideIndex) {
            case 0: // top edge -> adjust north (lat)
                north = newPos.lat;
                break;
            case 1: // right edge -> adjust east (lng)
                east = newPos.lng;
                break;
            case 2: // bottom edge -> adjust south (lat)
                south = newPos.lat;
                break;
            case 3: // left edge -> adjust west (lng)
                west = newPos.lng;
                break;
        }

        // Apply a minimal span to prevent edge crossing flicker
        const MIN_LAT_SPAN = 1e-7;
        const MIN_LNG_SPAN = 1e-7;

        if (north - south < MIN_LAT_SPAN) {
            if (sideIndex === 0) north = south + MIN_LAT_SPAN; else south = north - MIN_LAT_SPAN;
        }
        if (east - west < MIN_LNG_SPAN) {
            if (sideIndex === 1) east = west + MIN_LNG_SPAN; else west = east - MIN_LNG_SPAN;
        }

        const newBounds = L.latLngBounds([south, west], [north, east]);

        if (this.isValidBounds(newBounds)) {
            this.overlayBounds = newBounds;
            if (this.imageOverlay) {
                this.imageOverlay.setBounds(newBounds);
            }
            this.updateTransformHandlesPositions();
            this.scheduleSaveOverlayState();
        }
    }

    // Fixed rotation-aware corner transform using pixel-space geometry
    transformRotatedCornerStable(cornerIndex, newPos) {
        if (!this.dragInitialBounds || !this.dragStart) return;

        const b = this.dragInitialBounds;
        const centerLL = b.getCenter();
        const centerPt = this.map.latLngToLayerPoint(centerLL);

        // Map initial corners to pixel space
        const nw = this.map.latLngToLayerPoint(L.latLng(b.getNorth(), b.getWest()));
        const ne = this.map.latLngToLayerPoint(L.latLng(b.getNorth(), b.getEast()));
        const se = this.map.latLngToLayerPoint(L.latLng(b.getSouth(), b.getEast()));
        const sw = this.map.latLngToLayerPoint(L.latLng(b.getSouth(), b.getWest()));
        const pxCorners = [nw, ne, se, sw];

        // Opposite corner stays fixed in unrotated pixel space
        const opp = pxCorners[(cornerIndex + 2) % 4];

        // Unrotate mouse point to the rectangle's axis-aligned space
        const mousePt = this.map.latLngToLayerPoint(newPos);
        const angle = -(this.overlayRotationDeg || 0) * Math.PI / 180;
        const dx = mousePt.x - centerPt.x;
        const dy = mousePt.y - centerPt.y;
        const ux = dx * Math.cos(angle) - dy * Math.sin(angle);
        const uy = dx * Math.sin(angle) + dy * Math.cos(angle);
        const unrotatedMouse = L.point(centerPt.x + ux, centerPt.y + uy);

        const MIN_PX = 4;
        // Use drag start as baseline to avoid drifting on diagonal drags
        const startPt = this.map.latLngToLayerPoint(this.dragStart);
        const sdx = startPt.x - centerPt.x;
        const sdy = startPt.y - centerPt.y;
        const sux = sdx * Math.cos(angle) - sdy * Math.sin(angle);
        const suy = sdx * Math.sin(angle) + sdy * Math.cos(angle);
        const startUnrot = L.point(centerPt.x + sux, centerPt.y + suy);
        let newX, newY;
        switch (cornerIndex) {
            case 0: // NW
                newX = Math.min(startUnrot.x + (unrotatedMouse.x - startUnrot.x), opp.x - MIN_PX);
                newY = Math.min(startUnrot.y + (unrotatedMouse.y - startUnrot.y), opp.y - MIN_PX);
                break;
            case 1: // NE
                newX = Math.max(startUnrot.x + (unrotatedMouse.x - startUnrot.x), opp.x + MIN_PX);
                newY = Math.min(startUnrot.y + (unrotatedMouse.y - startUnrot.y), opp.y - MIN_PX);
                break;
            case 2: // SE
                newX = Math.max(startUnrot.x + (unrotatedMouse.x - startUnrot.x), opp.x + MIN_PX);
                newY = Math.max(startUnrot.y + (unrotatedMouse.y - startUnrot.y), opp.y + MIN_PX);
                break;
            case 3: // SW
                newX = Math.min(startUnrot.x + (unrotatedMouse.x - startUnrot.x), opp.x - MIN_PX);
                newY = Math.max(startUnrot.y + (unrotatedMouse.y - startUnrot.y), opp.y + MIN_PX);
                break;
            default:
                return;
        }

        // Recompute axis-aligned rectangle in unrotated pixel space
        const newCenterX = (newX + opp.x) / 2;
        const newCenterY = (newY + opp.y) / 2;
        const halfW = Math.abs(newX - opp.x) / 2;
        const halfH = Math.abs(newY - opp.y) / 2;

        const tlPx = L.point(newCenterX - halfW, newCenterY - halfH);
        const brPx = L.point(newCenterX + halfW, newCenterY + halfH);

        // Convert to geographic bounds
        const tlLL = this.map.layerPointToLatLng(tlPx);
        const brLL = this.map.layerPointToLatLng(brPx);
        const newBounds = L.latLngBounds([brLL.lat, tlLL.lng], [tlLL.lat, brLL.lng]);

        if (this.isValidBounds(newBounds)) {
            this.overlayBounds = newBounds;
            if (this.imageOverlay) {
                this.imageOverlay.setBounds(newBounds);
                this.reapplyRotation(true);
                this.scheduleRotationUpdate();
            }
            this.updateTransformHandlesPositions();
            this.scheduleSaveOverlayState();
        }
    }

    // Helper function to throttle rotation updates
    scheduleRotationUpdate() {
        if (!this.rotationThrottle) {
            this.rotationThrottle = requestAnimationFrame(() => {
                // Force reapply to keep rotation during non-rotation drags
                this.reapplyRotation(true);
                this.rotationThrottle = null;
            });
        }
    }

    // Fixed rotation-aware side transform using pixel-space anchoring
    transformRotatedSideStable(sideIndex, newPos) {
        if (!this.dragInitialBounds || !this.dragStart) return;

        const b = this.dragInitialBounds;
        const centerLL = b.getCenter();
        const centerPt = this.map.latLngToLayerPoint(centerLL);

        // Initial axis-aligned half-dimensions in pixel space
        const nw = this.map.latLngToLayerPoint(L.latLng(b.getNorth(), b.getWest()));
        const ne = this.map.latLngToLayerPoint(L.latLng(b.getNorth(), b.getEast()));
        const sw = this.map.latLngToLayerPoint(L.latLng(b.getSouth(), b.getWest()));
        const initialHalfW = Math.abs(ne.x - nw.x) / 2;
        const initialHalfH = Math.abs(sw.y - nw.y) / 2;

        // Unrotate mouse point
        const mousePt = this.map.latLngToLayerPoint(newPos);
        const angle = -(this.overlayRotationDeg || 0) * Math.PI / 180;
        const dx = mousePt.x - centerPt.x;
        const dy = mousePt.y - centerPt.y;
        const ux = dx * Math.cos(angle) - dy * Math.sin(angle);
        const uy = dx * Math.sin(angle) + dy * Math.cos(angle);
        const unrotatedMouse = L.point(centerPt.x + ux, centerPt.y + uy);

        const MIN_PX = 4;
        // Compute start point in unrotated space to stabilize direction
        const startPt = this.map.latLngToLayerPoint(this.dragStart);
        const sdx = startPt.x - centerPt.x;
        const sdy = startPt.y - centerPt.y;
        const sux = sdx * Math.cos(angle) - sdy * Math.sin(angle);
        const suy = sdx * Math.sin(angle) + sdy * Math.cos(angle);
        const startUnrot = L.point(centerPt.x + sux, centerPt.y + suy);
        let newCenterX = centerPt.x;
        let newCenterY = centerPt.y;
        // Start from original half sizes
        let halfW = initialHalfW;
        let halfH = initialHalfH;

        switch (sideIndex) {
            case 0: { // top: anchor bottom edge strictly, keep bottom fixed
                const bottomY = (this.dragAxisInfo?.bottomY0 ?? (centerPt.y + initialHalfH));
                const topY = Math.min(startUnrot.y + (unrotatedMouse.y - startUnrot.y), bottomY - MIN_PX);
                newCenterY = (topY + bottomY) / 2;
                halfH = (bottomY - topY) / 2;
                break;
            }
            case 1: { // right: anchor left edge strictly, keep left fixed
                const leftX = (this.dragAxisInfo?.leftX0 ?? (centerPt.x - initialHalfW));
                const rightX = Math.max(startUnrot.x + (unrotatedMouse.x - startUnrot.x), leftX + MIN_PX);
                newCenterX = (leftX + rightX) / 2;
                halfW = (rightX - leftX) / 2;
                break;
            }
            case 2: { // bottom: anchor top edge strictly, keep top fixed
                const topY = (this.dragAxisInfo?.topY0 ?? (centerPt.y - initialHalfH));
                const bottomY = Math.max(startUnrot.y + (unrotatedMouse.y - startUnrot.y), topY + MIN_PX);
                newCenterY = (topY + bottomY) / 2;
                halfH = (bottomY - topY) / 2;
                break;
            }
            case 3: { // left: anchor right edge strictly, keep right fixed
                const rightX = (this.dragAxisInfo?.rightX0 ?? (centerPt.x + initialHalfW));
                const leftX = Math.min(startUnrot.x + (unrotatedMouse.x - startUnrot.x), rightX - MIN_PX);
                newCenterX = (leftX + rightX) / 2;
                halfW = (rightX - leftX) / 2;
                break;
            }
        }

        const tlPx = L.point(newCenterX - halfW, newCenterY - halfH);
        const brPx = L.point(newCenterX + halfW, newCenterY + halfH);
        const tlLL = this.map.layerPointToLatLng(tlPx);
        const brLL = this.map.layerPointToLatLng(brPx);
        const newBounds = L.latLngBounds([brLL.lat, tlLL.lng], [tlLL.lat, brLL.lng]);

        if (this.isValidBounds(newBounds)) {
            this.overlayBounds = newBounds;
            if (this.imageOverlay) {
                this.imageOverlay.setBounds(newBounds);
                this.reapplyRotation(true);
                this.scheduleRotationUpdate();
            }
            this.updateTransformHandlesPositions();
            this.scheduleSaveOverlayState();
        }
    }

    // Removed duplicate isValidBounds (robust version defined earlier)

    rotateOverlay(newLatLng) {
        if (!this.rotationCenterPoint || !this.dragInitialBounds || !newLatLng) return;
        // Compute angle delta in radians using layer points for consistency
        const p = this.map.latLngToLayerPoint(newLatLng);
        const dx = p.x - this.rotationCenterPoint.x;
        const dy = p.y - this.rotationCenterPoint.y;
        const currentAngle = Math.atan2(dy, dx);
        const deltaAngle = currentAngle - (this.rotationDragStartAngle || 0);
        const angleDeg = (deltaAngle * 180) / Math.PI;
        // Fix: Make rotation cumulative by adding delta to starting rotation
        this.overlayRotationDeg = (this.rotationStartDeg || 0) + angleDeg;

        // Apply CSS transform to the overlay element for visual rotation
        const imgEl = this.imageOverlay && this.imageOverlay.getElement ? this.imageOverlay.getElement() : null;
        if (imgEl) {
            imgEl.style.transformOrigin = 'center center';
            const base = this.rotationBaseTransform || '';
            // Remove any previous rotate(...) from base
            const cleaned = base.replace(/rotate\([^\)]*\)/g, '').trim();
            imgEl.style.transform = `${cleaned} rotate(${this.overlayRotationDeg}deg)`;
        }

        // Update all transform handles to stay visually aligned during rotation
        this.updateTransformHandlesPositions();
        this.scheduleSaveOverlayState();
    }

    reapplyRotation(force = false) {
        const imgEl = this.imageOverlay && this.imageOverlay.getElement ? this.imageOverlay.getElement() : null;
        if (!imgEl) return;

        // Only skip during active rotation drags unless forced
        if (!force) {
            if (this.isDragging && this.currentHandle && this.currentHandle.handleType === 'rotation') {
                return;
            }
        }

        const base = imgEl.style.transform || '';
        const cleaned = base.replace(/rotate\([^\)]*\)/g, '').trim();
        if (this.overlayRotationDeg && Math.abs(this.overlayRotationDeg) > 0.0001) {
            imgEl.style.transformOrigin = 'center center';
            imgEl.style.transform = `${cleaned} rotate(${this.overlayRotationDeg}deg)`;
        } else {
            imgEl.style.transform = cleaned;
        }
    }

    // Persist overlay state (bounds + rotation) with debounce to avoid thrash
    scheduleSaveOverlayState() {
        if (this._saveOverlayTimer) clearTimeout(this._saveOverlayTimer);
        this._saveOverlayTimer = setTimeout(() => this.saveOverlayState(), 250);
    }

    getOverlayStateKey() {
        // Use image URL as key; for GeoTIFF use original path if available
        try {
            const src = this.imageOverlay?.getElement()?.getAttribute('src') || this.lastUpload?.originalPath || 'overlay';
            return `overlayState:${src}`;
        } catch (_) { return 'overlayState:overlay'; }
    }

    saveOverlayState() {
        // Save state for active layer
        if (this.activeLayerId) {
            const layer = this.getActiveLayer();
            if (layer) {
                layer.bounds = this.overlayBounds;
                layer.rotation = this.overlayRotationDeg || 0;
                layer.opacity = layer.overlay.options.opacity;
            }
        }

        // Also save to localStorage for backward compatibility
        if (!this.overlayBounds) return;
        const b = this.overlayBounds;
        const state = {
            bounds: { south: b.getSouth(), west: b.getWest(), north: b.getNorth(), east: b.getEast() },
            rotation: this.overlayRotationDeg || 0,
            timestamp: Date.now()
        };
        try { localStorage.setItem(this.getOverlayStateKey(), JSON.stringify(state)); } catch (_) { }
    }

    restoreOverlayState() {
        try {
            const raw = localStorage.getItem(this.getOverlayStateKey());
            if (!raw) return;
            const state = JSON.parse(raw);
            if (state?.bounds) {
                const b = L.latLngBounds([state.bounds.south, state.bounds.west], [state.bounds.north, state.bounds.east]);
                if (this.isValidBounds(b)) {
                    this.overlayBounds = b;
                    if (this.imageOverlay) this.imageOverlay.setBounds(b);
                }
            }
            if (typeof state?.rotation === 'number') {
                this.overlayRotationDeg = state.rotation;
                this.reapplyRotation(true);
            }
        } catch (e) { console.warn('Failed to restore overlay state', e); }
    }

    updateTransformHandlesPositions() {
        if (!this.overlayBounds || this.transformHandles.length === 0) return;

        const b = this.overlayBounds;
        const centerLatLng = L.latLng((b.getNorth() + b.getSouth()) / 2, (b.getWest() + b.getEast()) / 2);
        const centerPt = this.map.latLngToLayerPoint(centerLatLng);

        // SIMPLE APPROACH: Use geographic bounds and apply the SAME rotation as CSS
        // Define the base corner positions (no rotation)
        const nw = L.latLng(b.getNorth(), b.getWest());
        const ne = L.latLng(b.getNorth(), b.getEast());
        const se = L.latLng(b.getSouth(), b.getEast());
        const sw = L.latLng(b.getSouth(), b.getWest());

        // Convert to pixels
        const cornerPts = [nw, ne, se, sw].map(ll => this.map.latLngToLayerPoint(ll));

        // Side midpoints
        const midTop = L.point((cornerPts[0].x + cornerPts[1].x) / 2, (cornerPts[0].y + cornerPts[1].y) / 2);
        const midRight = L.point((cornerPts[1].x + cornerPts[2].x) / 2, (cornerPts[1].y + cornerPts[2].y) / 2);
        const midBottom = L.point((cornerPts[2].x + cornerPts[3].x) / 2, (cornerPts[2].y + cornerPts[3].y) / 2);
        const midLeft = L.point((cornerPts[3].x + cornerPts[0].x) / 2, (cornerPts[3].y + cornerPts[0].y) / 2);

        const allPts = [...cornerPts, midTop, midRight, midBottom, midLeft];

        // Apply CSS-matching rotation around center
        const angle = (this.overlayRotationDeg || 0) * Math.PI / 180;
        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);

        const rotatedPts = allPts.map(pt => {
            // Translate to origin (relative to center)
            const dx = pt.x - centerPt.x;
            const dy = pt.y - centerPt.y;

            // Rotate (same direction as CSS)
            const rotX = dx * cosA - dy * sinA;
            const rotY = dx * sinA + dy * cosA;

            // Translate back
            return L.point(centerPt.x + rotX, centerPt.y + rotY);
        });

        // Convert back to lat/lng
        const rotatedLatLngs = rotatedPts.map(pt => this.map.layerPointToLatLng(pt));

        // Update handles with rotated positions
        this.transformHandles.forEach(h => {
            if (!h || !h.setLatLng) return;

            if (h.handleType === 'corner' && typeof h.handleIndex === 'number') {
                if (h.handleIndex >= 0 && h.handleIndex < 4) {
                    h.setLatLng(rotatedLatLngs[h.handleIndex]);
                }
            } else if (h.handleType === 'side' && typeof h.handleIndex === 'number') {
                if (h.handleIndex >= 0 && h.handleIndex < 4) {
                    h.setLatLng(rotatedLatLngs[4 + h.handleIndex]);
                }
            } else if (h.handleType === 'rotation') {
                // Position rotation handle above the top edge
                const topPt = rotatedPts[4]; // Top side
                const vx = topPt.x - centerPt.x;
                const vy = topPt.y - centerPt.y;
                const len = Math.max(1, Math.hypot(vx, vy));

                const rotHandlePt = L.point(
                    centerPt.x + (vx / len) * (len + 40),
                    centerPt.y + (vy / len) * (len + 40)
                );

                h.setLatLng(this.map.layerPointToLatLng(rotHandlePt));

                // Update rotation line
                if (this.rotationLine && this.rotationLine.setLatLngs) {
                    this.rotationLine.setLatLngs([centerLatLng, this.map.layerPointToLatLng(rotHandlePt)]);
                }
            } else if (h.handleType === 'move') {
                // Center handle follows the overlay center
                h.setLatLng(centerLatLng);
            }
        });
    }

    // Translate the overlay while preserving size and rotation
    moveOverlay(newLatLng) {
        if (!this.dragInitialBounds || !this.dragStartLatLng || !newLatLng) return;

        const deltaLat = newLatLng.lat - this.dragStartLatLng.lat;
        const deltaLng = newLatLng.lng - this.dragStartLatLng.lng;

        const b = this.dragInitialBounds;
        const newBounds = L.latLngBounds(
            [b.getSouth() + deltaLat, b.getWest() + deltaLng],
            [b.getNorth() + deltaLat, b.getEast() + deltaLng]
        );

        if (this.isValidBounds(newBounds)) {
            this.overlayBounds = newBounds;
            if (this.imageOverlay) {
                this.imageOverlay.setBounds(newBounds);
                // Keep visual rotation consistent during move
                this.reapplyRotation(true);
            }
            this.updateTransformHandlesPositions();
            this.scheduleSaveOverlayState();
        }
    }

    resetOverlayTransform() {
        if (!this.imageOverlay) return;

        if (this.isGeoTiff && this.geoTiffData) {
            // Reset to original geographic bounds for GeoTIFF
            this.overlayBounds = L.latLngBounds(
                [this.geoTiffData.bounds.south, this.geoTiffData.bounds.west],
                [this.geoTiffData.bounds.north, this.geoTiffData.bounds.east]
            );
            this.updateStatus('GeoTIFF reset to original geographic position');
        } else {
            // Reset to a reasonable size in current map view for regular images
            const bounds = this.map.getBounds();
            const center = bounds.getCenter();
            const latSpan = (bounds.getNorth() - bounds.getSouth()) * 0.3;
            const lngSpan = (bounds.getEast() - bounds.getWest()) * 0.3;

            this.overlayBounds = L.latLngBounds(
                [center.lat - latSpan / 2, center.lng - lngSpan / 2],
                [center.lat + latSpan / 2, center.lng + lngSpan / 2]
            );
            this.updateStatus('Overlay transform reset to current map view');
        }

        // Clear rotation state and remove CSS rotation
        this.overlayRotationDeg = 0;
        this.rotationStartDeg = 0;
        const imgEl = this.imageOverlay && this.imageOverlay.getElement ? this.imageOverlay.getElement() : null;
        if (imgEl) {
            // Remove rotate(...) from transform while keeping other transforms
            const transform = (imgEl.style.transform || '').replace(/rotate\([^\)]*\)/g, '').trim();
            imgEl.style.transform = transform;
            imgEl.style.transformOrigin = 'center center';
        }

        this.imageOverlay.setBounds(this.overlayBounds);
        this.updateTransformHandlesPositions();
        this.scheduleSaveOverlayState();
    }

    fitOverlayToView() {
        if (!this.imageOverlay) return;

        if (this.isGeoTiff && this.overlayBounds) {
            // Fit map to GeoTIFF bounds
            this.map.fitBounds(this.overlayBounds, { padding: [20, 20] });
            this.updateStatus('Map fitted to GeoTIFF extent');
        } else {
            // Fit overlay to current map view for regular images
            const bounds = this.map.getBounds();
            const center = bounds.getCenter();
            const latSpan = (bounds.getNorth() - bounds.getSouth()) * 0.5;
            const lngSpan = (bounds.getEast() - bounds.getWest()) * 0.5;

            this.overlayBounds = L.latLngBounds(
                [center.lat - latSpan / 2, center.lng - lngSpan / 2],
                [center.lat + latSpan / 2, center.lng + lngSpan / 2]
            );

            this.imageOverlay.setBounds(this.overlayBounds);
            this.updateTransformHandlesPositions();
            this.updateStatus('Overlay fitted to current map view');
            this.scheduleSaveOverlayState();
        }
    }

    // ==================== IMAGE SPLIT FUNCTIONALITY ====================

    splitImageHorizontal() {
        const layer = this.getActiveLayer();
        if (!layer) {
            this.updateStatus('No active layer to split');
            return;
        }

        // Confirm split
        if (!confirm(`Split "${layer.name}" horizontally into 2 layers?\n\nThis will create:\n- ${layer.name} (Top)\n- ${layer.name} (Bottom)`)) {
            return;
        }

        this.updateStatus('Splitting image horizontally...');

        const bounds = layer.bounds;
        const center = bounds.getCenter();
        const midLat = center.lat;

        // Calculate split bounds
        const topBounds = L.latLngBounds(
            [midLat, bounds.getWest()],
            [bounds.getNorth(), bounds.getEast()]
        );

        const bottomBounds = L.latLngBounds(
            [bounds.getSouth(), bounds.getWest()],
            [midLat, bounds.getEast()]
        );

        // Create two new layers
        this.createSplitLayer(layer, topBounds, 'Top', 'horizontal');
        this.createSplitLayer(layer, bottomBounds, 'Bottom', 'horizontal');

        // Remove original layer
        this.deleteLayerWithoutConfirm(layer.id);

        this.updateStatus(`Split complete: Created 2 horizontal layers`);
        this.exitAdjustmentMode();
    }

    splitImageVertical() {
        const layer = this.getActiveLayer();
        if (!layer) {
            this.updateStatus('No active layer to split');
            return;
        }

        // Confirm split
        if (!confirm(`Split "${layer.name}" vertically into 2 layers?\n\nThis will create:\n- ${layer.name} (Left)\n- ${layer.name} (Right)`)) {
            return;
        }

        this.updateStatus('Splitting image vertically...');

        const bounds = layer.bounds;
        const center = bounds.getCenter();
        const midLng = center.lng;

        // Calculate split bounds
        const leftBounds = L.latLngBounds(
            [bounds.getSouth(), bounds.getWest()],
            [bounds.getNorth(), midLng]
        );

        const rightBounds = L.latLngBounds(
            [bounds.getSouth(), midLng],
            [bounds.getNorth(), bounds.getEast()]
        );

        // Create two new layers
        this.createSplitLayer(layer, leftBounds, 'Left', 'vertical');
        this.createSplitLayer(layer, rightBounds, 'Right', 'vertical');

        // Remove original layer
        this.deleteLayerWithoutConfirm(layer.id);

        this.updateStatus(`Split complete: Created 2 vertical layers`);
        this.exitAdjustmentMode();
    }

    createSplitLayer(originalLayer, newBounds, suffix, splitType) {
        // Create new overlay with same image but different bounds
        const overlay = L.imageOverlay(originalLayer.imagePath, newBounds, {
            opacity: originalLayer.opacity,
            interactive: false,
            className: originalLayer.isGeoTiff ? 'cadastral-overlay geotiff-overlay' : 'cadastral-overlay regular-overlay',
            crossOrigin: originalLayer.isGeoTiff ? 'anonymous' : undefined
        });

        // Create new layer object
        const newLayer = {
            id: this.nextLayerId++,
            name: `${originalLayer.name} (${suffix})`,
            type: originalLayer.type,
            overlay: overlay,
            bounds: newBounds,
            rotation: originalLayer.rotation,
            opacity: originalLayer.opacity,
            visible: true,
            locked: false,
            imagePath: originalLayer.imagePath,
            isGeoTiff: originalLayer.isGeoTiff,
            geoData: originalLayer.geoData ? {
                ...originalLayer.geoData,
                bounds: {
                    north: newBounds.getNorth(),
                    south: newBounds.getSouth(),
                    east: newBounds.getEast(),
                    west: newBounds.getWest()
                }
            } : null,
            splitFrom: originalLayer.id,
            splitType: splitType,
            splitSuffix: suffix
        };

        // Add to map
        overlay.addTo(this.map);

        // Add to layers array
        this.overlayLayers.push(newLayer);

        // Update UI
        this.updateLayersList();

        return newLayer;
    }

    deleteLayerWithoutConfirm(layerId) {
        const layer = this.overlayLayers.find(l => l.id === layerId);
        if (!layer) return;

        // Remove from map
        this.map.removeLayer(layer.overlay);

        // Remove from array
        this.overlayLayers = this.overlayLayers.filter(l => l.id !== layerId);

        // If this was the active layer, set a new active layer
        if (this.activeLayerId === layerId) {
            if (this.overlayLayers.length > 0) {
                this.setActiveLayer(this.overlayLayers[this.overlayLayers.length - 1].id);
            } else {
                this.activeLayerId = null;
                this.imageOverlay = null;
                this.overlayBounds = null;
                this.hideOverlayLayersPanel();

                // Hide adjustment controls
                document.getElementById('adjustmentControls').style.display = 'none';

                // Update overlay controls (hides all buttons when no layers)
                this.updateOverlayControls();
            }
        }

        this.updateLayersList();
    }

    // ==================== END IMAGE SPLIT FUNCTIONALITY ====================

    updateOpacity(value) {
        // Ensure value is a number between 0 and 100
        const numValue = Math.min(100, Math.max(0, Number(value)));
        const opacity = numValue / 100;

        // Update both sliders and their display values
        const opacityValueElements = document.querySelectorAll('.opacity-value');
        const opacitySliders = document.querySelectorAll('input[type="range"].opacity-slider');

        opacityValueElements.forEach(el => {
            el.textContent = `${Math.round(numValue)}%`;
        });

        opacitySliders.forEach(slider => {
            slider.value = numValue;
        });

        // Apply opacity to the active layer
        if (this.activeLayerId) {
            this.setLayerOpacity(this.activeLayerId, opacity);
        } else {
            // Fallback for backward compatibility
            if (this.imageOverlay) {
                this.imageOverlay.setOpacity(opacity);
            }
            if (this.geoTiffLayer) {
                this.geoTiffLayer.setOpacity(opacity);
            }
        }
    }

    updateOverlayControls() {
        const adjustmentBtn = document.getElementById('toggleAdjustmentMode');
        const splitBtn = document.getElementById('toggleSplitMode');
        const lockBtn = document.getElementById('lockOverlay');
        const unlockBtn = document.getElementById('unlockOverlay');

        // Hide all buttons if no overlay layers exist
        if (!this.imageOverlay || this.overlayLayers.length === 0) {
            if (adjustmentBtn) adjustmentBtn.style.display = 'none';
            if (splitBtn) splitBtn.style.display = 'none';
            if (lockBtn) lockBtn.style.display = 'none';
            if (unlockBtn) unlockBtn.style.display = 'none';
            return;
        }

        if (this.overlayLocked) {
            if (adjustmentBtn) adjustmentBtn.style.display = 'none';
            if (splitBtn) splitBtn.style.display = 'none';
            if (lockBtn) lockBtn.style.display = 'none';
            if (unlockBtn) unlockBtn.style.display = 'inline-block';
        } else if (this.adjustmentMode) {
            if (adjustmentBtn) adjustmentBtn.style.display = 'none';
            if (splitBtn) splitBtn.style.display = 'none';
            if (lockBtn) lockBtn.style.display = 'inline-block';
            if (unlockBtn) unlockBtn.style.display = 'none';
        } else if (this.splitMode) {
            if (adjustmentBtn) adjustmentBtn.style.display = 'none';
            if (splitBtn) splitBtn.style.display = 'inline-block'; // Keep visible to exit
            if (lockBtn) lockBtn.style.display = 'none';
            if (unlockBtn) unlockBtn.style.display = 'none';
        } else {
            if (adjustmentBtn) adjustmentBtn.style.display = 'inline-block';
            if (splitBtn) splitBtn.style.display = 'inline-block';
            if (lockBtn) lockBtn.style.display = 'none';
            if (unlockBtn) unlockBtn.style.display = 'none';
        }
    }

    toggleEditMode() {
        if (this.adjustmentMode) {
            this.updateStatus('Exit adjustment mode before placing pins');
            return;
        }

        this.editMode = !this.editMode;
        this.quickMode = false; // Disable quick pin mode
        // Leave Range Fill when entering Edit mode
        if (this.editMode && this.rangeFillMode) {
            this.rangeFillMode = false;
            this.rangeStart = null;
            this.clearRangeGuide();
            const rangeBtn = document.getElementById('toggleRangeFillMode');
            if (rangeBtn) {
                rangeBtn.textContent = '↔ Range Fill';
                rangeBtn.classList.remove('btn-warning');
                rangeBtn.classList.add('btn-secondary');
            }
        }
        // Leave Range +2 when entering Edit mode
        if (this.editMode && this.rangeFill2Mode) {
            this.rangeFill2Mode = false;
            this.range2Start = null;
            this.clearRange2Guide();
            const range2Btn = document.getElementById('toggleRangeFill2Mode');
            if (range2Btn) {
                range2Btn.textContent = '↔ Range +2';
                range2Btn.classList.remove('btn-warning');
                range2Btn.classList.add('btn-secondary');
            }
        }

        const editButton = document.getElementById('toggleEditMode');
        const quickButton = document.getElementById('toggleQuickMode');

        if (this.editMode) {
            editButton.textContent = '✅ Exit Pin Mode';
            editButton.classList.remove('btn-secondary');
            editButton.classList.add('btn-warning');
            quickButton.classList.remove('btn-warning');
            quickButton.classList.add('btn-secondary');
            quickButton.innerHTML = '⚡ Quick Pin <small>(Ctrl)</small>';
            this.map.getContainer().classList.add('edit-mode-active');

            if (this.isGeoTiff) {
                this.updateStatus('Pin mode active - Click on houses for precise coordinate capture from GeoTIFF');
            } else {
                this.updateStatus('Pin mode active - Click on houses to add pins');
            }
            this.clearSelection();
            // Normal edit mode should not affect continuous Quick Pin: clear any quick/normal carryovers
            this.lastPinName = null;
            // Do not modify rangeCarry/rangeHasSecond here
        } else {
            editButton.textContent = '📍 Add Pin';
            editButton.classList.remove('btn-warning');
            editButton.classList.add('btn-secondary');
            this.map.getContainer().classList.remove('edit-mode-active');
            this.updateStatus('Pin mode disabled');
        }
    }

    handleMapClick(e) {
        if ((!this.editMode && !this.quickMode && !this.rangeFillMode && !this.rangeFill2Mode) || this.adjustmentMode) return;

        // Store the clicked coordinates
        this.pendingCoordinates = e.latlng;

        // Snap to Street Logic (if active)
        if (this.snapToStreetMode) {
            const snapResult = this.findClosestRoadPoint(e.latlng);
            if (snapResult) {
                // Calculate 5m offset from the closest street point
                const snapped = this.calculateOffsetPosition(snapResult.point, e.latlng);

                // Update pending coordinates
                this.pendingCoordinates = L.latLng(snapped.lat, snapped.lng);

                this.updateStatus(`📍 Snapped to 7m from ${snapResult.road.name || 'Road'}`);
            }
        }

        if (this.quickMode) {
            if (!this.lastPinName) {
                // If seeded from Range Fill, treat as if first name was already entered (use second endpoint if available)
                if (this.rangeFillMode && this.rangeCarry && this.rangeCarry.name && this.rangeHasSecond) {
                    // Initialize a quick pattern from rangeCarry for consistent padding and affixes
                    const comp = this.parseNameComponents(this.rangeCarry.name);
                    if (comp) {
                        const startHasPad = /^-?0\d+$/.test(comp.numStr);
                        const padLen = startHasPad ? comp.numStr.replace('-', '').length : 0;
                        this.quickPattern = { prefix: comp.prefix, suffix: comp.suffix, padLen, currentNum: comp.num };
                    } else {
                        this.quickPattern = null;
                    }
                    const nextName = this.incrementHouseName(this.rangeCarry.name);
                    this.addHousePin(this.pendingCoordinates, nextName);
                    this.lastPinName = nextName;
                    this.quickCarry = { name: nextName, latlng: this.pendingCoordinates };
                } else if (this.rangeFillMode && this.rangeCarry && this.rangeCarry.name && !this.rangeHasSecond) {
                    // If only first endpoint exists, still require explicit base for Quick to avoid ambiguity
                    this.showNameModal();
                } else if (this.rangeFill2Mode && this.range2Carry && this.range2Carry.name && this.range2HasSecond) {
                    const comp2 = this.parseNameComponents(this.range2Carry.name);
                    if (comp2) {
                        const startHasPad2 = /^-?0\d+$/.test(comp2.numStr);
                        const padLen2 = startHasPad2 ? comp2.numStr.replace('-', '').length : 0;
                        this.quickPattern = { prefix: comp2.prefix, suffix: comp2.suffix, padLen: padLen2, currentNum: comp2.num };
                    } else {
                        this.quickPattern = null;
                    }
                    const nextName2 = this.incrementHouseName(this.range2Carry.name);
                    this.addHousePin(this.pendingCoordinates, nextName2);
                    this.lastPinName = nextName2;
                    this.quickCarry = { name: nextName2, latlng: this.pendingCoordinates };
                } else if (this.rangeFill2Mode && this.range2Carry && this.range2Carry.name && !this.range2HasSecond) {
                    this.showNameModal();
                } else {
                    // Pure quick mode
                    this.showNameModal();
                }
            } else {
                // Subsequent pins - auto-increment name and add directly
                const nextName = this.incrementHouseName(this.lastPinName);
                this.addHousePin(this.pendingCoordinates, nextName);
                this.lastPinName = nextName;
                this.quickCarry = { name: nextName, latlng: this.pendingCoordinates };
            }
        } else if (this.rangeFillMode) {
            // Range Fill uses the same modal to capture numeric name
            this.showNameModal();
        } else if (this.rangeFill2Mode) {
            // Range +2 uses the same modal
            this.showNameModal();
        } else {
            // Regular pin mode
            this.showNameModal();
        }
    }

    incrementHouseName(currentName) {
        // Prefer quickPattern when available for robust incrementing with prefix/suffix and padding
        if (this.quickPattern && typeof this.quickPattern.currentNum === 'number') {
            const next = this.quickPattern.currentNum + 1;
            const absStr = Math.abs(next).toString().padStart(this.quickPattern.padLen || 0, '0');
            const numStr = next < 0 ? '-' + absStr : absStr;
            this.quickPattern.currentNum = next;
            return `${this.quickPattern.prefix || ''}${numStr}${this.quickPattern.suffix || ''}`;
        }

        // Fallback: increment trailing number while preserving padding
        const match = currentName.match(/^(.*?)(-?\d+)(.*)$/);
        if (match) {
            const [, prefix, numStr, suffix] = match;
            const num = parseInt(numStr, 10);
            if (isFinite(num)) {
                const next = num + 1;
                const padLen = /^-?0\d+$/.test(numStr) ? numStr.replace('-', '').length : 0;
                const absStr = Math.abs(next).toString().padStart(padLen, '0');
                const out = `${prefix}${next < 0 ? '-' : ''}${absStr}${suffix}`;
                return out;
            }
        }
        // If no number found, append 1
        return currentName + ' 1';
    }

    toggleQuickMode() {
        if (this.adjustmentMode) {
            this.updateStatus('Exit adjustment mode before using Quick Pin mode');
            return;
        }

        const wasRangeActive = this.rangeFillMode;
        const wasRange2Active = this.rangeFill2Mode;

        this.quickMode = !this.quickMode;
        this.editMode = false; // Disable regular pin mode
        // Continuous bridge: when switching ON from Range Fill, seed Quick with last entered Range endpoint
        if (this.quickMode) {
            if (wasRangeActive) {
                // Temporarily disable Range Fill visuals but carry last explicit endpoint
                // Keep Range Fill active (continuous mode); keep guide and state
                // Seed base name for Quick Pin so first click auto-increments without prompting
                this.lastPinName = (this.rangeCarry && this.rangeCarry.name && this.rangeHasSecond) ? this.rangeCarry.name : null;
                const rangeBtn = document.getElementById('toggleRangeFillMode');
                if (rangeBtn) {
                    rangeBtn.textContent = '↔ Range Fill';
                    rangeBtn.classList.remove('btn-secondary');
                    rangeBtn.classList.add('btn-success');
                }
            } else if (wasRange2Active) {
                // Temporarily disable Range +2 visuals but carry last explicit endpoint
                this.lastPinName = (this.range2Carry && this.range2Carry.name && this.range2HasSecond) ? this.range2Carry.name : null;
                const range2Btn = document.getElementById('toggleRangeFill2Mode');
                if (range2Btn) {
                    range2Btn.textContent = '↔ Range +2';
                    range2Btn.classList.remove('btn-secondary');
                    range2Btn.classList.add('btn-success');
                }
            } else {
                // Pure Quick Pin: do not inherit from any previous normal or quick runs
                this.lastPinName = null;
                this.quickCarry = null;
            }
        }

        const quickButton = document.getElementById('toggleQuickMode');
        const editButton = document.getElementById('toggleEditMode');
        const mapContainer = this.map.getContainer();

        if (this.quickMode) {
            quickButton.innerHTML = '⚡ Quick Pin <small>(Ctrl)</small>';
            quickButton.classList.remove('btn-secondary');
            quickButton.classList.add('btn-success');
            editButton.classList.remove('btn-warning');
            editButton.classList.add('btn-secondary');
            editButton.textContent = '📍 Add Pin';

            // Update cursor style
            mapContainer.classList.remove('edit-mode-active');
            mapContainer.classList.add('quick-mode-active');
            // Hide dotted guides while Quick is active
            this.clearRangeGuide();
            this.clearRange2Guide();

            // If not seeded from Range Fill, require first name
            if (!this.lastPinName) this.lastPinName = null;
            if (!wasRangeActive) this.quickPattern = null;
            // If Range Fill is active, visually show both active (green)
            if (this.rangeFillMode) {
                const rangeBtn = document.getElementById('toggleRangeFillMode');
                if (rangeBtn) {
                    rangeBtn.textContent = '↔ Range Fill';
                    rangeBtn.classList.remove('btn-secondary');
                    rangeBtn.classList.add('btn-success');
                }
            }
            // If Range +2 is active, mark it green as well
            if (this.rangeFill2Mode) {
                const range2Btn = document.getElementById('toggleRangeFill2Mode');
                if (range2Btn) {
                    range2Btn.textContent = '↔ Range +2';
                    range2Btn.classList.remove('btn-secondary');
                    range2Btn.classList.add('btn-success');
                }
            }
            this.clearSelection();
            if (wasRangeActive && this.rangeCarry && this.rangeCarry.name && this.rangeHasSecond) {
                this.updateStatus(`Quick Pin active – continuing from ${this.rangeCarry.name}. Click to add ${this.incrementHouseName(this.rangeCarry.name)}.`);
            } else if (wasRange2Active && this.range2Carry && this.range2Carry.name && this.range2HasSecond) {
                this.updateStatus(`Quick Pin active – continuing from ${this.range2Carry.name}. Click to add ${this.incrementHouseName(this.range2Carry.name)}.`);
            } else {
                this.updateStatus('Quick Pin mode active - Click to place first pin and enter base name');
            }
        } else {
            quickButton.innerHTML = '⚡ Quick Pin <small>(Ctrl)</small>';
            quickButton.classList.remove('btn-warning');
            quickButton.classList.add('btn-secondary');

            // Remove cursor style
            mapContainer.classList.remove('quick-mode-active');

            // When exiting Quick Pin, automatically resume Range Fill/Range +2 from the last Quick pin only if the mode is active
            const resumeFromQuick = this.rangeFillMode && this.quickCarry && this.quickCarry.name && this.quickCarry.latlng;
            const resumeFromQuick2 = this.rangeFill2Mode && this.quickCarry && this.quickCarry.name && this.quickCarry.latlng;
            this.lastPinName = null;
            this.quickPattern = null;
            if (resumeFromQuick && this.rangeFillMode) {
                // Enable Range Fill and anchor to last quick pin
                const comp = this.parseNameComponents(this.quickCarry.name);
                if (comp) {
                    this.rangeStart = { latlng: this.quickCarry.latlng, comp, name: this.quickCarry.name };
                    this.rangeCarry = { name: this.quickCarry.name, latlng: this.quickCarry.latlng };
                    this.rangeHasSecond = true;
                    // Initialize dotted guide at anchor
                    if (!this.rangeGuideLine) {
                        this.rangeGuideLine = L.polyline([this.quickCarry.latlng, this.quickCarry.latlng], { color: '#4B0082', weight: 2, opacity: 0.8, dashArray: '6,6', interactive: false }).addTo(this.map);
                    } else {
                        this.rangeGuideLine.setLatLngs([this.quickCarry.latlng, this.quickCarry.latlng]);
                    }
                }
                // Update buttons state
                const rangeBtn = document.getElementById('toggleRangeFillMode');
                if (rangeBtn) {
                    rangeBtn.textContent = '↔ Range Fill';
                    rangeBtn.classList.remove('btn-secondary');
                    rangeBtn.classList.add('btn-success');
                }
                this.updateStatus('Quick Pin disabled – Range Fill resumed from last quick pin');
            } else if (resumeFromQuick2 && this.rangeFill2Mode) {
                // Enable Range +2 and anchor to last quick pin
                const comp2 = this.parseNameComponents(this.quickCarry.name);
                if (comp2) {
                    this.range2Start = { latlng: this.quickCarry.latlng, comp: comp2, name: this.quickCarry.name };
                    this.range2Carry = { name: this.quickCarry.name, latlng: this.quickCarry.latlng };
                    this.range2HasSecond = true;
                    if (!this.range2GuideLine) {
                        this.range2GuideLine = L.polyline([this.quickCarry.latlng, this.quickCarry.latlng], { color: '#006400', weight: 2, opacity: 0.85, dashArray: '6,6', interactive: false }).addTo(this.map);
                    } else {
                        this.range2GuideLine.setLatLngs([this.quickCarry.latlng, this.quickCarry.latlng]);
                    }
                }
                const range2Btn = document.getElementById('toggleRangeFill2Mode');
                if (range2Btn) {
                    range2Btn.textContent = '↔ Range +2';
                    range2Btn.classList.remove('btn-secondary');
                    range2Btn.classList.add('btn-success');
                }
                this.updateStatus('Quick Pin disabled – Range +2 resumed from last quick pin');
            } else {
                this.updateStatus('Quick Pin mode disabled');
            }
        }
    }

    handleKeyboard(e) {
        // Prevent duplicate events from multiple listeners
        const eventKey = `${e.originalEvent.type}-${e.originalEvent.key}-${e.originalEvent.timeStamp}`;
        if (this.lastKeyboardEvent === eventKey) {
            return; // Already handled this exact event
        }
        this.lastKeyboardEvent = eventKey;

        // Check if modal is open and input field should have focus
        const modal = document.getElementById('nameModal');
        const houseNameInput = document.getElementById('houseName');
        const isModalOpen = modal && modal.style.display === 'block';

        // If modal is open, don't interfere with normal typing in the input field
        if (isModalOpen && houseNameInput && document.activeElement === houseNameInput) {
            // Allow normal typing in the input field, only handle special keys
            if (e.originalEvent.key === 'Escape') {
                // Allow Escape to close modal
                this.cancelHouseName();
                return;
            }
            // Don't handle other shortcuts when user is typing in the input field
            return;
        }

        // Add keyboard shortcuts
        if (e.originalEvent.ctrlKey) {
            switch (e.originalEvent.key) {
                case 'a':
                    e.originalEvent.preventDefault();
                    if (this.imageOverlay && !this.overlayLocked) {
                        this.enterAdjustmentMode();
                    }
                    break;
                case 'l':
                    e.originalEvent.preventDefault();
                    if (this.adjustmentMode) {
                        this.lockOverlay();
                    }
                    break;
                case 'e':
                    e.originalEvent.preventDefault();
                    this.toggleEditMode();
                    break;
                case 'q':
                    e.originalEvent.preventDefault();
                    this.toggleQuickMode();
                    this.updateStatus('⚡ Quick Pin mode toggled with Ctrl+Q');
                    break;
            }
        }

        // Standalone Ctrl key toggles Quick Pin mode (when pressed alone)
        // BUT NOT when Duplicate Management Mode is active (Ctrl is used for renaming there)
        if (e.originalEvent.key === 'Control' && !e.originalEvent.altKey && !e.originalEvent.shiftKey) {
            // Check if Duplicate Management Mode is active
            if (this.duplicateManagementMode) {
                // Ctrl key is reserved for renaming in Duplicate Management Mode
                // Don't toggle Quick Pin mode
                return;
            }

            e.originalEvent.preventDefault();
            const wasQuickMode = this.quickMode;
            this.toggleQuickMode();

            // Provide immediate feedback
            if (!wasQuickMode && this.quickMode) {
                this.updateStatus('⚡ Quick Pin mode activated with Ctrl key - Click to place numbered pins');
            } else if (wasQuickMode && !this.quickMode) {
                this.updateStatus('Quick Pin mode deactivated - Press Ctrl again to reactivate');
            }
            return;
        }
        // Esc clears current Range Fill/Range +2 anchor without leaving the mode
        if (e.originalEvent.key === 'Escape') {
            if (this.rangeFillMode && this.rangeStart) {
                this.rangeStart = null;
                this.clearRangeGuide();
                this.updateStatus('Range start cleared. Click first point again.');
            } else if (this.rangeFill2Mode && this.range2Start) {
                this.range2Start = null;
                this.clearRange2Guide();
                this.updateStatus('Range +2 start cleared. Click first point again.');
            }
        }
        // Delete key undoes the last filled segment in Range Fill/Range +2
        if (e.originalEvent.key === 'Delete' || e.originalEvent.key === 'Del') {
            if (this.rangeFillMode) {
                this.undoLastRangeSegment();
            } else if (this.rangeFill2Mode) {
                this.undoLastRange2Segment();
            }
        }
    }

    handleKeyboardUp(e) {
        // Prevent duplicate events from multiple listeners
        const eventKey = `${e.originalEvent.type}-${e.originalEvent.key}-${e.originalEvent.timeStamp}`;
        if (this.lastKeyboardUpEvent === eventKey) {
            return; // Already handled this exact event
        }
        this.lastKeyboardUpEvent = eventKey;

        // M key for map layer switching
        if (e.originalEvent.key && e.originalEvent.key.toLowerCase() === 'm' && !e.originalEvent.ctrlKey && !e.originalEvent.altKey && document.activeElement.tagName !== 'INPUT') {
            e.originalEvent.preventDefault();
            this.switchMapLayer();
        }

        // [ and ] keys for layer navigation (previous/next)
        if (e.originalEvent.key === '[' && !e.originalEvent.ctrlKey && document.activeElement.tagName !== 'INPUT') {
            e.originalEvent.preventDefault();
            this.selectPreviousLayer();
        }
        if (e.originalEvent.key === ']' && !e.originalEvent.ctrlKey && document.activeElement.tagName !== 'INPUT') {
            e.originalEvent.preventDefault();
            this.selectNextLayer();
        }

        // Ctrl+[ and Ctrl+] for layer opacity adjustment
        if (e.originalEvent.key === '[' && e.originalEvent.ctrlKey && document.activeElement.tagName !== 'INPUT') {
            e.originalEvent.preventDefault();
            this.decreaseActiveLayerOpacity();
        }
        if (e.originalEvent.key === ']' && e.originalEvent.ctrlKey && document.activeElement.tagName !== 'INPUT') {
            e.originalEvent.preventDefault();
            this.increaseActiveLayerOpacity();
        }

        // Handle Ctrl key release - provide visual feedback
        if (e.originalEvent.key === 'Control') {
            // Update status to show Ctrl key functionality
            if (this.quickMode) {
                this.updateStatus('Quick Pin mode active - Click to place numbered pins rapidly');
            } else {
                this.updateStatus('Quick Pin mode deactivated - Press Ctrl again to reactivate');
            }
        }
    }

    // Undo the last range fill: deletes generated pins and last endpoint, re-anchors at previous start
    undoLastRangeSegment() {
        if (!this.rangeHistory || this.rangeHistory.length === 0) {
            this.updateStatus('Nothing to undo');
            return;
        }

        const seg = this.rangeHistory.pop();
        const idsToDelete = new Set([seg.endId, ...(seg.generatedIds || [])].filter(v => v !== undefined && v !== null));
        const namesFallback = new Set([seg.end?.name, ...(seg.generated || [])].filter(Boolean));

        // Remove markers by id, with a fallback by name if ids not present
        const toRemove = this.houseData.filter(h => idsToDelete.has(h.id) || namesFallback.has(h.name));
        toRemove.forEach(h => {
            try { this.map.removeLayer(h.marker); } catch (_) { }
        });
        this.houseData = this.houseData.filter(h => !(idsToDelete.has(h.id) || namesFallback.has(h.name)));
        this.filteredHouseData = this.filteredHouseData.filter(h => !(idsToDelete.has(h.id) || namesFallback.has(h.name)));
        this.updateDataTable();
        this.savePins();

        // Restore anchor to the previous start and reconnect guide
        this.rangeStart = seg.start;
        if (this.rangeStart && this.rangeStart.latlng) {
            const anchor = this.rangeStart.latlng;
            if (!this.quickMode) {
                if (!this.rangeGuideLine) {
                    this.rangeGuideLine = L.polyline([anchor, anchor], { color: '#4B0082', weight: 2, opacity: 0.8, dashArray: '6,6', interactive: false }).addTo(this.map);
                } else {
                    this.rangeGuideLine.setLatLngs([anchor, anchor]);
                }
            } else {
                this.clearRangeGuide();
            }
        }
        this.updateStatus('Last segment undone. Adjust the second point and enter its number.');
    }

    // Undo the last Range +2 fill segment
    undoLastRange2Segment() {
        if (!this.range2History || this.range2History.length === 0) {
            this.updateStatus('Nothing to undo');
            return;
        }

        const seg = this.range2History.pop();
        const idsToDelete = new Set([seg.endId, ...(seg.generatedIds || [])].filter(v => v !== undefined && v !== null));
        const namesFallback = new Set([seg.end?.name, ...(seg.generated || [])].filter(Boolean));

        // Remove markers by id, with a fallback by name if ids not present
        const toRemove = this.houseData.filter(h => idsToDelete.has(h.id) || namesFallback.has(h.name));
        toRemove.forEach(h => {
            try { this.map.removeLayer(h.marker); } catch (_) { }
        });
        this.houseData = this.houseData.filter(h => !(idsToDelete.has(h.id) || namesFallback.has(h.name)));
        this.filteredHouseData = this.filteredHouseData.filter(h => !(idsToDelete.has(h.id) || namesFallback.has(h.name)));
        this.updateDataTable();
        this.savePins();

        // Restore anchor to the previous start and reconnect guide
        this.range2Start = seg.start;
        if (this.range2Start && this.range2Start.latlng) {
            const anchor = this.range2Start.latlng;
            if (!this.quickMode) {
                if (!this.range2GuideLine) {
                    this.range2GuideLine = L.polyline([anchor, anchor], { color: '#006400', weight: 2, opacity: 0.85, dashArray: '6,6', interactive: false }).addTo(this.map);
                } else {
                    this.range2GuideLine.setLatLngs([anchor, anchor]);
                }
            } else {
                this.clearRange2Guide();
            }
        }
        this.updateStatus('Last Range +2 segment undone. Adjust the second point and enter its number.');
    }

    // Compose a name from parsed components
    composeName(comp) {
        if (!comp) return '';
        return `${comp.prefix}${comp.num}${comp.suffix}`;
    }

    showNameModal() {
        const modal = document.getElementById('nameModal');
        const input = document.getElementById('houseName');

        // INSTANT modal setup - batch DOM operations
        modal.style.display = 'block';
        input.value = '';

        // ROBUST auto-focus system - ensures input is ALWAYS ready for typing
        this.ensureInputFocus(input);

        // LIGHTNING-FAST voice activation - ZERO delays!
        this.startUltraFastVoiceRecognition();
    }

    // Bulletproof focus system - guarantees input field is ready for typing
    ensureInputFocus(input) {
        // Multiple focus attempts with different timing strategies
        const focusAttempts = [
            () => this.attemptFocus(input), // Immediate
            () => setTimeout(() => this.attemptFocus(input), 10), // Quick retry
            () => setTimeout(() => this.attemptFocus(input), 50), // Modal render delay
            () => setTimeout(() => this.attemptFocus(input), 100), // Browser delay
            () => setTimeout(() => this.attemptFocus(input), 200) // Final fallback
        ];

        // Execute all focus attempts
        focusAttempts.forEach(attempt => attempt());

        // Continuous focus monitoring for 1 second
        const focusMonitor = setInterval(() => {
            if (document.activeElement !== input) {
                this.attemptFocus(input);
            } else {
                clearInterval(focusMonitor); // Success - stop monitoring
            }
        }, 50);

        // Stop monitoring after 1 second
        setTimeout(() => clearInterval(focusMonitor), 1000);
    }

    // Single focus attempt with verification
    attemptFocus(input) {
        try {
            // Force focus and selection
            input.focus();
            input.select();

            // Verify focus worked
            if (document.activeElement === input) {
                // Success - ensure cursor is at end for typing
                input.setSelectionRange(input.value.length, input.value.length);
                return true;
            }

            // If focus failed, try alternative methods
            input.click(); // Simulate click
            input.focus(); // Try focus again

            return document.activeElement === input;
        } catch (error) {
            console.warn('Focus attempt failed:', error);
            return false;
        }
    }

    // Enhanced modal focus protection - prevents focus loss
    setupModalFocusProtection() {
        const modal = document.getElementById('nameModal');
        const input = document.getElementById('houseName');

        if (!modal || !input) return;

        // Prevent modal background clicks from stealing focus
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                e.preventDefault();
                input.focus();
            }
        });

        // Intercept Tab key to keep focus in modal
        modal.addEventListener('keydown', (e) => {
            if (e.key === 'Tab') {
                e.preventDefault();
                input.focus();
            }
        });

        // Monitor for focus loss and restore immediately
        document.addEventListener('focusout', (e) => {
            if (modal.style.display === 'block' && e.target === input) {
                // Small delay to allow for legitimate focus changes
                setTimeout(() => {
                    if (modal.style.display === 'block' && document.activeElement !== input) {
                        input.focus();
                    }
                }, 10);
            }
        });

        // Ensure focus on any click inside modal content
        const modalContent = modal.querySelector('.modal-content');
        if (modalContent) {
            modalContent.addEventListener('click', (e) => {
                // Don't interfere with button clicks
                if (!e.target.matches('button')) {
                    input.focus();
                }
            });
        }
    }

    confirmHouseName() {
        const houseName = document.getElementById('houseName').value.trim();
        if (!houseName) {
            alert('Please enter a house name or number');
            return;
        }

        // Special handling for Range Fill mode
        if (this.rangeFillMode) {
            const comp = this.parseNameComponents(houseName);
            if (!comp) {
                alert('Range Fill requires a name containing a number (e.g., B-2, Lot 10).');
                return;
            }

            if (!this.rangeStart) {
                // First endpoint
                this.addHousePin(this.pendingCoordinates, houseName);
                this.rangeStart = { latlng: this.pendingCoordinates, comp, name: houseName };
                // Carry the explicitly entered name/location for continuous Quick Pin
                this.rangeCarry = { name: houseName, latlng: this.pendingCoordinates };
                this.rangeHasSecond = false;
                this.updateStatus(`Range start set at ${comp.num}. Now click the end point and enter its number.`);
                this.hideNameModal();
                return;
            }

            // Second endpoint -> complete range
            const start = this.rangeStart;
            const end = { latlng: this.pendingCoordinates, comp, name: houseName };

            // Always add the second endpoint (batch save to avoid multiple requests)
            const endPin = this.addHousePin(end.latlng, end.name, this.isGeoTiff, true);

            // Generate intermediate pins (batch, skip duplicates nearby)
            const generated = [];
            const placed = this.fillRangePinsWithPattern(start, end, generated);
            this.updateDataTable();
            this.savePins();
            const sNum = start.comp.num, eNum = end.comp.num;
            const prefixNote = (start.comp.prefix !== end.comp.prefix || start.comp.suffix !== end.comp.suffix)
                ? ' (prefix/suffix differ; used first pin pattern)'
                : '';
            this.updateStatus(`Filled ${placed} pin${placed === 1 ? '' : 's'} between ${sNum} and ${eNum}${prefixNote}. Continue: click next location and enter its number.`);
            // Push to history for undo (Delete key)
            this.rangeHistory.push({ start, end, generatedIds: generated, endId: endPin?.id });

            // Continuous chaining: new start is the just-entered endpoint
            this.rangeStart = end;
            // Update carry to the latest explicit endpoint
            this.rangeCarry = { name: end.name, latlng: end.latlng };
            this.rangeHasSecond = true;
            // Reset guide to start from the new anchor; it will follow the cursor on next move
            if (this.rangeGuideLine) {
                this.rangeGuideLine.setLatLngs([end.latlng, end.latlng]);
            }
            this.hideNameModal();
            return;
        }

        // Special handling for Range +2 mode
        if (this.rangeFill2Mode) {
            const comp2 = this.parseNameComponents(houseName);
            if (!comp2) {
                alert('Range +2 requires a name containing a number (e.g., 2, Lot 10).');
                return;
            }

            if (!this.range2Start) {
                // First endpoint for +2 mode
                this.addHousePin(this.pendingCoordinates, houseName);
                this.range2Start = { latlng: this.pendingCoordinates, comp: comp2, name: houseName };
                this.range2Carry = { name: houseName, latlng: this.pendingCoordinates };
                this.range2HasSecond = false;
                this.updateStatus(`Range +2 start set at ${comp2.num}. Now click the end point and enter its number.`);
                this.hideNameModal();
                return;
            }

            // Second endpoint -> complete range (+2 step)
            const start2 = this.range2Start;
            const end2 = { latlng: this.pendingCoordinates, comp: comp2, name: houseName };

            // Always add the second endpoint (batch save to avoid multiple requests)
            const endPin2 = this.addHousePin(end2.latlng, end2.name, this.isGeoTiff, true);

            // Generate intermediate pins with step=2
            const generated2 = [];
            const placed2 = this.fillRangePinsWithPatternStep(start2, end2, 2, generated2);
            this.updateDataTable();
            this.savePins();
            const sNum2 = start2.comp.num, eNum2 = end2.comp.num;
            const prefixNote2 = (start2.comp.prefix !== end2.comp.prefix || start2.comp.suffix !== end2.comp.suffix)
                ? ' (prefix/suffix differ; used first pin pattern)'
                : '';
            this.updateStatus(`Filled ${placed2} pin${placed2 === 1 ? '' : 's'} by +2 between ${sNum2} and ${eNum2}${prefixNote2}. Range +2 completed.`);
            // Push to +2 history for undo (Delete key)
            this.range2History.push({ start: start2, end: end2, generatedIds: generated2, endId: endPin2?.id });

            // Reset state after completing range fill (no continuous chaining)
            this.range2Start = null;
            this.range2Carry = null;
            this.range2HasSecond = false;
            // Clear guide line after completing the range
            this.clearRange2Guide();
            this.hideNameModal();
            return;
        }

        // Default behavior: regular or quick pin
        this.addHousePin(this.pendingCoordinates, houseName);
        if (this.quickMode) {
            this.lastPinName = houseName;
            // Compute quickPattern from explicitly entered base to ensure robust increments
            const comp = this.parseNameComponents(houseName);
            if (comp) {
                const startHasPad = /^-?0\d+$/.test(comp.numStr);
                const padLen = startHasPad ? comp.numStr.replace('-', '').length : 0;
                this.quickPattern = { prefix: comp.prefix, suffix: comp.suffix, padLen, currentNum: comp.num };
            } else {
                this.quickPattern = null;
            }
            // Track quick carry so Range Fill can resume from it later
            this.quickCarry = { name: houseName, latlng: this.pendingCoordinates };
        }
        this.hideNameModal();
    }

    // Extract first integer found in a string; returns null if none
    extractInteger(text) {
        const m = (text || '').match(/-?\d+/);
        return m ? parseInt(m[0], 10) : null;
    }

    // Parse name into prefix + numeric token + suffix, preserving zero padding
    parseNameComponents(text) {
        const m = (text || '').match(/^(.*?)(-?\d+)(.*)$/);
        if (!m) return null;
        const [, prefix, numStr, suffix] = m;
        const num = parseInt(numStr, 10);
        if (!isFinite(num)) return null;
        return { prefix, numStr, num, suffix };
    }

    // Create equally spaced pins between two endpoints with numeric names
    fillRangePins(start, end) {
        const delta = end.num - start.num;
        const steps = Math.abs(delta) - 1;
        if (steps <= 0) return 0;
        const dir = Math.sign(delta);

        let placed = 0;
        for (let i = 1; i <= steps; i++) {
            const t = i / (steps + 1);
            let lat = start.latlng.lat + (end.latlng.lat - start.latlng.lat) * t;
            let lng = start.latlng.lng + (end.latlng.lng - start.latlng.lng) * t;

            // Apply Snap to Street if active
            if (this.snapToStreetMode) {
                const snapResult = this.findClosestRoadPoint({ lat, lng });
                if (snapResult) {
                    const snapped = this.calculateOffsetPosition(snapResult.point, { lat, lng });
                    lat = snapped.lat;
                    lng = snapped.lng;
                }
            }
            const nameNum = start.num + dir * i;
            const nameStr = String(nameNum);

            // Skip if a pin with this name already exists
            if (this.houseData.some(h => h.name === nameStr)) continue;

            this.addHousePin({ lat, lng }, nameStr, this.isGeoTiff, true);
            placed++;
        }
        return placed;
    }

    // Range fill that preserves prefix/suffix and zero padding from first pin
    fillRangePinsWithPattern(start, end, outGenerated = null) {
        const s = start.comp, e = end.comp;
        const delta = e.num - s.num;
        const steps = Math.abs(delta) - 1;
        if (steps <= 0) return 0;
        const dir = Math.sign(delta);
        // Padding rule: follow ONLY the first endpoint's formatting.
        // If the first number had leading zeros (e.g., 003), preserve that width; otherwise, do not pad.
        const startHasPad = /^-?0\d+$/.test(s.numStr);
        const padLen = startHasPad ? s.numStr.replace('-', '').length : 0;

        const prefix = s.prefix; // prefer start pattern
        const suffix = s.suffix;

        let placed = 0;
        for (let i = 1; i <= steps; i++) {
            const t = i / (steps + 1);
            let lat = start.latlng.lat + (end.latlng.lat - start.latlng.lat) * t;
            let lng = start.latlng.lng + (end.latlng.lng - start.latlng.lng) * t;

            // Apply Snap to Street if active
            if (this.snapToStreetMode) {
                const snapResult = this.findClosestRoadPoint({ lat, lng });
                if (snapResult) {
                    const snapped = this.calculateOffsetPosition(snapResult.point, { lat, lng });
                    lat = snapped.lat;
                    lng = snapped.lng;
                }
            }

            const n = s.num + dir * i;
            let numStr;
            if (padLen > 0) {
                const absStr = Math.abs(n).toString().padStart(padLen, '0');
                numStr = n < 0 ? '-' + absStr : absStr;
            } else {
                numStr = String(n);
            }
            const fullName = `${prefix}${numStr}${suffix}`;

            // Only treat as duplicate if same name exists very close by (avoid blocking fills elsewhere)
            const tooClose = this.houseData.some(h => {
                if (h.name !== fullName) return false;
                const d = L.latLng(h.lat, h.lng).distanceTo(L.latLng(lat, lng));
                return d < 5; // meters
            });
            if (tooClose) continue;

            const newPin = this.addHousePin({ lat, lng }, fullName, this.isGeoTiff, true);
            if (outGenerated && newPin && typeof newPin.id !== 'undefined') {
                outGenerated.push(newPin.id);
            }
            placed++;
        }
        return placed;
    }

    toggleRangeFillMode() {
        if (this.adjustmentMode) {
            this.updateStatus('Exit adjustment mode before using Range Fill');
            return;
        }

        const wasQuickActive = this.quickMode;
        this.rangeFillMode = !this.rangeFillMode;
        // Continuous bridge rules
        if (this.rangeFillMode) {
            // Ensure Range +2 is turned off when activating normal Range Fill
            if (this.rangeFill2Mode) {
                this.rangeFill2Mode = false;
                this.range2Start = null;
                this.clearRange2Guide?.();
                const range2BtnOff = document.getElementById('toggleRangeFill2Mode');
                if (range2BtnOff) {
                    range2BtnOff.textContent = '↔ Range +2';
                    range2BtnOff.classList.remove('btn-warning');
                    range2BtnOff.classList.add('btn-secondary');
                }
            }
            this.editMode = false;
            // If Quick was active, carry last quick pin as the new anchor and keep quick disabled
            if (wasQuickActive && this.quickCarry && this.quickCarry.name && this.quickCarry.latlng) {
                // Keep Quick mode ON for continuous editing visual (if it was on)
                this.lastPinName = null;
                const comp = this.parseNameComponents(this.quickCarry.name);
                if (comp) {
                    this.rangeStart = { latlng: this.quickCarry.latlng, comp, name: this.quickCarry.name };
                    this.rangeCarry = { name: this.quickCarry.name, latlng: this.quickCarry.latlng };
                    this.rangeHasSecond = true; // treat quick last pin as a confirmed endpoint
                }
            } else {
                // Starting fresh Range Fill: reset anchor
                // Do not force Quick off; user can turn it on for continuous
                this.lastPinName = null;
                this.rangeStart = null;
                this.rangeCarry = null;
                this.rangeHasSecond = false;
            }
        }

        const rangeBtn = document.getElementById('toggleRangeFillMode');
        const editButton = document.getElementById('toggleEditMode');
        const quickButton = document.getElementById('toggleQuickMode');
        const mapContainer = this.map.getContainer();

        if (this.rangeFillMode) {
            if (rangeBtn) {
                rangeBtn.textContent = '↔ Range Fill';
                rangeBtn.classList.remove('btn-secondary');
                rangeBtn.classList.add('btn-success');
            }
            if (editButton) {
                editButton.classList.remove('btn-warning');
                editButton.classList.add('btn-secondary');
                editButton.textContent = '📍 Add Pin';
            }
            if (quickButton) {
                if (this.quickMode) {
                    quickButton.classList.remove('btn-secondary');
                    quickButton.classList.add('btn-success');
                } else {
                    quickButton.classList.remove('btn-warning');
                    quickButton.classList.add('btn-secondary');
                }
                quickButton.innerHTML = '⚡ Quick Pin <small>(Ctrl)</small>';
            }
            mapContainer.classList.remove('edit-mode-active', 'quick-mode-active');
            mapContainer.classList.add('range-mode-active');

            if (this.rangeStart && this.rangeStart.latlng) {
                if (!this.quickMode) {
                    if (!this.rangeGuideLine) {
                        this.rangeGuideLine = L.polyline([this.rangeStart.latlng, this.rangeStart.latlng], { color: '#4B0082', weight: 2, opacity: 0.8, dashArray: '6,6', interactive: false }).addTo(this.map);
                    } else {
                        this.rangeGuideLine.setLatLngs([this.rangeStart.latlng, this.rangeStart.latlng]);
                    }
                } else {
                    this.clearRangeGuide();
                }
                this.updateStatus('Range Fill active – anchor set. Click end location and enter its number.');
            } else {
                this.clearRangeGuide();
                this.updateStatus('Range Fill active – click first location, enter its number; then click second location and enter its number.');
            }
        } else {
            if (rangeBtn) {
                rangeBtn.textContent = '↔ Range Fill';
                rangeBtn.classList.remove('btn-warning');
                rangeBtn.classList.add('btn-secondary');
            }
            mapContainer.classList.remove('range-mode-active');
            this.updateStatus('Range Fill disabled');
            this.rangeStart = null;
            this.clearRangeGuide();
            this.clearSelection();
        }
    }

    // Update the dotted guide line from first pin to cursor during Range Fill
    handleRangeMouseMove(e) {
        if (!this.rangeFillMode || !this.rangeStart || this.adjustmentMode || this.quickMode) return;
        const startLatLng = this.rangeStart.latlng;
        const endLatLng = e.latlng;
        if (!this.rangeGuideLine) {
            this.rangeGuideLine = L.polyline([startLatLng, endLatLng], {
                color: '#4B0082',
                weight: 2,
                opacity: 0.8,
                dashArray: '6,6',
                interactive: false
            }).addTo(this.map);
        } else {
            this.rangeGuideLine.setLatLngs([startLatLng, endLatLng]);
        }
    }

    clearRangeGuide() {
        if (this.rangeGuideLine) {
            try { this.map.removeLayer(this.rangeGuideLine); } catch (_) { }
            this.rangeGuideLine = null;
        }
    }

    // Update the dotted guide line from first pin to cursor during Range +2 Fill
    handleRange2MouseMove(e) {
        if (!this.rangeFill2Mode || !this.range2Start || this.adjustmentMode || this.quickMode) return;
        const startLatLng = this.range2Start.latlng;
        const endLatLng = e.latlng;
        if (!this.range2GuideLine) {
            this.range2GuideLine = L.polyline([startLatLng, endLatLng], {
                color: '#006400',
                weight: 2,
                opacity: 0.85,
                dashArray: '6,6',
                interactive: false
            }).addTo(this.map);
        } else {
            this.range2GuideLine.setLatLngs([startLatLng, endLatLng]);
        }
    }

    clearRange2Guide() {
        if (this.range2GuideLine) {
            try { this.map.removeLayer(this.range2GuideLine); } catch (_) { }
            this.range2GuideLine = null;
        }
    }

    toggleRangeFill2Mode() {
        if (this.adjustmentMode) {
            this.updateStatus('Exit adjustment mode before using Range +2');
            return;
        }

        const wasQuickActive = this.quickMode;
        this.rangeFill2Mode = !this.rangeFill2Mode;

        // If enabling Range +2, ensure normal Range Fill is off
        if (this.rangeFill2Mode) {
            if (this.rangeFillMode) {
                this.rangeFillMode = false;
                this.rangeStart = null;
                this.clearRangeGuide();
                const rb = document.getElementById('toggleRangeFillMode');
                if (rb) {
                    rb.textContent = '↔ Range Fill';
                    rb.classList.remove('btn-success', 'btn-warning');
                    rb.classList.add('btn-secondary');
                }
            }

            this.editMode = false;

            // Seed from Quick carry if available
            if (wasQuickActive && this.quickCarry && this.quickCarry.name && this.quickCarry.latlng) {
                this.lastPinName = null;
                const comp = this.parseNameComponents(this.quickCarry.name);
                if (comp) {
                    this.range2Start = { latlng: this.quickCarry.latlng, comp, name: this.quickCarry.name };
                    this.range2Carry = { name: this.quickCarry.name, latlng: this.quickCarry.latlng };
                    this.range2HasSecond = true;
                }
            } else {
                this.lastPinName = null;
                this.range2Start = null;
                this.range2Carry = null;
                this.range2HasSecond = false;
            }
        }

        const range2Btn = document.getElementById('toggleRangeFill2Mode');
        const editButton = document.getElementById('toggleEditMode');
        const quickButton = document.getElementById('toggleQuickMode');
        const mapContainer = this.map.getContainer();

        if (this.rangeFill2Mode) {
            if (range2Btn) {
                range2Btn.textContent = '↔ Range +2';
                range2Btn.classList.remove('btn-secondary');
                range2Btn.classList.add('btn-success');
            }
            if (editButton) {
                editButton.classList.remove('btn-warning');
                editButton.classList.add('btn-secondary');
                editButton.textContent = '📍 Add Pin';
            }
            if (quickButton) {
                if (this.quickMode) {
                    quickButton.classList.remove('btn-secondary');
                    quickButton.classList.add('btn-success');
                } else {
                    quickButton.classList.remove('btn-warning');
                    quickButton.classList.add('btn-secondary');
                }
                quickButton.innerHTML = '⚡ Quick Pin <small>(Ctrl)</small>';
            }
            mapContainer.classList.remove('edit-mode-active', 'quick-mode-active');
            mapContainer.classList.add('range-mode-active');

            if (this.range2Start && this.range2Start.latlng) {
                if (!this.quickMode) {
                    if (!this.range2GuideLine) {
                        this.range2GuideLine = L.polyline([this.range2Start.latlng, this.range2Start.latlng], { color: '#006400', weight: 2, opacity: 0.85, dashArray: '6,6', interactive: false }).addTo(this.map);
                    } else {
                        this.range2GuideLine.setLatLngs([this.range2Start.latlng, this.range2Start.latlng]);
                    }
                } else {
                    this.clearRange2Guide();
                }
                this.updateStatus('Range +2 active – anchor set. Click end location and enter its number.');
            } else {
                this.clearRange2Guide();
                this.updateStatus('Range +2 active – click first location, enter its number; then click second location and enter its number.');
            }
        } else {
            if (range2Btn) {
                range2Btn.textContent = '↔ Range +2';
                range2Btn.classList.remove('btn-warning');
                range2Btn.classList.add('btn-secondary');
            }
            mapContainer.classList.remove('range-mode-active');
            this.updateStatus('Range +2 disabled');
            this.range2Start = null;
            this.clearRange2Guide();
            this.clearSelection();
        }
    }

    cancelHouseName() {
        this.hideNameModal();
        this.pendingCoordinates = null;
    }

    hideNameModal() {
        document.getElementById('nameModal').style.display = 'none';
        this.stopUltraFastVoice(); // Stop ultra-fast voice recognition
    }

    // Custom Column Management Methods
    showCustomColumnModal() {
        // Update available variables dynamically
        this.updateAddModalVariables();

        document.getElementById('customColumnModal').style.display = 'block';
        document.getElementById('customColumnName').focus();
    }

    hideCustomColumnModal() {
        document.getElementById('customColumnModal').style.display = 'none';
        document.getElementById('customColumnName').value = '';
        document.getElementById('customColumnValue').value = '';
    }

    // Find the enclosing administrative or custom boundary for a given pin coordinate
    // Supports optional tag/level filter (e.g. { place: 'quarter' }, { place: 'neighbourhood' }, { admin_level: '8' })
    findBoundaryForPin(pin, filter = null) {
        if (!pin || !this.adminBoundaryData || this.adminBoundaryData.length === 0) return null;
        const lat = pin.lat !== undefined ? pin.lat : (pin.latlng ? pin.latlng.lat : null);
        const lng = pin.lng !== undefined ? pin.lng : (pin.latlng ? pin.latlng.lng : null);
        if (lat === null || lng === null) return null;

        const pt = [lng, lat]; // [lon, lat] for point-in-polygon
        const matches = [];

        // Helper: Pure JS ray-casting point-in-polygon (expects [lon, lat] format for both point and ring)
        const isPointInRing = (point, ring) => {
            let inside = false;
            const x = point[0], y = point[1];
            for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
                const xi = ring[i][0], yi = ring[i][1];
                const xj = ring[j][0], yj = ring[j][1];
                const intersect = ((yi > y) !== (yj > y)) &&
                    (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
                if (intersect) inside = !inside;
            }
            return inside;
        };

        // Recursive multi-ring extractor: converts boundary.coordinates into array of [lon, lat] rings.
        // Handles single polygons, polygons with holes, and MultiPolygons (islands, disjoint areas).
        const extractAllRingsToLonLat = (coords) => {
            if (!coords || coords.length === 0) return [];
            const first = coords[0];
            if (!first) return [];

            // Format 1: Array of Leaflet LatLng objects [{lat, lng}, ...]
            if (typeof first === 'object' && !Array.isArray(first) && typeof first.lat === 'number') {
                return [coords.map(c => [c.lng || c.lon, c.lat])];
            }

            // Format 2: Array of [lat, lon] number pairs (standard OSM/Overpass parser output)
            if (Array.isArray(first) && first.length >= 2 && typeof first[0] === 'number' && typeof first[1] === 'number') {
                return [coords.map(c => [c[1], c[0]])];
            }

            // Format 3: Nested arrays (multiple rings or MultiPolygon parts) -> recurse
            if (Array.isArray(first)) {
                const rings = [];
                for (const sub of coords) {
                    const subRings = extractAllRingsToLonLat(sub);
                    rings.push(...subRings);
                }
                return rings;
            }

            return [];
        };

        for (const boundary of this.adminBoundaryData) {
            // Apply filter criteria if provided
            if (filter) {
                if (filter.place) {
                    const bPlace = (boundary.tags && boundary.tags.place ? String(boundary.tags.place) : '').toLowerCase();
                    const targetPlace = String(filter.place).toLowerCase();
                    
                    const matchNeighbourhood = (targetPlace === 'neighbourhood' || targetPlace === 'neighborhood') &&
                        (bPlace === 'neighbourhood' || bPlace === 'neighborhood');
                    
                    // Commune matching: matches place="commune" OR admin_level="8" (standard OSM commune level)
                    const matchCommune = (targetPlace === 'commune') &&
                        (bPlace === 'commune' || String(boundary.level || (boundary.tags && boundary.tags.admin_level)) === '8');

                    if (bPlace !== targetPlace && !matchNeighbourhood && !matchCommune) {
                        continue;
                    }
                }
                if (filter.admin_level || filter.level) {
                    const targetLevel = String(filter.admin_level || filter.level);
                    const bLevel = String(boundary.level || (boundary.tags && boundary.tags.admin_level) || '');
                    if (bLevel !== targetLevel) {
                        continue;
                    }
                }
                if (filter.tagKey && filter.tagValue) {
                    const bVal = (boundary.tags && boundary.tags[filter.tagKey] ? String(boundary.tags[filter.tagKey]) : '').toLowerCase();
                    if (bVal !== String(filter.tagValue).toLowerCase()) {
                        continue;
                    }
                }
            }

            let isInside = false;

            // Strategy 1: Use Turf booleanPointInPolygon with proven convertToTurfPolygonCoords
            if (!isInside && typeof turf !== 'undefined' && boundary.coordinates && this.convertToTurfPolygonCoords) {
                try {
                    const turfCoords = this.convertToTurfPolygonCoords(boundary.coordinates);
                    if (turfCoords && turfCoords[0] && turfCoords[0].length >= 4) {
                        const poly = turf.polygon(turfCoords);
                        const point = turf.point(pt);
                        isInside = turf.booleanPointInPolygon(point, poly);
                    }
                } catch (_) { }
            }

            // Strategy 2: Fallback multi-ring ray-casting (checks all rings / island polygons)
            if (!isInside && boundary.coordinates) {
                try {
                    const rings = extractAllRingsToLonLat(boundary.coordinates);
                    for (const ring of rings) {
                        if (ring && ring.length >= 3 && isPointInRing(pt, ring)) {
                            isInside = true;
                            break;
                        }
                    }
                } catch (_) { }
            }

            if (isInside) {
                const level = parseInt(boundary.level) || (boundary.tags && parseInt(boundary.tags.admin_level)) || 0;
                let area = Infinity;
                // Calculate bounding-box area for tiebreaking (smaller = more specific)
                if (boundary.coordinates) {
                    try {
                        const rings = extractAllRingsToLonLat(boundary.coordinates);
                        if (rings.length > 0) {
                            let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
                            rings.forEach(ring => {
                                ring.forEach(c => {
                                    minX = Math.min(minX, c[0]); maxX = Math.max(maxX, c[0]);
                                    minY = Math.min(minY, c[1]); maxY = Math.max(maxY, c[1]);
                                });
                            });
                            area = (maxX - minX) * (maxY - minY);
                        }
                    } catch (_) { }
                }
                matches.push({ boundary, level, area });
            }
        }

        if (matches.length === 0) return null;

        // Sort by most specific: highest level first, then smallest bbox area first
        matches.sort((a, b) => {
            if (b.level !== a.level) return b.level - a.level;
            return a.area - b.area;
        });

        return matches[0].boundary;
    }

    /**
     * Resolve a single variable token or fallback chain (e.g. "place:neighbourhood//place:suburb") for a pin.
     * Evaluates fallback candidates in left-to-right priority order, returning the first non-empty value.
     * STRICT SYNTAX: Strictly requires no spaces in fallback chains ("var1//var2", rejecting "var1 // var2").
     *
     * @param {string} varToken - The variable token without parentheses (e.g. "place:neighbourhood//place:suburb")
     * @param {Object} pin - The house pin object
     * @param {string|number|null} [columnId] - Optional current column ID for (dif) resolution
     * @returns {string} - The resolved string value
     */
    /**
     * Resolve a single variable token or fallback chain (e.g. "place:neighbourhood//place:suburb") for a pin.
     * Evaluates fallback candidates in left-to-right priority order, returning the first non-empty value.
     * STRICT SYNTAX: Strictly requires no spaces in fallback chains ("var1//var2", rejecting "var1 // var2").
     *
     * @param {string} varToken - The variable token without parentheses (e.g. "place:neighbourhood//place:suburb")
     * @param {Object} pin - The house pin object
     * @param {string|number|null} [columnId] - Optional current column ID to prevent self-referencing
     * @returns {string} - The resolved string value
     */
    resolveSingleVariable(varToken, pin, columnId = null) {
        if (!varToken || !pin) return '';

        // ──────────────────────────────────────────────────────────────────────
        // STRICT FALLBACK VARIABLE CHAIN SUPPORT: "var1//var2//var3"
        // Strictly requires NO spaces around '//' or inside candidate tokens
        // ──────────────────────────────────────────────────────────────────────
        if (varToken.includes('//')) {
            if (/\s/.test(varToken)) {
                return ''; // Strictly reject if any whitespace exists in the fallback chain
            }
            const candidates = varToken.split('//');
            for (const cand of candidates) {
                if (!cand) continue;
                const resolved = this.resolveSingleVariable(cand, pin, columnId);
                if (resolved !== null && resolved !== undefined && String(resolved).trim() !== '') {
                    return String(resolved);
                }
            }
            return '';
        }

        const varName = varToken.trim().toLowerCase();

        // 1. Built-in standard pin variables
        if (varName === 'house_name' || varName === 'name') {
            return pin.name || '';
        }
        if (varName === 'coordinates') {
            return (pin.lat !== undefined && pin.lng !== undefined) ? `${pin.lat.toFixed(6)}, ${pin.lng.toFixed(6)}` : '';
        }
        if (varName === 'latitude' || varName === 'lat') {
            return pin.lat !== undefined ? pin.lat.toFixed(6) : '';
        }
        if (varName === 'longitude' || varName === 'lon' || varName === 'lng') {
            return pin.lng !== undefined ? pin.lng.toFixed(6) : '';
        }
        if (varName === 'street_name' || varName === 'street') {
            return pin.streetName || '';
        }

        // 2. Place-specific boundary variables: place:quarter, place_quarter, place:neighbourhood, etc.
        const placeMatch = varName.match(/^(?:boundary:)?place[:_]([a-z0-9_]+)$/i);
        if (placeMatch) {
            const placeVal = placeMatch[1];
            const b = this.findBoundaryForPin(pin, { place: placeVal });
            return b ? (b.name || (b.tags && b.tags.name) || b.display_name || '') : '';
        }

        // 3. Admin Level specific boundary variables: admin_level:8, admin_level_8, level:8, etc.
        const levelMatch = varName.match(/^(?:boundary:)?(?:admin_level|level)[:_](\d+)$/i);
        if (levelMatch) {
            const levelVal = levelMatch[1];
            const b = this.findBoundaryForPin(pin, { admin_level: levelVal });
            return b ? (b.name || (b.tags && b.tags.name) || b.display_name || '') : '';
        }

        // 4. Standalone place aliases: quarter, neighbourhood, neighborhood, suburb, commune
        const standalonePlaces = ['quarter', 'neighbourhood', 'neighborhood', 'suburb', 'commune'];
        if (standalonePlaces.includes(varName)) {
            const b = this.findBoundaryForPin(pin, { place: varName });
            return b ? (b.name || (b.tags && b.tags.name) || b.display_name || '') : '';
        }

        // 5. Generic boundary tag extraction: boundary:tag_key or boundary_tag_key
        const boundaryTagMatch = varName.match(/^boundary[:_]([a-z0-9_]+)$/i);
        if (boundaryTagMatch) {
            const tagKey = boundaryTagMatch[1];
            const b = this.findBoundaryForPin(pin, null);
            if (!b) return '';
            if (tagKey === 'name' || tagKey === 'boundary_name') {
                return b.name || (b.tags && b.tags.name) || b.display_name || '';
            }
            if (tagKey === 'level' || tagKey === 'admin_level') return b.level || (b.tags && b.tags.admin_level) || '';
            if (tagKey === 'place') return (b.tags && b.tags.place) || '';
            if (tagKey === 'type') return b.type || (b.tags && b.tags.type) || '';
            if (tagKey === 'osm_id' || tagKey === 'id') return b.osm_id || b.id || '';
            return (b.tags && b.tags[tagKey] !== undefined) ? String(b.tags[tagKey]) : '';
        }

        // 6. Generic boundary name (innermost enclosing boundary fallback)
        if (varName === 'boundary' || varName === 'boundary_name' || varName === 'admin_boundary') {
            if (pin.boundaryName) return pin.boundaryName;
            const b = this.findBoundaryForPin(pin, null);
            return b ? (b.name || (b.tags && b.tags.name) || b.display_name || '') : '';
        }

        // 7. Difference variables: (dif), (dif1), (dif2), etc.
        if (varName === 'dif') {
            if (columnId) {
                const col = this.customColumns.find(c => String(c.id) === String(columnId));
                if (col && col.isDifColumn && pin.customData && pin.customData[columnId]) {
                    return pin.customData[columnId];
                }
            }
            return '';
        }
        const difNumMatch = varName.match(/^dif(\d+)$/i);
        if (difNumMatch) {
            const difColName = `dif${difNumMatch[1]}`;
            const difCol = this.customColumns.find(c => c.name.toLowerCase() === difColName.toLowerCase() && c.isDifColumn);
            if (difCol && pin.customData && pin.customData[difCol.id]) {
                return String(pin.customData[difCol.id]);
            }
            return '';
        }

        // 8. Custom Column Reference (exclude current column to prevent self-loop)
        const findCustomCol = (name) => this.customColumns.find(col => {
            if (columnId && String(col.id) === String(columnId)) return false;
            const colVarName = col.name.toLowerCase().replace(/[^a-z0-9]+/g, '_');
            const colVarNameAlt = col.name.toLowerCase().replace(/:/g, '_').replace(/[^a-z0-9_]+/g, '_');
            return colVarName === name || colVarNameAlt === name || col.name.toLowerCase() === name;
        });

        const customCol = findCustomCol(varName);
        if (customCol) {
            return (pin.customData && pin.customData[customCol.id] !== undefined && pin.customData[customCol.id] !== null)
                ? String(pin.customData[customCol.id])
                : '';
        }

        return '';
    }

    /**
     * Get the resolved value of a custom column for a pin.
     *
     * Rules:
     *  - IMPORTED pins (pin.importedFromFile === true):
     *      Return exactly what was stored from the file.
     *      NEVER evaluate templates or default values — imported data must be preserved as-is.
     *      If the column was not in the imported file, return ''.
     *  - NEW / manually-placed pins:
     *      If the user typed a value, return it.
     *      Otherwise evaluate column.defaultValue / column.template dynamically.
     *
     * @param {Object} pin - The house pin
     * @param {Object} column - The custom column object
     * @returns {string} - The clean resolved string value
     */
    getCustomColumnValue(pin, column) {
        if (!pin || !column) return '';
        const colId = column.id;

        // ── IMPORTED PINS: strict read-only mode ──────────────────────────────
        // Never apply default values or evaluate templates for imported data.
        // The user expects to see exactly what was in their file, nothing more.
        if (pin.importedFromFile === true) {
            if (pin.customData && pin.customData[colId] !== undefined && pin.customData[colId] !== null) {
                return String(pin.customData[colId]);
            }
            return '';
        }

        // ── NEW / MANUALLY-PLACED PINS ────────────────────────────────────────

        // 1. If the user manually stored a non-empty value, use it
        if (pin.customData && pin.customData[colId] !== undefined && pin.customData[colId] !== null) {
            const valStr = String(pin.customData[colId]);
            if (valStr.trim() !== '') {
                return valStr;
            }
        }

        // 2. Evaluate default value / template dynamically on the fly
        const template = column.defaultValue || column.template || '';
        if (template && typeof template === 'string' && template.trim() !== '') {
            const processed = this.processCustomColumnVariables(template, pin, colId);
            if (processed !== null && processed !== undefined && String(processed).trim() !== '') {
                const str = String(processed).trim();
                // Cache into pin.customData for consistency
                if (!pin.customData) pin.customData = {};
                pin.customData[colId] = str;
                return str;
            }
            // If it's a raw static string without variables or fallback operators, return it
            if (!template.includes('(') && !template.includes('//')) {
                return template;
            }
        }

        return '';
    }

    // Process variables in custom column values
    // Supports:
    //  - Button-click style fallback: "(var1)//(var2)" or "(var1)//(var2)//(var3)"
    //  - Single-parenthesis fallback: "(var1//var2)"
    //  - Direct no-parenthesis fallback: "var1//var2"
    //  - Single standard variables: "(house_name)"
    processCustomColumnVariables(template, pin, columnId = null) {
        if (!template || typeof template !== 'string') return template;

        let result = template.trim();

        // 1. Direct fallback chain WITHOUT ANY parentheses: e.g. "place:neighbourhood//place:suburb"
        if (!result.includes('(') && !result.includes(')')) {
            if (result.includes('//') && !/\s/.test(result)) {
                return this.resolveSingleVariable(result, pin, columnId);
            }
        }

        // 2. Fallback chains of parenthesized variables (button-click style): e.g. "(var1)//(var2)" or "(var1)//(var2)//(var3)"
        const parenthesizedChainRegex = /\([a-z0-9_:]+\)(?:\/\/\([a-z0-9_:]+\))+/gi;
        result = result.replace(parenthesizedChainRegex, (match) => {
            if (/\s/.test(match)) return '';
            const tokens = match.split('//').map(t => t.replace(/^\(|\)$/g, '').trim()).filter(Boolean);
            for (const token of tokens) {
                const resolved = this.resolveSingleVariable(token, pin, columnId);
                if (resolved !== null && resolved !== undefined && String(resolved).trim() !== '') {
                    return String(resolved);
                }
            }
            return '';
        });

        // 3. Fallback chains INSIDE single parentheses: e.g. "(var1//var2)" OR standard single variables "(house_name)"
        result = result.replace(/\(([^()]+)\)/g, (match, varContent) => {
            if (varContent.includes('//') && /\s/.test(varContent)) {
                return ''; // Strictly reject space-containing fallback chains
            }
            const innerTrimmed = varContent.trim();
            if (!innerTrimmed) return match;
            return this.resolveSingleVariable(innerTrimmed, pin, columnId);
        });

        return result;
    }

    confirmCustomColumn() {
        const columnName = document.getElementById('customColumnName').value.trim();
        const defaultValue = document.getElementById('customColumnValue').value.trim();

        if (!columnName) {
            alert('Please enter a column name.');
            return;
        }

        // Check if column already exists
        if (this.customColumns.some(col => col.name.toLowerCase() === columnName.toLowerCase())) {
            alert('A column with this name already exists.');
            return;
        }

        // Add the custom column
        const newColumn = {
            id: Date.now(),
            name: columnName,
            defaultValue: defaultValue
        };

        this.customColumns.push(newColumn);
        this.saveCustomColumns();

        // Apply default value to existing pins (process variables)
        // If pins are selected (polygon selection active), only update selected pins
        const pinsToUpdate = (this.selectedPinsForExport && this.selectedPinsForExport.length > 0)
            ? this.selectedPinsForExport
            : this.houseData;

        const updateCount = pinsToUpdate.length;

        pinsToUpdate.forEach(pin => {
            if (!pin.customData) pin.customData = {};
            pin.customData[newColumn.id] = this.processCustomColumnVariables(defaultValue, pin);
        });

        // Update the table
        // If we have selected pins, update only the filtered view
        if (this.selectedPinsForExport && this.selectedPinsForExport.length > 0) {
            this.updateDataTableWithSelectedPins(this.selectedPinsForExport);
        } else {
            this.updateDataTable();
        }
        this.savePins();

        this.hideCustomColumnModal();

        // Show status with count
        if (this.selectedPinsForExport && this.selectedPinsForExport.length > 0) {
            this.updateStatus(`Added column "${columnName}" to ${updateCount} selected pins`);
        } else {
            this.updateStatus(`Added custom column: ${columnName} with variable support`);
        }
    }

    showEditColumnModal(columnId) {
        const column = this.customColumns.find(col => col.id === columnId);
        if (!column) {
            console.error('Column not found:', columnId);
            return;
        }

        // Store the column ID for editing
        this.editingColumnId = columnId;

        // Try to detect if this column should have a template instead of a literal value
        const detectedTemplate = this.detectExistingColumnTemplate(column);
        const displayValue = detectedTemplate || column.defaultValue || '';

        // Populate the form with current values
        document.getElementById('editColumnName').value = column.name;
        document.getElementById('editColumnValue').value = displayValue;

        // Update available variables dynamically based on this column
        this.updateEditModalVariables(columnId);

        // Show the modal
        document.getElementById('editColumnModal').style.display = 'block';
        document.getElementById('editColumnName').focus();
    }

    // Update the variable list in the edit modal dynamically
    updateEditModalVariables(excludeColumnId) {
        const availableVars = this.getAvailableVariablesForColumn(excludeColumnId);
        const variableList = document.querySelector('#editColumnModal .variable-list');

        if (!variableList) return;

        // Clear existing variables
        variableList.innerHTML = '';

        // Add each available variable as a clickable button
        availableVars.forEach(variable => {
            const span = document.createElement('span');
            span.className = 'variable-item';
            span.textContent = variable.label;
            // Use global function, not class method
            span.onclick = () => insertEditVariable(variable.label);

            // Add tooltip for custom column variables
            if (variable.source === 'custom') {
                span.title = `From column: ${variable.columnName}`;
            }

            variableList.appendChild(span);
        });
    }

    // Update the variable list in the add column modal dynamically
    updateAddModalVariables() {
        const availableVars = this.getAvailableVariablesForColumn(null);
        const variableList = document.querySelector('#customColumnModal .variable-list');

        if (!variableList) return;

        // Clear existing variables
        variableList.innerHTML = '';

        // Add each available variable as a clickable button
        availableVars.forEach(variable => {
            const span = document.createElement('span');
            span.className = 'variable-item';
            span.textContent = variable.label;
            // Use global function, not class method
            span.onclick = () => insertVariable(variable.label);

            // Add tooltip for custom column variables
            if (variable.source === 'custom') {
                span.title = `From column: ${variable.columnName}`;
            }

            variableList.appendChild(span);
        });
    }

    hideEditColumnModal() {
        document.getElementById('editColumnModal').style.display = 'none';
        document.getElementById('editColumnName').value = '';
        document.getElementById('editColumnValue').value = '';
        this.editingColumnId = null;
    }

    confirmEditColumn() {
        const columnName = document.getElementById('editColumnName').value.trim();
        const defaultValue = document.getElementById('editColumnValue').value.trim();

        if (!columnName) {
            alert('Please enter a column name.');
            return;
        }

        if (!this.editingColumnId) {
            console.error('No column ID set for editing');
            return;
        }

        // Find the column to edit
        const columnIndex = this.customColumns.findIndex(col => col.id === this.editingColumnId);
        if (columnIndex === -1) {
            console.error('Column not found for editing:', this.editingColumnId);
            return;
        }

        // Check if new name conflicts with existing columns (excluding current column)
        const nameConflict = this.customColumns.some(col =>
            col.id !== this.editingColumnId &&
            col.name.toLowerCase() === columnName.toLowerCase()
        );

        if (nameConflict) {
            alert('A column with this name already exists.');
            return;
        }

        const oldColumn = this.customColumns[columnIndex];
        const oldName = oldColumn.name;

        // If pins are selected (polygon selection active), save original default value for restoration
        if (this.selectedPinsForExport && this.selectedPinsForExport.length > 0) {
            // Initialize temporary column state storage if not exists
            if (!this.tempColumnStates) {
                this.tempColumnStates = {};
            }

            // Save original default value (only if not already saved)
            if (!this.tempColumnStates[this.editingColumnId]) {
                this.tempColumnStates[this.editingColumnId] = {
                    originalDefaultValue: oldColumn.defaultValue,
                    originalName: oldColumn.name
                };
            }

            // Update column name (defaultValue remains unchanged to avoid affecting unselected pins)
            this.customColumns[columnIndex] = {
                ...oldColumn,
                name: columnName
            };

            this.saveCustomColumns();

            // Update ONLY selected pins
            const updateCount = this.selectedPinsForExport.length;

            // Check if this is a dif column - preserve values in those cases
            const isDifColumn = oldColumn.isDifColumn;

            if (isDifColumn) {
                // For dif columns, don't overwrite existing unique values
                console.log('Preserving dif column values for selected pins');
            } else {
                this.selectedPinsForExport.forEach(pin => {
                    if (!pin.customData) pin.customData = {};
                    pin.customData[this.editingColumnId] = this.processCustomColumnVariables(defaultValue, pin, this.editingColumnId);
                });
            }

            this.savePins();
            this.updateStatus(`Updated column "${columnName}" for ${updateCount} selected pins (temporary)`);

        } else {
            // Rename refactoring: if column name changed, update templates in other columns that reference it
            if (oldName.toLowerCase() !== columnName.toLowerCase()) {
                const oldVarName = oldName.toLowerCase().replace(/[^a-z0-9]+/g, '_');
                const newVarName = columnName.toLowerCase().replace(/[^a-z0-9]+/g, '_');
                const oldRegex = new RegExp(`\\(${oldVarName}\\)`, 'gi');

                this.customColumns.forEach(col => {
                    if (col.id !== this.editingColumnId && col.defaultValue) {
                        const updatedDefault = col.defaultValue.replace(oldRegex, `(${newVarName})`);
                        if (updatedDefault !== col.defaultValue) {
                            col.defaultValue = updatedDefault;
                            console.log(`Refactored template in column "${col.name}": "${col.defaultValue}"`);
                        }
                    }
                });
            }

            // No selection - update column permanently for all pins
            this.customColumns[columnIndex] = {
                ...oldColumn,
                name: columnName,
                defaultValue: defaultValue
            };

            this.saveCustomColumns();

            // Update all existing pins with new default value (if changed)
            // BUT skip if this is an auto-generated dif column
            const isDifColumn = oldColumn.isDifColumn;

            if (oldColumn.defaultValue !== defaultValue && !isDifColumn) {
                this.houseData.forEach(pin => {
                    // Skip imported pins - they must never receive default values/templates
                    if (pin.importedFromFile === true) return;
                    if (!pin.customData) pin.customData = {};
                    pin.customData[this.editingColumnId] = this.processCustomColumnVariables(defaultValue, pin, this.editingColumnId);
                });
                this.savePins();
            } else if (isDifColumn) {
                console.log('Preserving dif column values - not overwriting pin data');
            }

            this.updateStatus(`Updated column: ${oldName} → ${columnName}`);
        }

        // Update the UI
        if (this.selectedPinsForExport && this.selectedPinsForExport.length > 0) {
            this.updateDataTableWithSelectedPins(this.selectedPinsForExport);
        } else {
            this.updateDataTable();
        }
        this.hideEditColumnModal();
    }

    removeCustomColumn(columnId) {
        console.log('removeCustomColumn called with columnId:', columnId);
        console.log('Current custom columns:', this.customColumns);

        if (!confirm('Are you sure you want to remove this column? This action cannot be undone.')) {
            return;
        }

        // Get column name before removing it
        const columnToRemove = this.customColumns.find(col => col.id === columnId);
        const columnName = columnToRemove?.name || 'Column';
        console.log('Removing column:', columnName);

        // Remove from custom columns
        this.customColumns = this.customColumns.filter(col => col.id !== columnId);
        this.saveCustomColumns();

        // Remove data from all pins
        this.houseData.forEach(pin => {
            if (pin.customData) {
                delete pin.customData[columnId];
            }
        });

        // Update the table
        this.updateDataTable();
        this.savePins();

        this.updateStatus(`Removed custom column: ${columnName}`);
    }

    updateCustomColumnValue(pinId, columnId, newValue) {
        const pin = this.houseData.find(p => String(p.id) === String(pinId) || p.id == pinId);
        if (pin) {
            if (!pin.customData) pin.customData = {};
            pin.customData[columnId] = newValue;
            this.savePins();
        }
    }

    updateHouseName(pinId, newName) {
        const pin = this.houseData.find(p => String(p.id) === String(pinId) || p.id == pinId);
        if (pin) {
            pin.name = newName;
            if (pin.marker) {
                try {
                    if (pin.marker.getTooltip()) {
                        pin.marker.setTooltipContent(newName);
                    }
                } catch (_) {}
            }
            this.savePins();
        }
    }

    updateStreetName(pinId, newStreetName) {
        const pin = this.houseData.find(p => String(p.id) === String(pinId) || p.id == pinId);
        if (pin) {
            pin.streetName = newStreetName;
            this.savePins();
        }
    }

    refreshDynamicPinVariables() {
        if (!this.customColumns || this.customColumns.length === 0 || !this.houseData || this.houseData.length === 0) return;
        
        const dynamicCols = this.customColumns.filter(col => {
            const tmpl = col.defaultValue || col.template || '';
            return tmpl && (tmpl.includes('(') || tmpl.includes('//') || tmpl.includes('place:') || tmpl.includes('admin_level:') || tmpl.includes('boundary'));
        });

        if (dynamicCols.length === 0) return;

        let changed = false;
        this.houseData.forEach(pin => {
            // Never auto-apply default values to imported pins — their data must stay as-is
            if (pin.importedFromFile === true) return;
            if (!pin.customData) pin.customData = {};
            dynamicCols.forEach(col => {
                const tmpl = col.defaultValue || col.template || '';
                const newVal = this.processCustomColumnVariables(tmpl, pin, col.id);
                if (newVal !== undefined && newVal !== null && String(newVal).trim() !== '') {
                    if (!pin.customData[col.id] || pin.customData[col.id] === '') {
                        pin.customData[col.id] = String(newVal);
                        changed = true;
                    }
                }
            });
        });

        if (changed) {
            if (typeof this.renderVisibleRows === 'function') {
                this.renderVisibleRows();
            }
            this.savePins();
        }
    }

    saveCustomColumns() {
        try {
            localStorage.setItem('cadastral_custom_columns', JSON.stringify(this.customColumns));
        } catch (error) {
            console.error('Error saving custom columns:', error);
        }
    }

    loadCustomColumns() {
        // Clear custom columns and pins on page load - start fresh and clean each session
        // Custom columns, default values and pins are only created during explicit import or manually
        try {
            localStorage.removeItem('cadastral_custom_columns');
            localStorage.removeItem('cadastral_pins');
            this.customColumns = [];
            this.houseData = [];
            this.filteredHouseData = [];
            console.log('🧹 Session cleared - custom columns, default values and pins removed. Starting fresh and clean.');
        } catch (error) {
            console.error('Error clearing session data:', error);
            this.customColumns = [];
            this.houseData = [];
            this.filteredHouseData = [];
        }
    }

    // ULTRA-FAST French Voice Recognition - ZERO delays!
    startUltraFastVoiceRecognition() {
        // Check browser support
        if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
            this.showVoiceStatus('Tapez le nom de la maison', 'info');
            return;
        }

        // Initialize pre-compiled French patterns for INSTANT processing
        if (!this.ultraFastPatterns) {
            this.ultraFastPatterns = {
                // Pre-compiled regex for maximum speed
                dots: /\.\s*$/g,
                spaces: /\s+/g,
                // Most common French numbers (optimized order)
                numbers: new Map([
                    [/\bun\b/gi, '1'], [/\bdeux\b/gi, '2'], [/\btrois\b/gi, '3'],
                    [/\bquatre\b/gi, '4'], [/\bcinq\b/gi, '5'], [/\bsix\b/gi, '6'],
                    [/\bsept\b/gi, '7'], [/\bhuit\b/gi, '8'], [/\bneuf\b/gi, '9'],
                    [/\bdix\b/gi, '10'], [/\bvingt\b/gi, '20'], [/\btrente\b/gi, '30'],
                    [/\bquarante\b/gi, '40'], [/\bcinquante\b/gi, '50'], [/\bcent\b/gi, '100']
                ]),
                // Building types (most common first)
                buildings: new Map([
                    [/\bmaison\b/gi, 'Maison'], [/\bbâtiment\b/gi, 'Bâtiment'],
                    [/\bbatiment\b/gi, 'Bâtiment'], [/\bappartement\b/gi, 'Appartement'],
                    [/\bvilla\b/gi, 'Villa'], [/\bstudio\b/gi, 'Studio']
                ]),
                // Common compound numbers
                compounds: new Map([
                    [/vingt[- ]et[- ]un/gi, '21'], [/trente[- ]deux/gi, '32'],
                    [/quarante[- ]cinq/gi, '45'], [/cinquante[- ]six/gi, '56']
                ])
            };
        }

        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        this.autoRecognition = new SpeechRecognition();

        // LIGHTNING-FAST configuration
        this.autoRecognition.continuous = true; // Continuous for instant restart
        this.autoRecognition.interimResults = true; // Process while speaking
        this.autoRecognition.lang = 'fr-FR';
        this.autoRecognition.maxAlternatives = 1;

        const houseNameInput = document.getElementById('houseName');
        const voiceBtn = document.getElementById('voiceInputBtn');

        // INSTANT UI update
        voiceBtn.classList.add('listening');
        voiceBtn.innerHTML = '🔴';
        this.showVoiceStatus('🎤 Parlez maintenant', 'listening');

        // STREAMING processing - update while speaking!
        this.autoRecognition.onresult = (event) => {
            for (let i = event.resultIndex; i < event.results.length; i++) {
                const result = event.results[i];
                const transcript = result[0].transcript;

                // Process ANY speech immediately (even partial)
                if (transcript.trim().length > 1) {
                    const cleaned = this.ultraFastClean(transcript);

                    // INSTANT input update
                    houseNameInput.value = cleaned;

                    // If final result or looks complete, finish immediately
                    if (result.isFinal || this.looksComplete(transcript)) {
                        this.showVoiceStatus(`⚡ ${cleaned}`, 'success');
                        this.stopUltraFastVoice();
                        return;
                    }

                    // Show preview for interim results
                    houseNameInput.placeholder = `En cours: ${cleaned}`;
                }
            }
        };

        // INSTANT error handling
        this.autoRecognition.onerror = (event) => {
            if (event.error === 'no-speech') return; // Continue listening
            this.showVoiceStatus('Tapez directement', 'error');
            this.stopUltraFastVoice();
        };

        // ZERO-delay restart
        this.autoRecognition.onend = () => {
            const modal = document.getElementById('nameModal');
            if (modal.style.display === 'block' && !houseNameInput.value.trim()) {
                try {
                    this.autoRecognition.start(); // INSTANT restart
                } catch (e) {
                    this.resetVoiceButton();
                }
            }
        };

        // START IMMEDIATELY
        try {
            this.autoRecognition.start();
        } catch (error) {
            this.showVoiceStatus('Tapez directement', 'error');
        }
    }

    // ULTRA-FAST text cleaning - single pass, pre-compiled patterns
    ultraFastClean(text) {
        if (!text) return '';

        // Single-pass cleaning with pre-compiled patterns
        let result = text.trim().replace(this.ultraFastPatterns.dots, '');

        // Apply most common replacements first (performance optimization)
        this.ultraFastPatterns.compounds.forEach((replacement, pattern) => {
            result = result.replace(pattern, replacement);
        });

        this.ultraFastPatterns.numbers.forEach((replacement, pattern) => {
            result = result.replace(pattern, replacement);
        });

        this.ultraFastPatterns.buildings.forEach((replacement, pattern) => {
            result = result.replace(pattern, replacement);
        });

        // Final cleanup
        result = result.replace(this.ultraFastPatterns.spaces, ' ').trim();

        // Quick capitalization
        return result.replace(/\b\w/g, l => l.toUpperCase());
    }

    // Detect if speech looks complete
    looksComplete(text) {
        // Common complete patterns: "Maison 101", "Bâtiment A5"
        return /\b(maison|bâtiment|villa|appartement)\s+\w*\d+\w*\b/i.test(text) ||
            /\b\w*\d+\w*\s+(maison|bâtiment|villa|appartement)\b/i.test(text);
    }

    stopUltraFastVoice() {
        if (this.autoRecognition) {
            try {
                this.autoRecognition.stop();
            } catch (e) { }
            this.autoRecognition = null;
        }
        this.resetVoiceButton();
        setTimeout(() => this.hideVoiceStatus(), 300); // Quick hide
    }

    stopAutoVoiceRecognition() {
        this.stopUltraFastVoice();
    }

    sophisticatedFrenchCleaning(transcript) {
        if (!transcript) return '';

        // ULTRA-FAST cleaning with minimal regex operations
        let cleaned = transcript.trim()
            .replace(/\.\s*$/g, '') // Remove trailing dots with spaces
            .replace(/\s*\.\s*/g, ' '); // Replace middle dots with spaces

        // Convert to lowercase for processing (single operation)
        let lowerCleaned = cleaned.toLowerCase();

        // ULTRA-FAST French number processing with pre-compiled patterns
        // Most common numbers first for speed
        const fastNumberReplacements = [
            [/\bun\b/gi, '1'], [/\bdeux\b/gi, '2'], [/\btrois\b/gi, '3'], [/\bquatre\b/gi, '4'], [/\bcinq\b/gi, '5'],
            [/\bsix\b/gi, '6'], [/\bsept\b/gi, '7'], [/\bhuit\b/gi, '8'], [/\bneuf\b/gi, '9'], [/\bdix\b/gi, '10'],
            [/\bvingt\b/gi, '20'], [/\btrente\b/gi, '30'], [/\bquarante\b/gi, '40'], [/\bcinquante\b/gi, '50'],
            [/\bcent\b/gi, '100'], [/\bvingt[- ]et[- ]un\b/gi, '21'], [/\btrente[- ]deux\b/gi, '32'],
            [/\bquarante[- ]cinq\b/gi, '45'], [/\bcinquante[- ]six\b/gi, '56']
        ];

        // Apply fast replacements (most efficient)
        fastNumberReplacements.forEach(([pattern, replacement]) => {
            lowerCleaned = lowerCleaned.replace(pattern, replacement);
        });

        // Handle complex compound numbers
        const compoundPatterns = [
            // Twenty series
            { pattern: /vingt[- ]et[- ]un/gi, replacement: '21' },
            { pattern: /vingt[- ]deux/gi, replacement: '22' },
            { pattern: /vingt[- ]trois/gi, replacement: '23' },
            { pattern: /vingt[- ]quatre/gi, replacement: '24' },
            { pattern: /vingt[- ]cinq/gi, replacement: '25' },
            { pattern: /vingt[- ]six/gi, replacement: '26' },
            { pattern: /vingt[- ]sept/gi, replacement: '27' },
            { pattern: /vingt[- ]huit/gi, replacement: '28' },
            { pattern: /vingt[- ]neuf/gi, replacement: '29' },

            // Thirty series
            { pattern: /trente[- ]et[- ]un/gi, replacement: '31' },
            { pattern: /trente[- ]deux/gi, replacement: '32' },
            { pattern: /trente[- ]trois/gi, replacement: '33' },
            { pattern: /trente[- ]quatre/gi, replacement: '34' },
            { pattern: /trente[- ]cinq/gi, replacement: '35' },
            { pattern: /trente[- ]six/gi, replacement: '36' },
            { pattern: /trente[- ]sept/gi, replacement: '37' },
            { pattern: /trente[- ]huit/gi, replacement: '38' },
            { pattern: /trente[- ]neuf/gi, replacement: '39' },

            // Forty series
            { pattern: /quarante[- ]et[- ]un/gi, replacement: '41' },
            { pattern: /quarante[- ]deux/gi, replacement: '42' },
            { pattern: /quarante[- ]trois/gi, replacement: '43' },
            { pattern: /quarante[- ]quatre/gi, replacement: '44' },
            { pattern: /quarante[- ]cinq/gi, replacement: '45' },
            { pattern: /quarante[- ]six/gi, replacement: '46' },
            { pattern: /quarante[- ]sept/gi, replacement: '47' },
            { pattern: /quarante[- ]huit/gi, replacement: '48' },
            { pattern: /quarante[- ]neuf/gi, replacement: '49' },

            // Fifty series
            { pattern: /cinquante[- ]et[- ]un/gi, replacement: '51' },
            { pattern: /cinquante[- ]deux/gi, replacement: '52' },
            { pattern: /cinquante[- ]trois/gi, replacement: '53' },
            { pattern: /cinquante[- ]quatre/gi, replacement: '54' },
            { pattern: /cinquante[- ]cinq/gi, replacement: '55' },
            { pattern: /cinquante[- ]six/gi, replacement: '56' },
            { pattern: /cinquante[- ]sept/gi, replacement: '57' },
            { pattern: /cinquante[- ]huit/gi, replacement: '58' },
            { pattern: /cinquante[- ]neuf/gi, replacement: '59' },

            // Hundreds with numbers
            { pattern: /cent[- ]un/gi, replacement: '101' },
            { pattern: /cent[- ]deux/gi, replacement: '102' },
            { pattern: /cent[- ]trois/gi, replacement: '103' },
            { pattern: /cent[- ]quatre/gi, replacement: '104' },
            { pattern: /cent[- ]cinq/gi, replacement: '105' },
            { pattern: /cent[- ]dix/gi, replacement: '110' },
            { pattern: /cent[- ]vingt/gi, replacement: '120' },
            { pattern: /cent[- ]trente/gi, replacement: '130' },
            { pattern: /cent[- ]quarante/gi, replacement: '140' },
            { pattern: /cent[- ]cinquante/gi, replacement: '150' }
        ];

        // Apply compound number patterns
        compoundPatterns.forEach(({ pattern, replacement }) => {
            lowerCleaned = lowerCleaned.replace(pattern, replacement);
        });

        // Advanced building type recognition with variations
        const buildingTypeReplacements = {
            // House variations
            'maisons': 'Maison', 'maison': 'Maison', 'maisons individuelles': 'Maison',
            'pavillon': 'Pavillon', 'pavillons': 'Pavillon',
            'villa': 'Villa', 'villas': 'Villa',

            // Building variations
            'bâtiment': 'Bâtiment', 'bâtiments': 'Bâtiment', 'batiment': 'Bâtiment', 'batiments': 'Bâtiment',
            'immeuble': 'Immeuble', 'immeubles': 'Immeuble',
            'bloc': 'Bloc', 'blocs': 'Bloc',

            // Apartment variations
            'appartement': 'Appartement', 'appartements': 'Appartement', 'appart': 'Appartement',
            'studio': 'Studio', 'studios': 'Studio',
            'logement': 'Logement', 'logements': 'Logement',

            // Residence variations
            'résidence': 'Résidence', 'residences': 'Résidence', 'residence': 'Résidence',
            'cité': 'Cité', 'cites': 'Cité', 'cite': 'Cité',

            // Commercial variations
            'local': 'Local', 'locaux': 'Local',
            'bureau': 'Bureau', 'bureaux': 'Bureau',
            'commerce': 'Commerce', 'commerces': 'Commerce'
        };

        // ULTRA-FAST building type replacements (pre-compiled patterns)
        const fastBuildingPatterns = [
            [/\bmaison\b/gi, 'Maison'], [/\bbâtiment\b/gi, 'Bâtiment'], [/\bbatiment\b/gi, 'Bâtiment'],
            [/\bappartement\b/gi, 'Appartement'], [/\bstudio\b/gi, 'Studio'], [/\bvilla\b/gi, 'Villa']
        ];

        fastBuildingPatterns.forEach(([pattern, replacement]) => {
            lowerCleaned = lowerCleaned.replace(pattern, replacement);
        });

        // Handle French letter pronunciation
        const letterReplacements = {
            'ah': 'A', 'bay': 'B', 'say': 'C', 'day': 'D', 'euh': 'E', 'eff': 'F',
            'zhay': 'G', 'ash': 'H', 'ee': 'I', 'zhee': 'J', 'kah': 'K', 'ell': 'L',
            'emm': 'M', 'enn': 'N', 'oh': 'O', 'pay': 'P', 'koo': 'Q', 'err': 'R',
            'ess': 'S', 'tay': 'T', 'oo': 'U', 'vay': 'V', 'doo-bluh-vay': 'W',
            'eeks': 'X', 'ee-grek': 'Y', 'zed': 'Z'
        };

        // Apply letter replacements
        for (const [pronunciation, letter] of Object.entries(letterReplacements)) {
            const regex = new RegExp(`\\b${pronunciation}\\b`, 'gi');
            lowerCleaned = lowerCleaned.replace(regex, letter);
        }

        // Handle common French punctuation words
        lowerCleaned = lowerCleaned.replace(/\btiret\b/gi, '-');
        lowerCleaned = lowerCleaned.replace(/\bvirgule\b/gi, ',');
        lowerCleaned = lowerCleaned.replace(/\bespace\b/gi, ' ');
        lowerCleaned = lowerCleaned.replace(/\bbarre\b/gi, '/');

        // Clean up spacing and formatting
        lowerCleaned = lowerCleaned.replace(/\s*-\s*/g, '-'); // Fix spacing around hyphens
        lowerCleaned = lowerCleaned.replace(/\s+/g, ' '); // Remove extra spaces
        lowerCleaned = lowerCleaned.trim();

        // Capitalize properly for French house names
        lowerCleaned = lowerCleaned.replace(/\b\w/g, l => l.toUpperCase());

        // Handle special French characters and accents
        const accentReplacements = {
            'Batiment': 'Bâtiment',
            'Residence': 'Résidence',
            'Cite': 'Cité'
        };

        for (const [without, with_accent] of Object.entries(accentReplacements)) {
            const regex = new RegExp(`\\b${without}\\b`, 'gi');
            lowerCleaned = lowerCleaned.replace(regex, with_accent);
        }

        return lowerCleaned;
    }

    // ULTRA-FAST Manual Voice Input (fallback button)
    startVoiceInput() {
        // Use the same ultra-fast system for manual activation
        this.startUltraFastVoiceRecognition();
    }

    stopVoiceInput() {
        this.stopUltraFastVoice();
    }

    resetVoiceButton() {
        const voiceBtn = document.getElementById('voiceInputBtn');
        voiceBtn.classList.remove('listening', 'processing');
        voiceBtn.disabled = false;
        voiceBtn.innerHTML = '🎤';
    }

    showVoiceStatus(message, type = 'info') {
        const statusDiv = document.getElementById('voiceStatus');
        const statusText = document.getElementById('voiceStatusText');

        statusText.textContent = message;
        statusDiv.className = `voice-status ${type}`;
        statusDiv.style.display = 'block';
    }

    hideVoiceStatus() {
        const statusDiv = document.getElementById('voiceStatus');
        statusDiv.style.display = 'none';
    }

    clearSelection() {
        if (this.selectedHouseId !== null) {
            const prev = this.houseData.find(h => h.id === this.selectedHouseId);
            if (prev && prev.marker) {
                try { 
                    if (prev.marker.setIcon) prev.marker.setIcon(this.pinIcon); 
                    else if (prev.marker.setStyle) prev.marker.setStyle({ color: '#cc0000', fillColor: '#ff0000', radius: 4 });
                } catch (_) { }
                try { prev.marker.getTooltip()?.setContent(this.escapeHtml(prev.name)); } catch (_) { }
            }
        }
        this.selectedHouseId = null;
        const tbody = document.getElementById('dataTableBody');
        if (tbody) tbody.querySelectorAll('tr.selected').forEach(el => el.classList.remove('selected'));
    }

    addHousePin(latlng, name, isFromGeoTiff = this.isGeoTiff, skipSave = false, skipDefaults = false) {
        // Create a small pin using Canvas renderer instead of DOM element
        const marker = L.circleMarker([latlng.lat, latlng.lng], {
            radius: 4,
            color: '#cc0000',
            fillColor: '#ff0000',
            fillOpacity: 1,
            weight: 1
        }).bindTooltip(name, {
            permanent: false,  // Show only on hover for performance with 1000s of pins
            direction: 'top',
            className: 'pin-label',
            offset: [0, -4]
        }).addTo(this.map);

        // Selection on marker click only when no add modes are active
        marker.on('click', () => {
            if (this.editMode || this.quickMode || this.rangeFillMode || this.rangeFill2Mode) return;
            this.selectHouseByMarker(marker);
        });

        // Store house data (add to beginning of array to show newest first)
        // Use monotonic counter to prevent ID collisions during fast imports
        const now = Date.now();
        this._pinIdCounter = (this._pinIdCounter || 0) + 1;
        const uniqueId = now * 1000 + (this._pinIdCounter % 1000);

        const houseData = {
            id: uniqueId,
            name: name,
            lat: latlng.lat,
            lng: latlng.lng,
            marker: marker,
            isFromGeoTiff: isFromGeoTiff,
            createdAt: now
        };

        // Initialize custom column data
        // skipDefaults=true during file import so file data takes priority
        if (this.customColumns.length > 0) {
            houseData.customData = {};
            if (!skipDefaults) {
                // Apply default values only for manual pin creation (not imports)
                this.customColumns.forEach(column => {
                    houseData.customData[column.id] = this.processCustomColumnVariables(column.defaultValue || '', houseData);
                });
            }
            // If skipDefaults=true, customData will be empty and filled by import code
        }

        // Capture street name if street name capture mode is active
        if (this.streetNameCaptureMode) {
            // Capture current counter and key index for status message BEFORE incrementing
            const currentCounter = this.yandexApiRequestCount + 1; // +1 because we're about to increment
            const currentKeyIndex = this.currentYandexApiKeyIndex + 1;

            // Pass the captured values to captureStreetName BEFORE incrementing
            this.captureStreetName(houseData, currentCounter, currentKeyIndex);

            // Increment pin counter and rotate API key if needed AFTER the request
            console.log(`API Key Rotation: Before increment - Counter: ${this.yandexApiRequestCount}, Key Index: ${this.currentYandexApiKeyIndex}`);
            this.yandexApiRequestCount++;
            console.log(`API Key Rotation: After increment - Counter: ${this.yandexApiRequestCount}, Key Index: ${this.currentYandexApiKeyIndex}`);
            if (this.yandexApiRequestCount >= this.yandexApiRequestLimit) {
                console.log(`API Key Rotation: Limit reached (${this.yandexApiRequestCount} >= ${this.yandexApiRequestLimit}), switching keys`);
                this.currentYandexApiKeyIndex = (this.currentYandexApiKeyIndex + 1) % this.yandexApiKeys.length;
                console.log(`API Key Rotation: Switched to API Key #${this.currentYandexApiKeyIndex + 1}`);
                this.yandexApiRequestCount = 0;
                console.log(`API Key Rotation: Counter reset to ${this.yandexApiRequestCount}`);
            }
        }

        // Capture street name from nearest imported road
        if (this.streetCaptureFromRoadMode) {
            const snapResult = this.findClosestRoadPoint(latlng);
            if (snapResult && snapResult.road && snapResult.road.name) {
                const roadName = snapResult.road.name;
                // Skip if 'Unnamed Road' or empty
                if (roadName && roadName.toLowerCase() !== 'unnamed road' && roadName.trim() !== '') {
                    houseData.streetName = roadName;
                    console.log(`[StreetCaptureFromRoad] Captured: ${roadName}`);
                }
            }
        }

        // Add to beginning of array to show newest first
        this.houseData.push(houseData);

        // Update UI via filters (respects current search/filter state)
        // Skip during batch mode to avoid rebuilding table thousands of times
        if (!this.batchMode) {
            this.applyFilters();
        }

        // Save to server (unless we're loading)
        if (!skipSave) {
            this.savePins();
        }

        if (isFromGeoTiff) {
            if (this.streetNameCaptureMode) {
                const yandexApiKey = this.yandexApiKeys[this.currentYandexApiKeyIndex];
                this.updateStatus(`Added house: ${name} at precise GeoTIFF coordinates ${latlng.lat.toFixed(6)}, ${latlng.lng.toFixed(6)} (API Key ${this.currentYandexApiKeyIndex + 1}/${this.yandexApiKeys.length}: ${yandexApiKey.substring(0, 8)}..., Pin #${this.yandexApiRequestCount + 1}/${this.yandexApiRequestLimit})`);
            } else {
                this.updateStatus(`Added house: ${name} at precise GeoTIFF coordinates ${latlng.lat.toFixed(6)}, ${latlng.lng.toFixed(6)}`);
            }
        } else {
            if (this.streetNameCaptureMode) {
                const yandexApiKey = this.yandexApiKeys[this.currentYandexApiKeyIndex];
                this.updateStatus(`Added house: ${name} at ${latlng.lat.toFixed(6)}, ${latlng.lng.toFixed(6)} (API Key ${this.currentYandexApiKeyIndex + 1}/${this.yandexApiKeys.length}: ${yandexApiKey.substring(0, 8)}..., Pin #${this.yandexApiRequestCount + 1}/${this.yandexApiRequestLimit})`);
            } else {
                this.updateStatus(`Added house: ${name} at ${latlng.lat.toFixed(6)}, ${latlng.lng.toFixed(6)}`);
            }
        }

        return houseData;
    }

    // Capture street name using Yandex reverse geocoding
    async captureStreetName(houseData, currentCounter = this.yandexApiRequestCount, currentKeyIndex = this.currentYandexApiKeyIndex + 1) {
        // Get current API key BEFORE making the request
        const yandexApiKey = this.yandexApiKeys[this.currentYandexApiKeyIndex];
        console.log(`Using API Key: ${yandexApiKey} (index: ${this.currentYandexApiKeyIndex}) for pin #${currentCounter}`);

        try {
            // Call server proxy instead of Yandex API directly (fixes CORS issue)
            const url = `/api/geocode?apikey=${yandexApiKey}&lat=${houseData.lat}&lng=${houseData.lng}`;

            // Log the request URL for debugging
            console.log(`Request URL: ${url}`);

            const response = await fetch(url);

            // Log response status
            console.log(`API Response Status: ${response.status} for pin #${currentCounter}`);

            if (!response.ok) {
                console.error(`API Error: ${response.status} ${response.statusText}`);
                houseData.streetName = `API Error ${response.status}`;
                // Store the API key that was used for this request
                houseData.usedApiKey = `${currentKeyIndex}/${this.yandexApiKeys.length}: ${yandexApiKey.substring(0, 8)}...`;
                this.updateStatus(`Added house: ${houseData.name} at ${houseData.lat.toFixed(6)}, ${houseData.lng.toFixed(6)}. API Error: ${response.status}. (API Key ${currentKeyIndex}/${this.yandexApiKeys.length}: ${yandexApiKey.substring(0, 8)}..., Pin #${currentCounter}/${this.yandexApiRequestLimit})`);
                return;
            }

            const data = await response.json();

            // Log the full response for debugging
            console.log(`API Response Data for pin #${currentCounter}:`, JSON.stringify(data, null, 2));

            // Store the API key that was used for this request
            houseData.usedApiKey = `${currentKeyIndex}/${this.yandexApiKeys.length}: ${yandexApiKey.substring(0, 8)}...`;

            // Check if we have a valid response with street data
            if (data.response && data.response.GeoObjectCollection
                && data.response.GeoObjectCollection.featureMember
                && data.response.GeoObjectCollection.featureMember.length > 0) {

                const geoObject = data.response.GeoObjectCollection.featureMember[0].GeoObject;
                const streetName = geoObject.name;

                // Check if street name is actually useful
                if (streetName && streetName.trim() !== '' && streetName.toLowerCase() !== 'unknown') {
                    // Add street name to house data
                    houseData.streetName = streetName;

                    // Update the status to show that street name was captured
                    this.updateStatus(`Added house: ${houseData.name} at ${houseData.lat.toFixed(6)}, ${houseData.lng.toFixed(6)}. Street: ${streetName} (API Key ${currentKeyIndex}/${this.yandexApiKeys.length}: ${yandexApiKey.substring(0, 8)}..., Pin #${currentCounter}/${this.yandexApiRequestLimit})`);
                } else {
                    // Street name is empty or not useful
                    houseData.streetName = 'Unknown';
                    this.updateStatus(`Added house: ${houseData.name} at ${houseData.lat.toFixed(6)}, ${houseData.lng.toFixed(6)}. Street name not found. (API Key ${currentKeyIndex}/${this.yandexApiKeys.length}: ${yandexApiKey.substring(0, 8)}..., Pin #${currentCounter}/${this.yandexApiRequestLimit})`);
                }
            } else {
                // No street data found in response
                houseData.streetName = 'Unknown';
                this.updateStatus(`Added house: ${houseData.name} at ${houseData.lat.toFixed(6)}, ${houseData.lng.toFixed(6)}. Street name not found. (API Key ${currentKeyIndex}/${this.yandexApiKeys.length}: ${yandexApiKey.substring(0, 8)}..., Pin #${currentCounter}/${this.yandexApiRequestLimit})`);
            }
        } catch (error) {
            console.error('Error capturing street name:', error);
            console.error('Error details:', error.message, error.stack);
            houseData.streetName = 'Error';
            // Store the API key that was used for this request
            houseData.usedApiKey = `${currentKeyIndex}/${this.yandexApiKeys.length}: ${yandexApiKey.substring(0, 8)}...`;
            this.updateStatus(`Added house: ${houseData.name} at ${houseData.lat.toFixed(6)}, ${houseData.lng.toFixed(6)}. Error capturing street name. (API Key ${currentKeyIndex}/${this.yandexApiKeys.length}: ${yandexApiKey.substring(0, 8)}..., Pin #${currentCounter}/${this.yandexApiRequestLimit})`);
        }

        // Update UI to reflect the new data
        if (!this.batchMode) {
            this.renderVisibleRows(); // Lightweight virtual re-render
        }
    }

    // Method to add more Yandex API keys
    addYandexApiKey(apiKey) {
        if (apiKey && !this.yandexApiKeys.includes(apiKey)) {
            this.yandexApiKeys.push(apiKey);
        }
    }

    // Method to get current API key information
    getCurrentApiKeyInfo() {
        return {
            currentKey: this.yandexApiKeys[this.currentYandexApiKeyIndex],
            keyIndex: this.currentYandexApiKeyIndex + 1,
            totalKeys: this.yandexApiKeys.length,
            pinCount: this.yandexApiRequestCount,
            pinLimit: this.yandexApiRequestLimit
        };
    }

    // Method to manually rotate to the next API key
    rotateToNextApiKey() {
        console.log(`Manually rotating API key: Before - Index: ${this.currentYandexApiKeyIndex}, Counter: ${this.yandexApiRequestCount}`);
        this.currentYandexApiKeyIndex = (this.currentYandexApiKeyIndex + 1) % this.yandexApiKeys.length;
        this.yandexApiRequestCount = 0;
        console.log(`Manually rotating API key: After - Index: ${this.currentYandexApiKeyIndex}, Counter: ${this.yandexApiRequestCount}`);
        this.updateStatus(`API Key manually rotated to ${this.currentYandexApiKeyIndex + 1}/${this.yandexApiKeys.length}`);
        return this.getCurrentApiKeyInfo();
    }

    // Method to manually test an API key
    async testApiKey(keyIndex = this.currentYandexApiKeyIndex) {
        try {
            const apiKey = this.yandexApiKeys[keyIndex];
            if (!apiKey) {
                console.error(`API Key at index ${keyIndex} not found`);
                return { valid: false, error: 'Key not found' };
            }

            // Test with a known location (Dakar, Senegal based on your coordinates)
            const testUrl = `https://geocode-maps.yandex.ru/1.x/?apikey=${apiKey}&geocode=-17.444722,14.693722&format=json&kind=street&results=1`;
            console.log(`Testing API Key ${keyIndex + 1}/${this.yandexApiKeys.length}: ${apiKey.substring(0, 8)}...`);
            console.log(`Test URL: ${testUrl}`);

            const response = await fetch(testUrl);
            console.log(`API Key test response status: ${response.status} ${response.statusText}`);

            if (!response.ok) {
                console.error(`API Key test failed with status ${response.status}`);
                // Try to read the response body for more details
                try {
                    const errorText = await response.text();
                    console.error(`API Key test error body: ${errorText}`);
                } catch (e) {
                    console.error(`Could not read error body: ${e.message}`);
                }
                return { valid: false, error: `HTTP ${response.status}: ${response.statusText}` };
            }

            const data = await response.json();
            console.log(`API Key test response:`, JSON.stringify(data, null, 2));

            // Check if we got a valid response
            if (data.response && data.response.GeoObjectCollection) {
                console.log(`API Key ${keyIndex + 1} is valid`);
                return { valid: true, data: data };
            } else {
                console.error(`API Key ${keyIndex + 1} returned invalid data structure`);
                return { valid: false, error: 'Invalid response structure' };
            }
        } catch (error) {
            console.error(`API Key ${keyIndex + 1} test failed:`, error);
            return { valid: false, error: error.message };
        }
    }

    // Method to test all API keys
    async testAllApiKeys() {
        console.log('Testing all API keys...');
        const results = [];

        for (let i = 0; i < this.yandexApiKeys.length; i++) {
            console.log(`\n--- Testing API Key ${i + 1}/${this.yandexApiKeys.length} ---`);
            const result = await this.testApiKey(i);
            results.push({
                keyIndex: i + 1,
                valid: result.valid,
                error: result.error,
                data: result.data
            });
        }

        console.log('\n--- API Key Test Results ---');
        results.forEach(result => {
            console.log(`Key ${result.keyIndex}: ${result.valid ? 'VALID' : 'INVALID'} ${result.error ? `- ${result.error}` : ''}`);
        });

        // Also display results in the UI
        const validKeys = results.filter(r => r.valid).length;
        const invalidKeys = results.filter(r => !r.valid).length;
        this.updateStatus(`API Key Test Results: ${validKeys} valid, ${invalidKeys} invalid keys. Check console for details.`);

        return results;
    }


    applyFilters() {
        const term = (this.currentSearchTerm || '').trim();
        const tokens = term ? term.split(/\s+/).map(t => this.normalizeString(t)).filter(Boolean) : [];

        // If polygon selection is active, search ONLY within the selected pins
        const sourceData = (this.selectedPinsForExport && this.selectedPinsForExport.length > 0)
            ? this.selectedPinsForExport
            : this.houseData;

        this.filteredHouseData = sourceData.filter(house => {
            // Apply source filter
            if (this.currentSourceFilter === 'geotiff' && !house.isFromGeoTiff) return false;
            if (this.currentSourceFilter === 'manual' && house.isFromGeoTiff) return false;

            if (tokens.length === 0) return true;

            const nameNorm = this.normalizeString(house.name || '');
            // Require all tokens to be present in NAME only (AND semantics)
            for (const tok of tokens) {
                if (!nameNorm.includes(tok)) return false;
            }
            return true;
        });

        this.updateDataTable();
    }

    highlightText(text, searchTerm) {
        if (!searchTerm) return text;
        // Tokenize and highlight each token safely (name-only highlighting used in table)
        const tokens = searchTerm.split(/\s+/).filter(Boolean);
        if (tokens.length === 0) return text;
        let out = text;
        for (const raw of tokens) {
            const safe = raw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const re = new RegExp(`(${safe})`, 'gi');
            out = out.replace(re, '<span class="highlight">$1</span>');
        }
        return out;
    }

    updateDataTable() {
        // Reset delegates flag so they can be reattached
        this._delegatesAttached = false;

        // Update table header with custom columns
        this.updateTableHeader();

        const isPolygonActive = this.selectedPinsForExport && this.selectedPinsForExport.length > 0;
        const baseData = isPolygonActive ? this.selectedPinsForExport : this.houseData;

        // Use filtered data instead of all house data
        const displayData = this.filteredHouseData.length > 0 || this.currentSearchTerm || this.currentSourceFilter !== 'all' || isPolygonActive
            ? [...this.filteredHouseData]
            : [...baseData];

        // Sort by createdAt descending so newest appear at the top
        displayData.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

        // Stable, relevant sort when searching: numeric-aware on name
        if (this.currentSearchTerm) {
            displayData.sort((a, b) => this.compareNatural(a.name, b.name));
        }

        // Update virtual scroll state
        this.virtualScrollState.displayData = displayData;
        
        // Force re-render of visible rows
        this._lastStart = -1;
        this._lastEnd = -1;
        this.renderVisibleRows();

        // Update pin count
        const totalCount = this.houseData.length;
        const filteredCount = displayData.length;
        
        let countText;
        if (isPolygonActive) {
            countText = this.currentSearchTerm || this.currentSourceFilter !== 'all' 
                ? `${filteredCount} of ${baseData.length} selected`
                : `${baseData.length} selected`;
        } else {
            countText = filteredCount === totalCount
                ? `${totalCount}`
                : `${filteredCount} of ${totalCount}`;
        }

        document.getElementById('pinCount').textContent = countText;
    }

    renderVisibleRows() {
        const container = document.getElementById('virtualScrollContainer');
        const spacer = document.getElementById('virtualScrollSpacer');
        const tbody = document.getElementById('dataTableBody');
        
        if (!container || !spacer || !tbody) return;

        const { rowHeight, bufferRows, displayData } = this.virtualScrollState;
        const totalRows = displayData.length;
        
        // Update spacer height to force scrollbar
        spacer.style.height = `${totalRows * rowHeight}px`;
        
        const scrollTop = container.scrollTop;
        const viewportHeight = container.clientHeight || 500;
        
        const startIndex = Math.max(0, Math.floor(scrollTop / rowHeight) - bufferRows);
        const endIndex = Math.min(
            totalRows,
            Math.ceil((scrollTop + viewportHeight) / rowHeight) + bufferRows
        );
        
        // Only re-render if the visible window actually changed
        if (startIndex === this._lastStart && endIndex === this._lastEnd) return;
        this._lastStart = startIndex;
        this._lastEnd = endIndex;
        
        const frag = document.createDocumentFragment();
        const visibleSlice = displayData.slice(startIndex, endIndex);
        
        visibleSlice.forEach((house) => {
            const row = this.createHouseTableRow(house, this.selectedPinsForExport?.includes(house));
            frag.appendChild(row);
        });
        
        tbody.innerHTML = '';
        tbody.appendChild(frag);
        
        // Reattach delegates if needed
        this._delegatesAttached = false;
        this.attachTableDelegates();
    }

    createHouseTableRow(house, isSelected = false) {
        const row = document.createElement('tr');
        row.dataset.houseId = String(house.id);
        row.tabIndex = 0;
        row.setAttribute('role', 'button');
        if (isSelected) {
            row.style.backgroundColor = '#e3f2fd'; // Highlight selected rows
        }
        if (this.selectedHouseId === house.id) {
            row.classList.add('selected');
        }

        const nameSafe = this.escapeHtml(house.name || '');
        const streetSafe = this.escapeHtml(house.streetName || '');
        const coordsText = `${house.lat.toFixed(6)}, ${house.lng.toFixed(6)}`;

        // Build custom columns HTML using clean resolved values
        let customColumnsHtml = '';
        this.customColumns.forEach(column => {
            const value = this.getCustomColumnValue(house, column);
            customColumnsHtml += `
            <td class="custom-column-cell">
                <input type="text" class="edit-column-value" 
                       value="${this.escapeHtml(value)}" 
                       data-pin-id="${house.id}" 
                       data-column-id="${column.id}"
                       title="Click to edit ${column.name}">
            </td>
        `;
        });

        row.innerHTML = `
        <td class="house-name-cell">
            <input type="text" class="edit-house-name" 
                   value="${nameSafe}" 
                   data-pin-id="${house.id}" 
                   title="Click to edit house name">
            ${house.isFromGeoTiff ? '<br><small class="geotiff-badge">📍 GeoTIFF</small>' : ''}
        </td>
        <td class="coordinates">
            ${coordsText}
            <button class="coords-copy" title="Copy coordinates" data-copy="${coordsText}">Copy</button>
        </td>
        <td class="street-name-cell">
            <input type="text" class="edit-street-name" 
                   value="${streetSafe}" 
                   data-pin-id="${house.id}" 
                   placeholder="Street name"
                   title="Click to edit street name">
        </td>
        ${customColumnsHtml}
        <td>
            <button class="delete-btn" data-delete="${house.id}">🗑️</button>
        </td>
    `;
        return row;
    }
    updateTableHeader() {
        const thead = document.getElementById('tableHeader');

        // Build custom column headers
        let customHeadersHtml = '';
        this.customColumns.forEach(column => {
            customHeadersHtml += `
            <th class="custom-column-header clickable-header" data-column-id="${column.id}">
                <span class="column-name">${this.escapeHtml(column.name)}</span>
                <button class="remove-column-btn" 
                        data-column-id="${column.id}" 
                        title="Remove column">×</button>
            </th>
        `;
        });

        thead.innerHTML = `
        <th>House Name</th>
        <th>Coordinates</th>
        <th>Street Name</th>
        ${customHeadersHtml}
        <th>Actions <button id="addCustomColumnBtn" class="add-column-btn" title="Add Custom Column">+</button></th>
    `;

        // Re-attach the add column button event
        document.getElementById('addCustomColumnBtn').addEventListener('click', () => {
            this.showCustomColumnModal();
        });

        // Attach event handlers for remove column buttons
        const removeButtons = thead.querySelectorAll('.remove-column-btn');
        removeButtons.forEach(button => {
            button.addEventListener('click', (e) => {
                e.stopPropagation();
                e.preventDefault();
                const columnId = Number(button.getAttribute('data-column-id'));
                console.log('Remove column button clicked, columnId:', columnId);
                this.removeCustomColumn(columnId);
            });
        });

        // Attach event handlers for column header clicks (edit column)
        const columnHeaders = thead.querySelectorAll('.clickable-header');
        columnHeaders.forEach(header => {
            header.addEventListener('click', (e) => {
                // Don't trigger if clicking the remove button
                if (e.target.classList.contains('remove-column-btn')) {
                    return;
                }
                const columnId = Number(header.getAttribute('data-column-id'));
                this.showEditColumnModal(columnId);
            });
        });
    }

    // Helper function to get rotated overlay corners as LatLngs
    getOverlayCornersLatLng() {
        if (!this.overlayBounds) return null;

        const b = this.overlayBounds;
        const corners = [
            L.latLng(b.getNorth(), b.getWest()), // Top-left
            L.latLng(b.getNorth(), b.getEast()),  // Top-right
            L.latLng(b.getSouth(), b.getEast()),  // Bottom-right
            L.latLng(b.getSouth(), b.getWest())   // Bottom-left
        ];

        // Apply rotation if any
        if (this.overlayRotationDeg !== 0) {
            const center = this.map.latLngToLayerPoint(b.getCenter());
            const theta = this.overlayRotationDeg * Math.PI / 180;

            const rotatePoint = (latLng) => {
                const pt = this.map.latLngToLayerPoint(latLng);
                const dx = pt.x - center.x;
                const dy = pt.y - center.y;
                const rx = dx * Math.cos(theta) - dy * Math.sin(theta) + center.x;
                const ry = dx * Math.sin(theta) + dy * Math.cos(theta) + center.y;
                return this.map.layerPointToLatLng(L.point(rx, ry));
            };

            return corners.map(rotatePoint);
        }

        return corners;
    }

    // Overlay highlighting disabled per request — ensure any existing shapes are removed
    highlightOverlayArea() {
        // Clear existing highlight and mask if present
        if (this.highlightPoly) {
            this.map.removeLayer(this.highlightPoly);
            this.highlightPoly = null;
        }
        if (this.maskPoly) {
            this.map.removeLayer(this.maskPoly);
            this.maskPoly = null;
        }
        // Do not draw any new polygon or mask
        return;
    }

    // Remove overlay highlighting
    clearOverlayHighlight() {
        if (this.highlightPoly) {
            this.map.removeLayer(this.highlightPoly);
            this.highlightPoly = null;
        }
        if (this.maskPoly) {
            this.map.removeLayer(this.maskPoly);
            this.maskPoly = null;
        }
    }

    // Convert pixel coordinates to lat/lng for GeoTIFF images
    pixelToLatLngFromGeoTiff(px, py) {
        const gt = this.geoTiffData?.geoTransform;
        if (!gt) {
            console.error('No geoTransform data available for pixel conversion');
            return null;
        }

        // Apply affine transformation: [x0, xRes, xRot, y0, yRot, yRes]
        let X = gt[0] + px * gt[1] + py * gt[2];
        let Y = gt[3] + px * gt[4] + py * gt[5];

        // Convert from projected coordinates to WGS84 if needed
        if (this.geoTiffData.projection === 'EPSG:3857') {
            // Convert from Web Mercator to WGS84
            const lng = (X / 20037508.34) * 180;
            let lat = (Y / 20037508.34) * 180;
            lat = 180 / Math.PI * (2 * Math.atan(Math.exp(lat * Math.PI / 180)) - Math.PI / 2);
            return L.latLng(lat, lng);
        }

        // Assume EPSG:4326 (WGS84) - coordinates are already in lat/lng
        return L.latLng(Y, X);
    }

    // Convert pixel coordinates to lat/lng for regular overlay images
    pixelToLatLngFromOverlay(px, py, imgSize) {
        if (!this.overlayBounds || !imgSize) {
            console.error('Missing overlay bounds or image size for pixel conversion');
            return null;
        }

        // Normalize pixel coordinates to [0..1]
        const fx = px / imgSize.width;
        const fy = py / imgSize.height;

        // Apply rotation around center if any
        let nx = fx, ny = fy;
        if (this.overlayRotationDeg !== 0) {
            let dx = fx - 0.5, dy = fy - 0.5;
            // FIX: CSS rotation direction (negate angle to match CSS behavior)
            const theta = -this.overlayRotationDeg * Math.PI / 180;
            const rx = dx * Math.cos(theta) - dy * Math.sin(theta);
            const ry = dx * Math.sin(theta) + dy * Math.cos(theta);
            nx = rx + 0.5;
            ny = ry + 0.5;
        }

        // Map to geographic bounds
        const b = this.overlayBounds;
        const west = b.getWest(), east = b.getEast();
        const north = b.getNorth(), south = b.getSouth();

        const lng = west + nx * (east - west);
        const lat = north - ny * (north - south);

        return L.latLng(lat, lng);
    }

    // Main OCR execution function
    async runOCRAndPlacePins() {
        if (!this.lastUpload) {
            this.updateStatus('No uploaded image found for OCR processing', 'error');
            return;
        }

        // Auto-lock overlay for OCR processing if not already locked
        if (!this.isGeoTiff && !this.overlayLocked) {
            console.log('Auto-locking overlay for OCR processing');
            this.overlayLocked = true;
            this.updateOverlayControls();
            this.updateStatus('Auto-locked overlay for OCR processing...');

            // Small delay to let UI update
            await new Promise(resolve => setTimeout(resolve, 100));
        }

        // Clear previous highlighting
        this.clearOverlayHighlight();

        // Get button reference and store original text
        const ocrBtn = document.getElementById('runOcr');
        const originalText = ocrBtn.textContent;

        try {
            this.updateStatus('Running OCR analysis on the image...');

            // Show progress
            ocrBtn.textContent = '⏳ Processing...';
            ocrBtn.disabled = true;

            // Call OCR endpoint
            const response = await fetch('/ocr', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ filename: this.lastUpload.ocrFilename })
            });

            const data = await response.json();

            if (!data.success) {
                throw new Error(data.error || 'OCR processing failed');
            }

            const { houseNumbers, imageSize, stats } = data;

            console.log('OCR Results:', {
                totalWords: stats.totalWords,
                houseNumbers: stats.houseNumbers,
                avgConfidence: stats.avgConfidence
            });

            if (houseNumbers.length === 0) {
                this.updateStatus(`No house numbers detected from ${stats.totalWords} words found. Try adjusting the image or manually add pins.`, 'warning');
                return;
            }

            // Show scale of mass processing
            if (houseNumbers.length >= 100) {
                console.log(`🏗️ LARGE SCALE PROCESSING: ${houseNumbers.length} buildings detected - this is a mass operation!`);
            } else if (houseNumbers.length >= 50) {
                console.log(`🏘️ MEDIUM SCALE PROCESSING: ${houseNumbers.length} buildings detected`);
            } else if (houseNumbers.length >= 10) {
                console.log(`🏠 SMALL SCALE PROCESSING: ${houseNumbers.length} buildings detected`);
            }

            console.log('OCR detected house numbers:', houseNumbers.map(h => `${h.text} (${h.confidence}%)`));

            // Place pins for detected house numbers (mass processing)
            let addedCount = 0;
            let skippedCount = 0;
            const totalHouses = houseNumbers.length;

            console.log(`Starting mass pin placement for ${totalHouses} detected house numbers...`);

            // Update status with progress for large batches
            if (totalHouses > 20) {
                this.updateStatus(`Processing ${totalHouses} detected house numbers...`);
            }

            for (const house of houseNumbers) {
                const cx = house.center.x;
                const cy = house.center.y;

                // Convert pixel coordinates to map coordinates
                const latLng = this.isGeoTiff
                    ? this.pixelToLatLngFromGeoTiff(cx, cy)
                    : this.pixelToLatLngFromOverlay(cx, cy, imageSize);

                if (!latLng) {
                    console.warn('Failed to convert coordinates for house:', house.text);
                    skippedCount++;
                    continue;
                }

                // Optimized duplicate check for mass processing (within 10 meters)
                const exists = this.houseData.some(existing => {
                    // Quick coordinate-based check before expensive distance calculation
                    const latDiff = Math.abs(existing.lat - latLng.lat);
                    const lngDiff = Math.abs(existing.lng - latLng.lng);

                    // Skip expensive distance calc if coordinates are obviously far apart
                    if (latDiff > 0.0001 || lngDiff > 0.0001) return false;

                    const distance = latLng.distanceTo(L.latLng(existing.lat, existing.lng));
                    return existing.name === house.text && distance < 10;
                });

                if (exists) {
                    console.log('Skipping duplicate house:', house.text);
                    skippedCount++;
                    continue;
                }

                // Add the house pin
                this.addHousePin(
                    { lat: latLng.lat, lng: latLng.lng },
                    house.text,
                    this.isGeoTiff,
                    true // Skip individual saves, we'll save at the end
                );
                addedCount++;
            }

            // Save all changes at once
            if (addedCount > 0) {
                this.updateDataTable();
                await this.savePins();
            }

            // Show comprehensive results for mass processing
            const resultMsg = `🎉 Mass OCR Complete: ${addedCount} house numbers added` +
                (skippedCount > 0 ? `, ${skippedCount} skipped (duplicates)` : '');

            let statusMsg = resultMsg + ` (${stats.avgConfidence}% avg confidence)`;

            // Add processing efficiency info for large batches
            if (totalHouses > 10) {
                const efficiency = ((addedCount / totalHouses) * 100).toFixed(1);
                statusMsg += ` • ${efficiency}% placement rate`;
            }

            this.updateStatus(statusMsg);

            console.log('OCR processing completed:', {
                added: addedCount,
                skipped: skippedCount,
                processingTime: data.processingTime
            });

        } catch (error) {
            console.error('OCR processing error:', error);
            this.updateStatus(`OCR failed: ${error.message}`, 'error');
        } finally {
            // Restore button
            ocrBtn.textContent = originalText;
            ocrBtn.disabled = false;

            // Re-highlight the overlay area
            setTimeout(() => this.highlightOverlayArea(), 1000);
        }
    }

    // Clear only OCR-generated pins
    clearOCRPins() {
        const ocrPins = this.houseData.filter(house => house.isFromGeoTiff);
        const manualPins = this.houseData.filter(house => !house.isFromGeoTiff);

        // Remove OCR markers from map
        ocrPins.forEach(house => {
            if (house.marker) {
                this.map.removeLayer(house.marker);
            }
        });

        // Keep only manual pins
        this.houseData = manualPins;

        this.updateDataTable();
        this.updateStatus(`Cleared ${ocrPins.length} OCR pins, kept ${manualPins.length} manual pins`);

        // Save the updated data
        this.savePins();
    }

    async deleteHouse(houseId) {
        const houseIndex = this.houseData.findIndex(house => String(house.id) === String(houseId) || house.id == houseId);
        if (houseIndex === -1) return;

        const house = this.houseData[houseIndex];

        // Remove marker from map
        this.map.removeLayer(house.marker);

        // Remove from data array
        this.houseData.splice(houseIndex, 1);

        // Update UI
        this.updateDataTable();
        this.updateStatus(`Deleted house: ${house.name}`);
        // Safety: if deleted name was the current quick carry or range carry, clear carries to avoid stale seeding
        if (this.quickCarry && this.quickCarry.name === house.name) {
            this.quickCarry = null;
        }
        if (this.rangeCarry && this.rangeCarry.name === house.name) {
            // Keep anchor if still valid; otherwise reset
            this.rangeCarry = null;
            this.rangeHasSecond = false;
            if (this.rangeFillMode) {
                this.rangeStart = null;
                this.clearRangeGuide();
            }
        }

        // Save changes
        await this.savePins();
    }

    async clearAllPins() {
        if (this.houseData.length === 0) {
            alert('No pins to clear');
            return;
        }

        if (!confirm(`Are you sure you want to delete all ${this.houseData.length} house pins?`)) {
            return;
        }

        // Remove all markers from map
        this.houseData.forEach(house => {
            this.map.removeLayer(house.marker);
        });

        // Clear data array
        this.houseData = [];
        this.filteredHouseData = [];

        // Update UI
        this.updateDataTable();
        this.updateStatus('All house pins cleared');
        // Reset continuous editing state completely
        this.lastPinName = null;
        this.quickCarry = null;
        this.rangeCarry = null;
        this.rangeHasSecond = false;
        this.rangeStart = null;
        this.clearRangeGuide();

        // Save empty array to server
        await this.savePins();
    }

    async autoDetectCustomColumns(data) {
        if (!data || !data.length) return;

        // Gather all unique keys across all rows in the imported dataset
        const uniqueKeys = new Set();
        data.forEach(row => {
            Object.keys(row).forEach(key => {
                uniqueKeys.add(key);
            });
        });

        const existingHeaders = ['House Name', 'Coordinates', 'Street Name', '_osmNodeId'];

        // Find all headers that are not standard columns
        const customHeaders = Array.from(uniqueKeys).filter(header =>
            !existingHeaders.includes(header) &&
            header.trim() !== '' &&
            !this.customColumns.some(col => col.name.toLowerCase() === header.toLowerCase())
        );

        if (customHeaders.length === 0) {
            console.log('No new custom columns detected in import file');
            return;
        }

        console.log('Auto-detected custom columns:', customHeaders);
        this.updateStatus(`Auto-detecting ${customHeaders.length} custom columns: ${customHeaders.join(', ')}`);

        // Create custom columns for each detected header
        for (const header of customHeaders) {
            // Generate unique ID for the column
            const columnId = Date.now() + Math.random();

            // Analyze the data to determine a good default value
            const values = data.map(row => row[header]).filter(val => val && val.trim() !== '');
            
            let defaultValue;
            if (this.difModeEnabled) {
                // Dif mode ON: full smart variable/dif detection
                defaultValue = this.detectSmartDefaultValue(values, data, header, customHeaders);
            } else {
                // Dif mode OFF: just use most common value or empty (no dif columns created)
                const uniqueValues = new Set(values);
                if (uniqueValues.size === 1) {
                    defaultValue = values[0]; // All the same → use that value
                } else {
                    defaultValue = this.getMostCommonValue(values) || '';
                }
            }

            // Create the custom column
            const newColumn = {
                id: columnId,
                name: header.trim(),
                defaultValue: defaultValue
            };

            this.customColumns.push(newColumn);
            console.log(`Created custom column: ${header} (default: "${defaultValue}")`);
        }

        // Save the new custom columns
        this.saveCustomColumns();

        // Apply default values to existing pins
        if (customHeaders.length > 0) {
            this.houseData.forEach(house => {
                if (!house.customData) house.customData = {};

                customHeaders.forEach(header => {
                    const column = this.customColumns.find(col => col.name === header);
                    if (column && !house.customData[column.id]) {
                        house.customData[column.id] = column.defaultValue;
                    }
                });
            });
        }

        // Update the UI to show new columns
        this.updateDataTable();

        this.updateStatus(`Created ${customHeaders.length} new custom columns from import file`);
    }

    /**
     * Smart default value detection for imported columns
     * Analyzes comma-separated parts to detect variables and (dif) patterns
     * Example: "Unite 21, Rue PA21-23, villa 519" → "(addr_suburb), (dif), villa (house_name)"
     */
    detectSmartDefaultValue(values, data, currentHeader, allHeaders) {
        if (!values || values.length === 0) return '';

        // Check if all values are the same (constant)
        const uniqueValues = new Set(values);
        if (uniqueValues.size === 1) {
            return values[0]; // Constant value
        }

        // Build column value maps for comparison
        const standardColumns = ['House Name', 'Coordinates', 'Street Name'];
        const otherColumns = [...standardColumns, ...allHeaders.filter(h => h !== currentHeader)];

        const columnValueMaps = {};
        for (const colName of otherColumns) {
            const colValues = data.map(row => {
                if (colName === 'House Name') return row['House Name'];
                if (colName === 'Coordinates') return row['Coordinates'];
                if (colName === 'Street Name') return row['Street Name'];
                return row[colName];
            });
            columnValueMaps[colName] = colValues;
        }

        // NEW: Analyze by comma-separated parts
        return this.analyzeImportedCommaSeparatedValues(values, data, columnValueMaps);
    }

    /**
     * Analyze comma-separated values during import
     * Creates dif columns for parts that are unique per pin
     */
    analyzeImportedCommaSeparatedValues(values, data, columnValueMaps) {
        // Split all values by comma
        const splitValues = values.map(v => v.split(',').map(p => p.trim()));

        // Check if all values have similar number of parts
        const partCounts = splitValues.map(sv => sv.length);
        const maxParts = Math.max(...partCounts);
        const minParts = Math.min(...partCounts);

        // If part counts vary too much, use simple detection
        if (maxParts !== minParts && (maxParts - minParts) > 1) {
            return this.detectSimpleImportPattern(values, columnValueMaps);
        }

        // Analyze each part position
        const templateParts = [];

        for (let partIndex = 0; partIndex < maxParts; partIndex++) {
            // Get all values for this part position
            const partValues = splitValues.map(sv => sv[partIndex] || '');

            // Analyze this part - returns either a template string or info about needing a dif column
            const partResult = this.analyzeImportedPartWithDif(partValues, columnValueMaps, data);

            if (partResult.needsDifColumn) {
                // Create a new dif column for these unique values
                const difColumnName = `dif${this.nextDifColumnIndex}`;
                const difColumnId = Date.now() + this.nextDifColumnIndex + Math.random();

                // Create the dif column
                const difColumn = {
                    id: difColumnId,
                    name: difColumnName,
                    defaultValue: '', // Each value is different, no default
                    isDifColumn: true // Mark as auto-generated dif column
                };
                this.customColumns.push(difColumn);

                // Store the values for each row in pendingDifData
                // Key format: difColumnId -> { rowIndex: value }
                this.pendingDifData[difColumnId] = {};
                partValues.forEach((value, rowIndex) => {
                    this.pendingDifData[difColumnId][rowIndex] = value;
                });

                console.log(`Created dif column: ${difColumnName} with ${partValues.length} unique values`);
                this.nextDifColumnIndex++;

                templateParts.push(`(${difColumnName})`);
            } else {
                templateParts.push(partResult.template);
            }
        }

        return templateParts.join(', ');
    }

    /**
     * Analyze a single part during import - returns info about whether a dif column is needed
     */
    analyzeImportedPartWithDif(partValues, columnValueMaps, data) {
        // Filter out empty values
        const nonEmptyValues = partValues.filter(v => v !== '');
        if (nonEmptyValues.length === 0) {
            // All empty - create a dif column anyway to preserve structure
            return { needsDifColumn: true, values: partValues };
        }

        // Check if all values are the same (constant)
        const uniqueValues = new Set(nonEmptyValues);
        if (uniqueValues.size === 1) {
            return { needsDifColumn: false, template: nonEmptyValues[0] };
        }

        // Check against each column for exact matches
        for (const [colName, colValues] of Object.entries(columnValueMaps)) {
            let exactMatches = 0;
            for (let i = 0; i < partValues.length; i++) {
                if (partValues[i] && colValues[i] && partValues[i] === colValues[i]) {
                    exactMatches++;
                }
            }

            if (exactMatches >= nonEmptyValues.length * 0.8) {
                const varName = colName.toLowerCase().replace(/[^a-z0-9]+/g, '_');
                return { needsDifColumn: false, template: `(${varName})` };
            }

            // Check if part contains the column value (e.g., "villa 519" contains "519")
            let containsMatches = 0;
            let detectedPattern = null;

            for (let i = 0; i < partValues.length; i++) {
                const partVal = partValues[i];
                const colVal = colValues[i];

                if (partVal && colVal && partVal.includes(colVal)) {
                    const varName = colName.toLowerCase().replace(/[^a-z0-9]+/g, '_');
                    const pattern = partVal.replace(colVal, `(${varName})`);

                    if (!detectedPattern) {
                        detectedPattern = pattern;
                        containsMatches = 1;
                    } else if (pattern === detectedPattern) {
                        containsMatches++;
                    }
                }
            }

            if (containsMatches >= nonEmptyValues.length * 0.7 && detectedPattern) {
                return { needsDifColumn: false, template: detectedPattern };
            }
        }

        // Values are all different and don't match any column - need a dif column
        return { needsDifColumn: true, values: partValues };
    }

    /**
     * Analyze a single part during import to determine variable or (dif)
     */
    analyzeImportedPart(partValues, columnValueMaps) {
        // Filter out empty values
        const nonEmptyValues = partValues.filter(v => v !== '');
        if (nonEmptyValues.length === 0) return '(dif)';

        // Check if all values are the same (constant)
        const uniqueValues = new Set(nonEmptyValues);
        if (uniqueValues.size === 1) {
            return nonEmptyValues[0]; // Constant value
        }

        // Check against each column
        for (const [colName, colValues] of Object.entries(columnValueMaps)) {
            // Check for exact match
            let exactMatches = 0;
            for (let i = 0; i < partValues.length; i++) {
                if (partValues[i] && colValues[i] && partValues[i] === colValues[i]) {
                    exactMatches++;
                }
            }

            if (exactMatches >= nonEmptyValues.length * 0.8) {
                const varName = colName.toLowerCase().replace(/[^a-z0-9]+/g, '_');
                return `(${varName})`;
            }

            // Check if part contains the column value (e.g., "villa 519" contains "519")
            let containsMatches = 0;
            let detectedPattern = null;

            for (let i = 0; i < partValues.length; i++) {
                const partVal = partValues[i];
                const colVal = colValues[i];

                if (partVal && colVal && partVal.includes(colVal)) {
                    const varName = colName.toLowerCase().replace(/[^a-z0-9]+/g, '_');
                    const pattern = partVal.replace(colVal, `(${varName})`);

                    if (!detectedPattern) {
                        detectedPattern = pattern;
                        containsMatches = 1;
                    } else if (pattern === detectedPattern) {
                        containsMatches++;
                    }
                }
            }

            if (containsMatches >= nonEmptyValues.length * 0.7 && detectedPattern) {
                return detectedPattern;
            }
        }

        // Values are all different and don't match any column
        return '(dif)';
    }

    /**
     * Simple pattern detection for non-comma-separated values
     */
    detectSimpleImportPattern(values, columnValueMaps) {
        const uniqueValues = new Set(values);

        // Check against each column
        for (const [colName, colValues] of Object.entries(columnValueMaps)) {
            let matches = 0;
            for (let i = 0; i < values.length; i++) {
                if (values[i] === colValues[i]) matches++;
            }

            if (matches >= values.length * 0.8) {
                const varName = colName.toLowerCase().replace(/[^a-z0-9]+/g, '_');
                return `(${varName})`;
            }
        }

        // All different
        if (uniqueValues.size >= values.length * 0.7) {
            return '(dif)';
        }

        return this.getMostCommonValue(values) || '(dif)';
    }

    /**
     * Find if column values match another column's values
     */
    findMatchingColumnPattern(values, data, currentHeader, otherColumns) {
        // Build a map of all column values for comparison
        const columnValueMaps = {};

        for (const colName of otherColumns) {
            const colValues = data.map(row => {
                if (colName === 'House Name') return row['House Name'];
                if (colName === 'Coordinates') return row['Coordinates'];
                if (colName === 'Street Name') return row['Street Name'];
                return row[colName];
            }).filter(v => v);

            if (colValues.length > 0) {
                columnValueMaps[colName] = colValues;
            }
        }

        // Check for exact match with another column
        for (const [colName, colValues] of Object.entries(columnValueMaps)) {
            let matchCount = 0;
            for (let i = 0; i < values.length && i < colValues.length; i++) {
                if (values[i] === colValues[i]) {
                    matchCount++;
                }
            }

            // If 90%+ match, it's the same as that column
            if (matchCount >= values.length * 0.9) {
                const varName = colName.toLowerCase().replace(/[^a-z0-9]+/g, '_');
                return { type: 'variable', pattern: `(${varName})` };
            }
        }

        // Check for partial patterns (value contains another column's value)
        for (const [colName, colValues] of Object.entries(columnValueMaps)) {
            const patterns = [];
            let matchCount = 0;

            for (let i = 0; i < values.length && i < colValues.length; i++) {
                const val = values[i];
                const colVal = colValues[i];

                if (!val || !colVal) continue;

                if (val.includes(colVal)) {
                    // Extract pattern by replacing the column value with variable
                    const varName = colName.toLowerCase().replace(/[^a-z0-9]+/g, '_');
                    const pattern = val.replace(colVal, `(${varName})`);
                    patterns.push(pattern);
                    matchCount++;
                }
            }

            // If 70%+ contain the other column's value
            if (matchCount >= values.length * 0.7 && patterns.length > 0) {
                // Find most common pattern
                const patternCounts = {};
                patterns.forEach(p => {
                    patternCounts[p] = (patternCounts[p] || 0) + 1;
                });

                let bestPattern = patterns[0];
                let maxCount = 0;
                for (const [p, count] of Object.entries(patternCounts)) {
                    if (count > maxCount) {
                        maxCount = count;
                        bestPattern = p;
                    }
                }

                return { type: 'partial', pattern: bestPattern };
            }
        }

        // Try multi-column patterns
        const multiPattern = this.detectMultiColumnPattern(values, data, columnValueMaps);
        if (multiPattern) {
            return { type: 'partial', pattern: multiPattern };
        }

        return { type: 'none', pattern: null };
    }

    /**
     * Detect patterns that use multiple columns
     * e.g., "unite 25, Rue PA25-01, villa 1" → "(addr_suburb), (street_name), villa (house_name)"
     */
    detectMultiColumnPattern(values, data, columnValueMaps) {
        if (values.length < 2) return null;

        // Try to build a pattern from the first value
        let sampleValue = values[0];
        let pattern = sampleValue;
        let replacements = [];

        // Sort columns by value length (longest first) to avoid partial replacements
        const sortedColumns = Object.entries(columnValueMaps)
            .filter(([_, vals]) => vals[0])
            .sort((a, b) => (b[1][0]?.length || 0) - (a[1][0]?.length || 0));

        for (const [colName, colValues] of sortedColumns) {
            const colVal = colValues[0];
            if (!colVal || colVal.length < 2) continue;

            if (pattern.includes(colVal)) {
                const varName = colName.toLowerCase().replace(/[^a-z0-9]+/g, '_');
                pattern = pattern.replace(colVal, `(${varName})`);
                replacements.push({ colName, varName });
            }
        }

        // If we made replacements, verify the pattern works for other values
        if (replacements.length > 0) {
            let matchCount = 0;

            for (let i = 0; i < values.length; i++) {
                let expectedValue = pattern;

                for (const { colName, varName } of replacements) {
                    const colVal = columnValueMaps[colName]?.[i];
                    if (colVal) {
                        expectedValue = expectedValue.replace(`(${varName})`, colVal);
                    }
                }

                if (values[i] === expectedValue) {
                    matchCount++;
                }
            }

            // If 60%+ match the pattern
            if (matchCount >= values.length * 0.6) {
                return pattern;
            }
        }

        return null;
    }

    getMostCommonValue(values) {
        if (!values || values.length === 0) return '';

        // Count occurrences of each value
        const counts = {};
        values.forEach(value => {
            const cleanValue = String(value).trim();
            if (cleanValue) {
                counts[cleanValue] = (counts[cleanValue] || 0) + 1;
            }
        });

        // Find the most common value
        let mostCommon = '';
        let maxCount = 0;

        for (const [value, count] of Object.entries(counts)) {
            if (count > maxCount) {
                maxCount = count;
                mostCommon = value;
            }
        }

        return mostCommon;
    }

    detectExistingColumnTemplate(column) {
        // Get all actual values for this column from existing pins (with pin reference)
        const pinValues = this.houseData
            .map(pin => ({ pin, value: pin.customData?.[column.id] }))
            .filter(pv => pv.value && pv.value.trim() !== '');

        if (pinValues.length === 0) return null;

        // NEW: Analyze by comma-separated parts
        // Split each value by comma and analyze each part
        const template = this.analyzeCommaSeparatedPattern(pinValues, column.id);

        return template;
    }

    /**
     * Analyze comma-separated values to detect variables and (dif) patterns
     * Example: "Unite 21, Rue PA21-23, villa 519" 
     * Should become: "(addr_suburb), (dif), villa (house_name)"
     */
    analyzeCommaSeparatedPattern(pinValues, excludeColumnId) {
        if (pinValues.length < 2) return null;

        // Split all values by comma
        const splitValues = pinValues.map(pv => ({
            pin: pv.pin,
            parts: pv.value.split(',').map(p => p.trim())
        }));

        // Check if all values have the same number of parts
        const partCounts = splitValues.map(sv => sv.parts.length);
        const maxParts = Math.max(...partCounts);
        const minParts = Math.min(...partCounts);

        // If part counts vary too much, fall back to simple detection
        if (maxParts !== minParts && (maxParts - minParts) > 1) {
            return this.detectSimplePattern(pinValues, excludeColumnId);
        }

        // Analyze each part position
        const templateParts = [];

        for (let partIndex = 0; partIndex < maxParts; partIndex++) {
            // Get all values for this part position
            const partValues = splitValues
                .map(sv => sv.parts[partIndex] || '')
                .filter(p => p !== '');

            const partPins = splitValues.map(sv => sv.pin);

            // Analyze this part
            const partTemplate = this.analyzePartForVariables(partValues, partPins, excludeColumnId);
            templateParts.push(partTemplate);
        }

        return templateParts.join(', ');
    }

    /**
     * Analyze a single part to determine if it's a variable, constant, or (dif)
     */
    analyzePartForVariables(partValues, pins, excludeColumnId) {
        if (partValues.length === 0) return '(dif)';

        // Check if all values are the same (constant)
        const uniqueValues = new Set(partValues);
        if (uniqueValues.size === 1) {
            return partValues[0]; // Constant value
        }

        // Check if values match house_name
        const houseNameMatches = partValues.filter((val, i) => {
            const pin = pins[i];
            return pin && val === pin.name;
        }).length;

        if (houseNameMatches >= partValues.length * 0.8) {
            return '(house_name)';
        }

        // Check if values contain house_name (e.g., "villa 519" where 519 is house_name)
        const containsHouseName = this.detectPartContainsVariable(partValues, pins, 'house_name');
        if (containsHouseName) {
            return containsHouseName;
        }

        // Check if values match street_name
        const streetNameMatches = partValues.filter((val, i) => {
            const pin = pins[i];
            return pin && pin.streetName && val === pin.streetName;
        }).length;

        if (streetNameMatches >= partValues.length * 0.8) {
            return '(street_name)';
        }

        // Check against other custom columns
        for (const col of this.customColumns) {
            if (col.id === excludeColumnId) continue;

            const colMatches = partValues.filter((val, i) => {
                const pin = pins[i];
                const colVal = pin?.customData?.[col.id];
                return colVal && val === colVal;
            }).length;

            if (colMatches >= partValues.length * 0.8) {
                const varName = col.name.toLowerCase().replace(/[^a-z0-9]+/g, '_');
                return `(${varName})`;
            }

            // Check if part contains the column value
            const containsCol = this.detectPartContainsColumnValue(partValues, pins, col);
            if (containsCol) {
                return containsCol;
            }
        }

        // Values are all different and don't match any column
        return '(dif)';
    }

    /**
     * Detect if part values contain a variable (e.g., "villa 519" contains house_name "519")
     */
    detectPartContainsVariable(partValues, pins, varType) {
        let matchCount = 0;
        let detectedPattern = null;

        for (let i = 0; i < partValues.length; i++) {
            const val = partValues[i];
            const pin = pins[i];
            if (!pin) continue;

            let varValue = null;
            if (varType === 'house_name') {
                varValue = pin.name;
            } else if (varType === 'street_name') {
                varValue = pin.streetName;
            }

            if (varValue && val.includes(varValue)) {
                const pattern = val.replace(varValue, `(${varType})`);
                if (!detectedPattern) {
                    detectedPattern = pattern;
                    matchCount = 1;
                } else if (pattern === detectedPattern) {
                    matchCount++;
                }
            }
        }

        if (matchCount >= partValues.length * 0.7 && detectedPattern) {
            return detectedPattern;
        }

        return null;
    }

    /**
     * Detect if part values contain a custom column's value
     */
    detectPartContainsColumnValue(partValues, pins, column) {
        let matchCount = 0;
        let detectedPattern = null;

        for (let i = 0; i < partValues.length; i++) {
            const val = partValues[i];
            const pin = pins[i];
            if (!pin) continue;

            const colVal = pin.customData?.[column.id];

            if (colVal && val.includes(colVal)) {
                const varName = column.name.toLowerCase().replace(/[^a-z0-9]+/g, '_');
                const pattern = val.replace(colVal, `(${varName})`);
                if (!detectedPattern) {
                    detectedPattern = pattern;
                    matchCount = 1;
                } else if (pattern === detectedPattern) {
                    matchCount++;
                }
            }
        }

        if (matchCount >= partValues.length * 0.7 && detectedPattern) {
            return detectedPattern;
        }

        return null;
    }

    /**
     * Simple pattern detection fallback
     */
    detectSimplePattern(pinValues, excludeColumnId) {
        const values = pinValues.map(pv => pv.value);
        const pins = pinValues.map(pv => pv.pin);

        // Check if all same
        const uniqueValues = new Set(values);
        if (uniqueValues.size === 1) {
            return values[0];
        }

        // Check for house_name pattern
        const containsHouseName = this.detectPartContainsVariable(values, pins, 'house_name');
        if (containsHouseName) {
            return containsHouseName;
        }

        // All different
        return '(dif)';
    }

    // Get columns that have varying values and can be used as variables
    getAvailableVariablesForColumn(excludeColumnId = null) {
        const variables = [];

        // Helper to get custom column varNames to prevent duplicate buttons
        const customVarNames = new Set(this.customColumns.map(col => col.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')));

        // Core pin built-in variables (always available unless overridden by a custom column)
        const builtIns = [
            { name: 'house_name', label: '(house_name)', source: 'builtin', description: 'House/Pin name' },
            { name: 'coordinates', label: '(coordinates)', source: 'builtin', description: 'Lat, Lng' },
            { name: 'latitude', label: '(latitude)', source: 'builtin', description: 'Latitude only' },
            { name: 'longitude', label: '(longitude)', source: 'builtin', description: 'Longitude only' },
            { name: 'street_name', label: '(street_name)', source: 'builtin', description: 'Street name' }
        ];

        builtIns.forEach(b => {
            if (!customVarNames.has(b.name)) {
                variables.push(b);
            }
        });

        // Add 100% dynamic boundary variables based strictly on what is currently loaded in adminBoundaryData
        if (this.adminBoundaryData && this.adminBoundaryData.length > 0) {
            const addedLabels = new Set(variables.map(v => v.label));

            // 1. Scan all unique 'place' tag values from loaded boundaries
            this.adminBoundaryData.forEach(b => {
                if (b.tags && b.tags.place) {
                    const p = String(b.tags.place).toLowerCase().trim();
                    if (p) {
                        const label = `(place:${p})`;
                        const varName = `place_${p}`;
                        if (!addedLabels.has(label) && !customVarNames.has(varName)) {
                            addedLabels.add(label);
                            variables.push({
                                name: varName,
                                label: label,
                                source: 'boundary_place',
                                description: `Boundary with place=${p}`
                            });
                        }
                    }
                }
            });

            // 2. Scan admin_level for boundaries that DO NOT have a place tag,
            //    capturing only admin_level <= 9 (e.g. 9, 8, 7, 6, 5, etc.) and strictly excluding admin_level >= 10 (10, 11, 12, etc.)
            this.adminBoundaryData.forEach(b => {
                const hasPlaceTag = b.tags && b.tags.place && String(b.tags.place).trim().length > 0;
                if (!hasPlaceTag) {
                    const level = b.level || (b.tags && b.tags.admin_level);
                    if (level) {
                        const parsedLevel = parseInt(level, 10);
                        if (!isNaN(parsedLevel) && parsedLevel <= 9 && parsedLevel >= 1) {
                            const l = String(parsedLevel);
                            const label = `(admin_level:${l})`;
                            const varName = `admin_level_${l}`;
                            if (!addedLabels.has(label) && !customVarNames.has(varName)) {
                                addedLabels.add(label);
                                variables.push({
                                    name: varName,
                                    label: label,
                                    source: 'boundary_level',
                                    description: `Boundary with admin_level=${l}`
                                });
                            }
                        }
                    }
                }
            });
        }

        // Add custom columns that have varying values (not constant across all pins)
        this.customColumns.forEach(col => {
            // Skip the column being edited
            if (col.id === excludeColumnId) return;

            // For dif columns, always add them as variables
            if (col.isDifColumn) {
                variables.push({
                    name: col.name.toLowerCase(),
                    label: `(${col.name.toLowerCase()})`,
                    source: 'dif',
                    columnId: col.id,
                    columnName: col.name,
                    description: `Auto-extracted unique values`
                });
                return;
            }

            // Add all custom columns as variables (no matter if they contain empty, constant, or varying values)
            const varName = col.name.toLowerCase().replace(/[^a-z0-9]+/g, '_');
            variables.push({
                name: varName,
                label: `(${varName})`,
                source: 'custom',
                columnId: col.id,
                columnName: col.name,
                description: `From column: ${col.name}`
            });
        });

        // Add special (dif) variable for "different for each pin" marker only when dif mode is enabled or dif columns exist
        if (this.difModeEnabled || this.customColumns.some(col => col.isDifColumn)) {
            variables.push({
                name: 'dif',
                label: '(dif)',
                source: 'special',
                description: 'Marker for different value per pin'
            });
        }

        return variables;
    }
    // Universal pattern detection that works with any variable
    detectUniversalPattern(actualValues, availableVars) {
        if (actualValues.length < 2) return null;

        // Try to find a pattern by testing each available variable
        for (const variable of availableVars) {
            const template = this.tryPatternWithVariable(actualValues, variable);
            if (template) {
                return template;
            }
        }

        // Try multi-variable patterns (e.g., "House X at Y")
        const multiVarTemplate = this.tryMultiVariablePattern(actualValues, availableVars);
        if (multiVarTemplate) {
            return multiVarTemplate;
        }

        return null;
    }

    // Try to detect a pattern using a specific variable
    tryPatternWithVariable(actualValues, variable) {
        // Get the actual variable values from pins
        const varValues = this.houseData.map(pin => {
            if (variable.source === 'builtin') {
                switch (variable.name) {
                    case 'house_name': return pin.name;
                    case 'street_name': return pin.streetName;
                    case 'latitude': return pin.lat?.toString();
                    case 'longitude': return pin.lng?.toString();
                    case 'coordinates': return `${pin.lat}, ${pin.lng}`;
                    case 'boundary': {
                        const b = this.findBoundaryForPin(pin, null);
                        return b ? (b.name || '') : null;
                    }
                    default: return null;
                }
            } else if (variable.source === 'boundary_place') {
                const placeVal = variable.name.replace('place_', '');
                const b = this.findBoundaryForPin(pin, { place: placeVal });
                return b ? (b.name || '') : null;
            } else if (variable.source === 'boundary_level') {
                const levelVal = variable.name.replace('admin_level_', '');
                const b = this.findBoundaryForPin(pin, { admin_level: levelVal });
                return b ? (b.name || '') : null;
            } else if (variable.source === 'custom') {
                return pin.customData?.[variable.columnId];
            }
            return null;
        });

        if (!varValues.some(v => v)) return null;

        // Try to find a common pattern
        let matchCount = 0;
        let nonNullCount = 0;
        let detectedPattern = null;

        for (let i = 0; i < actualValues.length && i < varValues.length; i++) {
            const actual = actualValues[i];
            const varVal = varValues[i];

            if (!actual || !varVal) continue;
            nonNullCount++;

            // Check if the actual value contains the variable value
            if (actual.includes(varVal)) {
                // Extract the pattern by replacing the variable value with the variable placeholder
                const pattern = actual.replace(varVal, variable.label);

                if (!detectedPattern) {
                    detectedPattern = pattern;
                    matchCount = 1;
                } else if (pattern === detectedPattern) {
                    matchCount++;
                }
            }
        }

        // If pattern matches at least 70% of non-null values (and at least 1 match), consider it valid
        if (nonNullCount > 0 && matchCount >= Math.max(1, Math.ceil(nonNullCount * 0.7))) {
            return detectedPattern;
        }

        return null;
    }

    // Try to detect patterns with multiple variables
    tryMultiVariablePattern(actualValues, availableVars) {
        // Common multi-variable patterns to try
        const patterns = [
            { vars: ['house_name', 'street_name'], separator: ' at ' },
            { vars: ['house_name', 'street_name'], separator: ', ' },
            { vars: ['house_name', 'street_name'], separator: ' - ' }
        ];

        for (const pattern of patterns) {
            const vars = pattern.vars.map(name =>
                availableVars.find(v => v.name === name)
            ).filter(v => v);

            if (vars.length !== pattern.vars.length) continue;

            const template = this.tryMultiVarPattern(actualValues, vars, pattern.separator);
            if (template) return template;
        }

        return null;
    }

    tryMultiVarPattern(actualValues, variables, separator) {
        let matchCount = 0;

        for (let i = 0; i < actualValues.length; i++) {
            const actual = actualValues[i];
            if (!actual) continue;

            // Get variable values for this pin
            const pin = this.houseData[i];
            if (!pin) continue;

            const varValues = variables.map(variable => {
                if (variable.source === 'builtin') {
                    switch (variable.name) {
                        case 'house_name': return pin.name;
                        case 'street_name': return pin.streetName;
                        case 'boundary': {
                            const b = this.findBoundaryForPin(pin, null);
                            return b ? (b.name || null) : null;
                        }
                        default: return null;
                    }
                } else if (variable.source === 'boundary_place') {
                    const placeVal = variable.name.replace('place_', '');
                    const b = this.findBoundaryForPin(pin, { place: placeVal });
                    return b ? (b.name || null) : null;
                } else if (variable.source === 'boundary_level') {
                    const levelVal = variable.name.replace('admin_level_', '');
                    const b = this.findBoundaryForPin(pin, { admin_level: levelVal });
                    return b ? (b.name || null) : null;
                } else if (variable.source === 'custom') {
                    return pin.customData?.[variable.columnId];
                }
                return null;
            }).filter(val => val);

            if (varValues.length !== variables.length) continue;

            // Check if actual value matches pattern
            const expectedValue = varValues.join(separator);
            if (actual === expectedValue) {
                matchCount++;
            }
        }

        // If pattern matches at least 70% of values
        if (matchCount >= actualValues.length * 0.7) {
            return variables.map(v => v.label).join(separator);
        }

        return null;
    }

    async handleMultipleImportFiles(event) {
        const files = Array.from(event.target.files);
        if (!files || files.length === 0) return;

        const totalFiles = files.length;
        this.updateStatus(`📁 Starting import of ${totalFiles} file(s)...`);

        let totalPinsImported = 0;
        let totalRoadsImported = 0;
        let filesProcessed = 0;
        let filesWithErrors = 0;

        // Process files sequentially to avoid conflicts
        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            const fileNum = i + 1;

            this.updateStatus(`📄 Processing file ${fileNum}/${totalFiles}: ${file.name}...`);

            try {
                const result = await this.handleSingleImportFile(file);

                if (result) {
                    totalPinsImported += result.pins || 0;
                    totalRoadsImported += result.roads || 0;
                    filesProcessed++;
                }
            } catch (error) {
                console.error(`Error processing file ${file.name}:`, error);
                filesWithErrors++;
                this.updateStatus(`⚠️ Error in file ${file.name}: ${error.message}`);
            }

            // Small delay between files to allow UI updates
            if (i < files.length - 1) {
                await new Promise(resolve => setTimeout(resolve, 100));
            }
        }

        // Clear the file input for future imports
        event.target.value = '';

        // Final summary
        const summary = [];
        if (totalPinsImported > 0) summary.push(`${totalPinsImported} pins`);
        if (totalRoadsImported > 0) summary.push(`${totalRoadsImported} roads`);

        if (filesWithErrors > 0) {
            this.updateStatus(`✅ Import complete: ${filesProcessed}/${totalFiles} files processed (${summary.join(' + ') || 'no data'}). ⚠️ ${filesWithErrors} file(s) had errors.`);
        } else {
            this.updateStatus(`✅ Import complete: ${totalFiles} file(s) processed successfully (${summary.join(' + ') || 'no data'})`);
        }
    }

    async handleSingleImportFile(file) {
        // Returns { pins: number, roads: number } or null on error
        let roadsImported = 0;
        let pinsImported = 0;

        try {
            const fileType = file.name.endsWith('.csv') ? 'CSV' :
                file.name.endsWith('.osm') ? 'OSM' : 'Excel';
            this.updateStatus(`Reading ${fileType} file: ${file.name}...`);

            let data;
            if (file.name.endsWith('.csv')) {
                data = await this.readCSVFile(file);
            } else if (file.name.endsWith('.osm')) {
                // Store counts before import for combined OSM files
                const roadsBefore = this.osmRoadData.length;
                const pinsBefore = this.houseData.length;

                data = await this.readOSMFile(file);

                // If OSM file returns empty array, it was processed as combined import
                if (!data || !data.length) {
                    // Calculate how many were imported
                    roadsImported = this.osmRoadData.length - roadsBefore;
                    pinsImported = this.houseData.length - pinsBefore;
                    return { pins: pinsImported, roads: roadsImported };
                }
            } else {
                data = await this.readExcelFile(file);
            }

            if (!data || !data.length) {
                throw new Error('No data found in file');
            }

            // Auto-detect and create custom columns from file headers
            await this.autoDetectCustomColumns(data);

            let successCount = 0;
            let errorCount = 0;
            const totalRows = data.length;

            // Process pins in chunks of 50 to avoid performance issues
            const chunkSize = 50;
            let currentChunk = 0;
            const totalChunks = Math.ceil(totalRows / chunkSize);

            this.updateStatus(`Processing ${totalRows} pins in ${totalChunks} chunks of ${chunkSize}...`);

            // Enable batch mode to prevent table rebuilds on each pin
            this.batchMode = true;

            // Process data in chunks
            for (let i = 0; i < totalRows; i += chunkSize) {
                const chunk = data.slice(i, i + chunkSize);
                currentChunk++;

                this.updateStatus(`Processing chunk ${currentChunk} of ${totalChunks} (${i + 1}-${Math.min(i + chunkSize, totalRows)} of ${totalRows})...`);

                // Process each row in the current chunk
                for (const row of chunk) {
                    try {
                        // Extract house name
                        const houseName = row['House Name'];
                        if (!houseName) {
                            console.warn('Skipping row: Missing house name');
                            errorCount++;
                            continue;
                        }

                        // Parse coordinates
                        const coordsStr = row['Coordinates'];
                        if (!coordsStr) {
                            console.warn(`Skipping house "${houseName}": Missing coordinates`);
                            errorCount++;
                            continue;
                        }

                        // Extract lat/lng from coordinate string (format: "lat, lng")
                        const [lat, lng] = coordsStr.split(',').map(coord => parseFloat(coord.trim()));

                        if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
                            console.warn(`Skipping house "${houseName}": Invalid coordinates`);
                            errorCount++;
                            continue;
                        }

                        // Add the pin (isFromGeoTiff is false for imported pins)
                        // For bulk imports, skip saving and skip defaults (file data takes priority)
                        const newPin = this.addHousePin({ lat, lng }, houseName, false, true, true);
                        // Mark as imported so default values / templates are never applied to it
                        newPin.importedFromFile = true;

                        // Preserve original OSM node ID from imported file
                        if (row['_osmNodeId']) {
                            newPin.osmId = row['_osmNodeId'];
                        }

                        // If street name is provided in the import, add it to the pin
                        if (row['Street Name']) {
                            newPin.streetName = row['Street Name'];
                        }

                        // Import custom column values from file - FILE DATA TAKES PRIORITY
                        // Default values should NOT overwrite imported data
                        if (!newPin.customData) newPin.customData = {};

                        this.customColumns.forEach(column => {
                            // Check if the file has this column
                            if (row.hasOwnProperty(column.name)) {
                                // Use the file's value (even if empty) - DO NOT use default
                                const value = row[column.name];
                                newPin.customData[column.id] = value !== undefined && value !== null
                                    ? String(value).trim()
                                    : '';
                            } else if (column.isDifColumn) {
                                // For dif columns, get the value from pendingDifData using the row's original index
                                const rowIndex = data.indexOf(row);
                                if (this.pendingDifData[column.id] && this.pendingDifData[column.id][rowIndex] !== undefined) {
                                    newPin.customData[column.id] = this.pendingDifData[column.id][rowIndex];
                                } else {
                                    newPin.customData[column.id] = '';
                                }
                            } else {
                                // Column not in file - leave empty (not default)
                                newPin.customData[column.id] = '';
                            }
                        });

                        successCount++;

                    } catch (err) {
                        console.error('Error processing row:', err);
                        errorCount++;
                    }
                }

                // Add a small delay to prevent UI blocking and allow status updates
                await new Promise(resolve => setTimeout(resolve, 1));
            }

            // Clear pending dif data after import is complete
            this.pendingDifData = {};

            // Disable batch mode and trigger single table rebuild
            this.batchMode = false;
            this.applyFilters();

            // Save all pins at once after import to improve performance
            if (successCount > 0) {
                this.updateStatus(`Saving ${successCount} pins...`);
                await this._doSavePins(); // Direct save, bypass debounce for import completion
            }

            // Update status with results
            if (successCount > 0) {
                console.log(`Import Summary for ${file.name}: ${successCount} successful, ${errorCount} errors, ${totalChunks} chunks processed`);
            }

            return { pins: successCount, roads: 0 };

        } catch (error) {
            console.error('File import error:', error);
            throw error; // Re-throw to be handled by handleMultipleImportFiles
        }
    }

    async readCSVFile(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();

            reader.onload = (e) => {
                try {
                    const text = e.target.result;
                    const lines = text.split('\n');

                    // Parse CSV headers
                    const headers = this.parseCSVLine(lines[0]);

                    const jsonData = [];
                    for (let i = 1; i < lines.length; i++) {
                        if (lines[i].trim() === '') continue;

                        const values = this.parseCSVLine(lines[i]);
                        const row = {};

                        for (let j = 0; j < headers.length; j++) {
                            row[headers[j]] = values[j] || '';
                        }

                        jsonData.push(row);
                    }

                    resolve(jsonData);
                } catch (error) {
                    reject(new Error('Failed to parse CSV file: ' + error.message));
                }
            };

            reader.onerror = () => {
                reject(new Error('Failed to read CSV file'));
            };

            reader.readAsText(file);
        });
    }

    // Helper function to parse a CSV line, handling quoted fields with commas
    parseCSVLine(line) {
        const result = [];
        let current = '';
        let inQuotes = false;

        for (let i = 0; i < line.length; i++) {
            const char = line[i];

            if (char === '"') {
                if (inQuotes && i + 1 < line.length && line[i + 1] === '"') {
                    // Double quotes inside quoted field - treat as single quote
                    current += '"';
                    i++; // Skip next quote
                } else {
                    // Toggle quote state
                    inQuotes = !inQuotes;
                }
            } else if (char === ',' && !inQuotes) {
                // End of field
                result.push(current);
                current = '';
            } else {
                current += char;
            }
        }

        // Add the last field
        result.push(current);

        // Trim whitespace from each field
        return result.map(field => field.trim());
    }

    async readExcelFile(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();

            reader.onload = (e) => {
                try {
                    const data = new Uint8Array(e.target.result);
                    const workbook = XLSX.read(data, { type: 'array' });

                    // Get the first worksheet
                    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];

                    // Convert to JSON
                    const jsonData = XLSX.utils.sheet_to_json(firstSheet);
                    resolve(jsonData);
                } catch (error) {
                    reject(new Error('Failed to parse Excel file: ' + error.message));
                }
            };

            reader.onerror = () => {
                reject(new Error('Failed to read Excel file'));
            };

            reader.readAsArrayBuffer(file);
        });
    }

    async readOSMFile(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();

            reader.onload = async (e) => {
                try {
                    // Sanitize duplicate XML attributes before parsing (e.g. version="1" version="1")
                    let xmlText = e.target.result;
                    xmlText = xmlText.replace(/<(way|node|relation)([^>]*)>/g, (match, tag, attrs) => {
                        const seenAttrs = new Set();
                        const cleanAttrs = attrs.replace(/(\s+[\w:]+)="[^"]*"/g, (attrMatch, attrName) => {
                            const key = attrName.trim();
                            if (seenAttrs.has(key)) return '';
                            seenAttrs.add(key);
                            return attrMatch;
                        });
                        return `<${tag}${cleanAttrs}>`;
                    });

                    // Detect if this is a combined OSM file (has both pins and roads)
                    const hasPins = xmlText.includes('<tag k="building"') ||
                        xmlText.includes('<tag k="addr:housenumber"');
                    const hasRoads = xmlText.includes('<tag k="highway"') &&
                        xmlText.includes('<way');

                    if (hasPins && hasRoads) {
                        // Combined import: handle both pins and roads
                        this.updateStatus('🌐 Detected combined OSM file (pins + roads). Processing...');
                        await this.importCombinedOSMFile(xmlText);
                        resolve([]); // Return empty to skip normal pin import flow
                    } else if (hasRoads && !hasPins) {
                        // Roads only - automatically import into the roads layer
                        this.updateStatus('🛣️ Detected roads-only OSM file. Importing roads automatically...');
                        const parser = new DOMParser();
                        const xmlDoc = parser.parseFromString(xmlText, 'text/xml');
                        if (xmlDoc.getElementsByTagName('parsererror').length === 0) {
                            await this.importOSMRoadsFromXML(xmlDoc);
                            this.updateAllRoadColors && this.updateAllRoadColors();
                            this.updateOSMRoadCount && this.updateOSMRoadCount();
                        }
                        resolve([]);
                    } else {
                        // Pins only - use normal flow
                        const parser = new DOMParser();
                        const xmlDoc = parser.parseFromString(xmlText, 'text/xml');

                        const parseError = xmlDoc.getElementsByTagName('parsererror');
                        if (parseError.length > 0) {
                            throw new Error('Invalid XML format');
                        }

                        const nodes = xmlDoc.getElementsByTagName('node');
                        const jsonData = [];

                        for (let i = 0; i < nodes.length; i++) {
                            const node = nodes[i];
                            const nodeData = this.parseOSMNode(node);
                            if (nodeData) {
                                jsonData.push(nodeData);
                            }
                        }

                        if (jsonData.length === 0) {
                            throw new Error('No valid nodes found in OSM file');
                        }

                        resolve(jsonData);
                    }
                } catch (error) {
                    reject(new Error('Failed to parse OSM file: ' + error.message));
                }
            };

            reader.onerror = () => {
                reject(new Error('Failed to read OSM file'));
            };

            reader.readAsText(file);
        });
    }

    async importCombinedOSMFile(xmlText) {
        try {
            // Sanitize duplicate XML attributes before parsing
            xmlText = xmlText.replace(/<(way|node|relation)([^>]*)>/g, (match, tag, attrs) => {
                const seenAttrs = new Set();
                const cleanAttrs = attrs.replace(/(\s+[\w:]+)="[^"]*"/g, (attrMatch, attrName) => {
                    const key = attrName.trim();
                    if (seenAttrs.has(key)) return '';
                    seenAttrs.add(key);
                    return attrMatch;
                });
                return `<${tag}${cleanAttrs}>`;
            });
            const parser = new DOMParser();
            const xmlDoc = parser.parseFromString(xmlText, 'text/xml');

            // STEP 1: Separate pins from road geometry nodes
            const allNodes = xmlDoc.getElementsByTagName('node');
            const pinNodes = [];
            const geometryNodes = new Map(); // id -> {lat, lon}

            for (let i = 0; i < allNodes.length; i++) {
                const node = allNodes[i];
                const id = node.getAttribute('id');
                const lat = parseFloat(node.getAttribute('lat'));
                const lon = parseFloat(node.getAttribute('lon'));

                if (isNaN(lat) || isNaN(lon)) continue;

                const tags = {};
                const tagElements = node.getElementsByTagName('tag');
                for (let j = 0; j < tagElements.length; j++) {
                    const tag = tagElements[j];
                    tags[tag.getAttribute('k')] = tag.getAttribute('v');
                }

                // Detect if this is a pin (has building/address tags) or geometry node (no tags)
                const isPin = Object.keys(tags).length > 0 &&
                    (tags.building || tags['addr:housenumber'] || tags.name);

                if (isPin) {
                    pinNodes.push({ node, lat, lon, tags });
                } else {
                    geometryNodes.set(id, { lat, lon, id: id, osmId: id });
                }
            }

            // STEP 2: Parse roads
            const ways = xmlDoc.getElementsByTagName('way');
            const roadData = [];

            for (let i = 0; i < ways.length; i++) {
                const way = ways[i];
                const wayId = way.getAttribute('id');

                // Extract tags
                const tags = {};
                const tagElements = way.getElementsByTagName('tag');
                for (let j = 0; j < tagElements.length; j++) {
                    const tag = tagElements[j];
                    tags[tag.getAttribute('k')] = tag.getAttribute('v');
                }

                // Only process if it's a road (has highway tag)
                if (!tags.highway) continue;

                // Extract node references
                const ndElements = way.getElementsByTagName('nd');
                const wayNodes = [];
                for (let j = 0; j < ndElements.length; j++) {
                    const ref = ndElements[j].getAttribute('ref');
                    const nodeCoords = geometryNodes.get(ref);
                    if (nodeCoords) {
                        wayNodes.push(nodeCoords);
                    }
                }

                if (wayNodes.length < 2) continue; // Skip invalid roads

                // Extract way attributes (version, timestamp, changeset, user, uid, etc.)
                const wayAttributes = {};
                for (let j = 0; j < way.attributes.length; j++) {
                    const attr = way.attributes[j];
                    if (attr.name !== 'id') {
                        wayAttributes[attr.name] = attr.value;
                    }
                }

                roadData.push({
                    id: wayId,
                    name: tags.name || 'Unnamed Road',
                    type: tags.highway || 'road',
                    tags: tags,
                    wayAttributes: wayAttributes,
                    nodes: wayNodes
                });
            }

            // STEP 3: Import roads first (chunked)
            if (roadData.length > 0) {
                await this.importRoadsChunked(roadData);
            }

            // STEP 4: Import pins (chunked)
            if (pinNodes.length > 0) {
                await this.importPinsChunked(pinNodes);
            }

            // STEP 5: Final summary
            const summary = [];
            if (roadData.length > 0) summary.push(`${roadData.length} roads`);
            if (pinNodes.length > 0) summary.push(`${pinNodes.length} pins`);

            this.updateStatus(`✅ Combined import complete: ${summary.join(' + ')}`);

        } catch (error) {
            console.error('Combined OSM import error:', error);
            throw error;
        }
    }

    async importRoadsChunked(roadData) {
        const chunkSize = 50;
        const totalRoads = roadData.length;
        const totalChunks = Math.ceil(totalRoads / chunkSize);

        // Initialize OSM road layer if not exists
        if (!this.osmRoadLayer) {
            this.osmRoadLayer = L.layerGroup().addTo(this.map);
        }

        // Initialize intersection layer if not exists
        if (!this.intersectionLayer) {
            this.intersectionLayer = L.layerGroup().addTo(this.map);
        }

        // Initialize endpoint layer if not exists
        if (!this.endpointLayer) {
            this.endpointLayer = L.layerGroup().addTo(this.map);
        }

        this.updateStatus(`📍 Importing ${totalRoads} roads in ${totalChunks} chunks...`);

        for (let i = 0; i < totalRoads; i += chunkSize) {
            const chunk = roadData.slice(i, i + chunkSize);
            const currentChunk = Math.floor(i / chunkSize) + 1;

            this.updateStatus(`🛣️ Processing road chunk ${currentChunk}/${totalChunks} (${i + 1}-${Math.min(i + chunkSize, totalRoads)} of ${totalRoads})...`);

            for (const road of chunk) {
                // Check for duplicates if enabled
                if (this.preventDuplicateImport) {
                    const isDuplicate = this.isRoadGeometryDuplicate(road.nodes, this.osmRoadData);
                    if (isDuplicate) {
                        console.log(`Skipping duplicate road: ${road.name}`);
                        continue;
                    }
                }

                // Calculate center point for marker
                const centerIdx = Math.floor(road.nodes.length * 0.38);
                const centerNode = road.nodes[centerIdx];

                // Create road object
                const roadObj = {
                    id: road.id || `${this.nextPositiveRoadId++}`,
                    osmId: road.id || `${this.nextPositiveRoadId}`,
                    name: road.name,
                    osmOriginalName: road.name,
                    type: road.type,
                    lat: centerNode.lat,
                    lon: centerNode.lon,
                    tags: road.tags,
                    wayAttributes: road.wayAttributes || {},
                    nodes: road.nodes,
                    yandexStreetName: road.tags['name:yandex'] || null,
                    originalTags: JSON.parse(JSON.stringify(road.tags))
                };

                this.osmRoadData.push(roadObj);

                // Create marker
                this.addOSMRoadMarker(roadObj);
            }

            // Update UI periodically (only count, not full table render to save memory)
            if (currentChunk % 3 === 0 || currentChunk === totalChunks) {
                this.updateOSMRoadCount();
            }

            // Yield to UI
            await new Promise(resolve => setTimeout(resolve, 1));
        }

        // Final update
        this.updateOSMRoadTable();
        this.updateOSMRoadCount();
        this.updateStatus(`✅ Imported ${totalRoads} roads successfully`);
    }

    async importPinsChunked(pinNodes) {
        const chunkSize = 50;
        const totalPins = pinNodes.length;
        const totalChunks = Math.ceil(totalPins / chunkSize);

        this.updateStatus(`📍 Importing ${totalPins} pins in ${totalChunks} chunks...`);

        // Convert ALL pinNodes to data format for proper analysis (needed for dif column detection)
        const allData = pinNodes.map(p => {
            const data = {
                'House Name': p.tags['addr:housenumber'] || p.tags.name || 'Unknown',
                'Coordinates': `${p.lat.toFixed(6)}, ${p.lon.toFixed(6)}`
            };
            Object.keys(p.tags).forEach(key => {
                data[key] = p.tags[key];
            });
            return data;
        });

        // Auto-detect custom columns from ALL data (creates dif columns with pendingDifData)
        await this.autoDetectCustomColumns(allData);

        let successCount = 0;
        let skippedCount = 0;
        let globalIndex = 0; // Track global index for pendingDifData lookup

        // Enable batch mode to prevent table rebuilds during import
        this.batchMode = true;

        // Build dedup Set from existing pins for O(1) lookups
        this._importDedupSet = new Set();
        this.houseData.forEach(h => {
            const key = `${h.name}|${h.lat.toFixed(4)}|${h.lng.toFixed(4)}`;
            this._importDedupSet.add(key);
        });

        for (let i = 0; i < totalPins; i += chunkSize) {
            const chunk = pinNodes.slice(i, i + chunkSize);
            const currentChunk = Math.floor(i / chunkSize) + 1;

            this.updateStatus(`📌 Processing pin chunk ${currentChunk}/${totalChunks} (${i + 1}-${Math.min(i + chunkSize, totalPins)} of ${totalPins})...`);

            for (let j = 0; j < chunk.length; j++) {
                const pinNode = chunk[j];
                const currentGlobalIndex = i + j; // Calculate global index
                const houseName = pinNode.tags['addr:housenumber'] || pinNode.tags.name || 'Unknown';

                // Check for duplicates using pre-built Set (O(1) instead of O(n))
                // Grid key uses ~10m resolution (4 decimal places)
                const gridKey = `${houseName}|${pinNode.lat.toFixed(4)}|${(pinNode.lon || pinNode.lng).toFixed(4)}`;
                if (this._importDedupSet && this._importDedupSet.has(gridKey)) {
                    skippedCount++;
                    continue;
                }

                // Add pin (skip saves and skip defaults - file data takes priority)
                const newPin = this.addHousePin(
                    { lat: pinNode.lat, lng: pinNode.lon },
                    houseName,
                    false,
                    true, // Skip individual saves
                    true  // Skip defaults - file data takes priority
                );
                // Mark as imported so default values / templates are never applied to it
                newPin.importedFromFile = true;

                // Preserve original OSM node ID
                if (pinNode.node && pinNode.node.getAttribute('id')) {
                    newPin.osmId = pinNode.node.getAttribute('id');
                }

                // Add custom column data - FILE DATA TAKES PRIORITY, NO DEFAULTS
                if (!newPin.customData) newPin.customData = {};

                this.customColumns.forEach(column => {
                    const osmTag = column.osmTag || column.name.toLowerCase().replace(/\s+/g, '_');
                    // Check multiple possible tag names
                    const possibleTags = [osmTag, column.name, column.name.toLowerCase()];
                    let foundValue = null;

                    for (const tag of possibleTags) {
                        if (pinNode.tags.hasOwnProperty(tag)) {
                            foundValue = pinNode.tags[tag];
                            break;
                        }
                    }

                    if (foundValue !== null && foundValue !== undefined) {
                        // Use file value
                        newPin.customData[column.id] = String(foundValue).trim();
                    } else if (column.isDifColumn) {
                        // For dif columns, get the value from pendingDifData using global index
                        if (this.pendingDifData[column.id] && this.pendingDifData[column.id][currentGlobalIndex] !== undefined) {
                            newPin.customData[column.id] = this.pendingDifData[column.id][currentGlobalIndex];
                        } else {
                            newPin.customData[column.id] = '';
                        }
                    } else {
                        newPin.customData[column.id] = '';
                    }
                });

                successCount++;
            }

            // Yield to UI
            await new Promise(resolve => setTimeout(resolve, 1));
        }

        // Clear pending dif data and dedup set after import is complete
        this.pendingDifData = {};
        this._importDedupSet = null;

        // Disable batch mode and trigger single table rebuild
        this.batchMode = false;
        this.applyFilters();

        // Batch save
        if (successCount > 0) {
            this.updateStatus(`Saving ${successCount} pins...`);
            await this.savePins();
        }

        this.updateStatus(`✅ Imported ${successCount} pins${skippedCount > 0 ? ` (${skippedCount} duplicates skipped)` : ''}`);
    }
    parseOSMNode(node) {
        const lat = parseFloat(node.getAttribute('lat'));
        const lon = parseFloat(node.getAttribute('lon'));

        if (isNaN(lat) || isNaN(lon)) return null;

        const tags = {};
        const tagElements = node.getElementsByTagName('tag');

        for (let i = 0; i < tagElements.length; i++) {
            const tag = tagElements[i];
            const key = tag.getAttribute('k');
            const value = tag.getAttribute('v');
            if (key && value) {
                tags[key] = value;
            }
        }

        // Create node data with minimal processing
        const nodeData = {
            'House Name': tags['addr:housenumber'] || tags.name || `Node ${node.getAttribute('id')}`,
            'Coordinates': `${lat.toFixed(6)}, ${lon.toFixed(6)}`,
            '_osmNodeId': node.getAttribute('id')
        };

        // Add ALL OSM tags as custom columns with their original names
        Object.keys(tags).forEach(key => {
            // Use the original OSM tag key as the column name
            nodeData[key] = tags[key];
        });

        return nodeData;
    }

    formatOSMTagName(tagKey) {
        // Keep original OSM tag names without any formatting
        return tagKey;
    }

    downloadExcel() {
        if (this.houseData.length === 0) {
            alert('No house data to export. Please add some house pins first.');
            return;
        }

        // Prepare data for Excel
        const excelData = this.houseData.map(house => {
            const data = {
                'House Name': house.name || '',
                'Coordinates': `${house.lat.toFixed(6)}, ${house.lng.toFixed(6)}`
            };

            // Include street name if it exists
            if (house.streetName) {
                data['Street Name'] = house.streetName;
            }

            // Include custom column values
            this.customColumns.forEach(column => {
                data[column.name] = this.getCustomColumnValue(house, column);
            });

            return data;
        });

        // Create workbook and worksheet
        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.json_to_sheet(excelData);

        // Calculate column widths dynamically
        const colWidths = [
            { width: 20 }, // House Name column
            { width: 25 }, // Coordinates column
            { width: 25 }  // Street Name column
        ];

        // Add widths for custom columns
        this.customColumns.forEach(() => {
            colWidths.push({ width: 20 });
        });

        ws['!cols'] = colWidths;

        // Add worksheet to workbook
        XLSX.utils.book_append_sheet(wb, ws, 'House Data');

        // Generate filename with timestamp
        const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
        const filename = `cadastral_house_data_${timestamp}.xlsx`;

        // Download file
        XLSX.writeFile(wb, filename);

        this.updateStatus(`Excel file downloaded: ${filename} (${this.houseData.length} pins)`);
    }

    downloadCSV() {
        if (this.houseData.length === 0) {
            alert('No house data to export. Please add some house pins first.');
            return;
        }

        // Helper to format CSV field safely with RFC 4180 quotes
        const formatCsvField = (val) => {
            if (val === null || val === undefined) return '""';
            const str = String(val);
            if (str.includes(',') || str.includes('"') || str.includes('\n')) {
                return `"${str.replace(/"/g, '""')}"`;
            }
            return str;
        };

        // Prepare CSV header with custom columns
        const headers = ['House Name', 'Coordinates', 'Street Name'];
        this.customColumns.forEach(column => {
            headers.push(column.name);
        });
        let csvContent = headers.map(formatCsvField).join(',') + '\n';

        this.houseData.forEach(house => {
            const row = [
                house.name || '',
                `${house.lat.toFixed(6)}, ${house.lng.toFixed(6)}`,
                house.streetName || ''
            ];

            // Add custom column values
            this.customColumns.forEach(column => {
                row.push(this.getCustomColumnValue(house, column));
            });

            csvContent += row.map(formatCsvField).join(',') + '\n';
        });

        // Create download link
        const blob = new Blob(['\ufeff', csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');

        // Generate filename with timestamp
        const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
        const filename = `cadastral_house_data_${timestamp}.csv`;

        link.setAttribute('href', url);
        link.setAttribute('download', filename);
        link.style.visibility = 'hidden';

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        this.updateStatus(`CSV file downloaded: ${filename} (${this.houseData.length} pins)`);
    }
    exportOSM(onlySelected = false) {
        const dataToExport = onlySelected && this.selectedPinsForExport && this.selectedPinsForExport.length > 0
            ? this.selectedPinsForExport
            : this.houseData;

        if (dataToExport.length === 0) {
            alert(onlySelected ? 'No selected pins to export.' : 'No house data to export. Please add some house pins first.');
            return;
        }

        // Start OSM XML structure
        let osmContent = `<?xml version='1.0' encoding='utf-8'?>
<osm version="0.6" generator="cadastral-mapping-app">
`;

        const newIds = []; // Track new IDs to sync
        const usedNodeIds = new Set();
        const tempUsedSet = new Set(); // Track IDs used in this export to prevent internal collisions
        const nodesList = [];

        // Generate nodes for each house
        dataToExport.forEach((house, index) => {
            let nodeId;

            // Keep original preserved OSM ID if available and not already taken
            if (house.osmId) {
                const parsed = parseInt(house.osmId);
                if (!isNaN(parsed) && parsed > 0 && !usedNodeIds.has(parsed)) {
                    nodeId = parsed;
                    usedNodeIds.add(nodeId);
                    tempUsedSet.add(nodeId);
                }
            }

            // If duplicate or missing, generate a new unique positive ID
            if (!nodeId) {
                if (this.positiveIdMode) {
                    try {
                        nodeId = this.generateUniqueOSMId(tempUsedSet);
                        newIds.push(nodeId);
                        usedNodeIds.add(nodeId);
                        tempUsedSet.add(nodeId);
                    } catch (e) {
                        console.error('ID Generation failed:', e);
                        nodeId = -(index + 1); // Fallback
                        usedNodeIds.add(nodeId);
                    }
                } else {
                    nodeId = -(index + 1); // Negative IDs for new nodes
                    usedNodeIds.add(nodeId);
                }
            }

            // Add version="1" for positive IDs to satisfy JOSM
            const versionAttr = (this.positiveIdMode || nodeId > 0) ? ' version="1"' : '';
            let nodeXml = `  <node id="${nodeId}" lat="${house.lat.toFixed(6)}" lon="${house.lng.toFixed(6)}"${versionAttr}>\n`;

            // Add house name as 'name' tag
            if (house.name) {
                const escapedName = this.escapeXML(house.name);
                nodeXml += `    <tag k="name" v="${escapedName}" />\n`;
            }

            // Add custom columns as OSM tags using fully resolved values
            let hasStreetTag = false;
            this.customColumns.forEach(column => {
                const value = this.getCustomColumnValue(house, column);
                if (value) {
                    const tagKey = this.convertToOSMTag(column.name);
                    if (tagKey === 'addr:street') hasStreetTag = true;
                    const escapedValue = this.escapeXML(value);
                    nodeXml += `    <tag k="${tagKey}" v="${escapedValue}" />\n`;
                }
            });

            // Fallback for house.streetName if not already exported via custom columns
            if (!hasStreetTag && house.streetName) {
                nodeXml += `    <tag k="addr:street" v="${this.escapeXML(house.streetName)}" />\n`;
            }

            nodeXml += `  </node>\n`;
            nodesList.push({ id: nodeId, xml: nodeXml });
        });

        // Automatically sort nodes in ascending numerical order by ID
        nodesList.sort((a, b) => a.id - b.id);
        nodesList.forEach(n => {
            osmContent += n.xml;
        });

        osmContent += `</osm>`;

        // Create download link
        const blob = new Blob([osmContent], { type: 'application/xml;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');

        const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
        const filename = onlySelected ? `osm_selected_pins_${timestamp}.osm` : `osm_export_${timestamp}.osm`;

        link.setAttribute('href', url);
        link.setAttribute('download', filename);
        link.style.visibility = 'hidden';

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        this.updateStatus(`📤 Exported ${dataToExport.length} pins to ${filename}`);

        // Sync new IDs if in positive mode
        if (this.positiveIdMode && newIds.length > 0) {
            this.syncNewIdsToServer(newIds);
        }
    }

    // Helper function to escape XML special characters
    escapeXML(str) {
        if (!str) return '';
        return str.toString()
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&apos;');
    }

    // Helper function to convert column names to OSM tag format
    convertToOSMTag(columnName) {
        if (!columnName) return 'custom';

        const trimmed = columnName.trim();
        const lowerName = trimmed.toLowerCase();

        // If the column name already uses standard OSM colon notation (e.g. addr:quarter, place:neighbourhood),
        // preserve it as-is (just sanitize any invalid characters).
        if (lowerName.includes(':')) {
            return lowerName
                .replace(/[^a-z0-9:_]/g, '_')
                .replace(/_+/g, '_')
                .replace(/^_+|_+$/g, '');
        }

        // Exact-match ONLY against well-known OSM address keywords.
        // IMPORTANT: Partial/substring matching is intentionally removed because column names like
        // 'commune11', 'streetview', 'district2', 'zipcode_alt' would silently get remapped to
        // wrong standard tags (addr:city, addr:street, addr:suburb, addr:postcode), destroying data.
        const exactTagMappings = {
            'country': 'addr:country',
            'region': 'addr:region',
            'state': 'addr:state',
            'county': 'addr:county',
            'city': 'addr:city',
            'suburb': 'addr:suburb',
            'quarter': 'addr:quarter',
            'neighbourhood': 'addr:neighbourhood',
            'neighborhood': 'addr:neighbourhood',
            'neibourhood': 'addr:neighbourhood',
            'street': 'addr:street',
            'housenumber': 'addr:housenumber',
            'house_number': 'addr:housenumber',
            'postcode': 'addr:postcode',
            'postal_code': 'addr:postcode',
            'zip': 'addr:postcode',
            'zipcode': 'addr:postcode',
            'place': 'addr:place',
            'building': 'building',
            'ref': 'ref',
            'commune': 'addr:city',
            'district': 'addr:suburb',
            'zone': 'addr:neighbourhood'
        };

        if (exactTagMappings[lowerName]) {
            return exactTagMappings[lowerName];
        }

        // For any other column name (e.g. commune11, SHORT_NAME, plaaace, custom_tag, etc.),
        // use the column name itself as the OSM tag key (lowercased, underscores for spaces/special chars).
        return lowerName
            .replace(/[^a-z0-9_]/g, '_')
            .replace(/_+/g, '_')
            .replace(/^_+|_+$/g, '');
    }

    updateStatus(message) {
        document.getElementById('statusText').textContent = message;
        console.log('Status:', message);
    }

    // Delegate table interactions: row focus/zoom, delete, copy, selected styling, instant inline edits
    attachTableDelegates() {
        const tbody = document.getElementById('dataTableBody');
        if (!tbody || this._delegatesAttached) return;
        this._delegatesAttached = true;

        // Click on row: zoom and open tooltip (ignore if clicking inside edit inputs)
        tbody.addEventListener('click', (e) => {
            const tr = e.target.closest('tr');
            if (!tr) return;
            const delBtn = e.target.closest('button[data-delete]');
            const cpBtn = e.target.closest('button[data-copy]');
            const isEditInput = e.target.classList.contains('edit-column-value') ||
                                e.target.classList.contains('edit-house-name') ||
                                e.target.classList.contains('edit-street-name');

            if (delBtn) {
                const id = delBtn.getAttribute('data-delete');
                this.deleteHouse(id);
                e.stopPropagation();
                return;
            }
            if (cpBtn) {
                const text = cpBtn.getAttribute('data-copy');
                if (text) navigator.clipboard?.writeText(text);
                this.updateStatus('Coordinates copied');
                e.stopPropagation();
                return;
            }
            if (isEditInput) {
                e.stopPropagation();
                return;
            }
            const id = tr.dataset.houseId;
            const house = this.houseData.find(h => String(h.id) === String(id) || h.id == id);
            if (!house) return;
            this.map.setView([house.lat, house.lng], Math.max(this.map.getZoom(), 17));
            if (house.marker && house.marker.openTooltip) {
                try { house.marker.openTooltip(); } catch (_) { }
            }
            this.selectHouse(house.id);
        });

        // Instant in-memory sync on every keystroke
        tbody.addEventListener('input', (e) => {
            if (e.target.classList.contains('edit-column-value')) {
                const pinId = e.target.getAttribute('data-pin-id');
                const columnId = e.target.getAttribute('data-column-id');
                const val = e.target.value;
                const pin = this.houseData.find(p => String(p.id) === String(pinId) || p.id == pinId);
                if (pin) {
                    if (!pin.customData) pin.customData = {};
                    pin.customData[columnId] = val;
                }
            } else if (e.target.classList.contains('edit-house-name')) {
                const pinId = e.target.getAttribute('data-pin-id');
                const val = e.target.value;
                const pin = this.houseData.find(p => String(p.id) === String(pinId) || p.id == pinId);
                if (pin) {
                    pin.name = val;
                }
            } else if (e.target.classList.contains('edit-street-name')) {
                const pinId = e.target.getAttribute('data-pin-id');
                const val = e.target.value;
                const pin = this.houseData.find(p => String(p.id) === String(pinId) || p.id == pinId);
                if (pin) {
                    pin.streetName = val;
                }
            }
        });

        // Keyboard: Enter to blur/save; Delete to delete focused
        tbody.addEventListener('keydown', (e) => {
            const tr = e.target.closest('tr');
            if (!tr) return;
            if (e.target.classList.contains('edit-column-value') ||
                e.target.classList.contains('edit-house-name') ||
                e.target.classList.contains('edit-street-name')) {
                if (e.key === 'Enter') {
                    e.target.blur();
                    e.preventDefault();
                }
                return;
            }

            const id = tr.dataset.houseId;
            if (e.key === 'Enter') {
                const house = this.houseData.find(h => String(h.id) === String(id) || h.id == id);
                if (!house) return;
                this.map.setView([house.lat, house.lng], Math.max(this.map.getZoom(), 17));
                if (house.marker && house.marker.openTooltip) {
                    try { house.marker.openTooltip(); } catch (_) { }
                }
                this.selectHouse(house.id);
                e.preventDefault();
            } else if (e.key === 'Delete') {
                this.deleteHouse(id);
                e.preventDefault();
            }
        });

        // Blur event: trim and persist to storage
        tbody.addEventListener('blur', (e) => {
            if (e.target.classList.contains('edit-column-value')) {
                const pinId = e.target.getAttribute('data-pin-id');
                const columnId = e.target.getAttribute('data-column-id');
                const newValue = e.target.value.trim();
                this.updateCustomColumnValue(pinId, columnId, newValue);
            } else if (e.target.classList.contains('edit-house-name')) {
                const pinId = e.target.getAttribute('data-pin-id');
                const newValue = e.target.value.trim();
                this.updateHouseName(pinId, newValue);
            } else if (e.target.classList.contains('edit-street-name')) {
                const pinId = e.target.getAttribute('data-pin-id');
                const newValue = e.target.value.trim();
                this.updateStreetName(pinId, newValue);
            }
        }, true);
    }

    markRowSelected(houseId) {
        const tbody = document.getElementById('dataTableBody');
        if (!tbody) return;
        tbody.querySelectorAll('tr.selected').forEach(el => el.classList.remove('selected'));
        const tr = tbody.querySelector(`tr[data-house-id="${houseId}"]`);
        if (tr) tr.classList.add('selected');
    }

    // Select by marker instance
    selectHouseByMarker(marker) {
        const house = this.houseData.find(h => h.marker === marker);
        if (!house) return;
        this.selectHouse(house.id);
    }

    // Central selection method: update icons, labels, row highlight
    selectHouse(houseId) {
        // If the pin is filtered out, clear search/source filters to show it
        const isFilteredOut = this.virtualScrollState.displayData.findIndex(h => h.id === houseId) === -1;
        if (isFilteredOut) {
            this.currentSearchTerm = '';
            this.currentSourceFilter = 'all';
            const searchInput = document.getElementById('searchInput');
            if (searchInput) searchInput.value = '';
            try { 
                localStorage.removeItem('searchTerm'); 
                localStorage.removeItem('sourceFilter'); 
            } catch (_) { }
            this.applyFilters();
        }

        if (this.selectedHouseId === houseId) {
            // Even if already selected, ensure it is scrolled into view (useful if the user scrolled away)
            this.scrollRowIntoView(houseId);
            return;
        }

        // Reset previous selection
        if (this.selectedHouseId !== null) {
            const prev = this.houseData.find(h => h.id === this.selectedHouseId);
            if (prev && prev.marker) {
                try { 
                    if (prev.marker.setIcon) prev.marker.setIcon(this.pinIcon); 
                    else if (prev.marker.setStyle) prev.marker.setStyle({ color: '#cc0000', fillColor: '#ff0000', radius: 4 });
                } catch (_) { }
                try { prev.marker.getTooltip()?.setContent(this.escapeHtml(prev.name)); } catch (_) { }
            }
        }
        this.selectedHouseId = houseId;
        const cur = this.houseData.find(h => h.id === houseId);
        if (cur && cur.marker) {
            try { 
                if (cur.marker.setIcon) cur.marker.setIcon(this.pinIconSelected); 
                else if (cur.marker.setStyle) cur.marker.setStyle({ color: '#1f6feb', fillColor: '#1f6feb', radius: 6 });
            } catch (_) { }
            try { cur.marker.getTooltip()?.setContent(`<span style="color:#1f6feb;font-weight:700;">${this.escapeHtml(cur.name)}</span>`); } catch (_) { }
        }
        this.markRowSelected(houseId);
        this.scrollRowIntoView(houseId);
    }

    // Ensure selected row is visible in the list and focused
    scrollRowIntoView(houseId) {
        const container = document.getElementById('virtualScrollContainer');
        const tbody = document.getElementById('dataTableBody');
        if (!container || !tbody) return;

        // Find pin index in current filtered display
        const displayData = this.virtualScrollState.displayData;
        const index = displayData.findIndex(h => h.id === houseId);
        if (index === -1) return; // Not in current filter view

        // Scroll to the item so it gets rendered by the virtual scroller
        const rowHeight = this.virtualScrollState.rowHeight || 75;
        const targetScrollTop = (index * rowHeight) - (container.clientHeight / 2) + (rowHeight / 2);
        container.scrollTop = Math.max(0, targetScrollTop);

        // Force synchronous render to ensure the row is in the DOM immediately
        this.renderVisibleRows();

        const row = tbody.querySelector(`tr[data-house-id="${houseId}"]`);
        if (!row) return;
        try {
            // Already roughly centered, but this guarantees it's fully visible and focused
            row.scrollIntoView({ behavior: 'auto', block: 'center' });
            row.focus({ preventScroll: true });
        } catch (_) { }
    }

    // Escape HTML to avoid injection in table
    escapeHtml(s) {
        return (s ?? '').toString()
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    // Normalize string for matching: lower-case and collapse spaces
    normalizeString(s) {
        return (s || '')
            .toString()
            .toLowerCase()
            .normalize('NFKD')
            .replace(/[\u0300-\u036f]/g, '') // strip diacritics
            .replace(/\s+/g, ' ') // collapse whitespace
            .trim();
    }

    // Natural sort for names with numbers: 2 < 10, 9A < 10A, etc.
    compareNatural(a, b) {
        const ax = [];
        const bx = [];
        a.replace(/(\d+)|(\D+)/g, (_, $1, $2) => ax.push([$1 || Infinity, $2 || '']));
        b.replace(/(\d+)|(\D+)/g, (_, $1, $2) => bx.push([$1 || Infinity, $2 || '']));
        for (let i = 0; i < Math.max(ax.length, bx.length); i++) {
            const an = parseInt(ax[i]?.[0], 10);
            const bn = parseInt(bx[i]?.[0], 10);
            if (!isNaN(an) || !isNaN(bn)) {
                if ((an || 0) !== (bn || 0)) return (an || 0) - (bn || 0);
            }
            const as = ax[i]?.[1] || '';
            const bs = bx[i]?.[1] || '';
            if (as !== bs) return as.localeCompare(bs);
        }
        return 0;
    }

    // Simple debounce utility
    debounce(fn, wait = 150) {
        let t = null;
        return (...args) => {
            if (t) clearTimeout(t);
            t = setTimeout(() => fn.apply(this, args), wait);
        };
    }

    // Restore search and filter states from localStorage
    restoreFiltersFromStorage() {
        try {
            const storedTerm = localStorage.getItem('searchTerm');
            if (storedTerm !== null) {
                this.currentSearchTerm = storedTerm;
                const input = document.getElementById('searchInput');
                if (input) input.value = storedTerm;
            }
            // Source filter no longer used; ignore stored value
            this.currentSourceFilter = 'all';
        } catch (_) { }
        this.applyFilters();
    }

    updateUI() {
        this.updateDataTable();
        this.updateOverlayControls();
    }

    // Street Name Capture Mode Methods
    initStreetNameCaptureMode() {
        const streetNameCaptureBtn = document.getElementById('toggleStreetNameCapture');
        if (!streetNameCaptureBtn) return;

        streetNameCaptureBtn.addEventListener('click', () => {
            this.toggleStreetNameCaptureMode();
        });

        // Add keyboard shortcut (S key)
        document.addEventListener('keydown', (e) => {
            if (e.key && e.key.toLowerCase() === 's' && !e.repeat && document.activeElement.tagName !== 'INPUT') {
                this.toggleStreetNameCaptureMode();
            }
        });
    }

    toggleStreetNameCaptureMode() {
        this.streetNameCaptureMode = !this.streetNameCaptureMode;
        const streetNameCaptureBtn = document.getElementById('toggleStreetNameCapture');

        if (this.streetNameCaptureMode) {
            // Mutual Exclusion: Disable Street Capture from Road if active
            if (this.streetCaptureFromRoadMode) {
                this.toggleStreetCaptureFromRoadMode();
            }

            streetNameCaptureBtn.classList.remove('btn-secondary');
            streetNameCaptureBtn.classList.add('btn-success');
            streetNameCaptureBtn.innerHTML = '<span style="color: #fc0; font-weight: bold; text-shadow: 1px 1px 1px black;">Y</span> Street Name (Active)';
            this.updateStatus('Yandex Street Name Capture Mode activated. All new pins will automatically capture street names.');
        } else {
            streetNameCaptureBtn.classList.remove('btn-success');
            streetNameCaptureBtn.classList.add('btn-secondary');
            streetNameCaptureBtn.innerHTML = '<span style="color: #fc0; font-weight: bold; text-shadow: 1px 1px 1px black;">Y</span> Street Name';
            this.updateStatus('Street Name Capture Mode deactivated.');
        }
    }

    toggleStreetCaptureFromRoadMode() {
        this.streetCaptureFromRoadMode = !this.streetCaptureFromRoadMode;
        const btn = document.getElementById('toggleStreetCaptureFromRoad');

        if (this.streetCaptureFromRoadMode) {
            // Mutual Exclusion: Disable Street Name Capture (Geocode) if active
            if (this.streetNameCaptureMode) {
                this.toggleStreetNameCaptureMode();
            }

            btn.classList.remove('btn-secondary');
            btn.classList.add('btn-success');
            btn.textContent = '🛣️ Road (Active)';
            this.updateStatus('🛣️ Street Capture from Nearest Road Mode activated. Pins will get street name from nearest imported road.');
        } else {
            btn.classList.remove('btn-success');
            btn.classList.add('btn-secondary');
            btn.textContent = '🛣️ Road';
            this.updateStatus('Street Capture from Nearest Road Mode deactivated.');
        }
    }

    toggleSnapToStreetMode() {
        this.snapToStreetMode = !this.snapToStreetMode;
        const snapBtn = document.getElementById('toggleSnapToStreet');

        if (this.snapToStreetMode) {
            snapBtn.classList.remove('btn-secondary');
            snapBtn.classList.add('btn-success');
            snapBtn.textContent = '📏 Snap (Active)';
            this.updateStatus('📏 Snap to Street Mode activated. New pins will be placed 7m from the closest street.');
        } else {
            snapBtn.classList.remove('btn-success');
            snapBtn.classList.add('btn-secondary');
            snapBtn.textContent = '📏 Snap';
            this.updateStatus('Snap to Street Mode deactivated.');
        }
    }

    toggleLaserMode() {
        this.laserMode = !this.laserMode;
        const laserBtn = document.getElementById('toggleLaserMode');

        if (this.laserMode) {
            laserBtn.classList.remove('btn-secondary');
            laserBtn.classList.add('btn-success');
            laserBtn.textContent = '🔦 Laser (Active)';
            this.updateStatus('🔦 Laser Mode activated. Move mouse to see closest street connection.');
            this.map.on('mousemove', this.boundLaserMouseMove);
        } else {
            laserBtn.classList.remove('btn-success');
            laserBtn.classList.add('btn-secondary');
            laserBtn.textContent = '🔦 Laser';
            this.updateStatus('Laser Mode deactivated.');
            this.map.off('mousemove', this.boundLaserMouseMove);

            // Cleanup line
            if (this.laserLine) {
                this.map.removeLayer(this.laserLine);
                this.laserLine = null;
            }
        }
    }

    handleLaserMouseMove(e) {
        if (!this.laserMode) return;

        const snapResult = this.findClosestRoadPoint(e.latlng);

        if (snapResult) {
            const roadPoint = L.latLng(snapResult.point.lat, snapResult.point.lng);

            if (!this.laserLine) {
                this.laserLine = L.polyline([e.latlng, roadPoint], {
                    className: 'laser-line',
                    interactive: false
                }).addTo(this.map);
            } else {
                this.laserLine.setLatLngs([e.latlng, roadPoint]);
            }
        } else {
            // No road found, hide line
            if (this.laserLine) {
                this.map.removeLayer(this.laserLine);
                this.laserLine = null;
            }
        }
    }

    toggleLaserAllMode(buttonElement) {
        this.laserAllMode = !this.laserAllMode;

        if (buttonElement) {
            if (this.laserAllMode) {
                buttonElement.classList.add('active');
                this.updateStatus('🔦 Laser All Mode activated. Showing connections for visible pins.');
            } else {
                buttonElement.classList.remove('active');
                this.updateStatus('Laser All Mode deactivated.');
            }
        }

        if (this.laserAllMode) {
            this.map.on('moveend', this.boundUpdateVisibleLasers);
            this.map.on('zoomend', this.boundUpdateVisibleLasers);
            this.updateVisibleLasers(); // Initial draw
        } else {
            this.map.off('moveend', this.boundUpdateVisibleLasers);
            this.map.off('zoomend', this.boundUpdateVisibleLasers);

            // Clear all lines
            this.allLaserLines.forEach(line => this.map.removeLayer(line));
            this.allLaserLines = [];
        }
    }

    updateVisibleLasers() {
        if (!this.laserAllMode) return;

        // Clear existing lines to Avoid refreshing too often or duplicating
        this.allLaserLines.forEach(line => this.map.removeLayer(line));
        this.allLaserLines = [];

        const bounds = this.map.getBounds();
        const visiblePins = this.houseData.filter(pin => bounds.contains([pin.lat, pin.lng]));

        // Limit to reasonable number to prevent freezing if too many pins
        if (visiblePins.length > 500) {
            this.updateStatus(`⚠️ Too many pins visible (${visiblePins.length}). Zoom in to see lasers.`, 'warning');
            return;
        }

        visiblePins.forEach(pin => {
            const snapResult = this.findClosestRoadPoint({ lat: pin.lat, lng: pin.lng });
            if (snapResult) {
                const roadPoint = L.latLng(snapResult.point.lat, snapResult.point.lng);
                const pinPoint = L.latLng(pin.lat, pin.lng);

                const line = L.polyline([pinPoint, roadPoint], {
                    className: 'laser-line', // Reusing the same neon style
                    interactive: false,
                    weight: 2,
                    opacity: 0.6
                }).addTo(this.map);

                this.allLaserLines.push(line);
            }
        });

        // if (visiblePins.length > 0) {
        //     this.updateStatus(`🔦 Showing lasers for ${visiblePins.length} pins.`);
        // }
    }

    findClosestRoadPoint(latlng) {
        if (!this.osmRoadData || this.osmRoadData.length === 0) return null;

        let closestPoint = null;
        let minDistance = Infinity;
        let closestRoad = null;

        // Use Turf.js if available for robust geometry
        if (typeof turf !== 'undefined') {
            const point = turf.point([latlng.lng, latlng.lat]);

            this.osmRoadData.forEach(road => {
                // Support both 'nodes' (from XML/View import) and 'geometry' (generic/legacy)
                const pathPoints = road.nodes || road.geometry;
                if (!pathPoints || pathPoints.length < 2) return;

                // Handle different property names: nodes use .lon, geometry uses .lng
                // Turf expects [lng, lat]
                const coords = pathPoints.map(p => {
                    const lng = (typeof p.lon !== 'undefined') ? p.lon : p.lng;
                    return [lng, p.lat];
                });

                // Skip invalid coords
                if (coords.some(c => isNaN(c[0]) || isNaN(c[1]))) return;

                const line = turf.lineString(coords);
                const snapped = turf.nearestPointOnLine(line, point);

                // Distance in kilometers
                const dist = turf.distance(point, snapped, { units: 'kilometers' });

                if (dist < minDistance) {
                    minDistance = dist;
                    closestPoint = { lat: snapped.geometry.coordinates[1], lng: snapped.geometry.coordinates[0] };
                    closestRoad = road;
                }
            });
        } else {
            // Fallback: Simplified Euclidean distance to segments (less accurate for projection)
            // For now, assume Turf is present as seen in index.html
            console.warn('Turf.js not found, skipping snap');
            return null;
        }

        // Return if within reasonable range (e.g., 50 meters)
        if (minDistance < 0.05) { // 0.05 km = 50m
            return { point: closestPoint, road: closestRoad, distance: minDistance * 1000 };
        }
        return null;
    }

    calculateOffsetPosition(roadPoint, targetPoint) {
        // Vector from road point to target point (mouse click)
        // We want to scale this vector so its length is exactly 7 meters

        if (typeof turf !== 'undefined') {
            const from = turf.point([roadPoint.lng, roadPoint.lat]);
            const to = turf.point([targetPoint.lng, targetPoint.lat]);
            const bearing = turf.bearing(from, to);

            // Destination point 7 meters (0.007 km) away from road point
            const destination = turf.destination(from, 0.007, bearing, { units: 'kilometers' });
            return { lat: destination.geometry.coordinates[1], lng: destination.geometry.coordinates[0] };
        }
        return targetPoint; // Fallback
    }

    // Polygon Selection Methods
    initPolygonSelectMode() {
        const polygonSelectBtn = document.getElementById('polygonSelectMode');
        if (!polygonSelectBtn) return;

        polygonSelectBtn.addEventListener('click', () => {
            this.togglePolygonSelectMode();
        });

        // Add keyboard shortcut (P key)
        document.addEventListener('keydown', (e) => {
            if (e.key && e.key.toLowerCase() === 'p' && !e.repeat && document.activeElement.tagName !== 'INPUT') {
                this.togglePolygonSelectMode();
            }
        });

        // Register L.Draw.Event.CREATED listener globally ONCE to prevent memory leaks and multiple duplicate checks
        this.map.on(L.Draw.Event.CREATED, (e) => {
            if (!this.polygonSelectMode) return;
            if (!this.drawnItems) {
                this.drawnItems = new L.FeatureGroup();
                this.map.addLayer(this.drawnItems);
            }
            const layer = e.layer;
            this.drawnItems.addLayer(layer);

            if (e.layerType === 'polygon') {
                const polygon = layer.toGeoJSON();
                this.selectPinsInPolygon(polygon);
            }
        });
    }

    togglePolygonSelectMode() {
        // Disable adjustment mode if active
        if (this.adjustmentMode) {
            this.updateStatus('Exit adjustment mode before using Polygon Select');
            return;
        }

        // Disable road area selection mode if active
        if (this.roadAreaSelectionMode) {
            this.updateStatus('⚠️ Disabling Road Area Selection mode first...');
            this.toggleRoadAreaSelectionMode(); // Turn off road mode
        }

        // Disable road polygon select mode if active
        if (this.roadPolygonSelectMode) {
            this.updateStatus('⚠️ Disabling Road Polygon Select mode first...');
            this.toggleRoadPolygonSelectMode(); // Turn off road polygon mode
        }

        this.polygonSelectMode = !this.polygonSelectMode;
        const polygonSelectBtn = document.getElementById('polygonSelectMode');

        if (this.polygonSelectMode) {
            // Disable other modes for clarity
            if (this.rangeFillMode) {
                this.rangeFillMode = false;
                this.rangeStart = null;
                this.clearRangeGuide?.();
                const rangeBtn = document.getElementById('toggleRangeFillMode');
                if (rangeBtn) {
                    rangeBtn.textContent = '↔ Range Fill';
                    rangeBtn.classList.remove('btn-warning', 'btn-success');
                    rangeBtn.classList.add('btn-secondary');
                }
            }
            if (this.rangeFill2Mode) {
                this.rangeFill2Mode = false;
                this.range2Start = null;
                this.clearRange2Guide?.();
                const range2Btn = document.getElementById('toggleRangeFill2Mode');
                if (range2Btn) {
                    range2Btn.textContent = '↔ Range +2';
                    range2Btn.classList.remove('btn-warning', 'btn-success');
                    range2Btn.classList.add('btn-secondary');
                }
            }
            if (this.quickMode) {
                this.quickMode = false;
                const quickButton = document.getElementById('toggleQuickMode');
                if (quickButton) {
                    quickButton.innerHTML = '⚡ Quick Pin <small>(Ctrl)</small>';
                    quickButton.classList.remove('btn-success', 'btn-warning');
                    quickButton.classList.add('btn-secondary');
                }
            }
            if (this.editMode) {
                this.editMode = false;
                const editButton = document.getElementById('toggleEditMode');
                if (editButton) {
                    editButton.textContent = '📍 Add Pin';
                    editButton.classList.remove('btn-warning');
                    editButton.classList.add('btn-secondary');
                }
                this.map?.getContainer()?.classList.remove('edit-mode-active');
            }
            if (this.zigzagMode) {
                this.zigzagMode = false;
                const zigzagBtn = document.getElementById('zigzagModeBtn');
                if (zigzagBtn) {
                    zigzagBtn.classList.remove('active');
                    zigzagBtn.textContent = 'Zigzag Mode';
                }
                this.clearZigzagPreview();
                this.zigzagInitialPins = [];
                this.zigzagPreviewPins = [];
                this.zigzagInitialNames = [];
                this.zigzagPinCount = 0;
                this.zigzagStep1Px = null;
                this.zigzagStep2Px = null;
                this.zigzagPinStartName = null;
                this.zigzagLastName = null;
                document.body.style.cursor = '';
            }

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
            this.updateStatus('🔷 Polygon Select Mode activated. Click to start drawing a polygon. Click on the first point to finish. Press P to exit.');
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

            // Clear any selected pins
            this.clearPinSelection();

            this.updateStatus('Polygon Select Mode deactivated.');
        }
    }

    selectPinsInPolygon(polygon) {
        console.log('🔷 Polygon selection started - using custom algorithm');
        console.log('🔷 Polygon data:', polygon);

        // Get all house pins
        const pins = this.houseData;
        const selectedPins = [];

        // Extract polygon coordinates
        const polygonCoords = polygon.geometry.coordinates[0];
        console.log('🔷 Polygon has', polygonCoords.length, 'vertices');
        console.log('🔷 First vertex:', polygonCoords[0]);
        console.log('🔷 Last vertex:', polygonCoords[polygonCoords.length - 1]);
        console.log('🔷 ALL POLYGON VERTICES:');
        polygonCoords.forEach((coord, i) => {
            console.log(`   Vertex ${i}: [lng: ${coord[0]}, lat: ${coord[1]}]`);
        });

        // Calculate polygon bounding box for debugging
        let minLat = Infinity, maxLat = -Infinity;
        let minLng = Infinity, maxLng = -Infinity;
        polygonCoords.forEach(coord => {
            const [lng, lat] = coord;
            minLat = Math.min(minLat, lat);
            maxLat = Math.max(maxLat, lat);
            minLng = Math.min(minLng, lng);
            maxLng = Math.max(maxLng, lng);
        });
        console.log('🔷 Polygon bbox: lat [', minLat, ',', maxLat, '], lng [', minLng, ',', maxLng, ']');

        // Check ALL pins (using BBOX pre-filter for performance optimization)
        console.log('🔷 Checking', pins.length, 'total pins');
        let checkedCount = 0;
        let insideCount = 0;

        pins.forEach((pin, index) => {
            // Quick bounding box pre-filter (major geospatial optimization)
            if (pin.lat < minLat || pin.lat > maxLat || pin.lng < minLng || pin.lng > maxLng) {
                return;
            }
            checkedCount++;

            // Debug first pin only with full details
            const shouldDebug = (index === 0); // Only first pin for detailed debug
            if (index < 3) {
                console.log(`🔷 Pin ${index + 1}:`, pin.name, 'at [lng:', pin.lng, ', lat:', pin.lat, ']');
            }

            // Use custom point-in-polygon algorithm (no external dependencies)
            const isInside = this.isPointInPolygon([pin.lng, pin.lat], polygonCoords, shouldDebug);

            if (index < 3) {
                console.log(`   Result: ${isInside ? '✅ INSIDE' : '❌ OUTSIDE'}`);
            }

            if (isInside) {
                selectedPins.push(pin);
                insideCount++;
            }
        });

        console.log(`🔷 Checked ${checkedCount} pins, found ${insideCount} inside polygon`);

        // Highlight selected pins
        this.highlightSelectedPins(selectedPins);

        // Update status
        console.log(`Polygon selection completed: ${selectedPins.length} pins selected out of ${pins.length} total pins`);
        this.updateStatus(`Selected ${selectedPins.length} pins inside the polygon.`);

        // Delay clearing the drawn polygon so the user can see what they just drew
        setTimeout(() => {
            if (this.drawnItems) {
                this.drawnItems.clearLayers();
            }
        }, 1000);
    }

    // Point-in-polygon algorithm using ray casting method
    // This replaces the need for Turf.js dependency
    isPointInPolygon(point, polygon, debug = false) {
        console.log(`🔍 isPointInPolygon called with debug=${debug}, point=`, point, 'polygon length=', polygon?.length);

        if (!point || !polygon || polygon.length < 3) {
            console.log('🔷 isPointInPolygon: Invalid input', { point, polygonLength: polygon?.length });
            return false;
        }

        const x = point[0]; // longitude
        const y = point[1]; // latitude

        console.log(`      🔍 Point: [lng: ${x}, lat: ${y}]`);
        console.log(`      🔍 Polygon length: ${polygon.length}`);
        console.log(`      🔍 First vertex: [${polygon[0][0]}, ${polygon[0][1]}]`);
        console.log(`      🔍 Last vertex: [${polygon[polygon.length - 1][0]}, ${polygon[polygon.length - 1][1]}]`);

        // Handle closed polygons (GeoJSON polygons have first point = last point)
        let polyCoords = polygon;
        if (polygon.length > 3 &&
            polygon[0][0] === polygon[polygon.length - 1][0] &&
            polygon[0][1] === polygon[polygon.length - 1][1]) {
            // Remove duplicate closing point
            polyCoords = polygon.slice(0, -1);
            if (debug) console.log(`      🔍 Removed closing point, new length: ${polyCoords.length}`);
        }

        let inside = false;
        let crossings = 0;

        // Ray casting algorithm
        for (let i = 0, j = polyCoords.length - 1; i < polyCoords.length; j = i++) {
            const xi = polyCoords[i][0];
            const yi = polyCoords[i][1];
            const xj = polyCoords[j][0];
            const yj = polyCoords[j][1];

            // Check if horizontal ray from point crosses this edge
            const intersect = ((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);

            if (debug) {
                console.log(`      🔍 Edge ${i}: [${xi}, ${yi}] to [${xj}, ${yj}]`);
                console.log(`         yi > y: ${yi > y}, yj > y: ${yj > y}, different: ${(yi > y) !== (yj > y)}`);
                if ((yi > y) !== (yj > y)) {
                    const xIntersect = (xj - xi) * (y - yi) / (yj - yi) + xi;
                    console.log(`         x intersect: ${xIntersect}, x < intersect: ${x < xIntersect}`);
                }
                console.log(`         intersect: ${intersect}`);
            }

            if (intersect) {
                inside = !inside;
                crossings++;
            }
        }

        if (debug) {
            console.log(`      🔍 Ray crossings: ${crossings}`);
            console.log(`      🔍 Result: ${inside}`);
        }

        return inside;
    }

    highlightSelectedPins(selectedPins) {
        // Store selected pins for export functionality
        this.selectedPinsForExport = selectedPins;

        // Reset all pins to normal style
        this.houseData.forEach(house => {
            if (house.marker) {
                if (house.marker.setIcon) house.marker.setIcon(this.pinIcon);
                else if (house.marker.setStyle) house.marker.setStyle({ color: '#cc0000', fillColor: '#ff0000', radius: 4 });
            }
        });

        // Highlight selected pins
        selectedPins.forEach(pin => {
            if (pin.marker) {
                if (pin.marker.setIcon) pin.marker.setIcon(this.pinIconSelected);
                else if (pin.marker.setStyle) pin.marker.setStyle({ color: '#1f6feb', fillColor: '#1f6feb', radius: 6 });
            }
        });

        // Update the data table to show ONLY selected pins
        this.updateDataTableWithSelectedPins(selectedPins);

        // Scroll selected pins into view in the data table
        if (selectedPins.length > 0) {
            const firstSelected = selectedPins[0];
            this.scrollRowIntoView(firstSelected.id);
        }

        // Show export options if pins are selected
        this.showExportOptions(selectedPins.length > 0);
    }

    updateDataTableWithSelectedPins(selectedPins) {
        // We now rely on applyFilters to do the heavy lifting:
        // It detects this.selectedPinsForExport, restricts search to those pins,
        // updates the table header, and handles the "X selected" pin counts.
        this.applyFilters();
    }

    clearPinSelection() {
        // Restore original column default values if they were temporarily changed
        if (this.tempColumnStates && Object.keys(this.tempColumnStates).length > 0) {
            Object.keys(this.tempColumnStates).forEach(columnId => {
                const savedState = this.tempColumnStates[columnId];
                const columnIndex = this.customColumns.findIndex(col => col.id === Number(columnId));

                if (columnIndex !== -1) {
                    // Restore original default value and original name
                    this.customColumns[columnIndex] = {
                        ...this.customColumns[columnIndex],
                        name: savedState.originalName || this.customColumns[columnIndex].name,
                        defaultValue: savedState.originalDefaultValue
                    };
                }
            });

            // Save restored column definitions
            this.saveCustomColumns();

            // Clear temporary states
            this.tempColumnStates = {};

            console.log('✅ Restored original column default values');
        }

        // Reset all pins to normal style
        this.houseData.forEach(house => {
            if (house.marker) {
                if (house.marker.setIcon) house.marker.setIcon(this.pinIcon);
                else if (house.marker.setStyle) house.marker.setStyle({ color: '#cc0000', fillColor: '#ff0000', radius: 4 });
            }
        });

        // Clear selected pins array
        this.selectedPinsForExport = [];

        // Restore full table view
        this.updateDataTable();

        // Hide export options
        this.showExportOptions(false);

        // Update status
        this.updateStatus('Selection cleared. Column defaults restored. Showing all pins.');
    }

    showExportOptions(show) {
        // Create or update export options in the UI
        let exportContainer = document.getElementById('polygonExportContainer');

        if (show && this.selectedPinsForExport && this.selectedPinsForExport.length > 0) {
            if (!exportContainer) {
                exportContainer = document.createElement('div');
                exportContainer.id = 'polygonExportContainer';
                exportContainer.className = 'export-options-container';
                exportContainer.innerHTML = `
                    <div style="margin-bottom: 6px;">
                        <strong>Selected Pins (${this.selectedPinsForExport.length}):</strong>
                    </div>
                    <div class="export-options" style="display: grid; grid-template-columns: repeat(5, 1fr); gap: 4px;">
                        <button id="exportSelectedExcel" class="btn btn-small btn-primary" title="Export selected to Excel">📊 Excel</button>
                        <button id="exportSelectedCSV" class="btn btn-small btn-success" title="Export selected to CSV">📄 CSV</button>
                        <button id="exportSelectedOSM" class="btn btn-small btn-info" style="background-color: #6a1b9a; color: white;" title="Export selected to OSM">🗺️ OSM</button>
                        <button id="reuploadSelected" class="btn btn-small btn-secondary" title="Update selected pins">🔄 Reupload</button>
                        <button id="moveSelected" class="btn btn-small btn-info" title="Move selected pins as a group">⇄ Move</button>
                        <button id="deleteSelected" class="btn btn-small btn-danger" title="Delete selected pins">🗑️ Delete</button>
                        <button id="clearSelection" class="btn btn-small btn-warning" style="grid-column: span 2;" title="Clear selection">✖ Clear</button>
                    </div>
                `;

                // Insert after the polygon select button
                const polygonBtn = document.getElementById('polygonSelectMode');
                if (polygonBtn && polygonBtn.parentNode) {
                    polygonBtn.parentNode.parentNode.insertBefore(exportContainer, polygonBtn.parentNode.nextSibling);
                }

                // Add event listeners
                document.getElementById('exportSelectedExcel').addEventListener('click', () => {
                    this.downloadSelectedPinsAsExcel();
                });

                document.getElementById('exportSelectedCSV').addEventListener('click', () => {
                    this.downloadSelectedPinsAsCSV();
                });

                document.getElementById('exportSelectedOSM').addEventListener('click', () => {
                    this.exportOSM(true);
                });

                document.getElementById('reuploadSelected').addEventListener('click', () => {
                    this.reuploadSelectedPins();
                });

                document.getElementById('moveSelected').addEventListener('click', () => {
                    this.moveSelectedPins();
                });

                document.getElementById('deleteSelected').addEventListener('click', () => {
                    this.deleteSelectedPins();
                });

                document.getElementById('clearSelection').addEventListener('click', () => {
                    this.clearPinSelection();
                });
            }
        } else if (exportContainer) {
            exportContainer.remove();
        }
    }

    downloadSelectedPinsAsExcel() {
        if (!this.selectedPinsForExport || this.selectedPinsForExport.length === 0) {
            alert('No selected pins to export.');
            return;
        }

        // Prepare data for Excel
        const excelData = this.selectedPinsForExport.map(pin => {
            const data = {
                'House Name': pin.name || '',
                'Coordinates': `${pin.lat.toFixed(6)}, ${pin.lng.toFixed(6)}`
            };

            // Include street name if it exists
            if (pin.streetName) {
                data['Street Name'] = pin.streetName;
            }

            // Include custom column values using clean resolved values
            this.customColumns.forEach(column => {
                data[column.name] = this.getCustomColumnValue(pin, column);
            });

            return data;
        });

        // Create workbook and worksheet
        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.json_to_sheet(excelData);

        // Calculate column widths dynamically
        const colWidths = [
            { width: 20 }, // House Name column
            { width: 25 }, // Coordinates column
            { width: 25 }  // Street Name column
        ];

        // Add widths for custom columns
        this.customColumns.forEach(() => {
            colWidths.push({ width: 20 });
        });

        ws['!cols'] = colWidths;

        // Add worksheet to workbook
        XLSX.utils.book_append_sheet(wb, ws, 'Selected House Data');

        // Generate filename with timestamp
        const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
        const filename = `selected_cadastral_pins_${timestamp}.xlsx`;

        // Download file
        XLSX.writeFile(wb, filename);

        this.updateStatus(`Excel file downloaded: ${filename} (${this.selectedPinsForExport.length} selected pins)`);
    }

    downloadSelectedPinsAsCSV() {
        if (!this.selectedPinsForExport || this.selectedPinsForExport.length === 0) {
            alert('No selected pins to export.');
            return;
        }

        const formatCsvField = (val) => {
            if (val === null || val === undefined) return '""';
            const str = String(val);
            if (str.includes(',') || str.includes('"') || str.includes('\n')) {
                return `"${str.replace(/"/g, '""')}"`;
            }
            return str;
        };

        // Prepare CSV header with custom columns
        const headers = ['House Name', 'Coordinates', 'Street Name'];
        this.customColumns.forEach(column => {
            headers.push(column.name);
        });
        let csvContent = headers.map(formatCsvField).join(',') + '\n';

        this.selectedPinsForExport.forEach(pin => {
            const row = [
                pin.name || '',
                `${pin.lat.toFixed(6)}, ${pin.lng.toFixed(6)}`,
                pin.streetName || ''
            ];

            // Add custom column values using clean resolved values
            this.customColumns.forEach(column => {
                row.push(this.getCustomColumnValue(pin, column));
            });

            csvContent += row.map(formatCsvField).join(',') + '\n';
        });

        // Create download link
        const blob = new Blob(['\ufeff', csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');

        // Generate filename with timestamp
        const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
        const filename = `selected_cadastral_pins_${timestamp}.csv`;

        link.setAttribute('href', url);
        link.setAttribute('download', filename);
        link.style.visibility = 'hidden';

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        this.updateStatus(`CSV file downloaded: ${filename} (${this.selectedPinsForExport.length} selected pins)`);
    }

    moveSelectedPins() {
        if (!this.selectedPinsForExport || this.selectedPinsForExport.length === 0) {
            alert('No selected pins to move.');
            return;
        }

        // Store initial positions for potential undo
        this.initialPinPositions = {};
        this.selectedPinsForExport.forEach(pin => {
            this.initialPinPositions[pin.id] = { lat: pin.lat, lng: pin.lng };
        });

        // Calculate centroid of selected pins
        let totalLat = 0;
        let totalLng = 0;
        this.selectedPinsForExport.forEach(pin => {
            totalLat += pin.lat;
            totalLng += pin.lng;
        });

        const centroidLat = totalLat / this.selectedPinsForExport.length;
        const centroidLng = totalLng / this.selectedPinsForExport.length;
        this.moveCentroid = { lat: centroidLat, lng: centroidLng };

        // Change cursor to indicate move mode
        document.body.style.cursor = 'move';

        // Add a temporary marker at the centroid to show where to drag from
        if (this.moveCentroidMarker) {
            this.map.removeLayer(this.moveCentroidMarker);
        }

        this.moveCentroidMarker = L.marker([centroidLat, centroidLng], {
            draggable: true,
            icon: L.icon({
                iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-green.png',
                iconSize: [25, 41],
                iconAnchor: [12, 41],
                popupAnchor: [1, -34]
            })
        }).addTo(this.map);

        this.moveCentroidMarker.bindTooltip('Drag to move selected pins', {
            permanent: true,
            direction: 'top'
        }).openTooltip();

        // Store initial centroid position
        this.initialCentroid = { lat: centroidLat, lng: centroidLng };

        // Add drag event listeners to the centroid marker
        this.moveCentroidMarker.on('dragstart', () => {
            this.isMoving = true;
            document.body.style.cursor = 'grabbing';
        });

        this.moveCentroidMarker.on('drag', (e) => {
            if (!this.isMoving) return;

            // Calculate the offset from the initial centroid position
            const latOffset = e.target.getLatLng().lat - this.initialCentroid.lat;
            const lngOffset = e.target.getLatLng().lng - this.initialCentroid.lng;

            // Move each selected pin by the same offset
            this.selectedPinsForExport.forEach(pin => {
                const house = this.houseData.find(h => h.id === pin.id);
                if (house) {
                    // Calculate new position based on initial position + offset
                    const initialPos = this.initialPinPositions[pin.id];
                    const newLat = initialPos.lat + latOffset;
                    const newLng = initialPos.lng + lngOffset;

                    // Update marker position
                    house.marker.setLatLng([newLat, newLng]);

                    // Update data
                    house.lat = newLat;
                    house.lng = newLng;

                    // Update tooltip
                    house.marker.getTooltip().setLatLng([newLat, newLng]);
                }
            });
        });

        this.moveCentroidMarker.on('dragend', () => {
            this.isMoving = false;
            document.body.style.cursor = '';

            // Remove the centroid marker
            if (this.moveCentroidMarker) {
                this.map.removeLayer(this.moveCentroidMarker);
                this.moveCentroidMarker = null;
            }

            // Update UI
            this.updateDataTable();
            this.updateStatus(`Moved ${this.selectedPinsForExport.length} selected pins. Coordinates updated.`);

            // Save changes
            this.savePins();
        });

        // Add ESC key listener to cancel move
        this.moveKeyListener = (e) => {
            if (e.key === 'Escape') {
                this.cancelMoveSelectedPins();
            }
        };
        document.addEventListener('keydown', this.moveKeyListener);

        // Update UI
        this.updateStatus(`Moving ${this.selectedPinsForExport.length} selected pins. Drag the green marker to move. Press ESC to cancel.`);
    }

    cancelMoveSelectedPins() {
        // Reset cursor
        document.body.style.cursor = '';

        // Remove ESC key listener
        if (this.moveKeyListener) {
            document.removeEventListener('keydown', this.moveKeyListener);
            this.moveKeyListener = null;
        }

        // Reset move state
        this.isMoving = false;

        // Remove the centroid marker
        if (this.moveCentroidMarker) {
            this.map.removeLayer(this.moveCentroidMarker);
            this.moveCentroidMarker = null;
        }

        // Restore initial positions if they exist
        if (this.initialPinPositions) {
            this.selectedPinsForExport.forEach(pin => {
                const initialPos = this.initialPinPositions[pin.id];
                if (initialPos) {
                    const house = this.houseData.find(h => h.id === pin.id);
                    if (house) {
                        // Restore marker position
                        house.marker.setLatLng([initialPos.lat, initialPos.lng]);

                        // Update data
                        house.lat = initialPos.lat;
                        house.lng = initialPos.lng;

                        // Update tooltip
                        house.marker.getTooltip().setLatLng([initialPos.lat, initialPos.lng]);
                    }
                }
            });

            // Clear initial positions
            this.initialPinPositions = null;
        }

        // Update UI
        this.updateDataTable();
        this.updateStatus('Move operation cancelled. Pin positions restored.');
    }

    deleteSelectedPins() {
        if (!this.selectedPinsForExport || this.selectedPinsForExport.length === 0) {
            alert('No selected pins to delete.');
            return;
        }

        if (!confirm(`Are you sure you want to delete ${this.selectedPinsForExport.length} selected pins?`)) {
            return;
        }

        // Delete each selected pin
        this.selectedPinsForExport.forEach(pin => {
            const houseIndex = this.houseData.findIndex(house => String(house.id) === String(pin.id) || house.id == pin.id);
            if (houseIndex !== -1) {
                const house = this.houseData[houseIndex];

                // Remove marker from map
                if (house.marker) {
                    this.map.removeLayer(house.marker);
                }

                // Remove from data array
                this.houseData.splice(houseIndex, 1);

                // Safety: if deleted name was the current quick carry or range carry, clear carries to avoid stale seeding
                if (this.quickCarry && this.quickCarry.name === house.name) {
                    this.quickCarry = null;
                }
                if (this.rangeCarry && this.rangeCarry.name === house.name) {
                    // Keep anchor if still valid; otherwise reset
                    this.rangeCarry = null;
                    this.rangeHasSecond = false;
                    if (this.rangeFillMode) {
                        this.rangeStart = null;
                        this.clearRangeGuide();
                    }
                }
            }
        });

        // Update UI
        this.updateDataTable();
        this.updateStatus(`Deleted ${this.selectedPinsForExport.length} selected pins`);

        // Clear selection
        this.clearPinSelection();

        // Save changes
        this.savePins();
    }

    async reuploadSelectedPins() {
        if (!this.selectedPinsForExport || this.selectedPinsForExport.length === 0) {
            alert('No selected pins to reupload.');
            return;
        }

        const confirmMessage = this.streetNameCaptureMode
            ? `Reupload ${this.selectedPinsForExport.length} selected pins with fresh street names?`
            : `Reupload ${this.selectedPinsForExport.length} selected pins (street names will be preserved)?`;

        if (!confirm(confirmMessage)) {
            return;
        }

        this.updateStatus(`Starting reupload of ${this.selectedPinsForExport.length} selected pins...`);

        // Capture existing pin data (including osmId and importedFromFile flag)
        const pinsToReupload = this.selectedPinsForExport.map(pin => ({
            id: pin.id,
            name: pin.name,
            lat: pin.lat,
            lng: pin.lng,
            osmId: pin.osmId || null,
            importedFromFile: pin.importedFromFile || false,
            customData: pin.customData ? { ...pin.customData } : {},
            // Preserve street name only if street name mode is NOT active
            streetName: this.streetNameCaptureMode ? null : (pin.streetName || null),
            createdAt: pin.createdAt || Date.now(),
            isFromGeoTiff: pin.isFromGeoTiff || false
        }));

        // Remove the original pins from the map and data using loose string matching
        const originalPinIds = new Set(this.selectedPinsForExport.map(pin => String(pin.id)));

        // Remove markers from map
        this.selectedPinsForExport.forEach(pin => {
            const house = this.houseData.find(h => String(h.id) === String(pin.id) || h.id == pin.id);
            if (house && house.marker) {
                this.map.removeLayer(house.marker);
            }
        });

        // Remove from data arrays
        this.houseData = this.houseData.filter(house => !originalPinIds.has(String(house.id)));
        this.filteredHouseData = this.filteredHouseData.filter(house => !originalPinIds.has(String(house.id)));

        // Clear selection
        this.selectedPinsForExport = [];
        this.showExportOptions(false);

        // Re-add pins with fresh data
        let reuploadedCount = 0;
        let errorCount = 0;

        for (const pinData of pinsToReupload) {
            try {
                // Add the pin back (this will trigger street name capture if mode is active)
                // Use skipDefaults = true to preserve original customData and imported status
                const newPin = this.addHousePin(
                    { lat: pinData.lat, lng: pinData.lng },
                    pinData.name,
                    pinData.isFromGeoTiff,
                    true, // Skip save to prevent individual saves
                    true  // Skip defaults so original customData is not clobbered
                );

                if (newPin) {
                    // Restore original ID
                    if (pinData.id) newPin.id = pinData.id;

                    // Restore OSM ID if exists
                    if (pinData.osmId) newPin.osmId = pinData.osmId;

                    // Restore importedFromFile flag
                    if (pinData.importedFromFile) newPin.importedFromFile = true;

                    // Restore custom data
                    if (pinData.customData && Object.keys(pinData.customData).length > 0) {
                        newPin.customData = pinData.customData;
                    }

                    // Restore street name if street name mode is NOT active
                    if (!this.streetNameCaptureMode && pinData.streetName) {
                        newPin.streetName = pinData.streetName;
                    }

                    // Preserve creation time
                    newPin.createdAt = pinData.createdAt;

                    reuploadedCount++;

                    // Small delay to prevent overwhelming the street name API
                    if (this.streetNameCaptureMode) {
                        await new Promise(resolve => setTimeout(resolve, 100));
                    }
                } else {
                    errorCount++;
                }
            } catch (error) {
                console.error('Error reuploading pin:', pinData.name, error);
                errorCount++;
            }
        }

        // Update UI and save
        this.updateDataTable();
        this.savePins();

        // Final status update
        const streetNameStatus = this.streetNameCaptureMode ? ' with updated street names' : '';
        this.updateStatus(`Successfully reuploaded ${reuploadedCount} pins${streetNameStatus}${errorCount > 0 ? ` (${errorCount} errors)` : ''}`);

        // Clear any remaining selection state
        this.clearPinSelection();
    }

    // ===== ROAD AREA SELECTION MODE =====

    toggleRoadAreaSelectionMode() {
        // Disable polygon select mode if active
        if (this.polygonSelectMode) {
            this.updateStatus('⚠️ Disabling Pin Polygon Select mode first...');
            this.togglePolygonSelectMode(); // Turn off polygon select mode
        }

        // Disable road polygon select mode if active
        if (this.roadPolygonSelectMode) {
            this.updateStatus('⚠️ Disabling Road Polygon Select mode first...');
            this.toggleRoadPolygonSelectMode(); // Turn off road polygon mode
        }

        this.roadAreaSelectionMode = !this.roadAreaSelectionMode;
        const btn = document.getElementById('importOSMRoadsPolygonBtn');

        if (this.roadAreaSelectionMode) {
            // Enable polygon drawing mode for road import
            btn.classList.remove('btn-primary');
            btn.classList.add('btn-success');
            btn.textContent = '🔷 Drawing...';

            // Initialize the feature group for drawn items
            if (!this.roadAreaDrawnItems) {
                this.roadAreaDrawnItems = new L.FeatureGroup();
                this.map.addLayer(this.roadAreaDrawnItems);
            }

            // Initialize the draw control
            if (!this.roadAreaDrawControl) {
                this.roadAreaDrawControl = new L.Control.Draw({
                    edit: {
                        featureGroup: this.roadAreaDrawnItems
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
                                color: '#2196F3',
                                weight: 3,
                                opacity: 0.8,
                                fillOpacity: 0.15,
                                dashArray: '10,10'
                            }
                        },
                        rectangle: true,
                        rectangleOptions: {
                            shapeOptions: {
                                color: '#2196F3',
                                weight: 3,
                                opacity: 0.8,
                                fillOpacity: 0.15
                            }
                        },
                        circle: false,
                        marker: false,
                        circlemarker: false
                    }
                });
                this.map.addControl(this.roadAreaDrawControl);
            }

            // Store the event handler so we can remove it later
            this.roadAreaCreatedHandler = (e) => {
                // Only handle if road area selection mode is active and drawnItems exists
                if (!this.roadAreaSelectionMode || !this.roadAreaDrawnItems) return;

                const layer = e.layer;
                this.roadAreaDrawnItems.addLayer(layer);

                // Get the polygon coordinates
                if (e.layerType === 'polygon' || e.layerType === 'rectangle') {
                    const polygon = layer.toGeoJSON();
                    this.importOSMRoadsFromPolygon(polygon);
                }
            };

            // Add event listener for when a polygon is created
            this.map.on(L.Draw.Event.CREATED, this.roadAreaCreatedHandler);

            this.updateStatus('🔷 Road Area Selection: Draw a polygon or rectangle to define the import area. The polygon will remain visible.');
        } else {
            // Disable polygon drawing mode
            btn.classList.remove('btn-success');
            btn.classList.add('btn-primary');
            btn.textContent = '🔷 Area';

            // Remove the event handler
            if (this.roadAreaCreatedHandler) {
                this.map.off(L.Draw.Event.CREATED, this.roadAreaCreatedHandler);
                this.roadAreaCreatedHandler = null;
            }

            // Remove the draw control
            if (this.roadAreaDrawControl) {
                this.map.removeControl(this.roadAreaDrawControl);
                this.roadAreaDrawControl = null;
            }

            // Remove the drawn items
            if (this.roadAreaDrawnItems) {
                this.map.removeLayer(this.roadAreaDrawnItems);
                this.roadAreaDrawnItems = null;
            }

            this.updateStatus('Road Area Selection Mode deactivated.');
        }
    }

    async importOSMRoadsFromPolygon(polygon) {
        try {
            this.updateStatus('Importing roads from selected area...');

            // Get bounding box of the polygon
            const coordinates = polygon.geometry.coordinates[0];

            // Debug: Log polygon info
            console.log('🔷 Polygon coordinates:', coordinates.length, 'points');
            console.log('🔷 First coordinate (should be [lon, lat]):', coordinates[0]);
            console.log('🔷 Second coordinate:', coordinates[1]);

            let minLat = Infinity, maxLat = -Infinity;
            let minLon = Infinity, maxLon = -Infinity;

            coordinates.forEach(coord => {
                const [lon, lat] = coord;
                minLat = Math.min(minLat, lat);
                maxLat = Math.max(maxLat, lat);
                minLon = Math.min(minLon, lon);
                maxLon = Math.max(maxLon, lon);
            });

            console.log('🔷 Bounding box:', { minLat, maxLat, minLon, maxLon });
            console.log('🔷 Bounding box check - Lat range:', minLat, 'to', maxLat, '(should be ~14.7)');
            console.log('🔷 Bounding box check - Lon range:', minLon, 'to', maxLon, '(should be ~-17.4)');

            // Overpass API query for the polygon area
            const query = `
                [out:json][timeout:90];
                (
                  way["highway"](${minLat},${minLon},${maxLat},${maxLon});
                );
                out body;
                >;
                out skel qt;
            `;

            // Try multiple Overpass API instances
            const overpassUrls = [
                'https://overpass-api.de/api/interpreter',
                'https://overpass.kumi.systems/api/interpreter',
                'https://overpass.openstreetmap.fr/api/interpreter'
            ];

            let data = null;
            for (let attempt = 0; attempt < overpassUrls.length; attempt++) {
                try {
                    const url = overpassUrls[attempt];
                    this.updateStatus(`Fetching roads from area (attempt ${attempt + 1}/${overpassUrls.length})...`);

                    const controller = new AbortController();
                    const timeoutId = setTimeout(() => controller.abort(), 90000);

                    const response = await fetch(url, {
                        method: 'POST',
                        body: 'data=' + encodeURIComponent(query),
                        signal: controller.signal
                    });

                    clearTimeout(timeoutId);

                    if (response.ok) {
                        data = await response.json();
                        break;
                    } else if (response.status === 504 || response.status === 429) {
                        if (attempt < overpassUrls.length - 1) {
                            await new Promise(resolve => setTimeout(resolve, 2000));
                        }
                        continue;
                    } else {
                        throw new Error(`Overpass API error: ${response.status}`);
                    }
                } catch (error) {
                    if (attempt === overpassUrls.length - 1) throw error;
                }
            }

            if (!data) {
                throw new Error('Failed to fetch data from all Overpass API servers');
            }

            // Filter roads to only include those inside the polygon
            const nodes = {};
            data.elements.forEach(el => {
                if (el.type === 'node') {
                    nodes[el.id] = { lat: el.lat, lon: el.lon, id: el.id, osmId: el.id };
                }
            });

            const ways = data.elements.filter(el => el.type === 'way');
            let importedCount = 0;
            let filteredCount = 0;
            let skippedCount = 0;

            console.log(`🔷 Processing ${ways.length} ways from Overpass API`);
            console.log(`🔷 Polygon has ${coordinates.length} vertices`);
            console.log(`🔷 First polygon vertex: [${coordinates[0][0]}, ${coordinates[0][1]}]`);
            console.log(`🔷 Last polygon vertex: [${coordinates[coordinates.length - 1][0]}, ${coordinates[coordinates.length - 1][1]}]`);
            console.log(`🔷 All polygon vertices:`, coordinates.map(c => `[${c[0].toFixed(6)}, ${c[1].toFixed(6)}]`).join(', '));

            // Check if polygon is closed (GeoJSON standard)
            const isClosed = coordinates.length > 3 &&
                coordinates[0][0] === coordinates[coordinates.length - 1][0] &&
                coordinates[0][1] === coordinates[coordinates.length - 1][1];
            console.log(`🔷 Polygon is closed (first = last):`, isClosed);

            // Extract polygon coordinates for point-in-polygon check
            const polygonCoords = coordinates;

            // Calculate polygon bounding box for reference
            const polyMinLat = Math.min(...coordinates.map(c => c[1]));
            const polyMaxLat = Math.max(...coordinates.map(c => c[1]));
            const polyMinLon = Math.min(...coordinates.map(c => c[0]));
            const polyMaxLon = Math.max(...coordinates.map(c => c[0]));
            console.log(`🔷 Polygon bbox: lat [${polyMinLat}, ${polyMaxLat}], lon [${polyMinLon}, ${polyMaxLon}]`);

            let debugCount = 0;

            // PRE-CALCULATE BATCH CONTEXT for Global Avoidance
            // We need all roads in the batch to be visible to each other during optimal point calculation
            // This prevents "first mover" blindness where Road A ignores parallel Road B simply because B isn't imported yet.
            const batchRoads = ways.map(w => {
                if (!w.nodes || w.nodes.length < 2) return null;
                const wNodes = w.nodes.map(nid => nodes[nid]).filter(n => n);
                if (wNodes.length < 2) return null;
                return { nodes: wNodes, name: w.tags?.name };
            }).filter(r => r);

            // Combine existing roads with batch roads
            // Note: This includes 'self' in batchRoads, but calculateRoadPointAtPercentage handles self-exclusion.
            const allContextRoads = [...this.osmRoadData, ...batchRoads];

            for (const way of ways) {
                if (!way.nodes || way.nodes.length < 2) continue;

                // Get valid nodes for this road first
                const validNodes = way.nodes.map(nodeId => nodes[nodeId]).filter(n => n);
                if (validNodes.length === 0) continue;

                // Calculate point at 38% of road length with smart collision avoidance (along road)
                // Usng 'allContextRoads' ensures we avoid ALL roads, including those currently being imported
                const roadPoint = this.calculateRoadPointAtPercentage(validNodes, 0.38, allContextRoads, way.tags?.name);
                const centerLat = roadPoint.lat;
                const centerLon = roadPoint.lon;

                // Log if collision avoidance was applied
                if (roadPoint.avoided) {
                    console.log(`🔄 ${way.tags?.name || 'Unnamed'}: Moved from ${roadPoint.originalPercent.toFixed(0)}% to ${roadPoint.newPercent.toFixed(0)}%`);
                }

                // Debug first 5 roads
                if (debugCount < 5) {
                    console.log(`🔷 Road ${debugCount + 1}:`);
                    console.log(`   Name: ${way.tags?.name || 'Unnamed'}`);
                    console.log(`   Center: [lon: ${centerLon.toFixed(6)}, lat: ${centerLat.toFixed(6)}]`);
                    console.log(`   In bbox: lat ${centerLat >= polyMinLat && centerLat <= polyMaxLat}, lon ${centerLon >= polyMinLon && centerLon <= polyMaxLon}`);

                    // Manual test for first road
                    if (debugCount === 0) {
                        console.log(`   🧪 Manual polygon test for Road 1:`);
                        console.log(`      Point: [${centerLon}, ${centerLat}]`);
                        console.log(`      Polygon vertices: ${polygonCoords.length}`);
                        console.log(`      Testing with isPointInPolygon...`);
                    }
                }

                // PROPER POLYGON FILTERING: Check if road intersects with polygon
                // Check if center point OR any node is inside the polygon
                const useDebug = debugCount === 0; // Debug first road only
                let isInside = this.isPointInPolygon([centerLon, centerLat], polygonCoords, useDebug);

                // If center is not inside, check if any node is inside (for roads crossing the polygon)
                if (!isInside) {
                    for (const node of validNodes) {
                        if (this.isPointInPolygon([node.lon, node.lat], polygonCoords)) {
                            isInside = true;
                            break;
                        }
                    }
                }

                // Debug first 5 checks
                if (debugCount < 5) {
                    console.log(`   isInside result: ${isInside}`);
                    debugCount++;
                }

                if (isInside) {
                    // Check if road already exists by physical geometry (only if prevention is enabled)
                    const isDuplicate = this.preventDuplicateImport && this.isRoadGeometryDuplicate(validNodes, this.osmRoadData);

                    if (!isDuplicate) {
                        // LOGIC: Name Handling based on Auto-Capture settings
                        // 1. Scenario A (Auto-Capture OFF): Keep OSM Name.
                        // 2. Scenario B (Auto-Capture ON, Skip Dups OFF): Discard OSM Name (Force Yandex).
                        // 3. Scenario C (Auto-Capture ON, Skip Dups ON): Keep OSM Name, fill gaps with Yandex.

                        let initialName = way.tags?.name || 'Unnamed Road';

                        // Scenario B: Force strict Auto-Capture (ignore OSM name) if Skip Duplicates is OFF
                        if (this.osmStreetNameCaptureActive && !this.preventDuplicateImport) {
                            initialName = 'Unnamed Road';
                        }

                        // Extract way metadata attributes (version, timestamp, changeset, user, uid, etc.)
                        const wayAttributes = {};
                        ['timestamp', 'version', 'changeset', 'user', 'uid'].forEach(key => {
                            if (way[key] !== undefined && way[key] !== null) {
                                wayAttributes[key] = String(way[key]);
                            }
                        });

                        // Create complete road data structure (same as viewport import)
                        const roadData = {
                            id: way.id,
                            osmId: way.id,
                            name: initialName,
                            osmOriginalName: way.tags?.name || 'Unnamed Road', // Always preserve true original for reference
                            type: way.tags?.highway || 'road',
                            lat: centerLat,
                            lon: centerLon,
                            tags: way.tags || {}, // Preserve ALL original OSM tags
                            originalTags: JSON.parse(JSON.stringify(way.tags || {})), // Backup of original tags
                            wayAttributes: wayAttributes,
                            nodes: validNodes,
                            yandexStreetName: way.tags?.['name:yandex'] || null,
                            selected: false
                        };

                        this.osmRoadData.push(roadData);
                        this.addOSMRoadMarker(roadData);
                        importedCount++;

                        // Fetch street name via Yandex if capture is active
                        if (this.osmStreetNameCaptureActive) {
                            // Scenario C: Hybrid Mode (Auto-Capture ON + Skip Duplicates ON)
                            // If we already have a name (from OSM), DO NOT overwrite it with Yandex.
                            const alreadyHasName = roadData.name && roadData.name !== 'Unnamed Road';
                            const shouldSkipFetch = this.preventDuplicateImport && alreadyHasName;

                            if (!shouldSkipFetch) {
                                await this.fetchStreetNameForRoad(roadData);
                            } else {
                                // console.log(`   🛡️ Keeping existing OSM name: "${roadData.name}"`);
                            }

                            // Update table every 10 roads to show progress
                            if (importedCount % 10 === 0) {
                                this.updateOSMRoadTable();
                            }
                        }
                    } else {
                        // Road already exists (geometry match), skip it
                        skippedCount++;
                        console.log(`🛡️ Skipping duplicate road: ${way.tags?.name || 'Unnamed'} (geometry overlaps with existing road)`);
                    }
                } else {
                    filteredCount++;
                }
            }

            console.log(`🔷 Filtering complete: ${importedCount} roads inside polygon, ${filteredCount} roads filtered out, ${skippedCount} duplicates skipped`);

            // Final table update with duplicate detection and color assignment
            this.updateAllRoadColors(); // CRITICAL: Detect duplicates and assign colors
            this.updateOSMRoadTable();
            this.updateOSMRoadCount();

            // Show detailed status with duplicate info and filtering stats
            const duplicateInfo = this.detectDuplicateNames();
            const duplicateCount = duplicateInfo.size;

            let statusMsg = `✅ Imported ${importedCount} roads from polygon area`;
            if (this.preventDuplicateImport && skippedCount > 0) {
                statusMsg += ` (${skippedCount} duplicates skipped`;
                if (filteredCount > 0) {
                    statusMsg += `, ${filteredCount} outside polygon)`;
                } else {
                    statusMsg += `)`;
                }
            } else if (filteredCount > 0) {
                statusMsg += ` (${filteredCount} roads outside polygon filtered out)`;
            }
            if (duplicateCount > 0) {
                statusMsg += ` - ${duplicateCount} duplicate names detected`;
            }
            this.updateStatus(statusMsg);

            // Keep the polygon visible so user can see the import area
            // Automatically deactivate drawing mode but keep polygon
            const btn = document.getElementById('importOSMRoadsPolygonBtn');
            if (btn) {
                btn.classList.remove('btn-success');
                btn.classList.add('btn-primary');
                btn.textContent = '🔷 Area';
            }

            // Remove draw control but keep the polygon
            if (this.roadAreaDrawControl) {
                this.map.removeControl(this.roadAreaDrawControl);
                this.roadAreaDrawControl = null;
            }

            this.roadAreaSelectionMode = false;

        } catch (error) {
            console.error('Error importing roads from polygon:', error);

            // Provide helpful error message
            let userMessage = error.message;
            if (error.message.includes('504') || error.message.includes('timed out')) {
                userMessage = '⏱️ Request timed out. The area may be too large. Try a smaller polygon.';
            } else if (error.message.includes('429')) {
                userMessage = '⚠️ Rate limited by Overpass API. Please wait a few minutes before trying again.';
            } else if (error.message.includes('network') || error.message.includes('fetch')) {
                userMessage = '🌐 Network error. Check your internet connection and try again.';
            }

            this.updateStatus(`❌ Error importing roads: ${userMessage}`, true);
        }
    }

    // ===== ADMINISTRATIVE BOUNDARY SEARCH & IMPORT =====

    toggleRoadImportBoundaryMode() {
        const panel = document.getElementById('boundarySearchPanel');
        const btn = document.getElementById('importOSMRoadsBoundaryBtn');

        if (panel.style.display === 'none' || !panel.style.display) {
            // Disable other polygon modes if active (mutual exclusion)
            if (this.polygonSelectMode) {
                this.updateStatus('⚠️ Disabling Pin Polygon Select mode first...');
                this.togglePolygonSelectMode();
            }

            if (this.roadAreaSelectionMode) {
                this.updateStatus('⚠️ Disabling Road Area Selection mode first...');
                this.toggleRoadAreaSelectionMode();
            }

            if (this.roadPolygonSelectMode) {
                this.updateStatus('⚠️ Disabling Road Polygon Select mode first...');
                this.toggleRoadPolygonSelectMode();
            }

            // Show search panel
            panel.style.display = 'block';
            btn.classList.remove('btn-primary');
            btn.classList.add('btn-success');
            btn.textContent = '🏘️ Searching...';

            // Focus on search input
            document.getElementById('boundarySearchInput').focus();

            this.updateStatus('🏘️ Enter an administrative boundary name to search (e.g., Commune de Yoff, Sicap Liberté)');
        } else {
            // Hide search panel
            this.cancelRoadImportBoundarySearch();
        }
    }

    cancelRoadImportBoundarySearch() {
        const panel = document.getElementById('boundarySearchPanel');
        const btn = document.getElementById('importOSMRoadsBoundaryBtn');
        const resultsDiv = document.getElementById('boundarySearchResults');
        const confirmPanel = document.getElementById('boundaryConfirmPanel');

        panel.style.display = 'none';
        resultsDiv.style.display = 'none';
        resultsDiv.innerHTML = '';
        confirmPanel.style.display = 'none';

        btn.classList.remove('btn-success');
        btn.classList.add('btn-primary');
        btn.textContent = '🏘️ Boundary';

        // Clear boundary polygon if exists
        this.clearRoadImportBoundary();

        this.updateStatus('Boundary search cancelled');
    }

    async searchRoadImportBoundary() {
        const searchInput = document.getElementById('boundarySearchInput');
        const searchQuery = searchInput.value.trim();

        if (!searchQuery) {
            alert('Please enter a boundary name to search');
            return;
        }

        this.updateStatus(`🔍 Searching for "${searchQuery}"...`);

        try {
            // Use Nominatim API to search for administrative boundaries
            const nominatimUrl = `https://nominatim.openstreetmap.org/search?` +
                `q=${encodeURIComponent(searchQuery)}` +
                `&format=json` +
                `&polygon_geojson=1` +
                `&addressdetails=1` +
                `&limit=10`;

            const response = await fetch(nominatimUrl, {
                headers: {
                    'User-Agent': 'CadastralMappingApp/1.0'
                }
            });

            if (!response.ok) {
                throw new Error(`Nominatim API error: ${response.status}`);
            }

            const results = await response.json();

            if (!results || results.length === 0) {
                this.updateStatus(`❌ No results found for "${searchQuery}"`);
                alert(`No administrative boundaries found for "${searchQuery}".\n\nTry:\n• Different spelling\n• More specific name\n• Adding "Commune de" or "Quartier"`);
                return;
            }

            // Display results
            this.displayRoadImportBoundaryResults(results);

        } catch (error) {
            console.error('Error searching boundary:', error);
            this.updateStatus(`❌ Error searching: ${error.message}`, true);
            alert(`Error searching for boundary:\n${error.message}\n\nPlease try again.`);
        }
    }

    displayRoadImportBoundaryResults(results) {
        const resultsDiv = document.getElementById('boundarySearchResults');
        resultsDiv.innerHTML = '';
        resultsDiv.style.display = 'block';

        this.updateStatus(`✅ Found ${results.length} results. Click one to preview.`);

        results.forEach((result, index) => {
            const resultItem = document.createElement('div');
            resultItem.style.cssText = 'padding: 8px; border-bottom: 1px solid #eee; cursor: pointer; font-size: 11px;';
            resultItem.innerHTML = `
                <div style="font-weight: 600; color: #2c3e50;">${result.display_name}</div>
                <div style="color: #7f8c8d; font-size: 10px; margin-top: 2px;">
                    ${result.type} • ${result.class}
                </div>
            `;

            resultItem.addEventListener('mouseenter', () => {
                resultItem.style.background = '#e3f2fd';
            });

            resultItem.addEventListener('mouseleave', () => {
                resultItem.style.background = 'white';
            });

            resultItem.addEventListener('click', () => {
                this.selectRoadImportBoundary(result);
            });

            resultsDiv.appendChild(resultItem);
        });
    }

    selectRoadImportBoundary(boundaryData) {
        // Clear previous boundary if exists
        this.clearRoadImportBoundary();

        // Check if boundary has polygon geometry
        const geojson = boundaryData.geojson;

        // Handle Point geometry (e.g. "Unite 14" returned as a place node)
        if (geojson && geojson.type === 'Point') {
            this.selectedBoundaryData = boundaryData;

            // Create a circle around the point (Radius Fallback)
            const lat = geojson.coordinates[1];
            const lon = geojson.coordinates[0];
            const radius = 500; // Default 500m radius

            // Draw circle
            this.boundaryLayer = L.circle([lat, lon], {
                radius: radius,
                color: '#ffc107',
                weight: 2,
                opacity: 0.8,
                fillOpacity: 0.1,
                dashArray: '5,5'
            }).addTo(this.map);

            this.map.fitBounds(this.boundaryLayer.getBounds());

            // Show confirmation
            document.getElementById('boundarySearchResults').style.display = 'none';
            document.getElementById('boundaryConfirmPanel').style.display = 'block';
            document.getElementById('selectedBoundaryName').textContent = boundaryData.display_name + ` (Radius: ${radius}m)`;
            this.updateStatus(`✅ Selected "${boundaryData.display_name}" (Point). Using ${radius}m radius search.`);
            return;
        }

        if (!boundaryData.geojson || !boundaryData.geojson.coordinates) {
            alert('This boundary does not have polygon data and is not a valid point. Please select another result.');
            return;
        }

        // Store boundary data
        this.selectedBoundaryData = boundaryData;

        // Draw boundary on map
        // const geojson = boundaryData.geojson; // Already defined above

        // Create Leaflet layer from GeoJSON
        this.boundaryLayer = L.geoJSON(geojson, {
            style: {
                color: '#ffc107',
                weight: 3,
                opacity: 0.8,
                fillOpacity: 0.1,
                dashArray: '10,5'
            }
        }).addTo(this.map);

        // Zoom to boundary
        this.map.fitBounds(this.boundaryLayer.getBounds(), { padding: [50, 50] });

        // Hide search results, show confirm panel
        document.getElementById('boundarySearchResults').style.display = 'none';
        document.getElementById('boundaryConfirmPanel').style.display = 'block';
        document.getElementById('selectedBoundaryName').textContent = boundaryData.display_name;

        this.updateStatus(`✅ Boundary selected: ${boundaryData.display_name}. Click "Import Roads" to proceed.`);
    }

    clearRoadImportBoundary() {
        if (this.boundaryLayer) {
            this.map.removeLayer(this.boundaryLayer);
            this.boundaryLayer = null;
        }
        this.selectedBoundaryData = null;

        const confirmPanel = document.getElementById('boundaryConfirmPanel');
        if (confirmPanel) {
            confirmPanel.style.display = 'none';
        }
    }

    async confirmRoadImportBoundary() {
        if (!this.selectedBoundaryData || !this.boundaryLayer) {
            alert('No boundary selected. Please search and select a boundary first.');
            return;
        }

        const boundaryName = this.selectedBoundaryData.display_name;
        this.updateStatus(`📥 Importing roads from ${boundaryName}...`);

        try {
            // Get the GeoJSON geometry
            const geojson = this.selectedBoundaryData.geojson;

            // Convert to format expected by importOSMRoadsFromPolygon
            let polygon;

            if (geojson.type === 'Point') {
                // Handle Point Import with Circle Logic
                // We construct a pseudo-polygon (bounding box of the circle) or modify import logic to accept bbox.
                // For 'importOSMRoadsFromPolygon' it expects a GeoJSON Polygon.
                // Let's create a rectangular Polygon approximating the circle's bbox for the API query.

                // Radius in degrees (approx)
                // 1 deg lat ~= 111km. 500m = 0.5km. 
                // 0.5 / 111 = 0.0045 deg
                const lat = geojson.coordinates[1];
                const lon = geojson.coordinates[0];
                const radiusDeg = 0.005;

                const minLat = lat - radiusDeg;
                const maxLat = lat + radiusDeg;
                const minLon = lon - radiusDeg;
                const maxLon = lon + radiusDeg;

                // Construct a box polygon
                polygon = {
                    geometry: {
                        coordinates: [[
                            [minLon, minLat],
                            [maxLon, minLat],
                            [maxLon, maxLat],
                            [minLon, maxLat],
                            [minLon, minLat]
                        ]]
                    }
                };
                this.updateStatus(`📥 Importing roads around ${boundaryName} (Radius search)...`);
            } else if (geojson.type === 'Polygon') {
                polygon = {
                    geometry: {
                        coordinates: geojson.coordinates
                    }
                };
            } else if (geojson.type === 'MultiPolygon') {
                // For MultiPolygon, use the largest polygon
                let largestPolygon = geojson.coordinates[0];
                let largestArea = 0;

                geojson.coordinates.forEach(poly => {
                    const coords = poly[0];
                    // Simple area calculation
                    let area = 0;
                    for (let i = 0; i < coords.length - 1; i++) {
                        area += (coords[i][0] * coords[i + 1][1]) - (coords[i + 1][0] * coords[i][1]);
                    }
                    area = Math.abs(area / 2);

                    if (area > largestArea) {
                        largestArea = area;
                        largestPolygon = poly;
                    }
                });

                polygon = {
                    geometry: {
                        coordinates: largestPolygon
                    }
                };
            } else {
                throw new Error('Unsupported geometry type: ' + geojson.type);
            }

            // Import roads using existing polygon import function
            await this.importOSMRoadsFromPolygon(polygon);

            // Keep boundary visible for reference
            this.updateStatus(`✅ Successfully imported roads from ${boundaryName}`);

        } catch (error) {
            console.error('Error importing roads from boundary:', error);
            this.updateStatus(`❌ Error importing roads: ${error.message}`, true);
            alert(`Error importing roads from boundary:\n${error.message}`);
        }
    }

    // ===== OSM ROAD MANAGEMENT METHODS =====

    toggleOSMRoadMode() {
        this.osmRoadMode = !this.osmRoadMode;

        const osmPanel = document.getElementById('osmRoadPanel');
        const dataPanel = document.getElementById('dataPanel');
        const toggleBtn = document.getElementById('toggleOSMRoadMode');

        if (this.osmRoadMode) {
            // If admin boundary mode is active, toggle it off!
            if (this.adminBoundaryMode) {
                this.toggleAdminBoundaryMode();
            }

            // Show OSM panel, hide pin data panel
            osmPanel.style.display = 'flex';
            dataPanel.style.display = 'none'; // Hide the pin manager panel
            toggleBtn.classList.remove('btn-secondary');
            toggleBtn.classList.add('btn-success');
            toggleBtn.textContent = '🛣️ OSM Roads (Active)';

            // Move layer switcher to the left to avoid covering the close button
            const layerSwitcher = document.querySelector('.map-layer-switcher');
            if (layerSwitcher) {
                layerSwitcher.style.right = '460px'; // OSM panel width (450px) + 10px margin
            }

            // Initialize OSM road layer if not exists
            if (!this.osmRoadLayer) {
                this.osmRoadLayer = L.layerGroup().addTo(this.map);
            }

            // Initialize intersection layer if not exists
            if (!this.intersectionLayer) {
                this.intersectionLayer = L.layerGroup().addTo(this.map);
            }

            // Initialize endpoint layer if not exists
            if (!this.endpointLayer) {
                this.endpointLayer = L.layerGroup().addTo(this.map);
            }

            this.updateStatus('🛣️ OSM Road Management Mode activated');

            // Hide Laser All control (pin-specific)
            const laserAllControl = document.querySelector('.leaflet-control-laser-all');
            if (laserAllControl) laserAllControl.style.display = 'none';
        } else {
            // Hide OSM panel, restore pin data panel
            osmPanel.style.display = 'none';
            dataPanel.style.display = 'flex'; // Show the pin manager panel again
            toggleBtn.classList.remove('btn-success');
            toggleBtn.classList.add('btn-secondary');
            toggleBtn.textContent = '🛣️ OSM Roads';

            // Restore layer switcher to original position
            const layerSwitcher = document.querySelector('.map-layer-switcher');
            if (layerSwitcher) {
                layerSwitcher.style.right = '10px';
            }

            this.updateStatus('OSM Road Management Mode deactivated');

            // Show Laser All control (pin-specific)
            const laserAllControl = document.querySelector('.leaflet-control-laser-all');
            if (laserAllControl) laserAllControl.style.display = '';
        }

        this.updateOSMRoadCount();
    }

    async uploadOSMFile(event) {
        const file = event.target.files[0];
        if (!file) return;

        try {
            this.updateStatus('📂 Reading OSM file...');

            let fileContent = await file.text();

            // Pre-parse sanitizer: remove duplicate XML attributes that cause DOMParser to fail.
            // This can happen with previously-exported files that had `version="1" version="1"` etc.
            fileContent = fileContent.replace(/<(way|node|relation)([^>]*)>/g, (match, tag, attrs) => {
                // Deduplicate attribute names inside each opening tag
                const seenAttrs = new Set();
                const cleanAttrs = attrs.replace(/(\s+[\w:]+)="[^"]*"/g, (attrMatch, attrName) => {
                    const key = attrName.trim();
                    if (seenAttrs.has(key)) return ''; // remove duplicate
                    seenAttrs.add(key);
                    return attrMatch;
                });
                return `<${tag}${cleanAttrs}>`;
            });

            const parser = new DOMParser();
            const xmlDoc = parser.parseFromString(fileContent, 'text/xml');

            if (xmlDoc.getElementsByTagName('parsererror').length > 0) {
                throw new Error('Invalid XML file');
            }

            // Use the unified road importer helper
            const result = await this.importOSMRoadsFromXML(xmlDoc);

            // Final table update
            this.updateAllRoadColors();
            this.updateOSMRoadCount();

            // Show status
            if (this.preventDuplicateImport && result.skipped > 0) {
                this.updateStatus(`✅ Imported ${result.imported} roads from OSM file: ${file.name} (${result.skipped} duplicates skipped)`);
            } else {
                this.updateStatus(`✅ Imported ${result.imported} roads from OSM file: ${file.name}`);
            }

            // Clear file input
            event.target.value = '';

        } catch (error) {
            console.error('Error uploading OSM file:', error);
            this.updateStatus(`❌ Error reading OSM file: ${error.message}`, true);
            alert(`Error reading OSM file:\n${error.message}`);
        }
    }

    async importOSMRoadsFromXML(xmlDoc) {
        // Parse ways from OSM file
        const ways = xmlDoc.getElementsByTagName('way');
        let importedCount = 0;
        let skippedCount = 0;

        // Build node lookup
        const nodes = {};
        const nodeElements = xmlDoc.getElementsByTagName('node');
        for (let nodeEl of nodeElements) {
            const nodeId = nodeEl.getAttribute('id');
            const lat = parseFloat(nodeEl.getAttribute('lat'));
            const lon = parseFloat(nodeEl.getAttribute('lon'));
            nodes[nodeId] = { lat, lon, id: nodeId, osmId: nodeId };
        }

        // PRE-CALCULATE BATCH CONTEXT for Global Avoidance
        const batchRoads = Array.from(ways).map(w => {
            const nodeRefs = w.getElementsByTagName('nd');
            if (nodeRefs.length < 2) return null;
            const wNodes = [];
            for (let nd of nodeRefs) {
                const ref = nd.getAttribute('ref');
                if (nodes[ref]) wNodes.push(nodes[ref]);
            }
            if (wNodes.length < 2) return null;
            // Extract name tag for same-name exemption
            const tagEls = w.getElementsByTagName('tag');
            let wayName;
            for (let t of tagEls) {
                if (t.getAttribute('k') === 'name') { wayName = t.getAttribute('v'); break; }
            }
            return { nodes: wNodes, name: wayName };
        }).filter(r => r);

        // Combine existing roads with batch roads
        const allContextRoads = [...this.osmRoadData, ...batchRoads];

        // Process each way
        for (let way of ways) {
            const wayId = way.getAttribute('id');
            const nodeRefs = way.getElementsByTagName('nd');

            if (nodeRefs.length < 2) continue;

            // Get all nodes for this way
            const wayNodes = [];
            for (let nd of nodeRefs) {
                const ref = nd.getAttribute('ref');
                if (nodes[ref]) {
                    wayNodes.push(nodes[ref]);
                }
            }

            if (wayNodes.length < 2) continue;

            // Extract ALL tags FIRST
            const tags = {};
            const tagElements = way.getElementsByTagName('tag');
            for (let tag of tagElements) {
                tags[tag.getAttribute('k')] = tag.getAttribute('v');
            }

            // Calculate point at 38% of road length with full context and name exemption
            const roadPoint = this.calculateRoadPointAtPercentage(wayNodes, 0.38, allContextRoads, tags.name);
            const centerLat = roadPoint.lat;
            const centerLon = roadPoint.lon;

            // Store way attributes
            const wayAttributes = {};
            for (let i = 0; i < way.attributes.length; i++) {
                const attr = way.attributes[i];
                if (attr.name !== 'id') {
                    wayAttributes[attr.name] = attr.value;
                }
            }

            // Create road data
            const roadData = {
                id: wayId,
                osmId: wayId,
                name: tags.name || 'Unnamed Road',
                osmOriginalName: tags.name || 'Unnamed Road',
                type: tags.highway || 'road',
                lat: centerLat,
                lon: centerLon,
                tags: tags,
                wayAttributes: wayAttributes,
                nodes: wayNodes,
                yandexStreetName: tags['name:yandex'] || null,
                originalTags: JSON.parse(JSON.stringify(tags))
            };

            // Check for duplicates
            const isDuplicate = this.preventDuplicateImport && this.isRoadGeometryDuplicate(wayNodes, this.osmRoadData);

            if (!isDuplicate) {
                this.osmRoadData.push(roadData);
                this.addOSMRoadMarker(roadData);
                importedCount++;

                if (importedCount % 10 === 0) {
                    this.updateOSMRoadTable();
                }
            } else {
                skippedCount++;
            }
        }

        return { imported: importedCount, skipped: skippedCount };
    }

    async importOSMRoadsFromView() {
        try {
            this.updateStatus('Importing roads from OpenStreetMap...');

            const bounds = this.map.getBounds();
            const south = bounds.getSouth();
            const west = bounds.getWest();
            const north = bounds.getNorth();
            const east = bounds.getEast();

            // Calculate area size to warn user if too large
            const latDiff = north - south;
            const lonDiff = east - west;
            const areaSize = latDiff * lonDiff;

            // If area is very large, warn user
            if (areaSize > 0.5) {
                const proceed = confirm(
                    '⚠️ The current map view covers a large area. This may take a while or timeout.\n\n' +
                    'Recommendations:\n' +
                    '• Zoom in to a smaller area\n' +
                    '• Import roads in smaller sections\n\n' +
                    'Do you want to continue anyway?'
                );
                if (!proceed) {
                    this.updateStatus('Import cancelled. Zoom in to a smaller area and try again.');
                    return;
                }
            }

            // Overpass API query with increased timeout
            const query = `
                [out:json][timeout:90];
                (
                  way["highway"](${south},${west},${north},${east});
                );
                out body;
                >;
                out skel qt;
            `;

            // Try multiple Overpass API instances with retry logic
            const overpassUrls = [
                'https://overpass-api.de/api/interpreter',
                'https://overpass.kumi.systems/api/interpreter',
                'https://overpass.openstreetmap.fr/api/interpreter'
            ];

            let lastError = null;
            let data = null;

            for (let attempt = 0; attempt < overpassUrls.length; attempt++) {
                try {
                    const url = overpassUrls[attempt];
                    this.updateStatus(`Fetching roads from OSM (attempt ${attempt + 1}/${overpassUrls.length})...`);

                    const controller = new AbortController();
                    const timeoutId = setTimeout(() => controller.abort(), 90000); // 90 second timeout

                    const response = await fetch(url, {
                        method: 'POST',
                        body: 'data=' + encodeURIComponent(query),
                        signal: controller.signal
                    });

                    clearTimeout(timeoutId);

                    if (response.ok) {
                        data = await response.json();
                        break; // Success, exit retry loop
                    } else if (response.status === 504 || response.status === 429) {
                        // Timeout or rate limit, try next server
                        lastError = new Error(`Server ${attempt + 1} timed out or rate limited (${response.status})`);
                        console.warn(`Attempt ${attempt + 1} failed:`, lastError.message);

                        // Wait a bit before retrying with next server
                        if (attempt < overpassUrls.length - 1) {
                            await new Promise(resolve => setTimeout(resolve, 2000));
                        }
                        continue;
                    } else {
                        throw new Error(`Overpass API error: ${response.status}`);
                    }
                } catch (error) {
                    if (error.name === 'AbortError') {
                        lastError = new Error('Request timed out after 90 seconds');
                    } else {
                        lastError = error;
                    }
                    console.warn(`Attempt ${attempt + 1} failed:`, lastError.message);

                    // Try next server if available
                    if (attempt < overpassUrls.length - 1) {
                        await new Promise(resolve => setTimeout(resolve, 2000));
                        continue;
                    }
                }
            }

            // If all attempts failed
            if (!data) {
                throw new Error(
                    `All Overpass API servers failed. ${lastError?.message || 'Unknown error'}\n\n` +
                    'Try:\n' +
                    '• Zooming in to a smaller area\n' +
                    '• Waiting a few minutes and trying again\n' +
                    '• Checking your internet connection'
                );
            }

            if (!data.elements || data.elements.length === 0) {
                this.updateStatus('No roads found in the current view');
                return;
            }

            // Process the data
            const ways = data.elements.filter(el => el.type === 'way');
            const nodes = {};

            // Build node lookup
            data.elements.filter(el => el.type === 'node').forEach(node => {
                nodes[node.id] = { lat: node.lat, lon: node.lon, id: node.id, osmId: node.id };
            });

            let importedCount = 0;
            let skippedCount = 0;

            // PRE-CALCULATE BATCH CONTEXT for Global Avoidance
            // We need all roads in the batch to be visible to each other during optimal point calculation
            const batchRoads = ways.map(w => {
                if (!w.nodes || w.nodes.length < 2) return null;
                const wNodes = w.nodes.map(nid => nodes[nid]).filter(n => n);
                if (wNodes.length < 2) return null;
                return { nodes: wNodes, name: w.tags?.name };
            }).filter(r => r);

            // Combine existing roads with batch roads
            const allContextRoads = [...this.osmRoadData, ...batchRoads];

            for (const way of ways) {
                if (!way.nodes || way.nodes.length === 0) continue;

                // Get the center point of the road
                const nodeIds = way.nodes;
                const validNodes = nodeIds.map(id => nodes[id]).filter(n => n);

                if (validNodes.length === 0) continue;

                // Calculate point at 38% of road length with smart collision avoidance (along road)
                const roadPoint = this.calculateRoadPointAtPercentage(validNodes, 0.38, allContextRoads, way.tags?.name);
                const centerLat = roadPoint.lat;
                const centerLon = roadPoint.lon;

                // Log if collision avoidance was applied
                if (roadPoint.avoided) {
                    console.log(`🔄 ${way.tags?.name || 'Unnamed'}: Moved from ${roadPoint.originalPercent.toFixed(0)}% to ${roadPoint.newPercent.toFixed(0)}%`);
                }

                // Extract way metadata attributes (version, timestamp, changeset, user, uid, etc.)
                const wayAttributes = {};
                ['timestamp', 'version', 'changeset', 'user', 'uid'].forEach(key => {
                    if (way[key] !== undefined && way[key] !== null) {
                        wayAttributes[key] = String(way[key]);
                    }
                });

                const roadData = {
                    id: way.id,
                    osmId: way.id,
                    name: way.tags?.name || 'Unnamed Road',
                    osmOriginalName: way.tags?.name || 'Unnamed Road', // Preserve original OSM name
                    type: way.tags?.highway || 'road',
                    lat: centerLat,
                    lon: centerLon,
                    tags: way.tags || {}, // Preserve ALL original OSM tags
                    originalTags: JSON.parse(JSON.stringify(way.tags || {})), // Backup of original tags
                    wayAttributes: wayAttributes,
                    nodes: validNodes,
                    yandexStreetName: way.tags?.['name:yandex'] || null
                };

                // Check for duplicates by physical geometry if prevention is enabled
                const isDuplicate = this.preventDuplicateImport && this.isRoadGeometryDuplicate(validNodes, this.osmRoadData);

                if (!isDuplicate) {
                    // Add to our data
                    this.osmRoadData.push(roadData);

                    // Add marker to map
                    this.addOSMRoadMarker(roadData);

                    importedCount++;

                    // Fetch street name via Yandex if capture is active
                    if (this.osmStreetNameCaptureActive) {
                        await this.fetchStreetNameForRoad(roadData);

                        // Update table every 10 roads to show progress
                        if (importedCount % 10 === 0) {
                            this.updateOSMRoadTable();
                        }
                    }
                } else {
                    // Road already exists (geometry match), skip it
                    skippedCount++;
                    console.log(`🛡️ Skipping duplicate road: ${roadData.name} (geometry overlaps with existing road)`);
                }
            }

            // Final table update with all roads
            this.updateAllRoadColors(); // Update colors with duplicate detection
            this.updateOSMRoadCount();

            // Show status with skipped count if duplicates were prevented
            if (this.preventDuplicateImport && skippedCount > 0) {
                this.updateStatus(`✅ Imported ${importedCount} roads from OpenStreetMap (${skippedCount} duplicates skipped)`);
            } else {
                this.updateStatus(`✅ Imported ${importedCount} roads from OpenStreetMap`);
            }

        } catch (error) {
            console.error('Error importing OSM roads:', error);

            // Provide helpful error message
            let userMessage = error.message;

            if (error.message.includes('504') || error.message.includes('timed out')) {
                userMessage = '⏱️ Request timed out. The area may be too large. Try zooming in to a smaller area and importing again.';
            } else if (error.message.includes('429')) {
                userMessage = '⚠️ Rate limited by Overpass API. Please wait a few minutes before trying again.';
            } else if (error.message.includes('network') || error.message.includes('fetch')) {
                userMessage = '🌐 Network error. Check your internet connection and try again.';
            }

            this.updateStatus(`❌ ${userMessage}`, true);

            // Show alert with more details if all servers failed
            if (error.message.includes('All Overpass API servers failed')) {
                alert(
                    '❌ Failed to Import Roads\n\n' +
                    'All Overpass API servers timed out or failed.\n\n' +
                    'Solutions:\n' +
                    '1. Zoom in to cover a smaller area\n' +
                    '2. Wait a few minutes and try again\n' +
                    '3. Check that you have internet access\n' +
                    '4. Try during off-peak hours\n\n' +
                    'Tip: Smaller map views (zoomed in) load faster and more reliably.'
                );
            }
        }
    }

    addOSMRoadMarker(roadData) {
        // Convert nodes to latlng array for polyline
        const latlngs = roadData.nodes.map(node => [node.lat, node.lon]);

        if (latlngs.length < 2) {
            console.warn('Road has insufficient nodes:', roadData.osmId);
            return;
        }

        // Use default color during initial load (will be updated later by updateAllRoadColors)
        const hasName = roadData.name && roadData.name !== 'Unnamed Road';
        const lineColor = hasName ? '#27ae60' : '#e67e22';

        // Determine highlight color based on base color
        const highlightColor = this.lightenColor(lineColor, 20);

        // Create invisible wider polyline for easier selection (hit area)
        const hitArea = L.polyline(latlngs, {
            color: 'transparent',
            weight: 12,  // Wide invisible area for easy clicking
            opacity: 0,
            smoothFactor: 2,
            interactive: true
        });

        // Create visible slim polyline for the road
        const polyline = L.polyline(latlngs, {
            color: lineColor,
            weight: 1.5,
            opacity: 0.8,
            smoothFactor: 2,
            interactive: false  // Visual line doesn't handle events
        });

        // Store original style for reset
        polyline.originalStyle = {
            color: lineColor,
            weight: 1.5,
            opacity: 0.8
        };

        // Store road data reference on both lines
        hitArea.roadData = roadData;
        polyline.roadData = roadData;
        roadData.polyline = polyline;
        roadData.hitArea = hitArea;

        // Add tooltip to hit area (follows cursor position)
        if (roadData.name) {
            hitArea.bindTooltip(roadData.name, {
                permanent: false,
                sticky: true,  // Makes tooltip follow cursor
                direction: 'top',
                className: 'road-tooltip',
                opacity: 0.9,
                offset: [0, -10]  // Offset above cursor
            });
        }

        // Make road selectable or handle split mode (use hitArea for events)
        hitArea.on('click', (e) => {
            if (this.duplicateManagementMode) {
                // Duplicate Management Mode active
                if (this.selectedDuplicateGroup && roadData.name === this.selectedDuplicateGroup) {
                    // Clicked on a road inside the currently selected duplicate group -> Toggle its selection status
                    this.toggleDuplicateRoadSelection(roadData);
                } else {
                    if (e.originalEvent.ctrlKey || e.originalEvent.metaKey) {
                        // Ctrl+Click: Quick rename
                        this.selectDuplicateGroup(roadData);
                        setTimeout(() => this.quickRenameSelectedRoad(), 100);
                    } else {
                        // Regular click: Select duplicate group
                        this.selectDuplicateGroup(roadData);
                    }
                }
            } else if (this.splitRoadMode) {
                // Split mode active
                if (!this.splitRoadTarget) {
                    // First click: select road as split target
                    this.splitRoadTarget = roadData;
                    this.selectOSMRoad(roadData, polyline);
                    this.updateStatus(`Road "${roadData.name}" selected for splitting. Now click on the road to mark split points.`);
                } else if (this.splitRoadTarget === roadData) {
                    // Subsequent clicks: mark split point on the same road
                    this.markSplitPoint(e.latlng);
                } else {
                    // Clicked different road
                    alert('Please click on the same road to mark split points, or cancel and select a different road.');
                }
            } else {
                // Normal selection mode
                this.selectOSMRoad(roadData, polyline);
            }
            L.DomEvent.stopPropagation(e);
        });

        // Highlight on hover (use hitArea for hover detection, apply style to visible polyline)
        hitArea.on('mouseover', (e) => {
            // Fast Naming Tracking
            this.hoveredRoad = roadData;
            this.hoveredHitArea = hitArea;
            this.hoveredRoadDraftName = roadData.name || ''; // Initialize draft with current name

            // Disable Map shortcuts while typing
            if (this.map && this.map.keyboard) {
                this.map.keyboard.disable();
            }

            // Handle duplicate management mode hover preview
            if (this.duplicateManagementMode) {
                if (this.selectedDuplicateGroup) {
                    return; // Preserve locked duplicate highlighting
                }
                const name = roadData.name;
                if (name && name !== 'Unnamed Road') {
                    const duplicates = this.osmRoadData.filter(r => r.name === name);
                    if (duplicates.length > 1) {
                        this.isHoveringDuplicateGroup = true;
                        this.osmRoadData.forEach(road => {
                            if (road.polyline) {
                                if (road.name === name) {
                                    road.polyline.setStyle({
                                        color: '#ffd32a', // Bright gold preview color
                                        weight: 5,
                                        opacity: 1.0,
                                        dashArray: ''
                                    });
                                    road.polyline.bringToFront();
                                } else {
                                    road.polyline.setStyle({
                                        color: road.polyline.originalStyle.color,
                                        weight: 1,
                                        opacity: 0.15,
                                        dashArray: ''
                                    });
                                    road.polyline.bringToBack();
                                }
                            }
                        });
                    }
                }
                return;
            }

            if (!roadData.selected) {
                polyline.setStyle({
                    color: highlightColor,
                    weight: 2.5,
                    opacity: 1
                });
            }
        });

        hitArea.on('mouseout', (e) => {
            // Clear Fast Naming Tracking
            this.hoveredRoad = null;
            this.hoveredHitArea = null;
            this.hoveredRoadDraftName = '';

            // Restore Map shortcuts
            if (this.map && this.map.keyboard) {
                this.map.keyboard.enable();
            }

            // Restore duplicate management hover preview
            if (this.duplicateManagementMode) {
                if (this.selectedDuplicateGroup) {
                    return; // Preserve locked duplicate highlighting
                }
                if (this.isHoveringDuplicateGroup) {
                    this.isHoveringDuplicateGroup = false;
                    this.osmRoadData.forEach(road => {
                        if (road.polyline) {
                            road.polyline.setStyle({
                                color: road.polyline.originalStyle.color,
                                weight: road.polyline.originalStyle.weight,
                                opacity: road.polyline.originalStyle.opacity,
                                dashArray: ''
                            });
                        }
                    });
                }
                return;
            }

            if (!roadData.selected) {
                polyline.setStyle(polyline.originalStyle);
            }
        });

        // Popup with road info (on hitArea for better interaction)
        hitArea.bindPopup(`
            <div style="font-size: 13px;">
                <strong>${roadData.name}</strong><br>
                <small>Type: ${roadData.type}</small><br>
                <small>ID: ${roadData.osmId}</small><br>
                <small>Status: ${hasName ? '✅ Named' : '⚠️ Unnamed'}</small><br>
                <small style="color: ${lineColor};">● ${hasName ? 'Green (has name)' : 'Orange (no name)'}</small>
            </div>
        `);

        // Add both layers to map (hitArea for interaction, polyline for visuals)
        this.osmRoadLayer.addLayer(hitArea);
        this.osmRoadLayer.addLayer(polyline);
        this.osmRoadMarkers.push({ roadData, marker: polyline });
    }

    selectOSMRoad(roadData, polyline) {
        // Deselect previously selected road
        if (this.selectedOSMRoad && this.selectedOSMRoad !== roadData) {
            const prevPolyline = this.selectedOSMRoad.polyline;
            if (prevPolyline) {
                prevPolyline.setStyle(prevPolyline.originalStyle);
                this.selectedOSMRoad.selected = false;
            }
        }

        // Toggle selection
        if (roadData.selected) {
            // Deselect
            polyline.setStyle(polyline.originalStyle);
            roadData.selected = false;
            this.selectedOSMRoad = null;
            this.updateStatus('Road deselected');
        } else {
            // Select (slightly thicker for visibility)
            polyline.setStyle({
                color: '#3498db',
                weight: 3,
                opacity: 1
            });
            roadData.selected = true;
            this.selectedOSMRoad = roadData;
            this.updateStatus(`Selected: ${roadData.name} (${roadData.type})`);

            // Scroll to road in table
            this.scrollToRoadInTable(roadData);
        }

        // Update table highlighting
        this.updateOSMRoadTable();
    }

    scrollToRoadInTable(roadData) {
        const tbody = document.getElementById('osmRoadTableBody');
        if (!tbody) return;

        const index = this.osmRoadData.indexOf(roadData);
        if (index >= 0) {
            const row = tbody.children[index];
            if (row) {
                row.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }
    }

    // Helper: Calculate distance between two points (Haversine)
    calculateDistance(lat1, lon1, lat2, lon2) {
        const R = 6371000; // Earth radius in meters
        const φ1 = lat1 * Math.PI / 180;
        const φ2 = lat2 * Math.PI / 180;
        const Δφ = (lat2 - lat1) * Math.PI / 180;
        const Δλ = (lon2 - lon1) * Math.PI / 180;

        const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

        return R * c;
    }


    // Helper: Check if two roads are connected (share nodes OR have very close endpoints)
    areRoadsConnected(road1Nodes, road2Nodes) {
        // Check if roads share any nodes (intersection/junction)
        // OR if endpoints are very close (join/merge/Y-junction)

        const connectionThreshold = 0.00005; // ~5 meters tolerance for "near" connections

        for (const node1 of road1Nodes) {
            for (const node2 of road2Nodes) {
                const latDiff = Math.abs(node1.lat - node2.lat);
                const lonDiff = Math.abs(node1.lon - node2.lon);

                // Connected if nodes are very close (within ~5 meters)
                if (latDiff < connectionThreshold && lonDiff < connectionThreshold) {
                    return true;
                }
            }
        }

        // Also check if road endpoints are close to any point on the other road
        // This catches Y-junctions and T-junctions where roads merge
        const endpoints1 = [road1Nodes[0], road1Nodes[road1Nodes.length - 1]];
        const endpoints2 = [road2Nodes[0], road2Nodes[road2Nodes.length - 1]];

        // Check if any endpoint of road1 is close to any node of road2
        for (const endpoint of endpoints1) {
            for (const node of road2Nodes) {
                const dist = this.calculateDistance(endpoint.lat, endpoint.lon, node.lat, node.lon);
                if (dist < 10) { // Within 10 meters = connected
                    return true;
                }
            }
        }

        // Check if any endpoint of road2 is close to any node of road1
        for (const endpoint of endpoints2) {
            for (const node of road1Nodes) {
                const dist = this.calculateDistance(endpoint.lat, endpoint.lon, node.lat, node.lon);
                if (dist < 10) { // Within 10 meters = connected
                    return true;
                }
            }
        }

        return false;
    }

    // CONNECTION-BASED: Only check roads that are physically connected (share nodes)
    isPointNearConnectedRoads(lat, lon, currentRoadNodes, allRoads, threshold = 30, debug = false) {
        let connectedRoads = [];
        let minDistance = Infinity;
        let closestRoad = null;

        for (const road of allRoads) {
            // Skip if same road
            if (road.nodes === currentRoadNodes) continue;

            // CRITICAL: Only check roads that are CONNECTED to current road
            if (!this.areRoadsConnected(currentRoadNodes, road.nodes)) {
                continue; // Skip parallel/nearby roads that don't connect
            }

            let roadMinDist = Infinity;

            // Check distance to ALL SEGMENTS of connected roads
            for (let i = 0; i < road.nodes.length - 1; i++) {
                const node1 = road.nodes[i];
                const node2 = road.nodes[i + 1];

                // Calculate distance to this segment
                const distToSegment = this.distanceToSegment(
                    lat, lon,
                    node1.lat, node1.lon,
                    node2.lat, node2.lon
                );

                if (distToSegment < roadMinDist) {
                    roadMinDist = distToSegment;
                }

                if (distToSegment < threshold) {
                    if (!connectedRoads.find(r => r.name === (road.name || 'Unnamed'))) {
                        connectedRoads.push({
                            name: road.name || 'Unnamed',
                            distance: distToSegment.toFixed(1)
                        });
                    }
                }
            }

            if (roadMinDist < minDistance) {
                minDistance = roadMinDist;
                closestRoad = road.name || 'Unnamed';
            }
        }

        if (debug) {
            if (connectedRoads.length > 0) {
                console.log(`   🔗 ${connectedRoads.length} CONNECTED roads within ${threshold}m: ${connectedRoads.map(r => `${r.name} (${r.distance}m)`).join(', ')}`);
            } else {
                console.log(`   ✅ No connected roads nearby`);
            }
            if (minDistance < Infinity) {
                console.log(`   📏 Closest connected road: ${closestRoad} at ${minDistance.toFixed(1)}m`);
            }
        }

        return connectedRoads.length > 0;
    }

    // Helper: Get point at specific percentage along road
    getPointAtPercentage(segments, totalDistance, percentage) {
        const targetDistance = totalDistance * percentage;

        for (let i = 0; i < segments.length; i++) {
            const segment = segments[i];
            const segmentEnd = segment.cumulativeDistance + segment.distance;

            if (targetDistance <= segmentEnd) {
                const distanceIntoSegment = targetDistance - segment.cumulativeDistance;
                const ratio = distanceIntoSegment / segment.distance;

                const lat = segment.start.lat + (segment.end.lat - segment.start.lat) * ratio;
                const lon = segment.start.lon + (segment.end.lon - segment.start.lon) * ratio;

                return { lat, lon, percentage };
            }
        }

        return null;
    }

    // Helper: Calculate perpendicular offset point
    getPerpendicularOffset(basePoint, segment, offsetMeters) {
        // Calculate road direction vector
        const dx = segment.end.lon - segment.start.lon;
        const dy = segment.end.lat - segment.start.lat;

        // Perpendicular vector (rotate 90°)
        const perpLon = -dy;
        const perpLat = dx;

        // Normalize
        const length = Math.sqrt(perpLon * perpLon + perpLat * perpLat);
        if (length === 0) return null;

        const perpLonNorm = perpLon / length;
        const perpLatNorm = perpLat / length;

        // Convert meters to degrees (approximate: 1 degree ≈ 111,320 meters)
        const offsetDegrees = offsetMeters / 111320;

        return {
            lat: basePoint.lat + (perpLatNorm * offsetDegrees),
            lon: basePoint.lon + (perpLonNorm * offsetDegrees)
        };
    }

    // Helper: Calculate distance from a point to a line segment in meters
    // Uses perpendicular projection with Equirectangular approximation for accuracy
    distanceToSegment(pointLat, pointLon, seg1Lat, seg1Lon, seg2Lat, seg2Lon) {
        // Use a local projection to handle the fact that degrees of longitude shrink near the poles
        const latRad = pointLat * Math.PI / 180;
        const cosLat = Math.cos(latRad);
        const toMeters = 111320; // Approx meters per degree of latitude

        // Scale coordinates to approximate meters locally
        const x = pointLon * cosLat * toMeters;
        const y = pointLat * toMeters;
        const x1 = seg1Lon * cosLat * toMeters;
        const y1 = seg1Lat * toMeters;
        const x2 = seg2Lon * cosLat * toMeters;
        const y2 = seg2Lat * toMeters;

        // Calculate the squared length of the segment
        const lenSq = (x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1);

        if (lenSq === 0) {
            // Segment is a single point
            return this.calculateDistance(pointLat, pointLon, seg1Lat, seg1Lon);
        }

        // Parameter t for projection of point onto segment line
        // t = 0 -> closest to seg1, t = 1 -> closest to seg2
        let t = ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / lenSq;

        // Clamp t to [0, 1] to stay within the segment
        t = Math.max(0, Math.min(1, t));

        // Find the closest point on the segment
        const closestX = x1 + t * (x2 - x1);
        const closestY = y1 + t * (y2 - y1);

        // Calculate distance in meters
        const dx = x - closestX;
        const dy = y - closestY;
        return Math.sqrt(dx * dx + dy * dy);
    }

    // Fast 2D collision avoidance: along-road + perpendicular offsets
    // OPTIMIZED "CLEARANCE SCAN" STRATEGY (On-Road Slide)
    calculateRoadPointAtPercentage(nodes, percentage = 0.38, allRoads = [], currentRoadName = null) {
        if (!nodes || nodes.length < 2) {
            const lat = nodes.reduce((sum, n) => sum + n.lat, 0) / nodes.length;
            const lon = nodes.reduce((sum, n) => sum + n.lon, 0) / nodes.length;
            return { lat, lon };
        }

        // Build segments with distances
        let totalDistance = 0;
        const segments = [];

        // Pre-calculate BBox of current road for context
        let currentMinLat = Infinity, currentMaxLat = -Infinity, currentMinLon = Infinity, currentMaxLon = -Infinity;

        for (let i = 0; i < nodes.length - 1; i++) {
            const node1 = nodes[i];
            const node2 = nodes[i + 1];

            // Bounds update
            currentMinLat = Math.min(currentMinLat, node1.lat, node2.lat);
            currentMaxLat = Math.max(currentMaxLat, node1.lat, node2.lat);
            currentMinLon = Math.min(currentMinLon, node1.lon, node2.lon);
            currentMaxLon = Math.max(currentMaxLon, node1.lon, node2.lon);

            const distance = this.calculateDistance(node1.lat, node1.lon, node2.lat, node2.lon);

            segments.push({
                start: node1,
                end: node2,
                distance: distance,
                cumulativeDistance: totalDistance,
                index: i
            });

            totalDistance += distance;
        }

        // 1. IDENTIFY RELEVANT NEIGHBORS (Broad Phase)
        // Check ALL roads, not just connected ones.
        // Optimization: Filter by BBox interaction (Current Road BBox + 100m padding)
        const PAD = 0.001; // Approx 100-110m
        const searchMinLat = currentMinLat - PAD;
        const searchMaxLat = currentMaxLat + PAD; // Fixed: Was incorrectly - PAD
        const searchMinLon = currentMinLon - PAD;
        const searchMaxLon = currentMaxLon + PAD;

        let nearbyRoads = allRoads.filter(r => {
            // Exclude self (match by nodes reference or geometry check if needed)
            if (r.nodes === nodes) return false;
            // Improved self-exclusion: check first AND last node
            if (r.nodes.length === nodes.length &&
                r.nodes[0].lat === nodes[0].lat && r.nodes[0].lon === nodes[0].lon &&
                r.nodes[r.nodes.length - 1].lat === nodes[nodes.length - 1].lat &&
                r.nodes[r.nodes.length - 1].lon === nodes[nodes.length - 1].lon) return false;

            // Check neighbor BBox
            let rMinLat = Infinity, rMaxLat = -Infinity, rMinLon = Infinity, rMaxLon = -Infinity;
            for (const n of r.nodes) {
                if (n.lat < rMinLat) rMinLat = n.lat;
                if (n.lat > rMaxLat) rMaxLat = n.lat;
                if (n.lon < rMinLon) rMinLon = n.lon;
                if (n.lon > rMaxLon) rMaxLon = n.lon;
            }

            // Check overlap (using corrected searchMaxLat)
            return !(rMaxLat < searchMinLat || rMinLat > searchMaxLat || rMaxLon < searchMinLon || rMinLon > searchMaxLon);
        });

        // 2. DEAD-END (IMPASSE) DETECTION
        let minPct = 5;
        let maxPct = 95;
        let connectedParentRoads = new Set();

        // Only check if we have nearby roads to connect to
        if (nearbyRoads.length > 0) {
            let startConnected = false;
            let endConnected = false;
            const maxConnectionDistanceMeters = 15; // 15 meters tolerance is extremely robust and latitude-independent

            for (const r of nearbyRoads) {
                let connectedToThis = false;
                for (const n of r.nodes) {
                    // Check connection to start of current road
                    const distToStart = this.calculateDistance(nodes[0].lat, nodes[0].lon, n.lat, n.lon);
                    if (distToStart < maxConnectionDistanceMeters) {
                        startConnected = true;
                        connectedToThis = true;
                    }
                    // Check connection to end of current road
                    const distToEnd = this.calculateDistance(nodes[nodes.length - 1].lat, nodes[nodes.length - 1].lon, n.lat, n.lon);
                    if (distToEnd < maxConnectionDistanceMeters) {
                        endConnected = true;
                        connectedToThis = true;
                    }
                }
                if (connectedToThis) {
                    connectedParentRoads.add(r);
                }
            }

            // Restrict scan range if it's a dead end
            if (startConnected && !endConnected) {
                // Connected only at the start. Scan 15% to 50% to stay in the half closest to the parent street.
                minPct = 15;
                maxPct = 50;
                percentage = 0.15; // Change fallback to hug the parent street
            } else if (!startConnected && endConnected) {
                // Connected only at the end. Scan 50% to 85% to stay in the half closest to the parent street.
                minPct = 50;
                maxPct = 85;
                percentage = 0.85; // Change fallback to hug the parent street
            }
        }

        // 3. IDENTIFY HOSTILE ROADS (For Clearance Scan)
        let hostileRoads = nearbyRoads.filter(r => {
            // NEW: Same Name Exemption
            // If we are placing "Main St", we should NOT avoid other segments of "Main St".
            if (currentRoadName && 
                currentRoadName !== 'Unnamed Road' && 
                currentRoadName !== 'Unnamed' && 
                r.name === currentRoadName) {
                return false; 
            }

            // CRITICAL: Remove the connected parent roads from the clearance scanner for impasses.
            if ((minPct === 15 || minPct === 50) && connectedParentRoads.has(r)) {
                return false;
            }

            return true;
        });

        // 3. SCAN CANDIDATE POINTS ALONG THE CURVE (High-Resolution)
        const candidates = new Set();
        
        // Ensure requested percentage is within bounds if we are restricting it
        let defaultPct = percentage * 100;
        if (defaultPct < minPct) defaultPct = minPct;
        if (defaultPct > maxPct) defaultPct = maxPct;
        
        // Always test the requested/default percentage FIRST
        candidates.add(defaultPct / 100);

        // Sample within the calculated range in 5% steps
        for (let p = minPct; p <= maxPct; p += 5) {
            candidates.add(p / 100);
        }

        let bestPoint = null;
        let maxClearance = -1;
        let bestPercentage = percentage;

        // Default base point if all else fails
        const fallback = this.getPointAtPercentage(segments, totalDistance, percentage);

        for (const pct of candidates) {
            const point = this.getPointAtPercentage(segments, totalDistance, pct);
            if (!point) continue;

            // Calculate min distance to ANY relevant road
            let clearance = Infinity;

            for (const neighbor of hostileRoads) {
                // Distance to neighbor polyline
                let neighborDist = Infinity;
                for (let j = 0; j < neighbor.nodes.length - 1; j++) {
                    const n1 = neighbor.nodes[j];
                    const n2 = neighbor.nodes[j + 1];
                    const d = this.distanceToSegment(point.lat, point.lon, n1.lat, n1.lon, n2.lat, n2.lon);
                    if (d < neighborDist) neighborDist = d;
                    // Fail fast for THIS neighbor
                    if (neighborDist < maxClearance) break;
                }

                if (neighborDist < clearance) clearance = neighborDist;
                // Fail fast globally for THIS candidate point
                if (clearance < maxClearance) break;
            }

            if (clearance === Infinity) clearance = 9999; // No relevant roads nearby

            if (clearance > maxClearance) {
                maxClearance = clearance;
                bestPoint = point;
                bestPercentage = pct;
            }
        }

        if (bestPoint && maxClearance > 1) { // Accept even small clearance if it's the best we have
            // console.log(`   ✅ Best Scan Point: ${(bestPercentage * 100).toFixed(0)}% | Clearance: ${maxClearance.toFixed(1)}m`);
            return {
                lat: bestPoint.lat,
                lon: bestPoint.lon,
                avoided: true,
                originalPercent: percentage * 100,
                newPercent: bestPercentage * 100
            };
        }

        return { lat: fallback.lat, lon: fallback.lon }; // Fallback
    }

    async fetchStreetNameForRoad(roadData) {
        // Use the same Yandex API logic as normal pins
        if (!roadData || !roadData.lat || !roadData.lon) return;

        // SKIP if road already has a name from OSM (not "Unnamed Road")
        // BUT allow if we are in "Strict Auto-Capture" mode (Auto-Capture ON + Skip Duplicates OFF)
        const isStrictAutoCapture = this.osmStreetNameCaptureActive && !this.preventDuplicateImport;
        if (!isStrictAutoCapture && roadData.osmOriginalName && roadData.osmOriginalName !== 'Unnamed Road') {
            console.log(`⏭️ Skipping road ${roadData.osmId}: Already has OSM name "${roadData.osmOriginalName}"`);
            return;
        }

        const yandexApiKey = this.yandexApiKeys[this.currentYandexApiKeyIndex];

        try {
            const url = `https://geocode-maps.yandex.ru/1.x/?apikey=${yandexApiKey}&geocode=${roadData.lon},${roadData.lat}&format=json&kind=street&results=1`;

            const response = await fetch(url);
            const data = await response.json();

            const geoObject = data?.response?.GeoObjectCollection?.featureMember?.[0]?.GeoObject;

            if (geoObject) {
                const streetName = geoObject.name || geoObject.description;
                if (streetName && streetName !== roadData.name) {
                    // Store in yandexStreetName for reference
                    roadData.yandexStreetName = streetName;

                    // UPDATE THE MAIN NAME FIELD
                    roadData.name = streetName;

                    // Update tooltip with new name
                    if (roadData.hitArea) {
                        roadData.hitArea.unbindTooltip();
                        roadData.hitArea.bindTooltip(streetName, {
                            permanent: false,
                            sticky: true,
                            direction: 'top',
                            className: 'road-tooltip',
                            opacity: 0.9,
                            offset: [0, -10]
                        });

                        // UPDATE POPUP AS WELL (Fixes sync issue)
                        const hasName = roadData.name && roadData.name !== 'Unnamed Road';
                        const lineColor = hasName ? '#27ae60' : '#e67e22';
                        roadData.hitArea.setPopupContent(`
                            <div style="font-size: 13px;">
                                <strong>${roadData.name}</strong><br>
                                <small>Type: ${roadData.type}</small><br>
                                <small>ID: ${roadData.osmId}</small><br>
                                <small>Status: ${hasName ? '✅ Named' : '⚠️ Unnamed'}</small><br>
                                <small style="color: ${lineColor};">● ${hasName ? 'Green (has name)' : 'Orange (no name)'}</small>
                            </div>
                        `);
                    }

                    // Don't update color here - will be updated after all captures complete
                    // Just use default green for named roads during capture
                    if (roadData.polyline) {
                        const newColor = '#27ae60'; // Default green
                        roadData.polyline.originalStyle.color = newColor;
                        if (!roadData.selected) {
                            roadData.polyline.setStyle({ color: newColor });
                        }
                    }

                    console.log(`✅ Fetched street name for road ${roadData.osmId}: ${streetName}`);
                }
            }

            // Rotate API key if needed
            this.yandexApiRequestCount++;
            if (this.yandexApiRequestCount >= this.yandexApiRequestLimit) {
                this.currentYandexApiKeyIndex = (this.currentYandexApiKeyIndex + 1) % this.yandexApiKeys.length;
                this.yandexApiRequestCount = 0;
            }

        } catch (error) {
            console.error('Error fetching street name for road:', error);
        }
    }

    toggleOSMStreetNameCapture() {
        this.osmStreetNameCaptureActive = !this.osmStreetNameCaptureActive;
        const btn = document.getElementById('osmStreetNameCapture');

        if (this.osmStreetNameCaptureActive) {
            btn.classList.remove('btn-secondary');
            btn.classList.add('btn-success');
            btn.textContent = '🎯 Auto-Capture (Active)';
            this.updateStatus('🎯 Street name auto-capture enabled for OSM roads');
        } else {
            btn.classList.remove('btn-success');
            btn.classList.add('btn-secondary');
            btn.textContent = '🎯 Auto-Capture Street Names';
            this.updateStatus('Street name auto-capture disabled');
        }
    }

    async regeocodeDuplicateRoads() {
        if (!this.osmStreetNameCaptureActive) {
            alert('⚠️ Please enable "🎯 Auto-Capture" first to re-geocode roads.');
            return;
        }

        // Find all roads with duplicate names
        const nameCount = {};
        this.osmRoadData.forEach(road => {
            const name = road.name || 'Unnamed Road';
            nameCount[name] = (nameCount[name] || 0) + 1;
        });

        // Get roads that have duplicates
        const duplicateRoads = this.osmRoadData.filter(road => {
            const name = road.name || 'Unnamed Road';
            return nameCount[name] > 1;
        });

        if (duplicateRoads.length === 0) {
            alert('✅ No duplicate road names found!');
            return;
        }

        const confirmed = confirm(
            `Found ${duplicateRoads.length} roads with duplicate names.\n\n` +
            `Re-geocode them one by one with collision avoidance?\n` +
            `Using "Clearance Scan" strategy to find the safest point on each road.\n` +
            `This will use approx ${duplicateRoads.length} API requests.`
        );

        if (!confirmed) return;

        this.updateStatus(`🔄 Re-geocoding ${duplicateRoads.length} duplicate roads one by one...`);

        let successCount = 0;
        let unchangedCount = 0;
        let errorCount = 0;
        const changedRoads = []; // Track roads that changed names

        // Process each duplicate road SEQUENTIALLY (one after the other)
        for (let i = 0; i < duplicateRoads.length; i++) {
            const road = duplicateRoads[i];
            const oldName = road.name;

            console.log(`\n🔄 Re-geocoding road ${i + 1}/${duplicateRoads.length}: ${oldName}`);
            this.updateStatus(`🔄 Re-geocoding ${i + 1}/${duplicateRoads.length}: ${oldName}...`);

            // STEP 1: Hide this road temporarily (visual feedback - road disappears)
            const originalColor = road.color;
            const originalOpacity = road.opacity || 1.0;
            road.opacity = 0; // Make it invisible
            this.updateAllRoadColors();

            // STEP 2: Brief visual feedback (road disappears)
            await new Promise(resolve => setTimeout(resolve, 50));

            // STEP 3: ALL OTHER roads are still on the map, so avoidance can see them
            const otherRoads = this.osmRoadData.filter(r => r !== road);

            // STEP 4: SINGLE ROBUST SCAN
            // The new "Clearance Scan" strategy (On-Road Slide) inside calculateRoadPointAtPercentage
            // automatically scans the entire road (15%-85%) for the best global clearance.
            // We don't need to manually try 35%, 50%, 65% anymore because the internal scan covers all of them.

            let newName = oldName;

            // Calculate OPTIMAL point with global avoidance and name exemption
            const roadPoint = this.calculateRoadPointAtPercentage(road.nodes, 0.50, otherRoads, road.name);

            // Update road coordinates temporarily
            road.lat = roadPoint.lat;
            road.lon = roadPoint.lon;

            // Fetch street name from Yandex
            try {
                await this.fetchStreetNameForRoad(road);
                newName = road.name;

                console.log(`      → Got name: "${newName}"`);

                // If we got a DIFFERENT name, success!
                if (newName !== oldName) {
                    console.log(`   ✅ SUCCESS: "${oldName}" → "${newName}" (Moved to ${(roadPoint.newPercent || 50).toFixed(0)}%)`);
                    successCount++;
                    changedRoads.push({
                        road: road,
                        oldName: oldName,
                        newName: newName,
                        position: (roadPoint.newPercent || 50) / 100
                    });
                } else {
                    // Even after moving to the safest spot, name is same. Iterate?
                    // No, "Safest Spot" is unique. If that fails, the road is likely truly named that (or Yandex logic is sticky).
                    // We accept the result to save API calls.
                }

                // Small delay between attempts (API rate limiting)
                await new Promise(resolve => setTimeout(resolve, 100));

            } catch (error) {
                console.error(`      ❌ Error: ${error.message}`);
                errorCount++;
            }

            // If we tried the optimal position and still got the same name
            if (newName === oldName) {
                console.log(`   ⚠️ Unchanged after checking optimal clearance point: "${oldName}"`);
                console.log(`   → Moving to next duplicate road...`);
                unchangedCount++;
            }

            // STEP 7: Make road visible again and restore original properties
            road.opacity = originalOpacity;
            road.color = originalColor;

            // STEP 8: Update colors and table to show the change (road reappears with new name)
            this.updateAllRoadColors();
            this.updateOSMRoadTable();

            // STEP 9: Brief pause before next road (visual feedback)
            await new Promise(resolve => setTimeout(resolve, 100));
        }

        // Final update
        this.updateOSMRoadTable();
        this.updateAllRoadColors();
        this.updateOSMRoadCount();

        // Highlight changed roads with bright green color
        if (changedRoads.length > 0) {
            console.log(`\n🎉 Highlighting ${changedRoads.length} roads that changed names...`);
            changedRoads.forEach(item => {
                item.road.color = '#00FF00'; // Bright green
                item.road.highlightedAsChanged = true;
            });
            this.updateAllRoadColors();

            // Build detailed summary
            let detailSummary = `✅ Re-geocoding complete!\n\n`;
            detailSummary += `Changed: ${successCount}\n`;
            detailSummary += `Unchanged: ${unchangedCount}\n`;
            detailSummary += `Errors: ${errorCount}\n\n`;

            if (successCount > 0) {
                detailSummary += `🎉 Roads that changed (highlighted in GREEN):\n\n`;
                changedRoads.forEach((item, idx) => {
                    detailSummary += `${idx + 1}. "${item.oldName}" → "${item.newName}"\n`;
                });
                detailSummary += `\n💡 Changed roads are highlighted in bright green on the map.`;
            }

            alert(detailSummary);
            this.updateStatus(`✅ Re-geocoded ${duplicateRoads.length} roads: ${successCount} changed (highlighted in green), ${unchangedCount} unchanged`);
        } else {
            // No changes
            const summary =
                `✅ Re-geocoding complete!\n\n` +
                `Changed: ${successCount}\n` +
                `Unchanged: ${unchangedCount}\n` +
                `Errors: ${errorCount}`;

            alert(summary);
            this.updateStatus(`✅ Re-geocoded ${duplicateRoads.length} roads: ${successCount} changed, ${unchangedCount} unchanged`);
        }
    }

    togglePreventDuplicateImport() {
        this.preventDuplicateImport = !this.preventDuplicateImport;
        const btn = document.getElementById('preventDuplicateImportBtn');

        if (this.preventDuplicateImport) {
            btn.classList.remove('btn-secondary');
            btn.classList.add('btn-success');
            btn.textContent = '🛡️ Skip Duplicates (ON)';
            this.updateStatus('🛡️ Duplicate prevention enabled - existing roads will be skipped during import');
        } else {
            btn.classList.remove('btn-success');
            btn.classList.add('btn-secondary');
            btn.textContent = '🛡️ Skip Duplicates (OFF)';
            this.updateStatus('⚠️ Duplicate prevention disabled - roads may be imported multiple times');
        }
    }

    updateOSMRoadTable() {
        // Filter roads if duplicate management mode is active with a selection
        let roadsToDisplay = this.osmRoadData;
        if (this.duplicateManagementMode && this.selectedDuplicateGroup) {
            // Only show roads in the selected duplicate group
            roadsToDisplay = this.duplicateGroupRoads;
        }

        this.roadVirtualState.displayData = roadsToDisplay;
        
        this._lastRoadStart = -1;
        this._lastRoadEnd = -1;
        this.renderVisibleRoadRows();
    }

    renderVisibleRoadRows() {
        const container = document.getElementById('roadVirtualScrollContainer');
        const spacer = document.getElementById('roadVirtualScrollSpacer');
        const tbody = document.getElementById('osmRoadTableBody');
        
        if (!container || !spacer || !tbody) return;

        const { rowHeight, bufferRows, displayData } = this.roadVirtualState;
        const totalRows = displayData.length;
        
        // Update spacer height to force scrollbar
        spacer.style.height = `${totalRows * rowHeight}px`;
        
        const scrollTop = container.scrollTop;
        const viewportHeight = container.clientHeight || 500;
        
        const startIndex = Math.max(0, Math.floor(scrollTop / rowHeight) - bufferRows);
        const endIndex = Math.min(
            totalRows,
            Math.ceil((scrollTop + viewportHeight) / rowHeight) + bufferRows
        );
        
        if (startIndex === this._lastRoadStart && endIndex === this._lastRoadEnd) return;
        this._lastRoadStart = startIndex;
        this._lastRoadEnd = endIndex;
        
        const frag = document.createDocumentFragment();
        const visibleSlice = displayData.slice(startIndex, endIndex);

        // Detect duplicates for status display (only need to calculate once per view update)
        const duplicates = this.detectDuplicateNames();

        visibleSlice.forEach((road) => {
            const row = this.createRoadTableRow(road, duplicates);
            frag.appendChild(row);
        });
        
        tbody.innerHTML = '';
        tbody.appendChild(frag);

        // Add edit listeners for newly rendered visible rows
        this.attachRoadTableDelegates();
    }

    createRoadTableRow(road, duplicates) {
        // Find the original index in osmRoadData
        const index = this.osmRoadData.indexOf(road);
        const row = document.createElement('tr');
        const name = road.name;

        // Determine status
        let statusColor, statusText;
        if (!name || name === 'Unnamed Road') {
            statusColor = '#e67e22';
            statusText = '● Unnamed';
        } else if (duplicates.has(name)) {
            statusColor = this.getRoadColor(road);
            const count = duplicates.get(name);
            statusText = `⚠️ Duplicate (${count}x)`;
        } else {
            statusColor = '#27ae60';
            statusText = '● Named';
        }

        // Highlight selected row or duplicate management mode
        if (road.selected) {
            row.style.backgroundColor = '#e3f2fd';
            row.style.fontWeight = 'bold';
        } else if (this.duplicateManagementMode && this.selectedDuplicateGroup === name) {
            // Highlight rows in duplicate management mode
            const isCurrentlySelected = road === this.duplicateGroupRoads[this.selectedDuplicateIndex];
            const isActionActive = road.isSelectedForDuplicateAction !== false;

            if (isCurrentlySelected) {
                row.style.backgroundColor = isActionActive ? '#fff3cd' : '#d4edda'; // Gold if active, light green if kept
                row.style.fontWeight = 'bold';
                row.style.border = isActionActive ? '2px dashed #dc3545' : '2px solid #28a745'; // Dashed red if active, solid green if kept
            } else {
                row.style.backgroundColor = isActionActive ? '#f8d7da' : '#d4edda'; // Pinkish-red if active, light green if kept
                if (!isActionActive) {
                    row.style.color = '#155724';
                }
            }
        } else if (this.duplicateManagementMode && this.selectedDuplicateGroup) {
            // Dim other rows when a group is selected
            row.style.opacity = '0.3';
        }

        row.innerHTML = `
            <td>#${road.osmId}</td>
            <td contenteditable="true" data-index="${index}" data-field="name">${road.name}</td>
            <td>${road.type}</td>
            <td><span style="color: ${statusColor}; font-weight: bold;">${statusText}</span></td>
            <td>
                <button class="btn btn-small" onclick="app.selectRoadFromTable(${index})" style="padding: 2px 8px; font-size: 11px; margin-right: 4px;">📍</button>
                <button class="btn btn-small" onclick="app.viewRoadTags(${index})" style="padding: 2px 8px; font-size: 11px; margin-right: 4px;" title="View all tags">🏷️</button>
                <button class="btn btn-small btn-danger" onclick="app.deleteOSMRoad(${index})" style="padding: 2px 8px; font-size: 11px;">🗑️</button>
            </td>
        `;

        // Make row clickable
        row.style.cursor = 'pointer';
        row.addEventListener('click', (e) => {
            // Don't trigger if clicking buttons or editable cell
            if (e.target.tagName !== 'BUTTON' && !e.target.hasAttribute('contenteditable')) {
                this.selectRoadFromTable(index);
            }
        });

        return row;
    }

    attachRoadTableDelegates() {
        const tbody = document.getElementById('osmRoadTableBody');
        if (!tbody || tbody.dataset.delegatesAttached) return;

        // Use event delegation for contenteditable blur
        tbody.addEventListener('blur', (e) => {
            if (e.target.hasAttribute('contenteditable')) {
                const index = parseInt(e.target.dataset.index);
                const field = e.target.dataset.field;
                const value = e.target.textContent.trim();

                if (this.osmRoadData[index]) {
                    const oldName = this.osmRoadData[index][field];
                    this.osmRoadData[index][field] = value;

                    // Update all road colors if name changed (for duplicate detection)
                    if (field === 'name') {
                        // Update tooltip with new name
                        const roadData = this.osmRoadData[index];
                        if (roadData.hitArea) {
                            roadData.hitArea.unbindTooltip();
                            roadData.hitArea.bindTooltip(value, {
                                permanent: false,
                                sticky: true,
                                direction: 'top',
                                className: 'road-tooltip',
                                opacity: 0.9,
                                offset: [0, -10]
                            });
                        }

                        this.updateAllRoadColors();
                        this.updateStatus(`Updated road name - duplicate detection active`);
                    } else {
                        this.updateStatus(`Updated road ${field}`);
                        this.renderVisibleRoadRows(); // Refresh virtual rows
                    }
                }
            }
        }, true); // Use capture phase to catch blur events which don't bubble normally

        tbody.dataset.delegatesAttached = 'true';
    }

    selectRoadFromTable(index) {
        if (index < 0 || index >= this.osmRoadData.length) return;

        const roadData = this.osmRoadData[index];
        const polyline = roadData.polyline;

        if (polyline) {
            if (this.duplicateManagementMode) {
                // If in duplicate management mode, handle it inside the mode context without exiting
                if (this.selectedDuplicateGroup && roadData.name === this.selectedDuplicateGroup) {
                    this.toggleDuplicateRoadSelection(roadData);
                } else {
                    this.selectDuplicateGroup(roadData);
                }
            } else {
                // Reset duplicate management mode and fast naming states when selecting from table
                this.selectedDuplicateGroup = null;
                this.hoveredRoad = null;
                this.hoveredHitArea = null;
                this.hoveredRoadDraftName = '';

                // Normal selection
                this.selectOSMRoad(roadData, polyline);
            }

            // Zoom close to the road (same as map click behavior)
            const bounds = polyline.getBounds();
            const center = bounds.getCenter();
            const currentZoom = this.map.getZoom();

            // Zoom close for better visibility (level 17-18)
            if (currentZoom < 17) {
                // Zoom in close to level 18
                this.map.setView(center, 18, { animate: true, duration: 0.5 });
            } else {
                // Just pan to center, maintaining close zoom
                this.map.panTo(center, { animate: true, duration: 0.3 });
            }
        }
    }

    viewRoadTags(index) {
        if (index < 0 || index >= this.osmRoadData.length) return;

        const road = this.osmRoadData[index];

        // Create modal content
        let tagsHTML = `
            <div style="background: white; padding: 20px; border-radius: 8px; max-width: 600px; max-height: 80vh; overflow-y: auto;">
                <h3 style="margin-top: 0; color: #333;">All Tags & Attributes for Road #${road.osmId}</h3>
                
                <div style="margin-bottom: 20px;">
                    <h4 style="color: #27ae60; margin-bottom: 10px;">📋 Road Information</h4>
                    <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
                        <tr style="background: #f5f5f5;">
                            <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold; width: 40%;">Name</td>
                            <td style="padding: 8px; border: 1px solid #ddd;">${road.name}</td>
                        </tr>
                        <tr>
                            <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Type (Highway)</td>
                            <td style="padding: 8px; border: 1px solid #ddd;">${road.type}</td>
                        </tr>
                        <tr style="background: #f5f5f5;">
                            <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">OSM ID</td>
                            <td style="padding: 8px; border: 1px solid #ddd;">${road.osmId}</td>
                        </tr>
                        <tr>
                            <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Center Lat</td>
                            <td style="padding: 8px; border: 1px solid #ddd;">${road.lat.toFixed(7)}</td>
                        </tr>
                        <tr style="background: #f5f5f5;">
                            <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Center Lon</td>
                            <td style="padding: 8px; border: 1px solid #ddd;">${road.lon.toFixed(7)}</td>
                        </tr>
                        <tr>
                            <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Nodes</td>
                            <td style="padding: 8px; border: 1px solid #ddd;">${road.nodes ? road.nodes.length : 0} points</td>
                        </tr>
                    </table>
                </div>
        `;

        // Add all tags
        if (road.tags && Object.keys(road.tags).length > 0) {
            tagsHTML += `
                <div style="margin-bottom: 20px;">
                    <h4 style="color: #3498db; margin-bottom: 10px;">🏷️ All Tags (${Object.keys(road.tags).length})</h4>
                    <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
            `;

            let rowBg = false;
            Object.keys(road.tags).sort().forEach(key => {
                const bgColor = rowBg ? '#f5f5f5' : 'white';
                tagsHTML += `
                    <tr style="background: ${bgColor};">
                        <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold; width: 35%; word-break: break-word;">${key}</td>
                        <td style="padding: 8px; border: 1px solid #ddd; word-break: break-word;">${road.tags[key]}</td>
                    </tr>
                `;
                rowBg = !rowBg;
            });

            tagsHTML += `</table></div>`;
        }

        // Add way attributes if present
        if (road.wayAttributes && Object.keys(road.wayAttributes).length > 0) {
            tagsHTML += `
                <div style="margin-bottom: 20px;">
                    <h4 style="color: #e67e22; margin-bottom: 10px;">⚙️ Way Attributes (${Object.keys(road.wayAttributes).length})</h4>
                    <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
            `;

            let rowBg = false;
            Object.keys(road.wayAttributes).sort().forEach(key => {
                const bgColor = rowBg ? '#f5f5f5' : 'white';
                tagsHTML += `
                    <tr style="background: ${bgColor};">
                        <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold; width: 35%; word-break: break-word;">${key}</td>
                        <td style="padding: 8px; border: 1px solid #ddd; word-break: break-word;">${road.wayAttributes[key]}</td>
                    </tr>
                `;
                rowBg = !rowBg;
            });

            tagsHTML += `</table></div>`;
        }

        tagsHTML += `
                <div style="margin-top: 20px; text-align: right;">
                    <button class="btn btn-primary" onclick="document.getElementById('tagsModal').style.display='none'" style="padding: 8px 16px;">Close</button>
                </div>
            </div>
        `;

        // Create or update modal
        let modal = document.getElementById('tagsModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'tagsModal';
            document.body.appendChild(modal);
        }

        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.5);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 10000;
        `;

        modal.innerHTML = tagsHTML;
        modal.onclick = (e) => {
            if (e.target === modal) {
                modal.style.display = 'none';
            }
        };
    }

    deleteOSMRoad(index) {
        if (index < 0 || index >= this.osmRoadData.length) return;

        const roadData = this.osmRoadData[index];

        // Remove visible polyline
        if (this.osmRoadMarkers[index] && this.osmRoadMarkers[index].marker) {
            this.osmRoadLayer.removeLayer(this.osmRoadMarkers[index].marker);
        }

        // Remove invisible hitArea (transparent margin)
        if (roadData.hitArea) {
            this.osmRoadLayer.removeLayer(roadData.hitArea);
        }

        // Remove data
        this.osmRoadData.splice(index, 1);
        this.osmRoadMarkers.splice(index, 1);

        this.updateOSMRoadTable();
        this.updateOSMRoadCount();
        this.updateStatus('Road deleted');
    }

    // Check if a road geometry already exists (physical presence check)
    isRoadGeometryDuplicate(newRoadNodes, existingRoads, threshold = 0.0001) {
        // threshold in degrees (~11 meters at equator)
        // Check if the new road's geometry overlaps significantly with any existing road

        for (const existingRoad of existingRoads) {
            // Quick check: if roads have very different number of nodes, likely not duplicates
            const nodeDiff = Math.abs(newRoadNodes.length - existingRoad.nodes.length);
            if (nodeDiff > newRoadNodes.length * 0.5) continue; // More than 50% difference

            // Check how many nodes from the new road are very close to the existing road's path
            let matchingNodes = 0;

            for (const newNode of newRoadNodes) {
                // Check if this node is close to any node in the existing road
                const hasCloseNode = existingRoad.nodes.some(existingNode => {
                    const latDiff = Math.abs(newNode.lat - existingNode.lat);
                    const lonDiff = Math.abs(newNode.lon - existingNode.lon);
                    return latDiff < threshold && lonDiff < threshold;
                });

                if (hasCloseNode) matchingNodes++;
            }

            // If more than 70% of nodes match, consider it a duplicate
            const matchPercentage = matchingNodes / newRoadNodes.length;
            if (matchPercentage > 0.7) {
                console.log(`🛡️ Geometry match found: ${matchingNodes}/${newRoadNodes.length} nodes (${(matchPercentage * 100).toFixed(1)}%) match existing road`);
                return true; // Duplicate found
            }
        }

        return false; // No duplicate found
    }

    detectDuplicateNames() {
        // Count occurrences of each name
        const nameCounts = new Map();

        this.osmRoadData.forEach(road => {
            const name = road.name;
            if (name && name !== 'Unnamed Road') {
                nameCounts.set(name, (nameCounts.get(name) || 0) + 1);
            }
        });

        // Find duplicates (names that appear more than once)
        const duplicates = new Map();
        nameCounts.forEach((count, name) => {
            if (count > 1) {
                duplicates.set(name, count);
            }
        });

        return duplicates;
    }

    assignColorToDuplicateName(name) {
        // If already assigned, return existing color
        if (this.duplicateNameColors.has(name)) {
            const existingColor = this.duplicateNameColors.get(name);
            console.log(`🎨 Using existing color ${existingColor} for duplicate name "${name}"`);
            return existingColor;
        }

        // Assign next color from palette (cycling through)
        const color = this.duplicateColorPalette[this.nextColorIndex];
        this.duplicateNameColors.set(name, color);

        // Move to next color (wrap around if needed)
        this.nextColorIndex = (this.nextColorIndex + 1) % this.duplicateColorPalette.length;

        console.log(`🎨 Assigned NEW color ${color} (index ${this.nextColorIndex - 1}) to duplicate name "${name}"`);

        return color;
    }

    getRoadColor(road) {
        const name = road.name;

        // Check if unnamed
        if (!name || name === 'Unnamed Road') {
            return '#e67e22'; // Orange for unnamed
        }

        // If this name has been assigned a duplicate color, use it
        if (this.duplicateNameColors.has(name)) {
            return this.duplicateNameColors.get(name);
        }

        // If unique name (not in duplicate colors map)
        return '#27ae60'; // Green for unique named roads
    }

    lightenColor(color, percent) {
        // Convert hex to RGB
        const num = parseInt(color.replace('#', ''), 16);
        const r = (num >> 16) + Math.round(2.55 * percent);
        const g = ((num >> 8) & 0x00FF) + Math.round(2.55 * percent);
        const b = (num & 0x0000FF) + Math.round(2.55 * percent);

        // Clamp values
        const newR = Math.min(255, Math.max(0, r));
        const newG = Math.min(255, Math.max(0, g));
        const newB = Math.min(255, Math.max(0, b));

        return `#${((newR << 16) | (newG << 8) | newB).toString(16).padStart(6, '0')}`;
    }

    updateAllRoadColors() {
        // Detect current duplicates
        const currentDuplicates = this.detectDuplicateNames();

        // Log duplicate detection
        console.log(`🎨 Duplicate Detection: Found ${currentDuplicates.size} duplicate name groups`);
        currentDuplicates.forEach((count, name) => {
            console.log(`  - "${name}": ${count} roads`);
        });

        // IMPORTANT: Clear and rebuild color assignments to ensure consistency
        // This prevents issues where roads with same name get different colors
        this.duplicateNameColors.clear();
        this.nextColorIndex = 0;

        // Pre-assign colors to all duplicate names in deterministic order
        // Sort names alphabetically for consistent color assignment
        const sortedDuplicateNames = Array.from(currentDuplicates.keys()).sort();
        sortedDuplicateNames.forEach(name => {
            this.assignColorToDuplicateName(name);
        });

        // Verify uniqueness: Check that each duplicate group has a unique color
        console.log('🔍 Verifying color uniqueness...');
        const colorToNames = new Map();
        this.duplicateNameColors.forEach((color, name) => {
            if (!colorToNames.has(color)) {
                colorToNames.set(color, []);
            }
            colorToNames.get(color).push(name);
        });

        // Log any color conflicts
        let hasConflicts = false;
        colorToNames.forEach((names, color) => {
            if (names.length > 1) {
                console.warn(`⚠️ COLOR CONFLICT: ${names.length} groups share color ${color}:`, names);
                hasConflicts = true;
            }
        });

        if (!hasConflicts) {
            console.log('✅ All duplicate groups have unique colors');
        }

        // Update all road polyline colors
        let updatedCount = 0;
        this.osmRoadData.forEach((road, index) => {
            const newColor = this.getRoadColor(road);

            if (road.polyline) {
                const oldColor = road.polyline.originalStyle.color;
                road.polyline.originalStyle.color = newColor;
                if (!road.selected) {
                    road.polyline.setStyle({ color: newColor });
                }
                if (oldColor !== newColor) {
                    updatedCount++;
                }
            }
        });

        console.log(`✅ Updated ${updatedCount} road colors`);

        // Update table
        this.updateOSMRoadTable();

        // Update intersection and endpoint markers
        this.updateIntersectionMarkers();
        this.updateEndpointMarkers();
    }

    updateEndpointMarkers() {
        // Clear existing endpoint markers
        if (this.endpointLayer) {
            this.endpointLayer.clearLayers();
        }
        this.endpointMarkers = [];

        if (this.osmRoadData.length === 0) {
            return;
        }

        console.log('🔵 Marking road endpoints...');

        // Track all endpoints to detect connections
        const endpointMap = new Map(); // "lat,lon" -> array of road info

        // Collect all endpoints
        this.osmRoadData.forEach((road, roadIndex) => {
            if (!road.nodes || road.nodes.length < 2) return;

            // First node (start)
            const startNode = road.nodes[0];
            const startKey = `${startNode.lat.toFixed(6)},${startNode.lon.toFixed(6)}`;
            if (!endpointMap.has(startKey)) {
                endpointMap.set(startKey, []);
            }
            endpointMap.get(startKey).push({
                roadId: road.osmId,
                roadName: road.name || 'Unnamed',
                position: 'start'
            });

            // Last node (end)
            const endNode = road.nodes[road.nodes.length - 1];
            const endKey = `${endNode.lat.toFixed(6)},${endNode.lon.toFixed(6)}`;
            if (!endpointMap.has(endKey)) {
                endpointMap.set(endKey, []);
            }
            endpointMap.get(endKey).push({
                roadId: road.osmId,
                roadName: road.name || 'Unnamed',
                position: 'end'
            });
        });

        // Create markers for endpoints where 2+ roads meet
        let connectionCount = 0;
        endpointMap.forEach((roads, key) => {
            if (roads.length >= 2) {
                const [lat, lon] = key.split(',').map(Number);

                // Create a very small discrete marker for connections
                const marker = L.circleMarker([lat, lon], {
                    radius: 1.5,
                    fillColor: '#00FF00',
                    color: '#FFFFFF',
                    weight: 0.5,
                    opacity: 0.7,
                    fillOpacity: 0.6,
                    className: 'endpoint-marker'
                });

                // Build tooltip text
                const roadNames = roads.map(r => `${r.roadName} (${r.position})`).join('\n');
                marker.bindTooltip(`🔗 Connection Point\n${roads.length} roads meet:\n${roadNames}`, {
                    permanent: false,
                    direction: 'top',
                    className: 'endpoint-tooltip'
                });

                marker.addTo(this.endpointLayer);
                this.endpointMarkers.push(marker);
                connectionCount++;
            }
        });

        console.log(`✅ Added ${connectionCount} endpoint connection markers`);
    }

    updateIntersectionMarkers() {
        // Ensure intersectionLayer exists and is attached to map
        if (!this.intersectionLayer) {
            if (this.map) {
                this.intersectionLayer = L.layerGroup().addTo(this.map);
            }
        } else {
            this.intersectionLayer.clearLayers();
        }
        this.intersectionMarkers = [];

        if (this.osmRoadData.length < 2) {
            return; // Need at least 2 roads to have intersections
        }

        console.log('🔍 Detecting road intersections...');

        // Find all intersection points
        const intersections = new Map(); // Map of "lat,lon" -> count

        // Check each road's nodes
        this.osmRoadData.forEach((road, roadIndex) => {
            if (!road.nodes || road.nodes.length < 2) return;

            road.nodes.forEach((node, nodeIndex) => {
                // Skip first and last nodes (endpoints, not intersections)
                if (nodeIndex === 0 || nodeIndex === road.nodes.length - 1) return;

                const key = `${node.lat.toFixed(6)},${node.lon.toFixed(6)}`;

                // Check if this point is on another road
                let isIntersection = false;
                this.osmRoadData.forEach((otherRoad, otherIndex) => {
                    if (otherIndex === roadIndex) return; // Skip same road
                    if (!otherRoad.nodes) return;

                    // Check if this point is on the other road
                    otherRoad.nodes.forEach(otherNode => {
                        const dist = this.getDistance(node.lat, node.lon, otherNode.lat, otherNode.lon);
                        if (dist < 0.00001) { // Very close (about 1 meter)
                            isIntersection = true;
                        }
                    });
                });

                if (isIntersection) {
                    intersections.set(key, (intersections.get(key) || 0) + 1);
                }
            });
        });

        console.log(`✅ Found ${intersections.size} intersection points`);

        // Create markers for intersections
        intersections.forEach((count, key) => {
            const [lat, lon] = key.split(',').map(Number);

            // Create a very small discrete circle marker
            const marker = L.circleMarker([lat, lon], {
                radius: 1.5,
                fillColor: '#FF0000',
                color: '#FFFFFF',
                weight: 0.5,
                opacity: 0.7,
                fillOpacity: 0.6
            });

            // Add tooltip
            marker.bindTooltip(`Intersection (${count} roads)`, {
                permanent: false,
                direction: 'top',
                className: 'intersection-tooltip'
            });

            if (this.intersectionLayer) {
                marker.addTo(this.intersectionLayer);
                this.intersectionMarkers.push(marker);
            }
        });

        console.log(`📍 Added ${this.intersectionMarkers.length} intersection markers`);
    }

    getDistance(lat1, lon1, lat2, lon2) {
        // Simple Euclidean distance for small distances
        const dlat = lat2 - lat1;
        const dlon = lon2 - lon1;
        return Math.sqrt(dlat * dlat + dlon * dlon);
    }

    toggleSplitRoadMode() {
        this.splitRoadMode = !this.splitRoadMode;
        const btn = document.getElementById('splitRoadModeBtn');

        if (this.splitRoadMode) {
            btn.classList.remove('btn-secondary');
            btn.classList.add('btn-danger');
            btn.textContent = '✂️ Split (Active)';
            this.updateStatus('✂️ Split Road Mode: Click on a road to select it, then click on points to mark where to split');

            // Clear previous split data
            this.splitPoints = [];
            this.splitRoadTarget = null;
            this.clearSplitPointMarkers();
        } else {
            btn.classList.remove('btn-danger');
            btn.classList.add('btn-secondary');
            btn.textContent = '✂️ Split Road';
            this.updateStatus('Split Road Mode deactivated');

            // Clear split data
            this.splitPoints = [];
            this.splitRoadTarget = null;
            this.clearSplitPointMarkers();
        }
    }

    clearSplitPointMarkers() {
        if (this.splitPointMarkers) {
            this.splitPointMarkers.forEach(marker => {
                if (this.osmRoadLayer) {
                    this.osmRoadLayer.removeLayer(marker);
                }
            });
            this.splitPointMarkers = [];
        }
    }

    markSplitPoint(latlng) {
        // Add split point marker
        const marker = L.circleMarker(latlng, {
            radius: 6,
            fillColor: '#ff0000',
            color: '#ffffff',
            weight: 2,
            opacity: 1,
            fillOpacity: 0.8
        }).addTo(this.osmRoadLayer);

        // Add label
        marker.bindTooltip(`Split ${this.splitPoints.length + 1}`, {
            permanent: true,
            direction: 'top',
            className: 'split-point-label'
        }).openTooltip();

        this.splitPointMarkers.push(marker);
        this.splitPoints.push(latlng);

        this.updateStatus(`Split point ${this.splitPoints.length} marked. Click "Confirm Split" or mark more points.`);

        // Show confirm button
        this.showSplitConfirmDialog();
    }

    showSplitConfirmDialog() {
        // Create or update dialog
        let dialog = document.getElementById('splitConfirmDialog');
        if (!dialog) {
            dialog = document.createElement('div');
            dialog.id = 'splitConfirmDialog';
            document.body.appendChild(dialog);
        }

        dialog.style.cssText = `
            position: fixed;
            top: 100px;
            right: 20px;
            background: white;
            padding: 15px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            z-index: 10000;
            min-width: 250px;
        `;

        dialog.innerHTML = `
            <h4 style="margin-top: 0; color: #333;">Split Road</h4>
            <p style="font-size: 13px; color: #666;">Road: <strong>${this.splitRoadTarget.name}</strong></p>
            <p style="font-size: 13px; color: #666;">Split points marked: <strong>${this.splitPoints.length}</strong></p>
            <p style="font-size: 12px; color: #999;">Road will be divided into <strong>${this.splitPoints.length + 1}</strong> segments</p>
            <div style="display: flex; gap: 8px; margin-top: 15px;">
                <button class="btn btn-success" onclick="app.confirmSplit()" style="flex: 1; font-size: 12px; padding: 8px;">
                    ✓ Confirm Split
                </button>
                <button class="btn btn-secondary" onclick="app.cancelSplit()" style="flex: 1; font-size: 12px; padding: 8px;">
                    ✗ Cancel
                </button>
            </div>
        `;
    }

    confirmSplit() {
        if (!this.splitRoadTarget || this.splitPoints.length === 0) {
            alert('No split points marked');
            return;
        }

        // Find closest nodes to each split point
        const splitNodeIndices = this.splitPoints.map(point => {
            return this.findClosestNodeIndex(this.splitRoadTarget.nodes, point);
        });

        // Sort indices to split in order
        splitNodeIndices.sort((a, b) => a - b);

        // Remove duplicates
        const uniqueIndices = [...new Set(splitNodeIndices)];

        if (uniqueIndices.length === 0) {
            alert('No valid split points found');
            this.cancelSplit();
            return;
        }

        // Split the road
        this.splitRoad(this.splitRoadTarget, uniqueIndices);

        // Clean up
        this.cancelSplit();
        this.toggleSplitRoadMode(); // Exit split mode
    }

    cancelSplit() {
        // Remove dialog
        const dialog = document.getElementById('splitConfirmDialog');
        if (dialog) {
            dialog.remove();
        }

        // Clear split points
        this.clearSplitPointMarkers();
        this.splitPoints = [];
        this.splitRoadTarget = null;
    }

    findClosestNodeIndex(nodes, latlng) {
        let closestIndex = 0;
        let minDistance = Infinity;

        nodes.forEach((node, index) => {
            const distance = Math.sqrt(
                Math.pow(node.lat - latlng.lat, 2) +
                Math.pow(node.lon - latlng.lng, 2)
            );

            if (distance < minDistance) {
                minDistance = distance;
                closestIndex = index;
            }
        });

        return closestIndex;
    }

    splitRoad(originalRoad, splitIndices) {
        // Find the original road index
        const originalIndex = this.osmRoadData.findIndex(r => r === originalRoad);
        if (originalIndex === -1) return;

        // Create segments
        const segments = [];
        let startIdx = 0;

        splitIndices.forEach((splitIdx, i) => {
            if (splitIdx > startIdx && splitIdx < originalRoad.nodes.length - 1) {
                const segmentNodes = originalRoad.nodes.slice(startIdx, splitIdx + 1);
                if (segmentNodes.length >= 2) {
                    segments.push(segmentNodes);
                }
                startIdx = splitIdx;
            }
        });

        // Add final segment
        const finalSegment = originalRoad.nodes.slice(startIdx);
        if (finalSegment.length >= 2) {
            segments.push(finalSegment);
        }

        // If we couldn't create valid segments, abort
        if (segments.length < 2) {
            alert('Could not create valid segments. Please mark different split points.');
            return;
        }

        // Remove original road from map
        if (this.osmRoadMarkers[originalIndex] && this.osmRoadMarkers[originalIndex].marker) {
            this.osmRoadLayer.removeLayer(this.osmRoadMarkers[originalIndex].marker);
        }

        // Remove original from data
        this.osmRoadData.splice(originalIndex, 1);
        this.osmRoadMarkers.splice(originalIndex, 1);

        // Create new roads for each segment
        segments.forEach((segmentNodes, segmentIdx) => {
            // Calculate point at 38% of road length with smart collision avoidance and name exemption
            const roadPoint = this.calculateRoadPointAtPercentage(segmentNodes, 0.38, this.osmRoadData, originalRoad.name);
            const centerLat = roadPoint.lat;
            const centerLon = roadPoint.lon;

            // Log if collision avoidance was applied
            if (roadPoint.avoided) {
                console.log(`🔄 Split segment ${segmentIdx + 1}: Moved from ${roadPoint.originalPercent.toFixed(0)}% to ${roadPoint.newPercent.toFixed(0)}%`);
            }

            // Create new road data with unique positive ID
            const newRoad = {
                id: `${this.nextPositiveRoadId}`,
                osmId: `${this.nextPositiveRoadId}`,
                name: originalRoad.name, // Preserve name
                osmOriginalName: originalRoad.osmOriginalName, // Preserve original OSM name
                type: originalRoad.type, // Preserve type
                lat: centerLat,
                lon: centerLon,
                tags: JSON.parse(JSON.stringify(originalRoad.tags || {})), // Copy all tags
                wayAttributes: JSON.parse(JSON.stringify(originalRoad.wayAttributes || {})), // Copy attributes
                nodes: segmentNodes,
                yandexStreetName: originalRoad.yandexStreetName,
                originalTags: JSON.parse(JSON.stringify(originalRoad.tags || {}))
            };

            this.nextPositiveRoadId++; // Increment for next road

            // Add to data
            this.osmRoadData.push(newRoad);

            // Add to map
            this.addOSMRoadMarker(newRoad);
        });

        // Update UI with duplicate detection
        this.updateAllRoadColors(); // This calls updateOSMRoadTable internally
        this.updateOSMRoadCount();
        this.updateStatus(`✂️ Road split into ${segments.length} segments with unique IDs`);
    }
    exportOSMRoads() {
        if (this.osmRoadData.length === 0) {
            alert('No roads to export. Import roads from OSM first.');
            return;
        }

        // Build OSM XML with proper way elements
        let osmContent = `<?xml version='1.0' encoding='utf-8'?>
<osm version="0.6" generator="cadastral-mapping-app-road-manager">
`;

        let nodeIdCounter = -1;
        let wayIdCounter = -1;
        const nodeIdMap = new Map(); // Track node IDs to avoid duplicates
        const newIds = []; // Track new IDs to sync
        const usedNodeIds = new Set();
        const usedWayIds = new Set();
        const tempUsedSet = new Set(); // Track IDs used in this export

        // Helper to get ID (Positive or Negative)
        const getNextId = (isWay = false) => {
            if (this.positiveIdMode) {
                try {
                    const id = this.generateUniqueOSMId(tempUsedSet);
                    newIds.push(id);
                    tempUsedSet.add(id);
                    return id;
                } catch (e) {
                    console.error('ID Gen Error:', e);
                    return isWay ? wayIdCounter-- : nodeIdCounter--;
                }
            } else {
                return isWay ? wayIdCounter-- : nodeIdCounter--;
            }
        };

        const nodesList = [];
        const waysList = [];

        // First pass: Extract all unique nodes, conserving original OSM node IDs!
        this.osmRoadData.forEach((road) => {
            if (road.nodes && road.nodes.length > 0) {
                road.nodes.forEach((node) => {
                    const nodeKey = `${node.lat.toFixed(7)}_${node.lon.toFixed(7)}`;

                    if (!nodeIdMap.has(nodeKey)) {
                        let nodeId;
                        // Keep 1 original street node ID
                        if (node.osmId || node.id) {
                            const parsed = parseInt(node.osmId || node.id);
                            if (!isNaN(parsed) && parsed > 0 && !usedNodeIds.has(parsed)) {
                                nodeId = parsed;
                                usedNodeIds.add(nodeId);
                                tempUsedSet.add(nodeId);
                            }
                        }
                        // If duplicate or missing: generate a different ID for the other!
                        if (!nodeId) {
                            nodeId = getNextId(false);
                            usedNodeIds.add(nodeId);
                            tempUsedSet.add(nodeId);
                        }
                        nodeIdMap.set(nodeKey, nodeId);

                        const versionAttr = (this.positiveIdMode || nodeId > 0) ? ' version="1"' : '';
                        const nodeXml = `  <node id="${nodeId}" lat="${node.lat.toFixed(7)}" lon="${node.lon.toFixed(7)}"${versionAttr} />\n`;
                        nodesList.push({ id: nodeId, xml: nodeXml });
                    }
                });
            }
        });

        // Second pass: Build all ways (roads) with references to nodes, conserving original OSM way IDs!
        this.osmRoadData.forEach((road) => {
            let wayId;
            // Keep 1 original street way ID
            if (road.osmId || road.id) {
                const parsed = parseInt(road.osmId || road.id);
                if (!isNaN(parsed) && parsed > 0 && !usedWayIds.has(parsed)) {
                    wayId = parsed;
                    usedWayIds.add(wayId);
                    tempUsedSet.add(wayId);
                }
            }
            // If duplicate or missing: generate a different ID for the other!
            if (!wayId) {
                wayId = getNextId(true);
                usedWayIds.add(wayId);
                tempUsedSet.add(wayId);
            }

            // Build way opening tag with all preserved attributes
            let wayTag = `  <way id="${wayId}"`;

            // Add version="1" for positive IDs (imported or generated)
            if (this.positiveIdMode || wayId > 0) {
                wayTag += ' version="1"';
            }

            if (road.wayAttributes) {
                Object.keys(road.wayAttributes).forEach(key => {
                    if (key !== 'id' && key !== 'version') {
                        wayTag += ` ${key}="${this.escapeXML(road.wayAttributes[key])}"`;
                    }
                });
            }
            wayTag += `>\n`;
            let wayXml = wayTag;

            // Add node references (nd elements) using the preserved road node IDs
            if (road.nodes && road.nodes.length > 0) {
                road.nodes.forEach((node) => {
                    const nodeKey = `${node.lat.toFixed(7)}_${node.lon.toFixed(7)}`;
                    const nodeId = nodeIdMap.get(nodeKey);

                    wayXml += `    <nd ref="${nodeId}" />\n`;
                });
            }

            // Add name tag (use edited name)
            if (road.name && road.name !== 'Unnamed Road') {
                wayXml += `    <tag k="name" v="${this.escapeXML(road.name)}" />\n`;
            }

            // Add highway type
            if (road.type) {
                wayXml += `    <tag k="highway" v="${this.escapeXML(road.type)}" />\n`;
            }

            // Add ALL other original tags - complete preservation
            if (road.tags) {
                Object.keys(road.tags).forEach(key => {
                    if (key !== 'name' && key !== 'highway' && key !== 'name:yandex') {
                        wayXml += `    <tag k="${this.escapeXML(key)}" v="${this.escapeXML(road.tags[key])}" />\n`;
                    }
                });
            }

            wayXml += `  </way>\n`;
            waysList.push({ id: wayId, xml: wayXml });
        });

        // Automatically sort nodes and ways numerically in ascending order by ID
        nodesList.sort((a, b) => a.id - b.id);
        waysList.sort((a, b) => a.id - b.id);

        // Output all sorted nodes first, followed by all sorted ways
        nodesList.forEach(n => { osmContent += n.xml; });
        waysList.forEach(w => { osmContent += w.xml; });

        osmContent += `</osm>`;

        // Download file
        const blob = new Blob([osmContent], { type: 'application/xml;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');

        const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
        const filename = `osm_roads_${timestamp}.osm`;

        link.setAttribute('href', url);
        link.setAttribute('download', filename);
        link.style.visibility = 'hidden';

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        this.updateStatus(`📤 Exported ${this.osmRoadData.length} roads as proper OSM ways to ${filename}`);

        // Sync new IDs if in positive mode
        if (this.positiveIdMode && newIds.length > 0) {
            this.syncNewIdsToServer(newIds);
        }
    }
    exportCombinedOSM() {
        const hasPins = this.houseData.length > 0;
        const hasRoads = this.osmRoadData.length > 0;

        if (!hasPins && !hasRoads) {
            alert('No data to export. Please add house pins or import roads first.');
            return;
        }

        // Build OSM XML with proper structure
        let osmContent = `<?xml version='1.0' encoding='utf-8'?>
<osm version="0.6" generator="cadastral-mapping-app-combined">
`;

        let nodeIdCounter = -1;
        let wayIdCounter = -1;
        const nodeIdMap = new Map(); // Track node IDs to avoid duplicates
        const newIds = []; // Track new IDs to sync
        const usedNodeIds = new Set();
        const usedWayIds = new Set();
        const tempUsedSet = new Set(); // Track IDs used in this export

        // Helper to get ID (Positive or Negative)
        const getNextId = (isWay = false) => {
            if (this.positiveIdMode) {
                try {
                    const id = this.generateUniqueOSMId(tempUsedSet);
                    newIds.push(id);
                    tempUsedSet.add(id);
                    return id;
                } catch (e) {
                    console.error('ID Gen Error:', e);
                    return isWay ? wayIdCounter-- : nodeIdCounter--;
                }
            } else {
                return isWay ? wayIdCounter-- : nodeIdCounter--;
            }
        };

        const nodesList = [];
        const waysList = [];

        // PART 1: Process road geometry nodes FIRST (streets keep their original OSM node IDs!)
        if (hasRoads) {
            this.osmRoadData.forEach((road) => {
                if (road.nodes && road.nodes.length > 0) {
                    road.nodes.forEach((node) => {
                        const nodeKey = `${node.lat.toFixed(7)}_${node.lon.toFixed(7)}`;

                        if (!nodeIdMap.has(nodeKey)) {
                            let nodeId;
                            // Keep 1 original street node ID
                            if (node.osmId || node.id) {
                                const parsed = parseInt(node.osmId || node.id);
                                if (!isNaN(parsed) && parsed > 0 && !usedNodeIds.has(parsed)) {
                                    nodeId = parsed;
                                    usedNodeIds.add(nodeId);
                                    tempUsedSet.add(nodeId);
                                }
                            }
                            // If duplicate or missing, generate a new ID
                            if (!nodeId) {
                                nodeId = getNextId(false);
                                usedNodeIds.add(nodeId);
                                tempUsedSet.add(nodeId);
                            }
                            nodeIdMap.set(nodeKey, nodeId);
                            const versionAttr = (this.positiveIdMode || nodeId > 0) ? ' version="1"' : '';

                            const nodeXml = `  <node id="${nodeId}" lat="${node.lat.toFixed(7)}" lon="${node.lon.toFixed(7)}"${versionAttr} />\n`;
                            nodesList.push({ id: nodeId, xml: nodeXml });
                        }
                    });
                }
            });
        }

        // PART 2: Process road ways (streets keep their original OSM way IDs!)
        if (hasRoads) {
            this.osmRoadData.forEach((road) => {
                let wayId;
                // Keep 1 original street way ID
                if (road.osmId || road.id) {
                    const parsed = parseInt(road.osmId || road.id);
                    if (!isNaN(parsed) && parsed > 0 && !usedWayIds.has(parsed)) {
                        wayId = parsed;
                        usedWayIds.add(wayId);
                        tempUsedSet.add(wayId);
                    }
                }
                // If duplicate or missing, generate a new ID
                if (!wayId) {
                    wayId = getNextId(true);
                    usedWayIds.add(wayId);
                    tempUsedSet.add(wayId);
                }

                // Build way opening tag with all preserved attributes
                let wayTag = `  <way id="${wayId}"`;

                // Add version="1" for positive IDs (imported or generated)
                if (this.positiveIdMode || wayId > 0) {
                    wayTag += ' version="1"';
                }

                if (road.wayAttributes) {
                    Object.keys(road.wayAttributes).forEach(key => {
                        if (key !== 'id' && key !== 'version') {
                            wayTag += ` ${key}="${this.escapeXML(road.wayAttributes[key])}"`;
                        }
                    });
                }
                wayTag += `>\n`;
                let wayXml = wayTag;

                // Add node references (nd elements) using the preserved road node IDs
                if (road.nodes && road.nodes.length > 0) {
                    road.nodes.forEach((node) => {
                        const nodeKey = `${node.lat.toFixed(7)}_${node.lon.toFixed(7)}`;
                        const nodeId = nodeIdMap.get(nodeKey);

                        wayXml += `    <nd ref="${nodeId}" />\n`;
                    });
                }

                // Add name tag (use edited name)
                if (road.name && road.name !== 'Unnamed Road') {
                    wayXml += `    <tag k="name" v="${this.escapeXML(road.name)}" />\n`;
                }

                // Add highway type
                if (road.type) {
                    wayXml += `    <tag k="highway" v="${this.escapeXML(road.type)}" />\n`;
                }

                // Add ALL other original tags - complete preservation
                if (road.tags) {
                    Object.keys(road.tags).forEach(key => {
                        if (key !== 'name' && key !== 'highway' && key !== 'name:yandex') {
                            wayXml += `    <tag k="${this.escapeXML(key)}" v="${this.escapeXML(road.tags[key])}" />\n`;
                        }
                    });
                }

                wayXml += `  </way>\n`;
                waysList.push({ id: wayId, xml: wayXml });
            });
        }

        // PART 3: Process house pins (if ID collides with a street node, keep the street and generate a different ID for the pin!)
        if (hasPins) {
            this.houseData.forEach((house) => {
                let nodeId;

                // Keep original pin OSM ID if available and NOT already taken by a street node or earlier pin
                if (house.osmId) {
                    const parsed = parseInt(house.osmId);
                    if (!isNaN(parsed) && parsed > 0 && !usedNodeIds.has(parsed)) {
                        nodeId = parsed;
                        usedNodeIds.add(nodeId);
                        tempUsedSet.add(nodeId);
                    }
                }
                // If missing or collides with a street node: generate a different positive ID!
                if (!nodeId) {
                    nodeId = getNextId(false);
                    usedNodeIds.add(nodeId);
                    tempUsedSet.add(nodeId);
                }

                const versionAttr = (this.positiveIdMode || nodeId > 0) ? ' version="1"' : '';

                let nodeXml = `  <node id="${nodeId}" lat="${house.lat.toFixed(6)}" lon="${house.lng.toFixed(6)}"${versionAttr}>\n`;

                // Add house name as 'name' tag
                if (house.name) {
                    const escapedName = this.escapeXML(house.name);
                    nodeXml += `    <tag k="name" v="${escapedName}" />\n`;
                }

                // Add custom columns as OSM tags using clean resolved values
                let hasStreetTag = false;
                this.customColumns.forEach(column => {
                    const value = this.getCustomColumnValue(house, column);
                    if (value) {
                        const tagKey = this.convertToOSMTag(column.name);
                        if (tagKey === 'addr:street') hasStreetTag = true;
                        const escapedValue = this.escapeXML(value);
                        nodeXml += `    <tag k="${tagKey}" v="${escapedValue}" />\n`;
                    }
                });

                // Fallback for house.streetName if not already exported via custom columns
                if (!hasStreetTag && house.streetName) {
                    nodeXml += `    <tag k="addr:street" v="${this.escapeXML(house.streetName)}" />\n`;
                }

                nodeXml += `  </node>\n`;
                nodesList.push({ id: nodeId, xml: nodeXml });
            });
        }

        // Automatically sort nodes and ways numerically in ascending order by ID
        nodesList.sort((a, b) => a.id - b.id);
        waysList.sort((a, b) => a.id - b.id);

        // Output all sorted nodes first, followed by all sorted ways
        nodesList.forEach(n => { osmContent += n.xml; });
        waysList.forEach(w => { osmContent += w.xml; });

        osmContent += `</osm>`;

        // Download file
        const blob = new Blob([osmContent], { type: 'application/xml;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');

        const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
        const filename = `osm_combined_${timestamp}.osm`;

        link.setAttribute('href', url);
        link.setAttribute('download', filename);
        link.style.visibility = 'hidden';

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        this.updateStatus(`📤 Exported ${this.houseData.length} pins and ${this.osmRoadData.length} roads to ${filename}`);

        // Sync new IDs if in positive mode
        if (this.positiveIdMode && newIds.length > 0) {
            this.syncNewIdsToServer(newIds);
        }
    }
    exportAllWithBoundaries() {
        const hasPins = this.houseData && this.houseData.length > 0;
        const hasRoads = this.osmRoadData && this.osmRoadData.length > 0;
        const hasBoundaries = this.adminBoundaryData && this.adminBoundaryData.length > 0;

        if (!hasPins && !hasRoads && !hasBoundaries) {
            alert('No data to export. Please add house pins, import roads, or add boundaries first.');
            return;
        }

        // Build OSM XML with proper structure
        let osmContent = `<?xml version='1.0' encoding='utf-8'?>
<osm version="0.6" generator="cadastral-mapping-app-combined-with-boundaries">
`;

        let nodeIdCounter = -1;
        let wayIdCounter = -1;
        const nodeIdMap = new Map(); // Track node IDs to avoid duplicates
        const newIds = []; // Track new IDs to sync
        const usedNodeIds = new Set();
        const usedWayIds = new Set();
        const tempUsedSet = new Set(); // Track IDs used in this export

        // Helper to get ID (Positive or Negative)
        const getNextId = (isWay = false) => {
            if (this.positiveIdMode) {
                try {
                    const id = this.generateUniqueOSMId(tempUsedSet);
                    newIds.push(id);
                    tempUsedSet.add(id);
                    return id;
                } catch (e) {
                    console.error('ID Gen Error:', e);
                    return isWay ? wayIdCounter-- : nodeIdCounter--;
                }
            } else {
                return isWay ? wayIdCounter-- : nodeIdCounter--;
            }
        };

        // Helper to extract or fallback to a unique ID for boundaries
        const getCleanNumericId = (boundary, isWay = false) => {
            // 1. Check boundary.osm_id for a valid POSITIVE imported ID that is not already taken
            if (boundary.osm_id !== undefined && boundary.osm_id !== null) {
                const parsed = parseInt(boundary.osm_id);
                if (!isNaN(parsed) && parsed > 0 && !usedWayIds.has(parsed)) {
                    usedWayIds.add(parsed);
                    tempUsedSet.add(parsed);
                    return parsed;
                }
            }

            // 2. Check boundary.id string for a valid POSITIVE numeric component that is not already taken
            if (boundary.id !== undefined && boundary.id !== null) {
                const idStr = String(boundary.id);
                const match = idStr.match(/(?:relation|way|csv|geojson)?\/?(-?\d+)/i);
                if (match) {
                    const parsed = parseInt(match[1]);
                    if (!isNaN(parsed) && parsed > 0 && !usedWayIds.has(parsed)) {
                        usedWayIds.add(parsed);
                        tempUsedSet.add(parsed);
                        return parsed;
                    }
                }
            }

            // 3. Generate a fresh unique positive random ID
            try {
                const id = this.generateUniqueOSMId(tempUsedSet);
                newIds.push(id);
                usedWayIds.add(id);
                tempUsedSet.add(id);
                return id;
            } catch (e) {
                console.error('Boundary ID Gen Error:', e);
                const id = getNextId(isWay);
                usedWayIds.add(id);
                return id;
            }
        };

        const versionAttr = ' version="1"';

        const nodesList = [];
        const waysList = [];

        // PART 1: Process road geometry nodes FIRST (streets keep their original OSM node IDs!)
        if (hasRoads) {
            this.osmRoadData.forEach((road) => {
                if (road.nodes && road.nodes.length > 0) {
                    road.nodes.forEach((node) => {
                        const nodeKey = `${node.lat.toFixed(7)}_${node.lon.toFixed(7)}`;

                        if (!nodeIdMap.has(nodeKey)) {
                            let nodeId;
                            // Keep 1 original street node ID
                            if (node.osmId || node.id) {
                                const parsed = parseInt(node.osmId || node.id);
                                if (!isNaN(parsed) && parsed > 0 && !usedNodeIds.has(parsed)) {
                                    nodeId = parsed;
                                    usedNodeIds.add(nodeId);
                                    tempUsedSet.add(nodeId);
                                }
                            }
                            // If duplicate or missing, generate a new ID
                            if (!nodeId) {
                                nodeId = getNextId(false);
                                usedNodeIds.add(nodeId);
                                tempUsedSet.add(nodeId);
                            }
                            nodeIdMap.set(nodeKey, nodeId);

                            const nodeXml = `  <node id="${nodeId}" lat="${node.lat.toFixed(7)}" lon="${node.lon.toFixed(7)}"${versionAttr} />\n`;
                            nodesList.push({ id: nodeId, xml: nodeXml });
                        }
                    });
                }
            });
        }

        // PART 2: Process road ways (streets keep their original OSM way IDs!)
        if (hasRoads) {
            this.osmRoadData.forEach((road) => {
                let wayId;
                // Keep 1 original street way ID
                if (road.osmId || road.id) {
                    const parsed = parseInt(road.osmId || road.id);
                    if (!isNaN(parsed) && parsed > 0 && !usedWayIds.has(parsed)) {
                        wayId = parsed;
                        usedWayIds.add(wayId);
                        tempUsedSet.add(wayId);
                    }
                }
                // If duplicate or missing, generate a new ID
                if (!wayId) {
                    wayId = getNextId(true);
                    usedWayIds.add(wayId);
                    tempUsedSet.add(wayId);
                }

                // Build way opening tag with all preserved attributes
                let wayTag = `  <way id="${wayId}" version="1"`;

                if (road.wayAttributes) {
                    Object.keys(road.wayAttributes).forEach(key => {
                        if (key !== 'id' && key !== 'version') {
                            wayTag += ` ${key}="${this.escapeXML(road.wayAttributes[key])}"`;
                        }
                    });
                }
                wayTag += `>\n`;
                let wayXml = wayTag;

                // Add node references (nd elements) using the preserved road node IDs
                if (road.nodes && road.nodes.length > 0) {
                    road.nodes.forEach((node) => {
                        const nodeKey = `${node.lat.toFixed(7)}_${node.lon.toFixed(7)}`;
                        const nodeId = nodeIdMap.get(nodeKey);

                        wayXml += `    <nd ref="${nodeId}" />\n`;
                    });
                }

                // Add name tag (use edited name)
                if (road.name && road.name !== 'Unnamed Road') {
                    wayXml += `    <tag k="name" v="${this.escapeXML(road.name)}" />\n`;
                }

                // Add highway type
                if (road.type) {
                    wayXml += `    <tag k="highway" v="${this.escapeXML(road.type)}" />\n`;
                }

                // Add ALL other original tags
                if (road.tags) {
                    Object.keys(road.tags).forEach(key => {
                        if (key !== 'name' && key !== 'highway' && key !== 'name:yandex') {
                            wayXml += `    <tag k="${this.escapeXML(key)}" v="${this.escapeXML(road.tags[key])}" />\n`;
                        }
                    });
                }

                wayXml += `  </way>\n`;
                waysList.push({ id: wayId, xml: wayXml });
            });
        }

        // PART 3: Process house pins (if ID collides with a street node, keep the street and generate a different ID for the pin!)
        if (hasPins) {
            this.houseData.forEach((house) => {
                let nodeId;

                // Keep original pin OSM ID if available and NOT already taken by a street node or earlier pin
                if (house.osmId) {
                    const parsed = parseInt(house.osmId);
                    if (!isNaN(parsed) && parsed > 0 && !usedNodeIds.has(parsed)) {
                        nodeId = parsed;
                        usedNodeIds.add(nodeId);
                        tempUsedSet.add(nodeId);
                    }
                }
                // If missing or collides with a street node: generate a different positive ID!
                if (!nodeId) {
                    nodeId = getNextId(false);
                    usedNodeIds.add(nodeId);
                    tempUsedSet.add(nodeId);
                }

                let nodeXml = `  <node id="${nodeId}" lat="${house.lat.toFixed(6)}" lon="${house.lng.toFixed(6)}"${versionAttr}>\n`;

                // Add house name as 'name' tag
                if (house.name) {
                    const escapedName = this.escapeXML(house.name);
                    nodeXml += `    <tag k="name" v="${escapedName}" />\n`;
                }

                // Add custom columns as OSM tags using clean resolved values
                let hasStreetTag = false;
                this.customColumns.forEach(column => {
                    const value = this.getCustomColumnValue(house, column);
                    if (value) {
                        const tagKey = this.convertToOSMTag(column.name);
                        if (tagKey === 'addr:street') hasStreetTag = true;
                        const escapedValue = this.escapeXML(value);
                        nodeXml += `    <tag k="${tagKey}" v="${escapedValue}" />\n`;
                    }
                });

                // Fallback for house.streetName if not already exported via custom columns
                if (!hasStreetTag && house.streetName) {
                    nodeXml += `    <tag k="addr:street" v="${this.escapeXML(house.streetName)}" />\n`;
                }

                nodeXml += `  </node>\n`;
                nodesList.push({ id: nodeId, xml: nodeXml });
            });
        }

        // PART 4: Process administrative boundaries
        if (hasBoundaries) {
            this.adminBoundaryData.forEach(boundary => {
                let ring = [];
                if (boundary.coordinates && boundary.coordinates.length > 0) {
                    ring = boundary.coordinates;

                    // Drill down to the first actual ring of points
                    let depth = 0;
                    while (depth < 5 && Array.isArray(ring) && ring.length > 0) {
                        const firstItem = ring[0];
                        if (typeof firstItem === 'number') {
                            break;
                        }
                        if (firstItem && typeof firstItem.lat !== 'undefined') {
                            break;
                        }
                        if (Array.isArray(firstItem) && firstItem.length >= 2 && typeof firstItem[0] === 'number') {
                            break;
                        }
                        ring = firstItem;
                        depth++;
                    }
                }

                if (ring.length > 0) {
                    // Deduplicate ring before generating nodes to prevent JOSM warnings
                    const cleanRing = [];
                    ring.forEach(pt => {
                        let lat, lon;
                        if (pt && typeof pt.lat !== 'undefined') {
                            lat = pt.lat;
                            lon = pt.lng || pt.lon;
                        } else if (Array.isArray(pt) && pt.length >= 2) {
                            lat = pt[0];
                            lon = pt[1];
                        }

                        if (typeof lat !== 'undefined' && typeof lon !== 'undefined') {
                            if (cleanRing.length > 0) {
                                const prev = cleanRing[cleanRing.length - 1];
                                if (Math.abs(prev.lat - lat) < 0.0000005 && Math.abs(prev.lon - lon) < 0.0000005) {
                                    return; // Skip consecutive duplicate
                                }
                            }
                            cleanRing.push({ lat, lon });
                        }
                    });

                    // Remove explicit closure coordinate if it overlaps the first point within tolerance.
                    if (cleanRing.length > 1) {
                        const first = cleanRing[0];
                        const last = cleanRing[cleanRing.length - 1];
                        if (Math.abs(first.lat - last.lat) < 0.0000005 && Math.abs(first.lon - last.lon) < 0.0000005) {
                            cleanRing.pop();
                        }
                    }

                    const nodeIds = [];
                    cleanRing.forEach(pt => {
                        const nodeId = getNextId(false);
                        usedNodeIds.add(nodeId);
                        const nodeXml = `  <node id="${nodeId}" lat="${pt.lat}" lon="${pt.lon}"${versionAttr} />\n`;
                        nodesList.push({ id: nodeId, xml: nodeXml });
                        nodeIds.push(nodeId);
                    });

                    // Close the loop using the exact same starting Node ID
                    if (nodeIds.length > 0) {
                        nodeIds.push(nodeIds[0]);
                    }

                    const wayId = getCleanNumericId(boundary, true);
                    let wayXml = `  <way id="${wayId}"${versionAttr}>\n`;

                    nodeIds.forEach(nid => {
                        wayXml += `    <nd ref="${nid}" />\n`;
                    });

                    // Collect all tags with fallback guarantee
                    const boundaryTags = { ...(boundary.tags || {}) };
                    if (boundary.name && !boundaryTags.name) boundaryTags.name = boundary.name;
                    if (boundary.level && !boundaryTags.admin_level) boundaryTags.admin_level = String(boundary.level);
                    if (!boundaryTags.boundary) boundaryTags.boundary = 'administrative';

                    for (const [key, value] of Object.entries(boundaryTags)) {
                        if (key === 'source' && value === 'Nominatim') continue;
                        wayXml += `    <tag k="${this.escapeXML(key)}" v="${this.escapeXML(String(value))}" />\n`;
                    }

                    wayXml += `  </way>\n`;
                    waysList.push({ id: wayId, xml: wayXml });
                }
            });
        }

        // Automatically sort nodes and ways numerically in ascending order by ID
        nodesList.sort((a, b) => a.id - b.id);
        waysList.sort((a, b) => a.id - b.id);

        // Output all sorted nodes first, followed by all sorted ways
        nodesList.forEach(n => { osmContent += n.xml; });
        waysList.forEach(w => { osmContent += w.xml; });

        osmContent += `</osm>`;

        // Download file
        const blob = new Blob([osmContent], { type: 'application/xml;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');

        const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
        const filename = `osm_all_combined_${timestamp}.osm`;

        link.setAttribute('href', url);
        link.setAttribute('download', filename);
        link.style.visibility = 'hidden';

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        this.updateStatus(`📤 Exported all data to ${filename}`);

        // Sync new IDs if in positive mode
        if (this.positiveIdMode && newIds.length > 0) {
            this.syncNewIdsToServer(newIds);
        }
    }

    clearOSMRoads() {
        if (this.osmRoadData.length === 0) {
            this.updateStatus('No roads to clear');
            return;
        }

        const confirmed = confirm(`Clear all ${this.osmRoadData.length} roads?`);
        if (!confirmed) return;

        // Clear markers
        if (this.osmRoadLayer) {
            this.osmRoadLayer.clearLayers();
        }

        // Clear intersection markers
        if (this.intersectionLayer) {
            this.intersectionLayer.clearLayers();
        }
        this.intersectionMarkers = [];

        // Clear endpoint markers
        if (this.endpointLayer) {
            this.endpointLayer.clearLayers();
        }
        this.endpointMarkers = [];

        // Clear data
        this.osmRoadData = [];
        this.osmRoadMarkers = [];

        // Clear duplicate tracking
        this.duplicateNameColors.clear();
        this.nextColorIndex = 0;

        this.updateOSMRoadTable();
        this.updateOSMRoadCount();
        this.updateStatus('All roads cleared');
    }

    updateOSMRoadCount() {
        const countSpan = document.getElementById('osmRoadCount');
        if (countSpan) {
            countSpan.textContent = this.osmRoadData.length;
        }
    }

    // ===== ROAD POLYGON SELECTION MODE METHODS =====

    toggleRoadPolygonSelectMode() {
        this.roadPolygonSelectMode = !this.roadPolygonSelectMode;
        const btn = document.getElementById('roadPolygonSelectMode');
        if (!btn) return;

        if (this.roadPolygonSelectMode) {
            // Activate polygon selection mode
            btn.classList.remove('btn-secondary');
            btn.classList.add('btn-success');
            btn.textContent = '🔷 Select (On)';

            // Disable other conflicting modes
            if (this.duplicateManagementMode) {
                this.toggleDuplicateManagementMode();
            }
            if (this.splitRoadMode) {
                this.toggleSplitRoadMode();
            }
            if (this.roadAreaSelectionMode) {
                this.updateStatus('⚠️ Disabling Road Area Selection mode first...');
                this.toggleRoadAreaSelectionMode();
            }
            if (this.polygonSelectMode) {
                this.updateStatus('⚠️ Disabling Pin Polygon Select mode first...');
                this.togglePolygonSelectMode();
            }

            // Initialize Leaflet Draw for polygon/rectangle selection
            if (!this.roadPolygonDrawnItems) {
                this.roadPolygonDrawnItems = new L.FeatureGroup();
                this.map.addLayer(this.roadPolygonDrawnItems);
            }

            if (!this.roadPolygonDrawControl) {
                this.roadPolygonDrawControl = new L.Control.Draw({
                    draw: {
                        polygon: {
                            allowIntersection: false,
                            showArea: true,
                            shapeOptions: {
                                color: '#3498db',
                                weight: 2,
                                fillOpacity: 0.2
                            }
                        },
                        rectangle: {
                            shapeOptions: {
                                color: '#3498db',
                                weight: 2,
                                fillOpacity: 0.2
                            }
                        },
                        polyline: false,
                        circle: false,
                        marker: false,
                        circlemarker: false
                    },
                    edit: {
                        featureGroup: this.roadPolygonDrawnItems,
                        remove: true
                    }
                });
                this.map.addControl(this.roadPolygonDrawControl);
            }

            // Store the event handler so we can remove it later
            this.roadPolygonCreatedHandler = (e) => {
                // Only handle if road polygon select mode is active and drawnItems exists
                if (!this.roadPolygonSelectMode || !this.roadPolygonDrawnItems) return;

                const layer = e.layer;
                this.roadPolygonDrawnItems.addLayer(layer);
                this.selectRoadsInPolygon(layer);
            };

            this.roadPolygonDeletedHandler = (e) => {
                if (!this.roadPolygonSelectMode) return;
                this.cancelRoadSelection();
            };

            // Listen for polygon/rectangle drawn
            this.map.on(L.Draw.Event.CREATED, this.roadPolygonCreatedHandler);
            this.map.on(L.Draw.Event.DELETED, this.roadPolygonDeletedHandler);

            this.updateStatus('🔷 Polygon Selection Mode: Draw a polygon or rectangle to select roads. Selected roads will appear in the list below.');
            document.body.style.cursor = 'crosshair';
        } else {
            // Deactivate polygon selection mode
            btn.classList.remove('btn-success');
            btn.classList.add('btn-secondary');
            btn.textContent = '🔷 Select';

            // Remove event handlers
            if (this.roadPolygonCreatedHandler) {
                this.map.off(L.Draw.Event.CREATED, this.roadPolygonCreatedHandler);
                this.roadPolygonCreatedHandler = null;
            }
            if (this.roadPolygonDeletedHandler) {
                this.map.off(L.Draw.Event.DELETED, this.roadPolygonDeletedHandler);
                this.roadPolygonDeletedHandler = null;
            }

            // Remove draw control
            if (this.roadPolygonDrawControl) {
                this.map.removeControl(this.roadPolygonDrawControl);
                this.roadPolygonDrawControl = null;
            }

            // Clear drawn items
            if (this.roadPolygonDrawnItems) {
                this.roadPolygonDrawnItems.clearLayers();
            }

            // Clear selection
            this.cancelRoadSelection();

            this.updateStatus('Polygon Selection Mode deactivated');
            document.body.style.cursor = '';
        }
    }

    selectRoadsInPolygon(polygonLayer) {
        // Get polygon coordinates
        const polygonLatLngs = polygonLayer.getLatLngs()[0]; // For polygon/rectangle

        // Clear previous selection
        this.selectedRoadsInPolygon = [];

        // Check each road to see if it intersects or is inside the polygon
        this.osmRoadData.forEach((road) => {
            if (!road.nodes || road.nodes.length === 0) return;

            // Check if any node of the road is inside the polygon
            const isInside = road.nodes.some(node => {
                const point = L.latLng(node.lat, node.lon);
                return this.isPointInPolygonLatLng(point, polygonLatLngs);
            });

            // Check if the road's center point is inside
            const centerInside = this.isPointInPolygonLatLng(
                L.latLng(road.lat, road.lon),
                polygonLatLngs
            );

            // If any node or center is inside, select it
            if (isInside || centerInside) {
                this.selectedRoadsInPolygon.push(road);

                // Highlight the road
                if (road.polyline) {
                    road.polyline.setStyle({
                        color: '#3498db',
                        weight: 3,
                        opacity: 1
                    });
                }
            }
        });

        // Remove the drawn polygon after selection (with a small delay for visual feedback)
        setTimeout(() => {
            if (this.roadPolygonDrawnItems) {
                this.roadPolygonDrawnItems.clearLayers();
            }
        }, 500);

        // Update UI
        this.updateSelectedRoadsList();
        this.showRoadPolygonActions();

        this.updateStatus(`✅ Selected ${this.selectedRoadsInPolygon.length} roads in polygon`);
    }

    isPointInPolygonLatLng(point, polygonLatLngs) {
        // Ray casting algorithm for point-in-polygon test
        // This version expects Leaflet LatLng objects (for road selection)
        let inside = false;
        const x = point.lng;
        const y = point.lat;

        for (let i = 0, j = polygonLatLngs.length - 1; i < polygonLatLngs.length; j = i++) {
            const xi = polygonLatLngs[i].lng;
            const yi = polygonLatLngs[i].lat;
            const xj = polygonLatLngs[j].lng;
            const yj = polygonLatLngs[j].lat;

            const intersect = ((yi > y) !== (yj > y)) &&
                (x < (xj - xi) * (y - yi) / (yj - yi) + xi);

            if (intersect) inside = !inside;
        }

        return inside;
    }

    updateSelectedRoadsList() {
        // Update the OSM road table to show only selected roads
        const tbody = document.getElementById('osmRoadTableBody');
        if (!tbody) return;

        tbody.innerHTML = '';

        this.selectedRoadsInPolygon.forEach((road) => {
            const index = this.osmRoadData.indexOf(road);
            const row = document.createElement('tr');

            // Highlight selected rows
            row.style.backgroundColor = '#e3f2fd';
            row.style.fontWeight = 'bold';

            const statusColor = road.name && road.name !== 'Unnamed Road' ? '#27ae60' : '#e67e22';
            const statusText = road.name && road.name !== 'Unnamed Road' ? '● Named' : '● Unnamed';

            row.innerHTML = `
                <td>#${road.osmId}</td>
                <td>${road.name}</td>
                <td>${road.type}</td>
                <td><span style="color: ${statusColor}; font-weight: bold;">${statusText}</span></td>
                <td>
                    <button class="btn btn-small" onclick="app.selectRoadFromTable(${index})" style="padding: 2px 8px; font-size: 11px; margin-right: 4px;">📍</button>
                    <button class="btn btn-small" onclick="app.viewRoadTags(${index})" style="padding: 2px 8px; font-size: 11px; margin-right: 4px;" title="View all tags">🏷️</button>
                </td>
            `;

            tbody.appendChild(row);
        });

        // Update count
        const countSpan = document.getElementById('selectedRoadCount');
        if (countSpan) {
            countSpan.textContent = this.selectedRoadsInPolygon.length;
        }
    }

    showRoadPolygonActions() {
        const actionsPanel = document.getElementById('roadPolygonActions');
        if (actionsPanel) {
            actionsPanel.style.display = this.selectedRoadsInPolygon.length > 0 ? 'block' : 'none';
        }
    }

    deleteSelectedRoads() {
        if (this.selectedRoadsInPolygon.length === 0) {
            this.updateStatus('No roads selected');
            return;
        }

        const count = this.selectedRoadsInPolygon.length;
        const confirmed = confirm(
            `Delete ${count} selected roads?\n\n` +
            'This action cannot be undone.'
        );

        if (!confirmed) return;

        // Remove each selected road
        this.selectedRoadsInPolygon.forEach((road) => {
            // Remove from map
            if (road.polyline) {
                this.osmRoadLayer.removeLayer(road.polyline);
            }
            if (road.hitArea) {
                this.osmRoadLayer.removeLayer(road.hitArea);
            }

            // Remove from data array
            const index = this.osmRoadData.indexOf(road);
            if (index >= 0) {
                this.osmRoadData.splice(index, 1);
            }

            // Remove from markers array
            const markerIndex = this.osmRoadMarkers.findIndex(m => m.roadData === road);
            if (markerIndex >= 0) {
                this.osmRoadMarkers.splice(markerIndex, 1);
            }
        });

        // Clear selection and update UI
        this.cancelRoadSelection();
        this.updateAllRoadColors();
        this.updateOSMRoadCount();

        this.updateStatus(`✅ Deleted ${count} roads`);
    }

    wipeSelectedRoadNames() {
        if (this.selectedRoadsInPolygon.length === 0) {
            this.updateStatus('No roads selected');
            return;
        }

        const count = this.selectedRoadsInPolygon.length;
        const confirmed = confirm(
            `Clear names for ${count} selected roads?\n\n` +
            'All selected roads will be renamed to "Unnamed Road".'
        );

        if (!confirmed) return;

        // Clear names for each selected road
        this.selectedRoadsInPolygon.forEach((road) => {
            road.name = 'Unnamed Road';

            // Update tooltip
            if (road.hitArea) {
                road.hitArea.unbindTooltip();
                road.hitArea.bindTooltip('Unnamed Road', {
                    permanent: false,
                    sticky: true,
                    direction: 'top',
                    className: 'road-tooltip',
                    opacity: 0.9,
                    offset: [0, -10]
                });

                // UPDATE POPUP (Fixes sync issue)
                const unnamedColor = '#e67e22';
                road.hitArea.setPopupContent(`
                    <div style="font-size: 13px;">
                        <strong>Unnamed Road</strong><br>
                        <small>Type: ${road.type}</small><br>
                        <small>ID: ${road.osmId}</small><br>
                        <small>Status: ⚠️ Unnamed</small><br>
                        <small style="color: ${unnamedColor};">● Orange (no name)</small>
                    </div>
                `);
            }

            // Update color to orange (unnamed)
            if (road.polyline) {
                const unnamedColor = '#e67e22';
                road.polyline.originalStyle.color = unnamedColor;
                road.polyline.setStyle({ color: unnamedColor });
            }
        });

        // Clear selection and update UI
        this.cancelRoadSelection();
        this.updateAllRoadColors();

        this.updateStatus(`✅ Cleared names for ${count} roads`);
    }

    cancelRoadSelection() {
        // Reset road colors
        if (this.selectedRoadsInPolygon) {
            this.selectedRoadsInPolygon.forEach((road) => {
                if (road.polyline && road.polyline.originalStyle) {
                    road.polyline.setStyle(road.polyline.originalStyle);
                }
            });
        }

        // Clear selection
        this.selectedRoadsInPolygon = [];

        // Hide actions panel
        const actionsPanel = document.getElementById('roadPolygonActions');
        if (actionsPanel) {
            actionsPanel.style.display = 'none';
        }

        // Clear drawn polygons
        if (this.roadPolygonDrawnItems) {
            this.roadPolygonDrawnItems.clearLayers();
        }

        // Restore full table view
        this.updateOSMRoadTable();

        this.updateStatus('Selection cancelled');
    }

    // ===== DUPLICATE MANAGEMENT MODE METHODS =====

    toggleDuplicateManagementMode() {
        this.duplicateManagementMode = !this.duplicateManagementMode;
        const btn = document.getElementById('duplicateManagementModeBtn');
        const infoPanel = document.getElementById('duplicateManagementInfo');

        if (this.duplicateManagementMode) {
            // Activate mode
            btn.classList.remove('btn-secondary');
            btn.classList.add('btn-info');
            btn.textContent = '🔍 Manage Duplicates (Active)';

            // Show info panel
            if (infoPanel) {
                infoPanel.style.display = 'block';
                this.updateDuplicateInfoPanel();
            }

            // Disable other conflicting modes
            if (this.splitRoadMode) {
                this.toggleSplitRoadMode();
            }

            this.updateStatus('🔍 Duplicate Management Mode: Click on a road to highlight all roads with the same name. Use arrow keys to navigate, Delete to clear name, Ctrl+Click to rename, Esc to deselect.');
            document.body.style.cursor = 'pointer';
        } else {
            // Deactivate mode
            btn.classList.remove('btn-info');
            btn.classList.add('btn-secondary');
            btn.textContent = '🔍 Manage Duplicates';

            // Hide info panel
            if (infoPanel) {
                infoPanel.style.display = 'none';
            }

            // Clear selection
            this.clearDuplicateSelection();
            this.updateStatus('Duplicate Management Mode deactivated');
            document.body.style.cursor = '';
        }
    }

    selectDuplicateGroup(roadData) {
        if (!this.duplicateManagementMode) return;

        const name = roadData.name;
        if (!name || name === 'Unnamed Road') {
            this.updateStatus('⚠️ Cannot select unnamed roads in Duplicate Management Mode');
            return;
        }

        // Find all roads with the same name
        this.duplicateGroupRoads = this.osmRoadData.filter(r => r.name === name);

        if (this.duplicateGroupRoads.length === 1) {
            this.updateStatus(`ℹ️ "${name}" is unique (no duplicates)`);
            return;
        }

        // Set the selected group
        this.selectedDuplicateGroup = name;

        // Initialize all as selected for action by default
        this.duplicateGroupRoads.forEach(r => {
            r.isSelectedForDuplicateAction = true;
        });

        // Find the index of the clicked road
        this.selectedDuplicateIndex = this.duplicateGroupRoads.findIndex(r => r === roadData);
        if (this.selectedDuplicateIndex === -1) this.selectedDuplicateIndex = 0;

        // Apply highlighting
        this.applyDuplicateHighlighting();

        this.updateStatus(`🔍 Selected "${name}" - ${this.duplicateGroupRoads.length} roads found. Click roads to select/deselect. Use arrow keys to navigate (${this.selectedDuplicateIndex + 1}/${this.duplicateGroupRoads.length})`);
    }

    applyDuplicateHighlighting() {
        if (!this.selectedDuplicateGroup) return;

        // Dim all roads first
        this.osmRoadData.forEach(road => {
            if (road.polyline) {
                if (road.name === this.selectedDuplicateGroup) {
                    const isFocused = road === this.duplicateGroupRoads[this.selectedDuplicateIndex];
                    const isActionActive = road.isSelectedForDuplicateAction !== false;

                    // Apply visual style based on whether it is focused and whether it is selected for action
                    let lineColor = road.polyline.originalStyle.color;
                    let lineDash = '5, 5';
                    let lineWeight = 4;

                    if (isActionActive) {
                        // To be wiped/deleted: Red color hint to indicate action
                        lineColor = '#dc3545';
                        if (isFocused) {
                            lineWeight = 6;
                            lineDash = '';
                        }
                    } else {
                        // Excluded/Kept: Green color
                        lineColor = '#28a745';
                        lineDash = ''; // Solid green line
                        if (isFocused) {
                            lineWeight = 6;
                        }
                    }

                    road.polyline.setStyle({
                        weight: lineWeight,
                        opacity: 1,
                        color: lineColor,
                        dashArray: lineDash
                    });
                    road.polyline.bringToFront();
                } else {
                    // Dim other roads
                    road.polyline.setStyle({
                        weight: 1,
                        opacity: 0.2,
                        color: road.polyline.originalStyle.color
                    });
                    road.polyline.bringToBack();
                }
            }
        });

        // Zoom close to the selected road for better visibility
        const selectedRoad = this.duplicateGroupRoads[this.selectedDuplicateIndex];
        if (selectedRoad && selectedRoad.polyline) {
            const bounds = selectedRoad.polyline.getBounds();
            const center = bounds.getCenter();

            // Get current zoom level
            const currentZoom = this.map.getZoom();

            // Zoom close for better visibility (level 17-18)
            if (currentZoom < 17) {
                // Zoom in close to level 18
                this.map.setView(center, 18, { animate: true, duration: 0.5 });
            } else {
                // Just pan to center, maintaining close zoom
                this.map.panTo(center, { animate: true, duration: 0.3 });
            }
        }

        // Update info panel
        this.updateDuplicateInfoPanel();

        // Update table highlighting
        this.updateOSMRoadTable();
    }

    updateDuplicateInfoPanel() {
        const nameSpan = document.getElementById('duplicateGroupName');
        const positionSpan = document.getElementById('duplicatePosition');
        const statusSpan = document.getElementById('duplicateActionStatus');
        const wipeBtn = document.getElementById('wipeSelectedDuplicatesBtn');
        const deleteBtn = document.getElementById('deleteSelectedDuplicatesBtn');

        if (this.selectedDuplicateGroup && this.duplicateGroupRoads.length > 0) {
            const total = this.duplicateGroupRoads.length;
            const selectedCount = this.duplicateGroupRoads.filter(r => r.isSelectedForDuplicateAction !== false).length;
            const keptCount = total - selectedCount;

            if (nameSpan) nameSpan.textContent = this.selectedDuplicateGroup;
            if (positionSpan) positionSpan.textContent = `${this.selectedDuplicateIndex + 1} of ${total}`;
            if (statusSpan) statusSpan.textContent = `${selectedCount} selected for action, ${keptCount} kept`;

            if (wipeBtn) {
                wipeBtn.disabled = selectedCount === 0;
                wipeBtn.textContent = `🧹 Wipe Selected (${selectedCount})`;
            }
            if (deleteBtn) {
                deleteBtn.disabled = selectedCount === 0;
                deleteBtn.textContent = `🗑️ Delete Selected (${selectedCount})`;
            }
        } else {
            if (nameSpan) nameSpan.textContent = 'None selected';
            if (positionSpan) positionSpan.textContent = '-';
            if (statusSpan) statusSpan.textContent = '-';
            if (wipeBtn) {
                wipeBtn.disabled = true;
                wipeBtn.textContent = '🧹 Wipe Selected';
            }
            if (deleteBtn) {
                deleteBtn.disabled = true;
                deleteBtn.textContent = '🗑️ Delete Selected';
            }
        }
    }

    clearDuplicateSelection() {
        this.selectedDuplicateGroup = null;
        this.selectedDuplicateIndex = 0;
        
        // Clean up temporary selection states
        if (this.duplicateGroupRoads) {
            this.duplicateGroupRoads.forEach(r => {
                delete r.isSelectedForDuplicateAction;
            });
        }
        this.duplicateGroupRoads = [];

        // Restore all roads to normal appearance
        this.osmRoadData.forEach(road => {
            if (road.polyline) {
                road.polyline.setStyle({
                    weight: road.polyline.originalStyle.weight,
                    opacity: road.polyline.originalStyle.opacity,
                    color: road.polyline.originalStyle.color,
                    dashArray: ''
                });
            }
        });

        // Update panel
        this.updateDuplicateInfoPanel();

        // Update table
        this.updateOSMRoadTable();
    }

    toggleDuplicateRoadSelection(roadData) {
        if (!this.selectedDuplicateGroup || !this.duplicateGroupRoads) return;

        const idx = this.duplicateGroupRoads.findIndex(r => r === roadData);
        if (idx !== -1) {
            this.selectedDuplicateIndex = idx;
        }

        roadData.isSelectedForDuplicateAction = !roadData.isSelectedForDuplicateAction;
        this.applyDuplicateHighlighting();
        this.updateDuplicateInfoPanel();
        this.updateOSMRoadTable();

        const statusText = roadData.isSelectedForDuplicateAction ? "selected to be wiped/deleted" : "excluded (will keep name)";
        this.updateStatus(`ℹ️ Road #${roadData.osmId} ${statusText}`);
    }

    wipeSelectedDuplicateNames() {
        if (!this.selectedDuplicateGroup || this.duplicateGroupRoads.length === 0) return;

        const selectedToWipe = this.duplicateGroupRoads.filter(r => r.isSelectedForDuplicateAction !== false);
        if (selectedToWipe.length === 0) {
            alert('No segments selected to wipe.');
            return;
        }

        const confirmed = confirm(
            `Wipe names for the ${selectedToWipe.length} selected segments?\n\n` +
            `The remaining ${this.duplicateGroupRoads.length - selectedToWipe.length} segment(s) will keep the name "${this.selectedDuplicateGroup}".`
        );

        if (!confirmed) return;

        // Process wiping
        selectedToWipe.forEach(road => {
            road.name = 'Unnamed Road';

            // Update tooltip
            if (road.hitArea) {
                road.hitArea.unbindTooltip();
                road.hitArea.bindTooltip('Unnamed Road', {
                    permanent: false,
                    sticky: true,
                    direction: 'top',
                    className: 'road-tooltip',
                    opacity: 0.9,
                    offset: [0, -10]
                });

                // Update popup
                const unnamedColor = '#e67e22';
                road.hitArea.setPopupContent(`
                    <div style="font-size: 13px;">
                        <strong>Unnamed Road</strong><br>
                        <small>Type: ${road.type}</small><br>
                        <small>ID: ${road.osmId}</small><br>
                        <small>Status: ⚠️ Unnamed</small><br>
                        <small style="color: ${unnamedColor};">● Orange (no name)</small>
                    </div>
                `);
            }

            // Update polyline style
            if (road.polyline) {
                const unnamedColor = '#e67e22';
                road.polyline.originalStyle.color = unnamedColor;
            }
        });

        this.updateAllRoadColors();
        this.clearDuplicateSelection();
        this.updateStatus(`✅ Wiped names for ${selectedToWipe.length} segments`);
    }

    deleteSelectedDuplicateRoads() {
        if (!this.selectedDuplicateGroup || this.duplicateGroupRoads.length === 0) return;

        const selectedToDelete = this.duplicateGroupRoads.filter(r => r.isSelectedForDuplicateAction !== false);
        if (selectedToDelete.length === 0) {
            alert('No segments selected to delete.');
            return;
        }

        const confirmed = confirm(
            `Delete the ${selectedToDelete.length} selected segments from map?\n\n` +
            `The remaining ${this.duplicateGroupRoads.length - selectedToDelete.length} segment(s) with name "${this.selectedDuplicateGroup}" will be kept.\n\n` +
            `This action cannot be undone.`
        );

        if (!confirmed) return;

        // Remove each selected road
        selectedToDelete.forEach((road) => {
            // Remove from map
            if (road.polyline) {
                this.osmRoadLayer.removeLayer(road.polyline);
            }
            if (road.hitArea) {
                this.osmRoadLayer.removeLayer(road.hitArea);
            }

            // Remove from data array
            const index = this.osmRoadData.indexOf(road);
            if (index >= 0) {
                this.osmRoadData.splice(index, 1);
            }

            // Remove from markers array
            const markerIndex = this.osmRoadMarkers.findIndex(m => m.roadData === road);
            if (markerIndex >= 0) {
                this.osmRoadMarkers.splice(markerIndex, 1);
            }
        });

        this.clearDuplicateSelection();
        this.updateAllRoadColors();
        this.updateOSMRoadCount();
        this.updateStatus(`✅ Deleted ${selectedToDelete.length} segments`);
    }

    navigateDuplicateGroup(direction) {
        if (!this.selectedDuplicateGroup || this.duplicateGroupRoads.length === 0) return;

        // Calculate new index
        if (direction === 'next' || direction === 'right' || direction === 'down') {
            this.selectedDuplicateIndex = (this.selectedDuplicateIndex + 1) % this.duplicateGroupRoads.length;
        } else if (direction === 'prev' || direction === 'left' || direction === 'up') {
            this.selectedDuplicateIndex = (this.selectedDuplicateIndex - 1 + this.duplicateGroupRoads.length) % this.duplicateGroupRoads.length;
        }

        // Apply highlighting
        this.applyDuplicateHighlighting();

        this.updateStatus(`🔍 Navigating "${this.selectedDuplicateGroup}" (${this.selectedDuplicateIndex + 1}/${this.duplicateGroupRoads.length})`);
    }

    clearSelectedRoadName() {
        if (!this.selectedDuplicateGroup || this.duplicateGroupRoads.length === 0) return;

        const selectedRoad = this.duplicateGroupRoads[this.selectedDuplicateIndex];
        if (!selectedRoad) return;

        const oldName = selectedRoad.name;
        selectedRoad.name = 'Unnamed Road';

        // Update tooltip with new name
        if (selectedRoad.hitArea) {
            selectedRoad.hitArea.unbindTooltip();
            selectedRoad.hitArea.bindTooltip('Unnamed Road', {
                permanent: false,
                sticky: true,
                direction: 'top',
                className: 'road-tooltip',
                opacity: 0.9,
                offset: [0, -10]
            });
        }

        // Update colors first to get the new color (orange for unnamed)
        this.updateAllRoadColors();

        // Update the polyline's originalStyle with the new color
        if (selectedRoad.polyline) {
            const newColor = this.getRoadColor(selectedRoad);
            selectedRoad.polyline.originalStyle.color = newColor;
        }

        // Remove from duplicate group
        this.duplicateGroupRoads.splice(this.selectedDuplicateIndex, 1);

        // If this was the last duplicate, clear selection
        if (this.duplicateGroupRoads.length <= 1) {
            this.updateStatus(`✅ Cleared name from "${oldName}". No more duplicates.`);
            this.clearDuplicateSelection();
        } else {
            // Adjust index if needed
            if (this.selectedDuplicateIndex >= this.duplicateGroupRoads.length) {
                this.selectedDuplicateIndex = this.duplicateGroupRoads.length - 1;
            }
            this.applyDuplicateHighlighting();
            this.updateStatus(`✅ Cleared name from road. ${this.duplicateGroupRoads.length} roads remaining with name "${oldName}"`);
        }
    }

    quickRenameSelectedRoad() {
        if (!this.selectedDuplicateGroup || this.duplicateGroupRoads.length === 0) return;

        const selectedRoad = this.duplicateGroupRoads[this.selectedDuplicateIndex];
        if (!selectedRoad) return;

        const oldName = selectedRoad.name;
        const newName = prompt(`Rename road from "${oldName}" to:`, oldName);

        if (newName === null || newName.trim() === '') return; // Cancelled or empty

        const trimmedName = newName.trim();
        selectedRoad.name = trimmedName;

        // Update tooltip with new name
        if (selectedRoad.hitArea) {
            selectedRoad.hitArea.unbindTooltip();
            selectedRoad.hitArea.bindTooltip(trimmedName, {
                permanent: false,
                sticky: true,
                direction: 'top',
                className: 'road-tooltip',
                opacity: 0.9,
                offset: [0, -10]
            });
        }

        // Update colors first to get the new color
        this.updateAllRoadColors();

        // Update the polyline's originalStyle with the new color
        if (selectedRoad.polyline) {
            const newColor = this.getRoadColor(selectedRoad);
            selectedRoad.polyline.originalStyle.color = newColor;
        }

        // Remove from current duplicate group
        this.duplicateGroupRoads.splice(this.selectedDuplicateIndex, 1);

        // If this was the last duplicate, clear selection
        if (this.duplicateGroupRoads.length <= 1) {
            this.updateStatus(`✅ Renamed to "${trimmedName}". No more duplicates of "${oldName}".`);
            this.clearDuplicateSelection();
        } else {
            // Adjust index if needed
            if (this.selectedDuplicateIndex >= this.duplicateGroupRoads.length) {
                this.selectedDuplicateIndex = this.duplicateGroupRoads.length - 1;
            }
            this.applyDuplicateHighlighting();
            this.updateStatus(`✅ Renamed to "${trimmedName}". ${this.duplicateGroupRoads.length} roads remaining with name "${oldName}"`);
        }
    }

    handleDuplicateManagementKeyboard(e) {
        // Only handle keyboard shortcuts if mode is active
        if (!this.duplicateManagementMode) return;

        // Esc - Deselect
        if (e.key === 'Escape') {
            e.preventDefault();
            this.clearDuplicateSelection();
            this.updateStatus('Selection cleared');
            return;
        }

        // Only handle other shortcuts if a group is selected
        if (!this.selectedDuplicateGroup) return;

        // Ctrl key - Quick rename (just Ctrl, not Ctrl+Click)
        if (e.key === 'Control' || e.key === 'Meta') {
            e.preventDefault();
            this.quickRenameSelectedRoad();
            return;
        }

        // Arrow keys - Navigate
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
            e.preventDefault();
            this.navigateDuplicateGroup('prev');
        } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
            e.preventDefault();
            this.navigateDuplicateGroup('next');
        }
        // Delete/Suppr - Clear name
        else if (e.key === 'Delete') {
            e.preventDefault();
            const confirmed = confirm(`Clear the name from this road?\n\nCurrent name: "${this.selectedDuplicateGroup}"\n\nThis will set it to "Unnamed Road".`);
            if (confirmed) {
                this.clearSelectedRoadName();
            }
        }
    }
    // --- Positive ID Mode Methods ---

    async togglePositiveIdMode() {
        this.positiveIdMode = !this.positiveIdMode;
        const btn = document.getElementById('togglePositiveIdMode');

        if (this.positiveIdMode) {
            // Enable mode
            btn.textContent = '🆔 Positive ID Mode (Active)';
            btn.classList.remove('btn-secondary');
            btn.classList.add('btn-info');
            btn.style.background = 'linear-gradient(135deg, #2980b9 0%, #2c3e50 100%)';
            btn.style.color = 'white';

            this.updateStatus('🔄 Fetching used IDs from server...');

            try {
                const response = await fetch('/api/osm-ids');
                const ids = await response.json();
                if (Array.isArray(ids)) {
                    this.usedOsmIds = new Set(ids);
                    this.updateStatus(`✅ Positive ID Mode Active. Loaded ${this.usedOsmIds.size} used IDs.`);
                } else {
                    throw new Error('Invalid response format');
                }
            } catch (error) {
                console.error('Error fetching used IDs:', error);
                this.updateStatus('❌ Failed to load used IDs. Mode disabled.', 'error');
                this.togglePositiveIdMode(); // Revert
                return; // Exit early on revert
            }
        } else {
            // Disable mode
            btn.textContent = '🆔 Positive ID Mode (Off)';
            btn.classList.remove('btn-info');
            btn.classList.add('btn-secondary');
            btn.style.background = '';
            btn.style.color = '';

            // NOTE: Do NOT clear usedOsmIds — we keep it in memory so drawn boundaries
            // can still generate unique positive IDs without colliding with existing ones.
            this.updateStatus('Positive ID Mode deactivated. Using standard negative IDs.');
        }

        // Sync boundary panel button UI (if method exists)
        if (typeof this.updateBoundaryPositiveIdModeUI === 'function') {
            this.updateBoundaryPositiveIdModeUI();
        }
    }

    generateUniqueOSMId(tempUsedSet = null) {
        const min = 10000;
        const max = 900000000; // 900M range for extreme randomness
        let id;
        let attempts = 0;
        const maxAttempts = 1000;

        do {
            // Generate extremely random ID
            id = Math.floor(Math.random() * (max - min + 1)) + min;
            attempts++;
            if (attempts > maxAttempts) {
                throw new Error('Failed to generate unique ID after 1000 attempts');
            }
        } while (this.usedOsmIds.has(id) || (tempUsedSet && tempUsedSet.has(id)));

        return id;
    }

    async syncNewIdsToServer(newIds) {
        if (!newIds || newIds.length === 0) return;

        // Non-blocking sync (fire and forget from UI perspective)
        try {
            fetch('/api/osm-ids', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ ids: newIds })
            }).then(response => response.json())
                .then(result => {
                    if (result.success) {
                        // Update local set
                        newIds.forEach(id => this.usedOsmIds.add(id));
                        console.log(`✅ Synced ${newIds.length} new IDs to server. Total used: ${result.count}`);
                    } else {
                        console.error('Failed to sync IDs:', result.error);
                    }
                })
                .catch(err => console.error('Error syncing IDs:', err));
        } catch (error) {
            console.error('Error initiating sync:', error);
        }
    }

    // Performance Benchmark Tool
    runIdGenerationBenchmark(count = 100000) {
        console.log(`🚀 Starting benchmark: Generating ${count} unique IDs...`);
        const start = performance.now();
        const tempSet = new Set();

        for (let i = 0; i < count; i++) {
            this.generateUniqueOSMId(tempSet);
        }

        const end = performance.now();
        const duration = end - start;
        console.log(`✅ Benchmark Complete: Generated ${count} IDs in ${duration.toFixed(2)}ms`);
        console.log(`⚡ Speed: ${(count / (duration / 1000)).toFixed(0)} IDs/sec`);

        this.updateStatus(`Benchmark: Generated ${count} IDs in ${duration.toFixed(2)}ms (${(count / (duration / 1000)).toFixed(0)} IDs/sec)`);
    }
}


// Initialize the application when the page loads

let app;
document.addEventListener('DOMContentLoaded', async () => {
    app = new EnhancedCadastralMappingApp();
    // Initialize Zigzag Mode UI
    app.initZigzagModeUI();
    // Initialize Polygon Select Mode UI
    app.initPolygonSelectMode();
    // Initialize Street Name Capture Mode UI
    app.initStreetNameCaptureMode();

    // Pre-load used OSM IDs from the server to ensure collision avoidance for drawn boundaries
    try {
        const response = await fetch('/api/osm-ids');
        const ids = await response.json();
        if (Array.isArray(ids)) {
            app.usedOsmIds = new Set(ids);
            console.log(`Loaded ${app.usedOsmIds.size} used OSM IDs for collision avoidance.`);
        }
    } catch (err) {
        console.error('Error pre-loading used OSM IDs:', err);
    }

    // Automatic pin loading disabled - app starts fresh
    // await app.loadPins();

    window.app = app;
});

// Global function to insert variables into custom column default value field
function insertVariable(variable) {
    const input = document.getElementById('customColumnValue');
    if (input) {
        const cursorPos = input.selectionStart;
        const textBefore = input.value.substring(0, cursorPos);
        const textAfter = input.value.substring(input.selectionEnd);

        input.value = textBefore + variable + textAfter;

        // Set cursor position after the inserted variable
        const newCursorPos = cursorPos + variable.length;
        input.setSelectionRange(newCursorPos, newCursorPos);
        input.focus();
    }
}

// Global function to insert variables into edit column default value field
function insertEditVariable(variable) {
    const input = document.getElementById('editColumnValue');
    if (input) {
        const cursorPos = input.selectionStart;
        const textBefore = input.value.substring(0, cursorPos);
        const textAfter = input.value.substring(input.selectionEnd);

        input.value = textBefore + variable + textAfter;

        // Set cursor position after the inserted variable
        const newCursorPos = cursorPos + variable.length;
        input.setSelectionRange(newCursorPos, newCursorPos);
        input.focus();
    }
}
