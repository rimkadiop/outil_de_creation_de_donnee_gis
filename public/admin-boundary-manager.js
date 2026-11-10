/**
 * ADMINISTRATIVE BOUNDARY MANAGEMENT
 * Extension for EnhancedCadastralMappingApp
 */

// ==================== STATE INITIALIZATION ====================

// These properties should be initialized in the main constructor, 
// but we'll add a helper to init them if missing
EnhancedCadastralMappingApp.prototype.initAdminBoundaryState = function () {
    if (this.adminBoundaryMode === undefined) this.adminBoundaryMode = false;
    if (!this.adminBoundaryData) this.adminBoundaryData = [];
    if (!this.adminBoundaryLayer) this.adminBoundaryLayer = L.layerGroup().addTo(this.map);
    if (this.adminBoundarySearchMode === undefined) this.adminBoundarySearchMode = false;
    if (!this.selectedBoundaryIds) this.selectedBoundaryIds = new Set();
    if (this._boundaryListFilter === undefined) this._boundaryListFilter = '';

    // Apply initial interactivity based on current mode
    this.toggleBoundaryInteractivity(this.adminBoundaryMode);

    // Setup Upload Input if not exists
    // Setup Upload Input (Bind to existing static input)
    const input = document.getElementById('boundaryFileUploadInput');
    const uploadBtn = document.getElementById('uploadBoundaryFileBtn');

    if (input && uploadBtn) {
        // Prevent duplicate listeners
        if (!input.dataset.hasListener) {
            input.addEventListener('change', (e) => this.handleBoundaryFileUpload(e));
            input.dataset.hasListener = 'true';
        }
        if (!uploadBtn.dataset.hasListener) {
            uploadBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                input.click();
            });
            uploadBtn.dataset.hasListener = 'true';
        }
    }

    // Setup Positive ID Mode toggle button for boundaries
    // Uses the SAME ID pool as pins/roads (shared used_osm_ids.json)
    const boundaryPositiveIdBtn = document.getElementById('toggleBoundaryPositiveIdMode');
    if (boundaryPositiveIdBtn && !boundaryPositiveIdBtn.dataset.hasListener) {
        boundaryPositiveIdBtn.addEventListener('click', () => {
            // Use the same toggle method as pins/roads - they share the same ID pool
            this.togglePositiveIdMode();
            this.updateBoundaryPositiveIdModeUI();
        });
        boundaryPositiveIdBtn.dataset.hasListener = 'true';
    }

    // Setup Frontiere Streets Generate Button (Main Panel + Selected Boundary Info Panel)
    const mainFrontierBtn = document.getElementById('mainFrontierStreetsBtn');
    if (mainFrontierBtn && !mainFrontierBtn.dataset.hasListener) {
        mainFrontierBtn.addEventListener('click', () => {
            this.openFrontierStreetsModal(this.selectedBoundaryId);
        });
        mainFrontierBtn.dataset.hasListener = 'true';
    }

    const frontierBtn = document.getElementById('generateFrontierStreetsBtn');
    if (frontierBtn && !frontierBtn.dataset.hasListener) {
        frontierBtn.addEventListener('click', () => {
            this.openFrontierStreetsModal(this.selectedBoundaryId);
        });
        frontierBtn.dataset.hasListener = 'true';
    }

    // Setup Frontiere Streets Modal Buttons
    const confirmFrontierBtn = document.getElementById('confirmGenerateFrontierStreetsBtn');
    if (confirmFrontierBtn && !confirmFrontierBtn.dataset.hasListener) {
        confirmFrontierBtn.addEventListener('click', () => {
            const modal = document.getElementById('frontierStreetsModal');
            const boundaryId = modal && modal.dataset.targetBoundaryId ? modal.dataset.targetBoundaryId : this.selectedBoundaryId;
            const offsetDistInput = document.getElementById('frontierOffsetDistance');
            const offsetMeters = offsetDistInput ? (parseFloat(offsetDistInput.value) || 0.5) : 0.5;
            const sideSelect = document.getElementById('frontierOffsetSide');
            const side = sideSelect ? sideSelect.value : 'inward';
            const typeSelect = document.getElementById('frontierHighwayType');
            const highwayType = typeSelect ? typeSelect.value : 'residential';
            const prefixInput = document.getElementById('frontierNamePrefix');
            const namePrefix = prefixInput && prefixInput.value.trim() ? prefixInput.value.trim() : 'Rue Frontière';
            const geocodeCb = document.getElementById('frontierGeocodeStreetNames');
            const autoGeocode = geocodeCb ? geocodeCb.checked : true;
            const autoSwitchCb = document.getElementById('frontierAutoSwitchMode');
            const switchToRoadMode = autoSwitchCb ? autoSwitchCb.checked : true;

            this.closeFrontierStreetsModal();
            this.generateFrontierStreetsForBoundary(boundaryId, {
                offsetMeters,
                side,
                highwayType,
                namePrefix,
                switchToRoadMode,
                autoGeocode
            });
        });
        confirmFrontierBtn.dataset.hasListener = 'true';
    }

    const cancelFrontierBtn = document.getElementById('cancelFrontierStreetsModalBtn');
    if (cancelFrontierBtn && !cancelFrontierBtn.dataset.hasListener) {
        cancelFrontierBtn.addEventListener('click', () => this.closeFrontierStreetsModal());
        cancelFrontierBtn.dataset.hasListener = 'true';
    }

    const closeFrontierBtn = document.getElementById('closeFrontierModalBtn');
    if (closeFrontierBtn && !closeFrontierBtn.dataset.hasListener) {
        closeFrontierBtn.addEventListener('click', () => this.closeFrontierStreetsModal());
        closeFrontierBtn.dataset.hasListener = 'true';
    }

    // Sync UI state on init (in case mode was already enabled from pin panel)
    this.updateBoundaryPositiveIdModeUI();
};

// ==================== TOGGLE MODES ====================

EnhancedCadastralMappingApp.prototype.toggleAdminBoundaryMode = function () {
    this.initAdminBoundaryState();
    this.adminBoundaryMode = !this.adminBoundaryMode;

    const adminPanel = document.getElementById('adminBoundaryPanel');
    const dataPanel = document.getElementById('dataPanel');
    const osmPanel = document.getElementById('osmRoadPanel');
    const toggleBtn = document.getElementById('toggleAdminBoundaryMode');

    if (this.adminBoundaryMode) {
        // If OSM road mode is active, toggle it off!
        if (this.osmRoadMode) {
            this.toggleOSMRoadMode();
        }

        // Show Admin Boundary panel, hide others
        if (adminPanel) adminPanel.style.display = 'flex';
        if (dataPanel) dataPanel.style.display = 'none';
        if (osmPanel) osmPanel.style.display = 'none';

        if (toggleBtn) {
            toggleBtn.classList.remove('btn-secondary');
            toggleBtn.classList.add('btn-success');
            toggleBtn.textContent = '🏛️ Boundaries (Active)';
        }

        // Initialize boundary layer if not exists
        if (!this.adminBoundaryLayer) {
            this.adminBoundaryLayer = L.layerGroup().addTo(this.map);
        }

        // Hide pins and roads when in boundary mode
        this.hideNonBoundaryLayers();

        // Enable boundary click interaction
        this.toggleBoundaryInteractivity(true);

        this.updateStatus('🏛️ Administrative Boundary Management Mode activated');

        // Hide Laser All control (pin-specific)
        const laserAllControl = document.querySelector('.leaflet-control-laser-all');
        if (laserAllControl) laserAllControl.style.display = 'none';
    } else {
        // Hide Admin Boundary panel, restore pin data panel
        if (adminPanel) adminPanel.style.display = 'none';
        if (dataPanel) dataPanel.style.display = 'flex';

        if (toggleBtn) {
            toggleBtn.classList.remove('btn-success');
            toggleBtn.classList.add('btn-secondary');
            toggleBtn.textContent = '🏛️ Boundaries';
        }

        // Show pins and roads again
        this.showNonBoundaryLayers();

        // Disable boundary click interaction so hitAreas don't block pin/street tools
        this.toggleBoundaryInteractivity(false);

        // Deselect active boundary so selected fill overlay disappears and only outlines display
        this.deselectBoundary();

        this.updateStatus('Administrative Boundary Management Mode deactivated');

        // Show Laser All control (pin-specific)
        const laserAllControl = document.querySelector('.leaflet-control-laser-all');
        if (laserAllControl) laserAllControl.style.display = '';
    }

    this.updateAdminBoundaryCount();
    this.updateAdminBoundaryTable();

    // Attach event listener for save button (one-time setup or idempotent)
    const saveBtn = document.getElementById('saveBoundaryChangesBtn');
    if (saveBtn && !saveBtn.dataset.hasListener) {
        saveBtn.addEventListener('click', () => this.saveSelectedBoundaryChanges());
        saveBtn.dataset.hasListener = 'true';
    }
};

EnhancedCadastralMappingApp.prototype.hideNonBoundaryLayers = function () {
    // Hide house pins
    this.houseData.forEach(house => {
        if (house.marker && this.map.hasLayer(house.marker)) {
            this.map.removeLayer(house.marker);
        }
    });

    // Hide OSM roads
    if (this.osmRoadLayer && this.map.hasLayer(this.osmRoadLayer)) {
        this.map.removeLayer(this.osmRoadLayer);
    }
};

EnhancedCadastralMappingApp.prototype.showNonBoundaryLayers = function () {
    // Show house pins
    this.houseData.forEach(house => {
        if (house.marker && !this.map.hasLayer(house.marker)) {
            this.map.addLayer(house.marker);
        }
    });

    // Show OSM roads
    if (this.osmRoadLayer && !this.map.hasLayer(this.osmRoadLayer)) {
        this.map.addLayer(this.osmRoadLayer);
    }
};

EnhancedCadastralMappingApp.prototype.toggleAdminBoundarySearch = function () {
    const searchPanel = document.getElementById('adminBoundarySearchPanel');
    if (searchPanel) {
        const isHidden = searchPanel.style.display === 'none';
        searchPanel.style.display = isHidden ? 'block' : 'none';
        if (isHidden) {
            document.getElementById('adminBoundarySearchInput').focus();
        }
    }
};

EnhancedCadastralMappingApp.prototype.cancelAdminBoundarySearch = function () {
    document.getElementById('adminBoundarySearchPanel').style.display = 'none';
    document.getElementById('adminBoundarySearchInput').value = '';
    document.getElementById('adminBoundarySearchResults').innerHTML = '';
    document.getElementById('adminBoundarySearchResults').style.display = 'none';
};

// ==================== FILE UPLOAD ====================

EnhancedCadastralMappingApp.prototype.handleBoundaryFileUpload = function (event) {
    const file = event.target.files[0];
    if (!file) return;

    this.updateStatus(`Reading file: ${file.name}...`);

    const reader = new FileReader();
    reader.onload = (e) => {
        const content = e.target.result;
        try {
            if (file.name.endsWith('.osm') || file.name.endsWith('.xml')) {
                this.parseOSMContent(content);
            } else if (file.name.endsWith('.csv') || file.name.endsWith('.txt')) {
                this.parseCSVContent(content);
            } else if (file.name.endsWith('.geojson') || file.name.endsWith('.json')) {
                this.parseGeoJSONContent(content);
            } else {
                this.updateStatus('❌ Unsupported format. Use .osm, .csv, or .geojson', true);
            }
        } catch (err) {
            console.error(err);
            this.updateStatus(`❌ Error parsing file: ${err.message}`, true);
        }
        // Reset input
        event.target.value = '';
    };
    reader.readAsText(file);
};

EnhancedCadastralMappingApp.prototype.parseOSMContent = function (xmlString) {
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlString, "text/xml");

    const nodes = {};
    const ways = {};
    const relations = [];

    // Parse Nodes
    const nodeEls = xmlDoc.getElementsByTagName('node');
    for (let i = 0; i < nodeEls.length; i++) {
        const el = nodeEls[i];
        nodes[el.getAttribute('id')] = {
            lat: parseFloat(el.getAttribute('lat')),
            lon: parseFloat(el.getAttribute('lon')) || parseFloat(el.getAttribute('lng'))
        };
    }

    // Parse Ways
    const wayEls = xmlDoc.getElementsByTagName('way');
    for (let i = 0; i < wayEls.length; i++) {
        const el = wayEls[i];
        const id = el.getAttribute('id');
        const nds = el.getElementsByTagName('nd');
        const nodeRefs = [];
        for (let j = 0; j < nds.length; j++) {
            nodeRefs.push(nds[j].getAttribute('ref'));
        }

        const tags = this.extractXmlTags(el);
        ways[id] = { id, nodes: nodeRefs, tags };
    }

    // Parse Relations
    const relEls = xmlDoc.getElementsByTagName('relation');
    for (let i = 0; i < relEls.length; i++) {
        const el = relEls[i];
        const id = el.getAttribute('id');
        const members = [];
        const memEls = el.getElementsByTagName('member');
        for (let j = 0; j < memEls.length; j++) {
            members.push({
                type: memEls[j].getAttribute('type'),
                ref: memEls[j].getAttribute('ref'),
                role: memEls[j].getAttribute('role')
            });
        }
        const tags = this.extractXmlTags(el);
        relations.push({ id, members, tags });
    }

    // Process Import
    let count = 0;

    // 1. Process Relations
    relations.forEach(rel => {
        const data = this.processBoundaryRelation(rel, ways, nodes);
        if (data) {
            this.addBoundary(data);
            count++;
        }
    });

    // 2. Process Ways (Closed polygons)
    // We reuse the logic from Viewport Import (checking for closed ways)
    for (const wayId in ways) {
        const way = ways[wayId];
        // Check if fully loaded (all nodes exist) and closed
        if (way.nodes.length < 3) continue;
        if (way.nodes[0] !== way.nodes[way.nodes.length - 1]) continue;

        // SKIP if already used in a relation (heuristic: check if ID is in relations? No, explicit relations use members.)
        // Ideally we track used, but duplicates are handled by addBoundary checks.

        const ring = way.nodes.map(nid => nodes[nid]).filter(n => n);
        if (ring.length < 3) continue;

        const latlngs = ring.map(n => [n.lat, n.lon]);

        // Level inference: Use exact level if present, otherwise empty.
        let level = way.tags.admin_level || "";
        // DO NOT infer level 10 for place/landuse automatically per user request.
        // User wants explicit level or empty.

        const compositeId = `way/${way.id}`;
        const data = {
            id: compositeId,
            osm_id: way.id,
            type: 'way',
            name: way.tags.name || `Imported Way ${way.id}`,
            tags: way.tags,
            level: level, // Use the inferred level, which defaults to "" if not present
            coordinates: [latlngs],
            center: this.calculateCentroid(latlngs)
        };
        this.addBoundary(data);
        count++;
    }

    this.updateAdminBoundaryTable();
    this.updateAdminBoundaryCount();
    this.updateStatus(`✅ Imported ${count} boundaries from file.`);
};

// Robust GeoJSON Parser
EnhancedCadastralMappingApp.prototype.parseGeoJSONContent = function (jsonString) {
    const data = JSON.parse(jsonString);
    let count = 0;

    const processFeature = (feature) => {
        if (!feature || !feature.geometry) {
            console.log('[GeoJSON Import] Skipping feature without geometry:', feature);
            return;
        }

        const geometry = feature.geometry;
        const type = geometry.type;
        const props = feature.properties || {};

        // Handle GeometryCollection recursively
        if (type === 'GeometryCollection') {
            console.log('[GeoJSON Import] Processing GeometryCollection');
            if (geometry.geometries) {
                geometry.geometries.forEach(geom => {
                    processFeature({ type: 'Feature', geometry: geom, properties: props });
                });
            }
            return;
        }

        let coordinates;
        let geometryType = type;

        if (type === 'Polygon') {
            coordinates = L.GeoJSON.coordsToLatLngs(geometry.coordinates, 1);
        } else if (type === 'MultiPolygon') {
            coordinates = L.GeoJSON.coordsToLatLngs(geometry.coordinates, 2);
        } else if (type === 'LineString') {
            // Check if closed
            const coords = geometry.coordinates;
            const isClosed = coords.length >= 4 &&
                coords[0][0] === coords[coords.length - 1][0] &&
                coords[0][1] === coords[coords.length - 1][1];

            if (isClosed) {
                coordinates = [L.GeoJSON.coordsToLatLngs(coords, 0)];
                geometryType = 'Polygon';
                console.log('[GeoJSON Import] Converting closed LineString to Polygon');
            } else {
                console.warn('[GeoJSON Import] Skipping LineString (not closed or too few points)');
                return;
            }
        } else if (type === 'MultiLineString') {
            const rings = [];
            geometry.coordinates.forEach((line, idx) => {
                if (line.length >= 4 &&
                    line[0][0] === line[line.length - 1][0] &&
                    line[0][1] === line[line.length - 1][1]) {
                    rings.push(L.GeoJSON.coordsToLatLngs(line, 0));
                }
            });
            if (rings.length > 0) {
                coordinates = rings;
                geometryType = 'Polygon';
                console.log(`[GeoJSON Import] Extracted ${rings.length} closed rings from MultiLineString`);
            } else {
                console.warn('[GeoJSON Import] Skipping MultiLineString (no closed segments)');
                return;
            }
        } else {
            console.warn('[GeoJSON Import] Unsupported geometry type:', type);
            return;
        }

        // Extract properties
        const name = props.name || props.NAME || props.label || props.id || props.ID || `Imported ${geometryType}`;
        const level = props.admin_level || props.level || props.ADMIN_LEVE || props.RANK || "";

        const compositeId = `geojson/${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

        const boundaryData = {
            id: compositeId,
            osm_id: props.osm_id || props.id || null,
            type: 'way',
            name: name,
            level: String(level),
            tags: props,
            coordinates: coordinates,
            center: this.calculateCentroidFromLatLngs(coordinates, geometryType)
        };

        this.addBoundary(boundaryData);
        count++;
    };

    if (data.type === 'FeatureCollection') {
        data.features.forEach(processFeature);
    } else if (data.type === 'Feature') {
        processFeature(data);
    } else if (data.geometries) {
        // Handle direct GeometryCollection if not wrapped in a Feature
        processFeature({ type: 'Feature', geometry: data, properties: {} });
    } else {
        // Handle simple Polygon/MultiPolygon root
        processFeature({ type: 'Feature', geometry: data, properties: {} });
    }

    this.updateAdminBoundaryTable();
    this.updateAdminBoundaryCount();
    this.updateStatus(`✅ Imported ${count} boundaries from GeoJSON.`);
};

/**
 * Helper to calculate centroid from nested LatLng arrays (Polygon/MultiPolygon)
 */
EnhancedCadastralMappingApp.prototype.calculateCentroidFromLatLngs = function (coords, type) {
    try {
        if (type === 'Polygon') {
            // First ring
            return this.calculateCentroid(coords[0]);
        } else if (type === 'MultiPolygon') {
            // Centroid of first ring of first polygon
            return this.calculateCentroid(coords[0][0]);
        }
    } catch (e) {
        console.warn('Centroid calculation failed for GeoJSON:', e);
    }
    return { lat: 0, lon: 0 };
};

EnhancedCadastralMappingApp.prototype.extractXmlTags = function (xmlEl) {
    const tags = {};
    const tagEls = xmlEl.getElementsByTagName('tag');
    for (let i = 0; i < tagEls.length; i++) {
        tags[tagEls[i].getAttribute('k')] = tagEls[i].getAttribute('v');
    }
    return tags;
};

EnhancedCadastralMappingApp.prototype.parseCSVContent = function (csvString) {
    // Simple CSV parser supporting WKT
    const lines = csvString.split(/\r?\n/).filter(l => l.trim().length > 0);
    if (lines.length < 2) return;

    const headers = lines[0].toLowerCase().split(',').map(h => h.trim().replace(/"/g, ''));

    // Find columns
    const idxName = headers.indexOf('name');
    const idxLevel = headers.indexOf('admin_level') !== -1 ? headers.indexOf('admin_level') : headers.indexOf('level');
    const idxWkt = headers.findIndex(h => h.includes('wkt') || h.includes('geometry') || h.includes('shape'));
    const idxId = headers.indexOf('id');

    if (idxWkt === -1) {
        this.updateStatus('❌ CSV must contain a "wkt" or "geometry" column.', true);
        return;
    }

    let count = 0;

    for (let i = 1; i < lines.length; i++) {
        // Robust split handling quotes? For now simple split.
        // If complex CSV with quotes, this breaks. But simple export uses simple CSV.
        // Let's assume standard "val,val,val"
        // Better: Use a regex for CSV splitting if possible, but simplicity first.
        const row = lines[i].split(',');
        // NOTE: WKT contains commas! "POLYGON((... , ...))". Simple split breaks WKT.
        // We need to re-join the WKT part.

        // Actually, if WKT is last, we can join the rest.
        // Or if WKT is quoted "POLYGON((...))", we can regex match.

        // Regex to split by comma ONLY if not in quotes:
        const cols = lines[i].match(/(".*?"|[^",]+)(?=\s*,|\s*$)/g);
        if (!cols) continue;

        // Clean quotes
        const cleanCtx = cols.map(c => c.trim().replace(/^"|"$/g, ''));

        const wkt = cleanCtx[idxWkt];
        if (!wkt) continue;

        const name = idxName !== -1 ? cleanCtx[idxName] : 'Unnamed CSV';
        const level = idxLevel !== -1 ? cleanCtx[idxLevel] : ''; // Default empty
        const id = idxId !== -1 ? cleanCtx[idxId] : `csv_${i}`;

        // Parse WKT
        // Supports POLYGON ((lon lat, lon lat))
        // Basic parser
        const latlngs = this.parseSimpleWKT(wkt);
        if (!latlngs) continue;

        const data = {
            id: `csv/${id}`,
            type: 'csv',
            name: name,
            level: level,
            tags: {},
            coordinates: latlngs, // Leaflet format
            center: this.calculateCentroid(latlngs)
        };
        this.addBoundary(data);
        count++;
    }

    this.updateAdminBoundaryTable();
    this.updateAdminBoundaryCount();
    this.updateStatus(`✅ Imported ${count} CSV boundaries.`);
};

EnhancedCadastralMappingApp.prototype.parseSimpleWKT = function (wkt) {
    try {
        if (wkt.startsWith('POLYGON')) {
            // Extract coords: (( ... ))
            const content = wkt.substring(wkt.indexOf('((') + 2, wkt.lastIndexOf('))'));
            const parts = content.split('),(');
            // parts[0] is outer, others are holes

            // We only process outer for now or map all
            return parts.map(part => {
                return part.split(',').map(pair => {
                    const [lon, lat] = pair.trim().split(/\s+/).map(Number);
                    return [lat, lon];
                });
            });
        }
        else if (wkt.startsWith('MULTIPOLYGON')) {
            // Complex ... skipping for now or treat as single
            return null;
        }
    } catch (e) {
        console.error('WKT Parse Error', e);
        return null;
    }
    return null;
};

EnhancedCadastralMappingApp.prototype.importBoundariesFromViewport = function () {
    const bounds = this.map.getBounds();
    const south = bounds.getSouth();
    const west = bounds.getWest();
    const north = bounds.getNorth();
    const east = bounds.getEast();

    // Calculate area to prevent massive queries
    const area = (north - south) * (east - west);
    if (area > 1.0) {
        if (!confirm('The selected area is quite large. This may take a while. Continue?')) {
            this.updateStatus('Import cancelled.');
            return;
        }
    }

    this.fetchAndImportFromOverpass(south, west, north, east);
};

/**
 * Reusable function to fetch and import boundaries from Overpass for a given bbox
 * @param {number} south, west, north, east - Bounding box
 * @param {Object} filterBoundary - Optional parent boundary to use as a spatial filter
 */
EnhancedCadastralMappingApp.prototype.fetchAndImportFromOverpass = function (south, west, north, east, filterBoundary) {
    // Use an async IIFE wrapper to allow await
    (async () => {
        try {
            this.updateStatus('Fetching detailed boundaries from Overpass API...');

            // Overpass API query for administrative boundaries
            // We get ways and relations.
            const query = `
                [out:json][timeout:300];
                (
                  relation["boundary"~"^(administrative|census|political)$"]["admin_level"~"^([8-9]|[1-9][0-9])$"](${south},${west},${north},${east});
                  way["boundary"~"^(administrative|census|political)$"]["admin_level"~"^([8-9]|[1-9][0-9])$"](${south},${west},${north},${east});
                  relation["place"](${south},${west},${north},${east});
                  way["place"](${south},${west},${north},${east});
                  relation["landuse"]["name"](${south},${west},${north},${east});
                  way["landuse"]["name"](${south},${west},${north},${east});
                );
                out body;
                >;
                out skel qt;
            `;

            const overpassUrl = 'https://overpass-api.de/api/interpreter';
            const response = await fetch(overpassUrl, {
                method: 'POST',
                body: 'data=' + encodeURIComponent(query)
            });

            if (!response.ok) {
                if (response.status === 504) {
                    throw new Error('Server Timed Out (504). The area is too large or data-heavy. Please zoom in further.');
                } else if (response.status === 429) {
                    throw new Error('Too Many Requests. Please wait a moment before trying again.');
                }
                throw new Error(`Overpass API error: ${response.status}`);
            }

            const data = await response.json();

            if (!data.elements || data.elements.length === 0) {
                this.updateStatus('No administrative boundaries found in this area.');
                return;
            }

            // Process data
            const nodes = {};
            data.elements.filter(el => el.type === 'node').forEach(node => {
                nodes[node.id] = { lat: node.lat, lon: node.lon };
            });

            const ways = {};
            data.elements.filter(el => el.type === 'way').forEach(way => {
                ways[way.id] = way;
            });

            const relations = data.elements.filter(el => el.type === 'relation');
            const standaloneWays = data.elements.filter(el => el.type === 'way' && !el.tags?.['subarea']);

            // --- SPATIAL FILTER PREPARATION ---
            let filterPoly = null;
            if (filterBoundary && filterBoundary.coordinates) {
                try {
                    // Recursively convert Leaflet LatLng structure to Turf [lng, lat]
                    const getTurfCoords = (coords) => {
                        if (Array.isArray(coords) && coords.length > 0 && coords[0].lat !== undefined) {
                            const ring = coords.map(ll => [ll.lng, ll.lat]);
                            // Close if needed
                            if (ring.length > 0 && (ring[0][0] !== ring[ring.length - 1][0] || ring[0][1] !== ring[ring.length - 1][1])) {
                                ring.push(ring[0]);
                            }
                            return ring;
                        }
                        return coords.map(getTurfCoords);
                    };

                    const turfCoords = getTurfCoords(filterBoundary.coordinates);
                    // Single ring might come back as [ [lng, lat], ... ] but Polygon needs [ [ [lng, lat], ... ] ]
                    const formattedCoords = Array.isArray(turfCoords[0][0]) ? turfCoords : [turfCoords];

                    filterPoly = turf.polygon(formattedCoords);
                    console.log(`[RecursiveImport] Filtering results for: ${filterBoundary.name}`);
                } catch (e) {
                    console.warn('[RecursiveImport] Failed to create filter polygon:', e);
                }
            }

            let importedCount = 0;

            // Process Relations (Multipolygons)
            for (const relation of relations) {
                const boundaryData = this.processBoundaryRelation(relation, ways, nodes);
                if (boundaryData) {
                    // SPATIAL FILTER CHECK
                    if (filterPoly && boundaryData.center) {
                        const point = turf.point([boundaryData.center.lon, boundaryData.center.lat]);
                        if (!turf.booleanPointInPolygon(point, filterPoly)) {
                            console.log(`[RecursiveImport] Skipping ${boundaryData.name} - outside parent boundary`);
                            continue;
                        }
                    }
                    this.addBoundary(boundaryData);
                    importedCount++;
                }
            }

            // Process standalone ways
            const relationMemberWayIds = new Set();
            for (const rel of relations) {
                if (rel.members) {
                    rel.members.filter(m => m.type === 'way').forEach(m => relationMemberWayIds.add(m.ref));
                }
            }

            for (const way of standaloneWays) {
                if (relationMemberWayIds.has(way.id)) continue; // Skip if part of a relation
                if (!way.nodes || way.nodes.length < 3) continue; // Not a polygon
                if (way.nodes[0] !== way.nodes[way.nodes.length - 1]) continue; // Not closed

                // Resolve nodes
                const ring = way.nodes.map(nid => nodes[nid]).filter(n => n);
                if (ring.length < 3) continue;

                // Create LatLngs
                const latlngs = ring.map(n => [n.lat, n.lon]);

                // Determine level from tags if missing
                let level = way.tags?.admin_level || "";

                const compositeId = `${way.type}/${way.id}`; // Composite ID
                const boundaryData = {
                    id: compositeId,
                    osm_id: way.id, // Keep raw numeric ID
                    type: 'way',
                    name: way.tags?.name || 'Unnamed Place',
                    level: level,
                    tags: way.tags,
                    coordinates: [latlngs], // Polygon expects ring array
                    center: this.calculateCentroid(latlngs)
                };

                // SPATIAL FILTER CHECK
                if (filterPoly && boundaryData.center) {
                    const point = turf.point([boundaryData.center.lon, boundaryData.center.lat]);
                    if (!turf.booleanPointInPolygon(point, filterPoly)) {
                        console.log(`[RecursiveImport] Skipping ${boundaryData.name} - outside parent boundary`);
                        continue;
                    }
                }

                this.addBoundary(boundaryData);
                importedCount++;
            }

            this.updateAdminBoundaryTable();
            this.updateAdminBoundaryCount();
            this.updateStatus(`✅ Imported ${importedCount} administrative boundaries from area.`);

        } catch (error) {
            console.error('Error importing boundaries:', error);
            const msg = error.message.startsWith('Error:') ? error.message : error.message;
            this.updateStatus(`❌ ${msg}`, true);
        }
    })();
};

EnhancedCadastralMappingApp.prototype.processBoundaryRelation = function (relation, ways, nodes) {
    if (!relation.members) return null;

    const outerWays = [];
    const innerWays = [];

    // Separate outer and inner rings
    relation.members.forEach(member => {
        if (member.type === 'way' && ways[member.ref]) {
            const way = ways[member.ref];
            // Resolve nodes
            const wayNodes = way.nodes.map(nid => nodes[nid]).filter(n => n);
            if (wayNodes.length > 0) {
                if (member.role === 'inner') {
                    innerWays.push(wayNodes);
                } else {
                    // role 'outer' or empty is usually outer
                    outerWays.push(wayNodes);
                }
            }
        }
    });

    if (outerWays.length === 0) return null;

    // Join ways to form polygons
    // This is a simplified joiner. Robust implementation requires full topology building.
    // For this level, we'll try to visually approximate by just taking the first outer ring or
    // concatenating if they are sequential.

    // Simple flat coordinates for visual representation (taking the largest way or concatenated)
    // A proper solution would use a library like osmtogeojson.
    // Here we will just collect all outer points for visualization.

    // Improve: Connect separate segments
    const outerRings = this.assembleRings(outerWays);
    const innerRings = this.assembleRings(innerWays);

    const rings = [...outerRings, ...innerRings];

    if (rings.length === 0) return null;

    // specific handling: Leaflet Polygon can take LatLng[][] for [outer, hole, hole]
    // OR LatLng[][][] for MultiPolygon. 
    // Since we don't strictly know which hole belongs to which outer (without spatial join),
    // passing all rings as flat array usually works for visual "even-odd" fill 
    // IF it's treated as a single Polygon with holes.

    // Construct LatLngs for Leaflet
    const latlngs = rings.map(ring => ring.map(pt => [pt.lat, pt.lon]));

    const compositeId = `${relation.type}/${relation.id}`;

    return {
        id: compositeId,
        osm_id: relation.id,
        type: 'relation',
        name: relation.tags.name || 'Unnamed Boundary',
        level: relation.tags.admin_level || '',
        tags: relation.tags,
        coordinates: latlngs,
        center: this.calculateCentroid(latlngs)
    };
};

EnhancedCadastralMappingApp.prototype.assembleRings = function (segments) {
    const rings = [];
    let pool = [...segments]; // Copy of segments

    // Helper to find distance/equality (using small epsilon for float issues, or strict equality for ID)
    // Since we used shared node objects in import, strict equality on lat/lon might work, 
    // but better check values.
    const isSamePoint = (p1, p2) => Math.abs(p1.lat - p2.lat) < 0.000001 && Math.abs(p1.lon - p2.lon) < 0.000001;

    while (pool.length > 0) {
        // Start a new ring with the first available segment
        let currentRing = [...pool.pop()];
        let ringClosed = false;

        while (!ringClosed) {
            const head = currentRing[0];
            const tail = currentRing[currentRing.length - 1];

            // Check if closed
            if (currentRing.length > 2 && isSamePoint(head, tail)) {
                ringClosed = true;
                break;
            }

            // Find a connecting segment in the pool
            // We look for a segment that connects to the TAIL or HEAD.
            // For simplicity, let's grow from the TAIL. 
            // (Growing from both ends is possible but more complex code).

            let foundIndex = -1;
            let direction = 0; // 1: normal, -1: reverse

            for (let i = 0; i < pool.length; i++) {
                const seg = pool[i];
                const segStart = seg[0];
                const segEnd = seg[seg.length - 1];

                if (isSamePoint(tail, segStart)) {
                    foundIndex = i;
                    direction = 1;
                    break;
                } else if (isSamePoint(tail, segEnd)) {
                    foundIndex = i;
                    direction = -1; // Need to reverse segment to attach
                    break;
                }
            }

            if (foundIndex !== -1) {
                const seg = pool[foundIndex];
                pool.splice(foundIndex, 1);

                if (direction === 1) {
                    // Append seg, skip first point (duplicate of tail)
                    currentRing = currentRing.concat(seg.slice(1));
                } else {
                    // Reverse seg, then append. 
                    // seg is [A, B, C]. Reverse is [C, B, A].
                    // We attach to ...Z.  Z==C.  So append B, A.
                    const reversed = [...seg].reverse();
                    currentRing = currentRing.concat(reversed.slice(1));
                }
            } else {
                // No segment connects to the tail. 
                // It might be possible to connect to the HEAD?
                // Or the ring is incomplete/fragmented in the data.
                // For this implementation, we stop growing this ring.
                break;
            }
        }

        rings.push(currentRing);
    }

    return rings;
};

/**
 * Robust coordinate converter: handles Leaflet LatLng objects, [lat,lng] arrays,
 * and nested structures. Returns Turf-compatible [[[lng, lat], ...]] for a Polygon.
 */
EnhancedCadastralMappingApp.prototype.convertToTurfPolygonCoords = function (coordinates) {
    // Recursively extract the first outer ring from potentially nested coordinate structures
    const extractRing = (coords) => {
        if (!coords || coords.length === 0) return null;

        // Check if first element is a LatLng object
        const first = coords[0];
        if (first && typeof first.lat === 'number' && typeof first.lng === 'number') {
            // Array of LatLng objects
            return coords.map(ll => [ll.lng, ll.lat]);
        }

        // Check if first element is a [lat, lng] pair (numbers)
        if (typeof first === 'number') {
            // This is a single coordinate pair [lat, lng] which shouldn't happen at ring level
            return null;
        }

        if (Array.isArray(first)) {
            // Check if it's [[lat, lng], [lat, lng], ...] (array of pairs)
            if (typeof first[0] === 'number' && typeof first[1] === 'number' && first.length <= 3) {
                return coords.map(pair => [pair[1], pair[0]]); // [lat,lng] -> [lng,lat]
            }
            // Otherwise it's nested further - recurse into the first sub-array
            return extractRing(first);
        }

        // LatLng-like object without standard property names
        if (first && typeof first === 'object') {
            if (typeof first.lat === 'number') {
                return coords.map(ll => [ll.lng || ll.lon, ll.lat]);
            }
        }

        return null;
    };

    const ring = extractRing(coordinates);
    if (!ring || ring.length < 3) return null;

    // Close the ring if not already closed
    const first = ring[0];
    const last = ring[ring.length - 1];
    if (first[0] !== last[0] || first[1] !== last[1]) {
        ring.push([...first]);
    }

    return [ring]; // Turf polygon expects [ring, ...holes]
};

EnhancedCadastralMappingApp.prototype.addBoundary = function (boundaryData) {
    // Check for duplicates
    if (this.adminBoundaryData.some(b => b.id === boundaryData.id)) return;

    // Create Polygon Layer
    const color = this.getBoundaryColor(boundaryData);
    const weight = this.getBoundaryWeight(boundaryData.level);

    const polygon = L.polygon(boundaryData.coordinates, {
        color: color,
        weight: weight,
        opacity: 1,
        fill: false, // Click on line only
        fillColor: color, // Kept for potential hover effects if fill is re-enabled
        fillOpacity: 0.1,
        className: 'admin-boundary-polygon',
        // STORAGE FOR RESETTING STYLE
        originalColor: color,
        originalWeight: weight,
        interactive: !!this.adminBoundaryMode
    });

    // INWARD-ONLY HIT AREA: Create a THIN RING (margin) inside the polygon edge
    // Uses turf.difference to create outer - inner = thin ring
    let hitArea = null;
    const lvl = parseInt(boundaryData.level);
    const isSmallBoundary = !isNaN(lvl) && lvl >= 9; // Level 9/10 are neighborhoods/suburbs, level 8 and below are cities/counties (large)
    try {
        // Use robust coordinate converter
        const turfCoordRings = this.convertToTurfPolygonCoords(boundaryData.coordinates);

        if (turfCoordRings && turfCoordRings[0].length >= 4) {
            const outerPolygon = turf.polygon(turfCoordRings);

            // Create inward buffer (-4 meters = inside the polygon)
            const innerPolygon = turf.buffer(outerPolygon, -0.004, { units: 'kilometers' }); // -4m

            if (innerPolygon && innerPolygon.geometry && innerPolygon.geometry.coordinates.length > 0) {
                // Create the RING by subtracting inner from outer
                const ringPolygon = turf.difference(outerPolygon, innerPolygon);

                if (ringPolygon && ringPolygon.geometry) {
                    // Handle MultiPolygon vs Polygon
                    let polys = [];
                    if (ringPolygon.geometry.type === 'MultiPolygon') {
                        polys = ringPolygon.geometry.coordinates;
                    } else {
                        polys = [ringPolygon.geometry.coordinates];
                    }

                    // Convert all rings to Leaflet [lat, lng]
                    const leafletRings = [];
                    polys.forEach(poly => {
                        poly.forEach(ring => {
                            leafletRings.push(ring.map(c => [c[1], c[0]]));
                        });
                    });

                    hitArea = L.polygon(leafletRings, {
                        color: 'transparent',
                        weight: 0,
                        opacity: 0,
                        fill: true,
                        fillColor: 'transparent', // #ff0000 for debug
                        fillOpacity: 0, // 0.5 for debug
                        interactive: !!this.adminBoundaryMode,
                        bubblingMouseEvents: false, // Prevent click from bubbling to layers below
                        className: 'admin-boundary-hit-area' // For CSS pointer-events control
                    });
                } else {
                    console.warn('[HitArea] turf.difference returned null for:', boundaryData.name);
                }
            } else if (isSmallBoundary) {
                // Fallback for small boundaries: use the full polygon as hitArea
                // so they remain clickable even when buffer fails
                hitArea = L.polygon(boundaryData.coordinates, {
                    color: 'transparent',
                    weight: 0,
                    opacity: 0,
                    fill: true,
                    fillColor: 'transparent',
                    fillOpacity: 0,
                    interactive: !!this.adminBoundaryMode,
                    bubblingMouseEvents: false,
                    className: 'admin-boundary-hit-area'
                });
                console.log('[HitArea] Using full polygon fallback for small boundary:', boundaryData.name);
            } else {
                // Fallback for large boundaries: use a thick outline (stroke only, fill: false)
                // so that the interior is not interactive and doesn't block nested boundaries.
                hitArea = L.polygon(boundaryData.coordinates, {
                    color: 'transparent',
                    weight: 24, // Thick outline for easy clicking
                    opacity: 0,
                    fill: false, // CRITICAL: No fill to keep the interior free
                    interactive: !!this.adminBoundaryMode,
                    bubblingMouseEvents: false,
                    className: 'admin-boundary-hit-area'
                });
                console.log('[HitArea] Using thick outline fallback for large boundary:', boundaryData.name);
            }
        }
    } catch (e) {
        console.warn('[HitArea] Error creating ring for:', boundaryData.name, e);
        // Fallback for small boundaries even on error
        if (isSmallBoundary) {
            try {
                hitArea = L.polygon(boundaryData.coordinates, {
                    color: 'transparent',
                    weight: 0,
                    opacity: 0,
                    fill: true,
                    fillColor: 'transparent',
                    fillOpacity: 0,
                    interactive: !!this.adminBoundaryMode,
                    bubblingMouseEvents: false,
                    className: 'admin-boundary-hit-area'
                });
            } catch (_) { }
        } else {
            try {
                hitArea = L.polygon(boundaryData.coordinates, {
                    color: 'transparent',
                    weight: 24,
                    opacity: 0,
                    fill: false,
                    interactive: !!this.adminBoundaryMode,
                    bubblingMouseEvents: false,
                    className: 'admin-boundary-hit-area'
                });
            } catch (_) { }
        }
    }

    // Add tooltip to visible polygon
    polygon.bindTooltip(`${boundaryData.name || 'Unnamed Boundary'} (L${boundaryData.level || '?'})`, {
        permanent: false,
        direction: 'center'
    });

    // Add click handler (only active when boundary management mode is on)
    // Uses smart cycle-through selection for overlapping boundaries
    const clickHandler = (e) => {
        if (!this.adminBoundaryMode) return; // Ignore clicks when not in boundary mode

        // Never intercept clicks or select boundaries when in Draw, Middle Street, Parallel, or Contiguous mode!
        if (this.boundaryDrawMode || this.roadMiddleBoundaryMode || this.parallelBoundaryMode || this.contiguousBoundaryMode) {
            if (this.roadMiddleBoundaryMode && this.roadMiddleMapClickHandler) {
                this.roadMiddleMapClickHandler(e);
            }
            return;
        }

        L.DomEvent.stopPropagation(e); // Prevent map click

        // Smart selection: find ALL boundaries at this click point
        const latlng = e.latlng;
        const allAtPoint = this.findBoundariesAtPoint(latlng);

        if (allAtPoint.length <= 1) {
            // Only one (or zero) boundary here → select it directly
            this.selectBoundary(boundaryData.id);
            return;
        }

        // Sort by bounding-box area (smallest first) for intuitive cycling
        allAtPoint.sort((a, b) => {
            const areaA = this._getBoundaryBBoxArea(a);
            const areaB = this._getBoundaryBBoxArea(b);
            return areaA - areaB; // smallest first
        });

        // Cycle: find current selection index, advance to next
        const currentIdx = allAtPoint.findIndex(b => b.id === this.selectedBoundaryId);
        const nextIdx = (currentIdx + 1) % allAtPoint.length;
        const next = allAtPoint[nextIdx];

        this.selectBoundary(next.id, { skipFitBounds: true });
        this._showBoundaryCycleHint(e.latlng, next, nextIdx + 1, allAtPoint.length);
    };
    polygon.on('click', clickHandler);
    if (hitArea) hitArea.on('click', clickHandler);

    // Add layers to the map group
    if (hitArea) this.adminBoundaryLayer.addLayer(hitArea);
    this.adminBoundaryLayer.addLayer(polygon);

    // Save references (including hitArea for z-ordering and cleanup)
    boundaryData.layer = polygon;
    boundaryData.hitAreaLayer = hitArea;
    this.adminBoundaryData.push(boundaryData);

    // Re-sort ALL layers by admin_level so smaller boundaries are always on top
    this.reorderBoundaryLayers();

    // Refresh list to show new item
    this.updateAdminBoundaryTable();

    // Automatically recalculate dynamic pin variables (boundary variables, fallback place tags)
    if (typeof this.refreshDynamicPinVariables === 'function') {
        this.refreshDynamicPinVariables();
    }
};

/**
 * Calculate approximate bounding-box area for a boundary.
 * Used for fallback sorting and cycle-order.
 */
EnhancedCadastralMappingApp.prototype._getBoundaryBBoxArea = function (boundary) {
    if (boundary.layer && typeof boundary.layer.getBounds === 'function') {
        const bounds = boundary.layer.getBounds();
        const sw = bounds.getSouthWest();
        const ne = bounds.getNorthEast();
        return Math.abs(ne.lng - sw.lng) * Math.abs(ne.lat - sw.lat);
    }
    return Infinity; // Unknown area → treat as largest
};

/**
 * Re-order all boundary layers so that boundaries with HIGHER admin_level
 * (smaller areas like neighborhoods, level 10) are rendered ON TOP of
 * boundaries with LOWER admin_level (larger areas like countries, level 2).
 * Both the visible polygon AND the invisible hitArea are sorted together.
 *
 * IMPROVED: Boundaries without admin_level (e.g. place=neighbourhood,
 * place=suburb, or custom CSV imports) are now sorted by bounding-box area
 * so that large untagged regions go to the BACK (behind even small tagged
 * boundaries like level 10 neighbourhoods).
 */
EnhancedCadastralMappingApp.prototype.reorderBoundaryLayers = function () {
    const self = this;

    const sorted = [...this.adminBoundaryData].sort((a, b) => {
        const la = parseInt(a.level);
        const lb = parseInt(b.level);

        // Case 1: Both have valid admin_level → sort by level (ascending)
        // Tiebreaker: larger area goes first (to back)
        if (!isNaN(la) && !isNaN(lb)) {
            if (la !== lb) return la - lb;
            return self._getBoundaryBBoxArea(b) - self._getBoundaryBBoxArea(a);
        }

        // Case 2: One or both missing admin_level → sort by area
        // Larger area goes first in the array (will be bringToFront first
        // → ends up visually at the BACK). This ensures a large untagged
        // suburb doesn't cover a small tagged level-10 neighbourhood.
        return self._getBoundaryBBoxArea(b) - self._getBoundaryBBoxArea(a);
    });

    // Bring each boundary's layers to front in sorted order.
    // The last one brought to front will be visually on top.
    sorted.forEach(boundary => {
        if (boundary.hitAreaLayer) {
            try { boundary.hitAreaLayer.bringToFront(); } catch (_) { }
        }
        if (boundary.layer) {
            try { boundary.layer.bringToFront(); } catch (_) { }
        }
    });
};

/**
 * Find ALL boundaries whose polygon contains the given latlng point.
 * Uses turf.booleanPointInPolygon for accurate polygon intersection,
 * with bounding-box fallback if turf fails.
 * @param {L.LatLng} latlng - The click coordinate
 * @returns {Array} - Array of matching boundary data objects
 */
EnhancedCadastralMappingApp.prototype.findBoundariesAtPoint = function (latlng) {
    return this.adminBoundaryData.filter(boundary => {
        if (!boundary.coordinates) return false;
        try {
            const turfCoords = this.convertToTurfPolygonCoords(boundary.coordinates);
            if (!turfCoords || turfCoords[0].length < 4) return false;
            const poly = turf.polygon(turfCoords);
            const point = turf.point([latlng.lng, latlng.lat]);
            return turf.booleanPointInPolygon(point, poly);
        } catch (_) {
            // Fallback: bounding box check
            if (boundary.layer && typeof boundary.layer.getBounds === 'function') {
                return boundary.layer.getBounds().contains(latlng);
            }
            return false;
        }
    });
};

/**
 * Show a temporary popup hint when cycling through overlapping boundaries.
 * Displays the selected boundary name, level, and cycle position (e.g. "2 of 5").
 * Auto-closes after 3 seconds.
 * @param {L.LatLng} latlng - Where to anchor the popup
 * @param {Object} boundary - The currently selected boundary data
 * @param {number} current - 1-based index of current selection
 * @param {number} total - Total number of overlapping boundaries
 */
EnhancedCadastralMappingApp.prototype._showBoundaryCycleHint = function (latlng, boundary, current, total) {
    // Remove previous cycle hint popup if exists
    if (this._cycleHintPopup) {
        try { this.map.closePopup(this._cycleHintPopup); } catch (_) { }
    }

    const levelStr = boundary.level ? `Level ${boundary.level}` : (boundary.tags && boundary.tags.place ? boundary.tags.place : 'no level');
    const name = boundary.name || 'Unnamed';

    const content = `<div style="text-align:center;font-family:system-ui,sans-serif;padding:2px 4px;">`
        + `<div style="font-weight:600;font-size:13px;color:#2c3e50;">🎯 ${name}</div>`
        + `<div style="font-size:11px;color:#7f8c8d;margin-top:2px;">${levelStr}</div>`
        + `<div style="font-size:11px;color:#3498db;margin-top:4px;font-weight:500;">`
        + `${current} of ${total} boundaries`
        + `</div>`
        + `<div style="font-size:10px;color:#95a5a6;margin-top:2px;">Click again to cycle ↻</div>`
        + `</div>`;

    this._cycleHintPopup = L.popup({
        closeButton: false,
        autoClose: true,
        closeOnClick: false,
        className: 'boundary-cycle-hint-popup',
        offset: [0, -10],
        autoPan: false
    })
        .setLatLng(latlng)
        .setContent(content)
        .openOn(this.map);

    // Auto-close after 3 seconds
    if (this._cycleHintTimer) clearTimeout(this._cycleHintTimer);
    this._cycleHintTimer = setTimeout(() => {
        if (this._cycleHintPopup) {
            try { this.map.closePopup(this._cycleHintPopup); } catch (_) { }
            this._cycleHintPopup = null;
        }
    }, 3000);
};

/**
 * Toggle interactivity on all boundary layers.
 * Handles BOTH renderers:
 *   - SVG renderer: CSS class on map container sets pointer-events: none
 *   - Canvas renderer: toggles layer.options.interactive and updates
 *     the map's internal _targets registry so the canvas hit-test loop
 *     skips boundary layers entirely (no hover cursor, no click, no tooltip).
 */
EnhancedCadastralMappingApp.prototype.toggleBoundaryInteractivity = function (active) {
    // 1. CSS class toggle (for SVG renderer — survives redraws)
    if (this.map) {
        const container = this.map.getContainer();
        if (container) {
            if (active) {
                container.classList.remove('admin-boundary-inactive');
            } else {
                container.classList.add('admin-boundary-inactive');
            }
        }
    }

    // 2. Toggle interactive flag on each boundary layer
    //    Required for Canvas renderer where CSS pointer-events has no effect
    if (!this.adminBoundaryData) return;
    this.adminBoundaryData.forEach(boundary => {
        [boundary.layer, boundary.hitAreaLayer].forEach(layer => {
            if (!layer) return;
            layer.options.interactive = active;
            // Update the map's interactive targets registry
            try {
                if (active) {
                    if (layer.addInteractiveTarget) {
                        layer.addInteractiveTarget(layer._path || layer);
                    }
                } else {
                    if (layer.removeInteractiveTarget) {
                        layer.removeInteractiveTarget(layer._path || layer);
                    }
                }
            } catch (_) { /* layer may not be on map yet */ }
        });
    });
};

EnhancedCadastralMappingApp.prototype.selectBoundary = function (id, options) {
    // Block selection entirely when boundary management mode is not active
    if (!this.adminBoundaryMode) return;

    this.selectedBoundaryId = id;

    // 1. Reset all boundaries to their default styles
    this.adminBoundaryData.forEach(boundary => {
        if (boundary.layer) {
            const color = boundary.layer.options.originalColor || this.getBoundaryColor(boundary);
            const weight = boundary.layer.options.originalWeight || this.getBoundaryWeight(boundary.level);

            boundary.layer.setStyle({
                color: color,
                weight: weight,
                fill: false, // CRITICAL: Keep fill disabled to prevent interior click interception
                fillOpacity: 0
            });
        }
    });

    // 2. Highlight the selected boundary
    const selectedBoundary = this.adminBoundaryData.find(b => b.id === id);
    if (selectedBoundary && selectedBoundary.layer) {
        // Red highlight for selection
        selectedBoundary.layer.setStyle({
            fill: true,
            fillOpacity: 0.4,
            color: '#e74c3c'
        });
        // Skip fitBounds when cycling through overlapping boundaries,
        // otherwise the map pans/zooms and breaks the cycle-click workflow.
        if (!options || !options.skipFitBounds) {
            this.map.fitBounds(selectedBoundary.layer.getBounds(), { maxZoom: 18, padding: [50, 50] });
        }
    }

    // Scroll Sidebar to Item and Expand it
    // We need to re-render the table first to ensure state is fresh (or just find the row)
    // Actually, updateAdminBoundaryTable renders based on selectedBoundaryId for expansion
    this.updateAdminBoundaryTable();

    const row = document.getElementById(`boundary-row-${id}`);
    if (row) {
        row.scrollIntoView({ behavior: 'smooth', block: 'center' });
        // Add visual flash?
        row.style.border = '2px solid #3498db';
        setTimeout(() => row.style.border = '1px solid #eee', 1500);
    }
};

EnhancedCadastralMappingApp.prototype.updateBoundaryData = function (id, key, value) {
    const boundary = this.adminBoundaryData.find(b => b.id === id);
    if (!boundary) return;

    if (key === 'name') boundary.name = value;
    if (key === 'level') boundary.level = value;

    // Sync Tags
    if (!boundary.tags) boundary.tags = {};

    if (key === 'name') {
        if (!value) {
            delete boundary.tags['name'];
        } else {
            boundary.tags['name'] = value;
        }
    }
    if (key === 'level') {
        if (!value) {
            delete boundary.tags['admin_level'];
        } else {
            boundary.tags['admin_level'] = value;
        }
    }

    // Visual Update
    if (boundary.layer) {
        boundary.layer.unbindTooltip();
        boundary.layer.bindTooltip(`${boundary.name || 'Unnamed Boundary'} (L${boundary.level || '?'})`, {
            permanent: false,
            direction: 'center'
        });
        const color = this.getBoundaryColor(boundary);
        const weight = this.getBoundaryWeight(boundary.level);
        boundary.layer.setStyle({ color: color, weight: weight, originalColor: color });
    }

    // If level changed, re-sort all layers so z-order matches the new levels
    if (key === 'level') {
        this.reorderBoundaryLayers();
    }

    this.updateAdminBoundaryTable(); // Re-render to update the card header and potentially other fields
};

EnhancedCadastralMappingApp.prototype.updateBoundaryTag = function (id, tagKey, tagValue) {
    const boundary = this.adminBoundaryData.find(b => b.id === id);
    if (!boundary) return;
    if (!boundary.tags) boundary.tags = {};

    boundary.tags[tagKey] = tagValue;

    // If the place tag changed, refresh the map color immediately
    if (tagKey === 'place' && boundary.layer) {
        const color = this.getBoundaryColor(boundary);
        boundary.layer.setStyle({ color: color, originalColor: color });
    }
};

EnhancedCadastralMappingApp.prototype.removeBoundaryTag = function (id, tagKey) {
    const boundary = this.adminBoundaryData.find(b => b.id === id);
    if (!boundary || !boundary.tags) return;
    delete boundary.tags[tagKey];

    // If the place tag was removed, refresh the map color immediately
    if (tagKey === 'place' && boundary.layer) {
        const color = this.getBoundaryColor(boundary);
        boundary.layer.setStyle({ color: color, originalColor: color });
    }

    this.updateAdminBoundaryTable(); // Re-render to remove row
};


// ==================== SEARCH ====================

EnhancedCadastralMappingApp.prototype.searchAdminBoundary = function () {
    const query = document.getElementById('adminBoundarySearchInput').value.trim();
    const level = document.getElementById('adminLevelSelect').value;

    if (!query) return;

    this.updateStatus(`Searching for "${query}"...`);
    const resultsContainer = document.getElementById('adminBoundarySearchResults');
    resultsContainer.innerHTML = '<div style="padding:10px;">Searching...</div>';
    resultsContainer.style.display = 'block';

    // Use Nominatim
    // Remove strict featuretype filter to allow finding neighborhoods/placenames
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&polygon_geojson=1&addressdetails=1`;

    fetch(url)
        .then(res => res.json())
        .then(data => {
            resultsContainer.innerHTML = '';

            if (data.length === 0) {
                resultsContainer.innerHTML = '<div style="padding:10px;">No results found.</div>';
                return;
            }

            data.forEach(item => {
                if (level && item.importance < 0.1) return; // Filter noise if strictly looking for huge boundaries

                const itemDiv = document.createElement('div');
                itemDiv.className = 'search-result-item';
                itemDiv.style.padding = '8px';
                itemDiv.style.borderBottom = '1px solid #eee';
                itemDiv.style.cursor = 'pointer';
                itemDiv.innerHTML = `
                    <div style="font-weight:bold;">${item.display_name.split(',')[0]}</div>
                    <div style="font-size:0.85em; color:#666;">${item.type} (${item.class})</div>
                `;

                itemDiv.addEventListener('mouseenter', () => itemDiv.style.background = '#f0f8ff');
                itemDiv.addEventListener('mouseleave', () => itemDiv.style.background = 'white');

                itemDiv.addEventListener('click', () => {
                    this.importBoundaryFromGeoJSON(item);
                    this.cancelAdminBoundarySearch();
                });

                resultsContainer.appendChild(itemDiv);
            });
        })
        .catch(err => {
            console.error(err);
            resultsContainer.innerHTML = '<div style="padding:10px; color:red;">Error fetching results</div>';
        });
};

EnhancedCadastralMappingApp.prototype.importBoundaryFromGeoJSON = function (nominatimItem) {
    if (!nominatimItem.geojson || nominatimItem.geojson.type !== 'Polygon' && nominatimItem.geojson.type !== 'MultiPolygon') {
        this.updateStatus('Selected item does not have a polygon geometry.', true);
        return;
    }

    // Convert GeoJSON coordinates to Leaflet LatLngs
    // GeoJSON is Lon,Lat. Leaflet is Lat,Lon.
    const coordinates = L.GeoJSON.coordsToLatLngs(nominatimItem.geojson.coordinates, nominatimItem.geojson.type === 'Polygon' ? 1 : 2);

    const compositeId = `${nominatimItem.osm_type}/${nominatimItem.osm_id}`;
    const boundaryData = {
        id: compositeId,
        osm_id: nominatimItem.osm_id,
        type: nominatimItem.osm_type,
        name: nominatimItem.display_name.split(',')[0],
        level: nominatimItem.place_rank || '?', // Proxy for admin_level
        tags: {
            name: nominatimItem.display_name,
            source: 'Nominatim'
        },
        coordinates: coordinates,
        center: { lat: parseFloat(nominatimItem.lat), lon: parseFloat(nominatimItem.lon) }
    };

    this.addBoundary(boundaryData);

    // Zoom to it
    if (boundaryData.layer) {
        this.map.fitBounds(boundaryData.layer.getBounds());

        // --- RECURSIVE IMPORT FEATURE ---
        // Automatically fetch inside the bounds of the searched result
        const bounds = boundaryData.layer.getBounds();
        this.updateStatus(`✅ Imported ${boundaryData.name}. Now fetching internal content...`);

        // Small delay to allow UI to settle
        setTimeout(() => {
            this.fetchAndImportFromOverpass(
                bounds.getSouth(),
                bounds.getWest(),
                bounds.getNorth(),
                bounds.getEast(),
                boundaryData // Pass for spatial filtering
            );
        }, 500);
    } else {
        this.updateStatus(`✅ Imported ${boundaryData.name}`);
    }

    this.updateAdminBoundaryTable();
    this.updateAdminBoundaryCount();
};

// ==================== VISUALS & UTIL ====================

EnhancedCadastralMappingApp.prototype.getBoundaryColor = function (levelOrBoundary, tags) {
    let boundaryTags = tags;
    let level;

    // Support passing a boundary object directly, or separate (level, tags) params
    if (levelOrBoundary && typeof levelOrBoundary === 'object' && !Array.isArray(levelOrBoundary)) {
        boundaryTags = levelOrBoundary.tags;
        level = levelOrBoundary.level;
    } else {
        level = levelOrBoundary;
    }

    // 1. Place tag hierarchy takes TOP priority for coloring (bright variants)
    if (boundaryTags && boundaryTags.place) {
        const place = String(boundaryTags.place).toLowerCase().trim();
        switch (place) {
            case 'suburb': return '#ff9f43'; // Bright Orange — major urban subdivision
            case 'quarter': return '#00d2d3'; // Bright Cyan/Teal — intermediate subdivision
            case 'neighbourhood':
            case 'neighborhood': return '#a855f7'; // Vivid Purple — local blocks
            case 'village':
            case 'hamlet': return '#10b981'; // Bright Emerald Green — rural settlements
            case 'city':
            case 'town': return '#ef4444'; // Bright Red — municipality borders
            case 'island': return '#facc15'; // Bright Yellow — islands
            default: break; // Fall through to admin_level
        }
    }

    // 2. Admin level colors (only when NO place tag matched above)
    // Using distinct, darker/richer colors to separate them from the bright 'place' tags
    const lvl = parseInt(boundaryTags && boundaryTags.admin_level ? boundaryTags.admin_level : level);
    if (!isNaN(lvl)) {
        switch (lvl) {
            case 2: return '#881337'; // Dark Rose — Country
            case 3: return '#7c2d12'; // Dark Orange-Red — Region
            case 4: return '#713f12'; // Dark Brown — State/Province
            case 5: return '#14532d'; // Dark Green — District
            case 6: return '#134e4a'; // Dark Teal — County
            case 7: return '#1e3a8a'; // Dark Blue — Municipality
            case 8: return '#312e81'; // Dark Indigo — Ward/Commune
            case 9: return '#4c1d95'; // Dark Violet — Sub-commune
            case 10: return '#831843'; // Dark Pink — Neighbourhood-level
            case 11: return '#44403c'; // Dark Stone — Block-level
            default: return '#334155'; // Dark Slate — other levels
        }
    }

    // 3. Check boundary=* tag for non-place, non-level boundary types
    if (boundaryTags && boundaryTags.boundary) {
        const bType = String(boundaryTags.boundary).toLowerCase().trim();
        if (bType === 'administrative') return '#64748b'; // Slate Gray — admin boundaries
    }

    // 4. Check landuse tag
    if (boundaryTags && boundaryTags.landuse) {
        return '#84cc16'; // Bright Lime Green — landuse areas
    }

    // 5. Default: uniform color for unrecognized / custom boundaries
    return '#475569'; // Medium Slate — clean neutral
};

EnhancedCadastralMappingApp.prototype.getBoundaryWeight = function (level) {
    const lvl = parseInt(level);
    if (isNaN(lvl)) return 2;
    // Thicker for importantly large admin boundaries, thinner for small detail
    // Level 2 (Country) -> 5
    // Level 4 (State) -> 4
    // Level 8 (City) -> 3
    // Level 10 (Neighbourhood) -> 2
    if (lvl <= 2) return 5;
    if (lvl <= 4) return 4;
    if (lvl <= 6) return 3;
    return 2;
};

EnhancedCadastralMappingApp.prototype.calculateCentroid = function (latlngs) {
    if (!latlngs || latlngs.length === 0) return { lat: 0, lon: 0 };
    // Simple average
    let latSum = 0, lonSum = 0, count = 0;

    // Handle nested arrays (MultiPolygon)
    const flatten = (arr) => {
        arr.forEach(pt => {
            if (Array.isArray(pt[0])) flatten(pt);
            else {
                latSum += pt[0];
                lonSum += pt[1];
                count++;
            }
        });
    };

    flatten(latlngs);
    if (count === 0) return { lat: 0, lon: 0 };
    return { lat: latSum / count, lon: lonSum / count };
};

// ==================== TABLE & UI ====================

EnhancedCadastralMappingApp.prototype.updateAdminBoundaryCount = function () {
    const el = document.getElementById('adminBoundaryCount');
    if (el) el.textContent = this.adminBoundaryData ? this.adminBoundaryData.length : 0;
};

EnhancedCadastralMappingApp.prototype.updateAdminBoundaryTable = function () {
    const container = document.getElementById('adminBoundaryTableContainer'); // We need a div container, not table body
    // If the original HTML has a table inside a div, we might need to change logic.
    // Let's target the parent of the table body if possible, or assume user swaps this out.
    // Based on previous code, we had `adminBoundaryTableBody`. 
    // We will clear the container and render DIV based cards instead of TRs for better editing UI.

    const tbody = document.getElementById('adminBoundaryTableBody');
    if (!tbody) return;

    // HACK: To support div-based layout in a table structure, we might replace the table or just render rows.
    // Rendering complex forms in a table row is messy. 
    // Let's try to replace the content of the scrolling area with our card list.
    // We'll use the parent of the table.

    const table = tbody.closest('table');
    let listContainer = document.getElementById('adminBoundaryListContainer');

    if (table && table.style.display !== 'none') {
        table.style.display = 'none'; // Hide the old table
    }

    if (!listContainer) {
        listContainer = document.createElement('div');
        listContainer.id = 'adminBoundaryListContainer';
        listContainer.style.cssText = 'overflow-y: auto; max-height: 400px; padding: 5px;';
        if (table && table.parentNode) {
            table.parentNode.appendChild(listContainer);
        }
    }

    listContainer.innerHTML = '';

    // ──────── SEARCH & SELECT TOOLBAR ────────
    if (!this.selectedBoundaryIds) this.selectedBoundaryIds = new Set();

    const toolbar = document.createElement('div');
    toolbar.className = 'boundary-list-toolbar';
    toolbar.style.cssText = 'margin-bottom: 8px; display: flex; flex-direction: column; gap: 6px;';

    // Search row
    const searchRow = document.createElement('div');
    searchRow.style.cssText = 'position: relative; display: flex; align-items: center;';
    const searchIcon = document.createElement('span');
    searchIcon.textContent = '🔎';
    searchIcon.style.cssText = 'position: absolute; left: 8px; font-size: 12px; pointer-events: none;';
    const searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.id = 'boundaryListSearchInput';
    searchInput.placeholder = 'Filter boundaries by name...';
    searchInput.value = this._boundaryListFilter || '';
    searchInput.style.cssText = 'width: 100%; padding: 6px 8px 6px 28px; font-size: 12px; border: 1px solid #ccc; border-radius: 4px; outline: none; transition: border-color 0.2s;';
    searchInput.addEventListener('focus', () => { searchInput.style.borderColor = '#9b59b6'; });
    searchInput.addEventListener('blur', () => { searchInput.style.borderColor = '#ccc'; });
    searchInput.addEventListener('input', (e) => {
        this._boundaryListFilter = e.target.value;
        this.updateAdminBoundaryTable();
        // Re-focus the input after re-render and restore cursor position
        setTimeout(() => {
            const inp = document.getElementById('boundaryListSearchInput');
            if (inp) { inp.focus(); inp.selectionStart = inp.selectionEnd = inp.value.length; }
        }, 0);
    });
    // Clear button inside search
    const clearSearch = document.createElement('span');
    clearSearch.textContent = '✕';
    clearSearch.style.cssText = 'position: absolute; right: 8px; cursor: pointer; color: #999; font-size: 14px; line-height: 1; display: ' + (this._boundaryListFilter ? 'block' : 'none') + ';';
    clearSearch.addEventListener('click', () => {
        this._boundaryListFilter = '';
        this.updateAdminBoundaryTable();
    });
    searchRow.appendChild(searchIcon);
    searchRow.appendChild(searchInput);
    searchRow.appendChild(clearSearch);
    toolbar.appendChild(searchRow);

    // Filter boundaries
    const filterText = (this._boundaryListFilter || '').toLowerCase().trim();
    const filteredBoundaries = filterText
        ? this.adminBoundaryData.filter(b => {
            const name = (b.name || '').toLowerCase();
            const level = String(b.level || '').toLowerCase();
            const tagsStr = b.tags ? Object.entries(b.tags).map(([k, v]) => k + ' ' + v).join(' ').toLowerCase() : '';
            return name.includes(filterText) || level.includes(filterText) || tagsStr.includes(filterText);
        })
        : this.adminBoundaryData;

    // Select row (checkbox + bulk actions)
    const selectRow = document.createElement('div');
    selectRow.style.cssText = 'display: flex; align-items: center; gap: 6px; flex-wrap: wrap;';

    // Select-all checkbox
    const selectAllLabel = document.createElement('label');
    selectAllLabel.style.cssText = 'display: flex; align-items: center; gap: 4px; font-size: 11px; color: #555; cursor: pointer; user-select: none;';
    const selectAllCb = document.createElement('input');
    selectAllCb.type = 'checkbox';
    selectAllCb.style.cssText = 'cursor: pointer; accent-color: #9b59b6;';
    const allFilteredIds = filteredBoundaries.map(b => b.id);
    const allChecked = allFilteredIds.length > 0 && allFilteredIds.every(id => this.selectedBoundaryIds.has(id));
    const someChecked = allFilteredIds.some(id => this.selectedBoundaryIds.has(id));
    selectAllCb.checked = allChecked;
    selectAllCb.indeterminate = someChecked && !allChecked;
    selectAllCb.addEventListener('change', () => {
        if (selectAllCb.checked) {
            allFilteredIds.forEach(id => this.selectedBoundaryIds.add(id));
        } else {
            allFilteredIds.forEach(id => this.selectedBoundaryIds.delete(id));
        }
        this.updateAdminBoundaryTable();
        this._highlightCheckedBoundariesOnMap();
    });
    selectAllLabel.appendChild(selectAllCb);
    selectAllLabel.appendChild(document.createTextNode('Select All'));
    selectRow.appendChild(selectAllLabel);

    // Selection count badge
    const selCount = this.selectedBoundaryIds.size;
    if (selCount > 0) {
        const badge = document.createElement('span');
        badge.textContent = `${selCount} selected`;
        badge.style.cssText = 'font-size: 10px; color: #fff; background: #9b59b6; padding: 2px 8px; border-radius: 10px; font-weight: 600;';
        selectRow.appendChild(badge);
    }

    // Spacer
    const spacer = document.createElement('div');
    spacer.style.flex = '1';
    selectRow.appendChild(spacer);

    // Bulk action buttons (only visible when items are selected)
    if (selCount > 0) {
        const zoomSelBtn = document.createElement('button');
        zoomSelBtn.textContent = '🔍 Zoom';
        zoomSelBtn.className = 'btn btn-primary btn-sm';
        zoomSelBtn.style.cssText = 'font-size: 9px; padding: 3px 6px;';
        zoomSelBtn.title = 'Zoom to fit all selected boundaries';
        zoomSelBtn.onclick = () => this._zoomToSelectedBoundaries();
        selectRow.appendChild(zoomSelBtn);

        const delSelBtn = document.createElement('button');
        delSelBtn.textContent = '🗑️ Delete';
        delSelBtn.className = 'btn btn-danger btn-sm';
        delSelBtn.style.cssText = 'font-size: 9px; padding: 3px 6px;';
        delSelBtn.title = 'Delete all selected boundaries';
        delSelBtn.onclick = () => this._deleteSelectedBoundaries();
        selectRow.appendChild(delSelBtn);

        const clearSelBtn = document.createElement('button');
        clearSelBtn.textContent = '✕';
        clearSelBtn.className = 'btn btn-secondary btn-sm';
        clearSelBtn.style.cssText = 'font-size: 9px; padding: 3px 6px;';
        clearSelBtn.title = 'Clear selection';
        clearSelBtn.onclick = () => {
            this.selectedBoundaryIds.clear();
            this.updateAdminBoundaryTable();
            this._highlightCheckedBoundariesOnMap();
        };
        selectRow.appendChild(clearSelBtn);
    }
    toolbar.appendChild(selectRow);

    // Filtered results info
    if (filterText) {
        const info = document.createElement('div');
        info.style.cssText = 'font-size: 10px; color: #888; padding: 0 2px;';
        info.textContent = `Showing ${filteredBoundaries.length} of ${this.adminBoundaryData.length} boundaries`;
        toolbar.appendChild(info);
    }

    listContainer.appendChild(toolbar);

    // ──────── BOUNDARY CARDS ────────

    if (this.adminBoundaryData.length === 0) {
        listContainer.innerHTML += '<div style="text-align:center; color:#999; padding:20px;">No boundaries imported</div>';
        return;
    }

    if (filteredBoundaries.length === 0 && filterText) {
        const noMatch = document.createElement('div');
        noMatch.style.cssText = 'text-align:center; color:#999; padding:20px; font-size: 12px;';
        noMatch.textContent = `No boundaries match "${this._boundaryListFilter}"`;
        listContainer.appendChild(noMatch);
        return;
    }

    filteredBoundaries.forEach(boundary => {
        const isActive = this.selectedBoundaryId === boundary.id;
        const isChecked = this.selectedBoundaryIds.has(boundary.id);

        const card = document.createElement('div');
        card.id = `boundary-row-${boundary.id}`;
        card.style.cssText = `
            background: ${isChecked ? '#f5eef8' : '#fff'}; 
            border: 1px solid ${isActive ? '#3498db' : isChecked ? '#9b59b6' : '#eee'}; 
            border-radius: 4px; 
            margin-bottom: 8px; 
            box-shadow: 0 1px 3px rgba(0,0,0,0.1);
            transition: border-color 0.15s, background 0.15s;
        `;

        // Header (Always Visible)
        const header = document.createElement('div');
        header.style.cssText = 'padding: 8px; cursor: pointer; display: flex; align-items: center; gap: 6px; background:' + (isActive ? '#eaf2fa' : '#f8f9fa') + '; border-radius: 3px 3px 0 0;';

        // Checkbox
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = isChecked;
        cb.style.cssText = 'cursor: pointer; accent-color: #9b59b6; flex-shrink: 0;';
        cb.addEventListener('click', (e) => {
            e.stopPropagation(); // Don't trigger card select
        });
        cb.addEventListener('change', () => {
            if (cb.checked) {
                this.selectedBoundaryIds.add(boundary.id);
            } else {
                this.selectedBoundaryIds.delete(boundary.id);
            }
            this.updateAdminBoundaryTable();
            this._highlightCheckedBoundariesOnMap();
        });
        header.appendChild(cb);

        // Name
        const nameSpan = document.createElement('div');
        nameSpan.style.cssText = 'font-weight:600; font-size:12px; color:#2c3e50; flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;';
        nameSpan.textContent = boundary.name || 'Unnamed Boundary';
        nameSpan.title = boundary.name || 'Unnamed Boundary';
        header.appendChild(nameSpan);

        // Level & place-type badge
        const placeTag = boundary.tags && boundary.tags.place ? boundary.tags.place : null;
        const badgeColor = this.getBoundaryColor(boundary);
        const lvlBadge = document.createElement('div');
        lvlBadge.style.cssText = 'font-size:10px; color:#fff; padding:2px 6px; border-radius:10px; flex-shrink: 0; background:' + badgeColor + ';';
        lvlBadge.textContent = placeTag ? placeTag : (boundary.level ? `L${boundary.level}` : 'other');
        lvlBadge.title = placeTag ? `place=${placeTag} (L${boundary.level || '?'})` : `Level ${boundary.level || '?'}`;
        header.appendChild(lvlBadge);

        header.addEventListener('click', (e) => {
            // Click on header (not checkbox) → select/focus this boundary on map
            this.selectBoundary(boundary.id);
        });

        card.appendChild(header);

        // Body (Editable Fields) — show details when this boundary is the active/focused one
        if (isActive) {
            const body = document.createElement('div');
            body.style.cssText = 'padding: 10px; border-top: 1px solid #eee;';

            // Name Field
            const nameGrp = document.createElement('div');
            nameGrp.style.marginBottom = '8px';
            nameGrp.innerHTML = '<label style="font-size:10px; font-weight:bold; display:block;">Name</label>';
            const nameInput = document.createElement('input');
            nameInput.type = 'text';
            nameInput.value = boundary.name;
            nameInput.style.cssText = 'width:100%; padding:4px; font-size:12px; border:1px solid #ddd; border-radius:3px;';
            nameInput.onchange = (e) => this.updateBoundaryData(boundary.id, 'name', e.target.value);
            nameGrp.appendChild(nameInput);
            body.appendChild(nameGrp);

            // Level Field
            const lvlGrp = document.createElement('div');
            lvlGrp.style.marginBottom = '8px';
            lvlGrp.innerHTML = '<label style="font-size:10px; font-weight:bold; display:block;">Level</label>';
            const lvlInput = document.createElement('input');
            lvlInput.type = 'number';
            lvlInput.value = boundary.level;
            lvlInput.style.cssText = 'width:60px; padding:4px; font-size:12px; border:1px solid #ddd; border-radius:3px;';
            lvlInput.onchange = (e) => this.updateBoundaryData(boundary.id, 'level', e.target.value);
            lvlGrp.appendChild(lvlInput);
            body.appendChild(lvlGrp);

            // Type Field (Read-only)
            const typeGrp = document.createElement('div');
            typeGrp.style.marginBottom = '8px';
            typeGrp.innerHTML = `<label style="font-size:10px; font-weight:bold; display:block;">Type</label><span style="font-size:12px; padding:4px; border:1px solid #eee; background:#fafafa; border-radius:3px; display:inline-block;">${boundary.type}</span>`;
            body.appendChild(typeGrp);

            // Tags Section
            const tagGrp = document.createElement('div');
            tagGrp.innerHTML = '<label style="font-size:10px; font-weight:bold; display:block; margin-bottom:4px;">Tags</label>';

            // Render existing tags
            const tagsList = document.createElement('div');
            if (boundary.tags) {
                Object.entries(boundary.tags).forEach(([k, v]) => {
                    // Skip internal fields if needed, but user wants full control
                    const row = document.createElement('div');
                    row.style.cssText = 'display:flex; margin-bottom:4px; gap:4px;';

                    const kIn = document.createElement('input');
                    kIn.value = k;
                    kIn.readOnly = true; // Key usually read only for existing. Can make editable if needed.
                    kIn.style.cssText = 'width:40%; font-size:11px; padding:2px; border:1px solid #eee; background:#fafafa;';

                    const vIn = document.createElement('input');
                    vIn.value = v;
                    vIn.style.cssText = 'flex:1; font-size:11px; padding:2px; border:1px solid #ddd;';
                    vIn.onchange = (e) => this.updateBoundaryTag(boundary.id, k, e.target.value);

                    const delBtn = document.createElement('button');
                    delBtn.innerHTML = '×';
                    delBtn.style.cssText = 'background:none; border:none; color:red; cursor:pointer; font-weight:bold;';
                    delBtn.onclick = () => this.removeBoundaryTag(boundary.id, k);

                    row.appendChild(kIn);
                    row.appendChild(vIn);
                    row.appendChild(delBtn);
                    tagsList.appendChild(row);
                });
            }
            tagGrp.appendChild(tagsList);

            // Add New Tag Row
            const newTagRow = document.createElement('div');
            newTagRow.style.cssText = 'display:flex; margin-top:6px; gap:4px; border-top:1px dashed #eee; padding-top:4px;';
            newTagRow.innerHTML = `
                <input type="text" placeholder="New Key" style="width:40%; font-size:11px; padding:2px; border:1px solid #ddd;">
                <input type="text" placeholder="Value" style="flex:1; font-size:11px; padding:2px; border:1px solid #ddd;">
                <button type="button" style="font-size:10px; cursor:pointer; border:1px solid #aaa; background:#fff;">+</button>
            `;
            newTagRow.querySelector('button').onclick = (e) => {
                if (e) {
                    e.preventDefault();
                    e.stopPropagation();
                }
                const kInput = newTagRow.querySelector('input[placeholder="New Key"]');
                const vInput = newTagRow.querySelector('input[placeholder="Value"]');
                const k = kInput ? kInput.value.trim() : '';
                const v = vInput ? vInput.value.trim() : '';
                if (k) {
                    this.updateBoundaryTag(boundary.id, k, v);
                    this.updateAdminBoundaryTable(); // Refresh
                }
            };
            tagGrp.appendChild(newTagRow);

            body.appendChild(tagGrp);

            // Edit Shape Button + Delete Boundary Btn
            const footer = document.createElement('div');
            footer.style.cssText = 'display: flex; justify-content: space-between; align-items: center; margin-top: 10px; gap: 8px;';

            // Save Button
            const saveBtn = document.createElement('button');
            saveBtn.textContent = '💾 Save';
            saveBtn.className = 'btn btn-success btn-sm';
            saveBtn.style.fontSize = '10px';
            saveBtn.onclick = (e) => {
                if (e) {
                    e.stopPropagation();
                    e.preventDefault();
                }

                // Get current values
                const nameVal = nameInput.value.trim();
                const lvlVal = lvlInput.value.trim();

                // Update boundary directly
                boundary.name = nameVal;
                boundary.level = lvlVal;

                if (!boundary.tags) boundary.tags = {};

                // Sync name tag
                if (!nameVal) {
                    delete boundary.tags['name'];
                } else {
                    boundary.tags['name'] = nameVal;
                }

                // Sync level tag
                if (!lvlVal) {
                    delete boundary.tags['admin_level'];
                } else {
                    boundary.tags['admin_level'] = lvlVal;
                }

                // Save all existing tags from their input fields
                const tagRows = tagsList.children;
                for (let i = 0; i < tagRows.length; i++) {
                    const row = tagRows[i];
                    const keyInput = row.children[0];
                    const valInput = row.children[1];
                    if (keyInput && valInput) {
                        const key = keyInput.value.trim();
                        const val = valInput.value.trim();
                        if (key) {
                            boundary.tags[key] = val;
                        }
                    }
                }

                // Save new tag if typed but not added via '+'
                const kInput = newTagRow.querySelector('input[placeholder="New Key"]');
                const vInput = newTagRow.querySelector('input[placeholder="Value"]');
                const k = kInput ? kInput.value.trim() : '';
                const v = vInput ? vInput.value.trim() : '';
                if (k) {
                    boundary.tags[k] = v;
                }

                // Update Visuals
                if (boundary.layer) {
                    boundary.layer.unbindTooltip();
                    boundary.layer.bindTooltip(`${boundary.name || 'Unnamed Boundary'} (L${boundary.level || '?'})`, {
                        permanent: false,
                        direction: 'center'
                    });
                    const color = this.getBoundaryColor(boundary);
                    const weight = this.getBoundaryWeight(boundary.level);
                    boundary.layer.setStyle({ color: color, weight: weight, originalColor: color });
                }

                this.reorderBoundaryLayers();
                this.updateAdminBoundaryTable();

                // Flash button feedback in the newly rendered DOM card
                setTimeout(() => {
                    const newCard = document.getElementById(`boundary-row-${boundary.id}`);
                    if (newCard) {
                        const btns = newCard.getElementsByTagName('button');
                        for (let btn of btns) {
                            if (btn.textContent.includes('Save') || btn.textContent.includes('Saved')) {
                                btn.textContent = '✓ Saved!';
                                btn.classList.remove('btn-success');
                                btn.classList.add('btn-warning');
                                setTimeout(() => {
                                    btn.textContent = '💾 Save';
                                    btn.classList.remove('btn-warning');
                                    btn.classList.add('btn-success');
                                }, 1500);
                                break;
                            }
                        }
                    }
                }, 50);
            };
            footer.appendChild(saveBtn);

            // Edit Shape Button
            const editShapeBtn = document.createElement('button');
            const isEditing = this.editingBoundaryId === boundary.id;
            editShapeBtn.textContent = isEditing ? '💾 Save Shape' : '✏️ Edit Shape';
            editShapeBtn.className = isEditing ? 'btn btn-success btn-sm' : 'btn btn-primary btn-sm';
            editShapeBtn.style.fontSize = '10px';
            editShapeBtn.onclick = () => {
                if (isEditing) {
                    this.saveBoundaryShapeEdit(boundary.id);
                } else {
                    this.toggleBoundaryShapeEdit(boundary.id);
                }
            };
            footer.appendChild(editShapeBtn);

            // Cancel Edit Button (only show when editing)
            if (isEditing) {
                const cancelBtn = document.createElement('button');
                cancelBtn.textContent = '❌ Cancel';
                cancelBtn.className = 'btn btn-secondary btn-sm';
                cancelBtn.style.fontSize = '10px';
                cancelBtn.onclick = () => this.cancelBoundaryShapeEdit(boundary.id);
                footer.appendChild(cancelBtn);
            }
            // Frontiere Streets Button
            const frontierCardBtn = document.createElement('button');
            frontierCardBtn.textContent = '🛣️ Frontière';
            frontierCardBtn.className = 'btn btn-info btn-sm';
            frontierCardBtn.style.cssText = 'font-size: 10px; padding: 3px 6px; background: linear-gradient(135deg, #e67e22, #d35400); border: none; color: white; border-radius: 3px; cursor: pointer;';
            frontierCardBtn.title = 'Generate connected 0.5m offset streets along this boundary';
            frontierCardBtn.onclick = (e) => {
                if (e) {
                    e.stopPropagation();
                    e.preventDefault();
                }
                this.openFrontierStreetsModal(boundary.id);
            };
            footer.appendChild(frontierCardBtn);

            // Delete Button
            const delB = document.createElement('button');
            delB.textContent = '🗑️ Delete';
            delB.className = 'btn btn-danger btn-sm';
            delB.style.fontSize = '10px';
            delB.onclick = () => this.removeBoundary(boundary.id);
            footer.appendChild(delB);
            body.appendChild(footer);

            card.appendChild(body);
        }

        listContainer.appendChild(card);
    });
};

// ==================== MULTI-SELECT & BULK ACTIONS ====================

/**
 * Highlight checked (multi-selected) boundaries on the map with a dashed style.
 * Does NOT change the active/focused boundary (selectedBoundaryId).
 */
EnhancedCadastralMappingApp.prototype._highlightCheckedBoundariesOnMap = function () {
    if (!this.selectedBoundaryIds) return;
    this.adminBoundaryData.forEach(boundary => {
        if (!boundary.layer) return;
        const isChecked = this.selectedBoundaryIds.has(boundary.id);
        const isActive = this.selectedBoundaryId === boundary.id;
        if (isActive) return; // Don't override the active highlight

        if (isChecked) {
            boundary.layer.setStyle({
                dashArray: '6, 4',
                weight: Math.max((boundary.layer.options.originalWeight || 2) + 1, 3),
                opacity: 1
            });
        } else {
            // Reset to normal
            const color = boundary.layer.options.originalColor || this.getBoundaryColor(boundary);
            const weight = boundary.layer.options.originalWeight || this.getBoundaryWeight(boundary.level);
            boundary.layer.setStyle({
                color: color,
                weight: weight,
                dashArray: null,
                opacity: 1
            });
        }
    });
};

/**
 * Zoom the map to fit all checked (multi-selected) boundaries.
 */
EnhancedCadastralMappingApp.prototype._zoomToSelectedBoundaries = function () {
    if (!this.selectedBoundaryIds || this.selectedBoundaryIds.size === 0) return;

    let combinedBounds = null;
    this.adminBoundaryData.forEach(boundary => {
        if (!this.selectedBoundaryIds.has(boundary.id)) return;
        if (!boundary.layer) return;
        const b = boundary.layer.getBounds();
        if (!combinedBounds) {
            combinedBounds = L.latLngBounds(b.getSouthWest(), b.getNorthEast());
        } else {
            combinedBounds.extend(b);
        }
    });

    if (combinedBounds) {
        this.map.fitBounds(combinedBounds, { padding: [30, 30] });
        this.updateStatus(`🔍 Zoomed to ${this.selectedBoundaryIds.size} selected boundaries`);
    }
};

/**
 * Delete all checked (multi-selected) boundaries after confirmation.
 */
EnhancedCadastralMappingApp.prototype._deleteSelectedBoundaries = function () {
    if (!this.selectedBoundaryIds || this.selectedBoundaryIds.size === 0) return;

    const count = this.selectedBoundaryIds.size;
    if (!confirm(`Delete ${count} selected boundar${count === 1 ? 'y' : 'ies'}?`)) return;

    const idsToRemove = [...this.selectedBoundaryIds];
    idsToRemove.forEach(id => {
        const idx = this.adminBoundaryData.findIndex(b => b.id === id);
        if (idx === -1) return;
        const boundary = this.adminBoundaryData[idx];
        if (boundary.layer) this.adminBoundaryLayer.removeLayer(boundary.layer);
        if (boundary.hitAreaLayer) this.adminBoundaryLayer.removeLayer(boundary.hitAreaLayer);
        this.adminBoundaryData.splice(idx, 1);
    });

    // Clear selection state
    this.selectedBoundaryIds.clear();
    if (idsToRemove.includes(this.selectedBoundaryId)) {
        this.selectedBoundaryId = null;
    }

    this.updateAdminBoundaryTable();
    this.updateAdminBoundaryCount();
    this.updateStatus(`🗑️ Deleted ${count} boundaries`);
};


EnhancedCadastralMappingApp.prototype.deselectBoundary = function () {
    this.selectedBoundaryId = null;
    // Reset ONLY visible polygon styles - do NOT touch hitArea layers
    this.adminBoundaryData.forEach(boundary => {
        if (boundary.layer) {
            const color = boundary.layer.options.originalColor || this.getBoundaryColor(boundary);
            const weight = boundary.layer.options.originalWeight || this.getBoundaryWeight(boundary.level);
            boundary.layer.setStyle({
                color: color,
                weight: weight,
                fill: false,
                fillOpacity: 0
            });
        }
        // hitAreaLayer styles are NOT touched - they must remain transparent with fillOpacity: 0
    });
    this.updateAdminBoundaryTable(); // Re-render to collapse selected item
};

EnhancedCadastralMappingApp.prototype.removeBoundary = function (id) {
    const index = this.adminBoundaryData.findIndex(b => b.id === id);
    if (index === -1) return;

    const boundary = this.adminBoundaryData[index];
    if (boundary.layer) {
        this.adminBoundaryLayer.removeLayer(boundary.layer);
    }
    // Also remove the hitArea layer
    if (boundary.hitAreaLayer) {
        this.adminBoundaryLayer.removeLayer(boundary.hitAreaLayer);
    }

    this.adminBoundaryData.splice(index, 1);

    if (this.selectedBoundaryId === id) {
        this.deselectBoundary();
    }

    this.updateAdminBoundaryTable();
    this.updateAdminBoundaryCount();
};

EnhancedCadastralMappingApp.prototype.clearAllBoundaries = function () {
    if (confirm('Delete all boundaries?')) {
        this.adminBoundaryLayer.clearLayers();
        this.adminBoundaryData = [];
        this.deselectBoundary();
        this.updateAdminBoundaryTable();
        this.updateAdminBoundaryCount();
    }
};

// ==================== EXPORT ====================

EnhancedCadastralMappingApp.prototype.exportBoundaries = function () {
    if (this.adminBoundaryData.length === 0) {
        alert('No boundaries to export');
        return;
    }

    let osmContent = `<?xml version='1.0' encoding='utf-8'?>
<osm version="0.6" generator="cadastral-mapping-boundary-manager">
`;

    // ===== POSITIVE ID MODE SUPPORT =====
    // Uses the same system as pins/roads for consistent ID management
    let nodeIdCounter = -1;
    let wayIdCounter = -1;
    const newIds = [];                // Track new IDs for server sync
    const tempUsedSet = new Set();    // Track IDs in current export session

    // Helper to get next ID (Positive or Negative)
    const getNextId = (isWay = false) => {
        if (this.positiveIdMode) {
            try {
                const id = this.generateUniqueOSMId(tempUsedSet);
                newIds.push(id);
                tempUsedSet.add(id);
                return id;
            } catch (e) {
                console.error('Boundary ID Gen Error:', e);
                return isWay ? wayIdCounter-- : nodeIdCounter--;
            }
        } else {
            return isWay ? wayIdCounter-- : nodeIdCounter--;
        }
    };

    // Helper to extract or fallback to a unique ID, preserving imported IDs.
    // For drawn boundaries (negative/local IDs), always generates a fresh positive random ID.
    const getCleanNumericId = (boundary, isWay = false) => {
        // 1. Check boundary.osm_id for a valid POSITIVE imported ID that is not already taken
        if (boundary.osm_id !== undefined && boundary.osm_id !== null) {
            const parsed = parseInt(boundary.osm_id);
            if (!isNaN(parsed) && parsed > 0 && !tempUsedSet.has(parsed)) {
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
                if (!isNaN(parsed) && parsed > 0 && !tempUsedSet.has(parsed)) {
                    tempUsedSet.add(parsed);
                    return parsed;
                }
            }
        }

        // 3. No valid positive imported ID found or already taken:
        //    Generate a fresh unique positive random ID using the same generator as house pins.
        try {
            const id = this.generateUniqueOSMId(tempUsedSet);
            newIds.push(id);
            tempUsedSet.add(id);
            return id;
        } catch (e) {
            console.error('Boundary ID Gen Error:', e);
            return getNextId(isWay);
        }
    };

    // Version attribute for JOSM compatibility
    // JOSM requires a version attribute for any primitive with a positive ID, and accepts it for negative IDs.
    const getVersionAttr = () => ' version="1"';

    const nodesList = [];
    const waysList = [];

    // Helper for XML escaping
    const escapeXml = (unsafe) => {
        if (typeof unsafe !== 'string') return unsafe;
        return unsafe.replace(/[<>&'"]/g, function (c) {
            switch (c) {
                case '<': return '&lt;';
                case '>': return '&gt;';
                case '&': return '&amp;';
                case '\'': return '&apos;';
                case '"': return '&quot;';
            }
        });
    };

    this.adminBoundaryData.forEach(boundary => {
        // Export as a closed way (Polygon)
        // Note: This loses the Relation structure but preserves geometry for most uses.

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

            // Create nodes with Positive ID Mode support
            const nodeIds = [];
            cleanRing.forEach(pt => {
                const nodeId = getNextId(false);
                const nodeXml = `  <node id="${nodeId}" lat="${pt.lat}" lon="${pt.lon}"${getVersionAttr()} />\n`;
                nodesList.push({ id: nodeId, xml: nodeXml });
                nodeIds.push(nodeId);
            });

            // Close the loop using the exact same starting Node ID
            if (nodeIds.length > 0) {
                nodeIds.push(nodeIds[0]);
            }

            // Start way with Positive ID Mode support
            const wayId = getCleanNumericId(boundary, true);
            let wayXml = `  <way id="${wayId}"${getVersionAttr()}>\n`;

            // Nodes ref
            nodeIds.forEach(nid => {
                wayXml += `    <nd ref="${nid}" />\n`;
            });

            // Tags - Export all present tags with fallback guarantee
            const boundaryTags = { ...(boundary.tags || {}) };
            if (boundary.name && !boundaryTags.name) boundaryTags.name = boundary.name;
            if (boundary.level && !boundaryTags.admin_level) boundaryTags.admin_level = String(boundary.level);
            if (!boundaryTags.boundary) boundaryTags.boundary = 'administrative';

            for (const [key, value] of Object.entries(boundaryTags)) {
                if (key === 'source' && value === 'Nominatim') continue;
                wayXml += `    <tag k="${escapeXml(key)}" v="${escapeXml(String(value))}" />\n`;
            }

            wayXml += `  </way>\n`;
            waysList.push({ id: wayId, xml: wayXml });
        }
    });

    // Automatically sort nodes and ways numerically in ascending order by ID
    nodesList.sort((a, b) => a.id - b.id);
    waysList.sort((a, b) => a.id - b.id);

    // Output all sorted nodes first, followed by all sorted ways
    nodesList.forEach(n => { osmContent += n.xml; });
    waysList.forEach(w => { osmContent += w.xml; });

    osmContent += '</osm>';

    // Always sync newly generated positive IDs to server to avoid future collisions
    if (newIds.length > 0) {
        this.syncNewIdsToServer(newIds);
        console.log(`✅ Boundary export: Synced ${newIds.length} newly generated positive IDs`);
    }

    // Download
    const blob = new Blob([osmContent], { type: 'application/xml;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
    link.download = `boundaries_${timestamp}.osm`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Update status with ID mode info
    const idModeInfo = this.positiveIdMode ? ` (${newIds.length} unique positive IDs)` : ' (negative IDs)';
    this.updateStatus(`📤 Exported ${this.adminBoundaryData.length} boundaries${idModeInfo}`);
};

// ==================== DRAW & EDIT ====================

EnhancedCadastralMappingApp.prototype.toggleBoundaryDrawMode = function () {
    this.boundaryDrawMode = !this.boundaryDrawMode;

    const btn = document.getElementById('btnDrawAdminBoundary');
    const toolbar = document.getElementById('boundaryDrawToolbar');

    if (this.boundaryDrawMode) {
        if (btn) {
            btn.classList.remove('btn-secondary');
            btn.classList.add('btn-warning');
            btn.textContent = '🛑 Stop Drawing';
        }

        // Show the draw toolbar
        if (toolbar) {
            toolbar.style.display = 'block';
            this.setupDrawToolbarEvents();
        }

        // Initialize Draw Control if not exists
        if (!this.adminBoundaryDrawHandler) {
            this.adminBoundaryDrawHandler = new L.Draw.Polygon(this.map, {
                allowIntersection: false,
                showArea: true,
                drawError: {
                    color: '#e1e100',
                    message: '<strong>Error:</strong> shape edges cannot cross!'
                },
                shapeOptions: {
                    color: '#3388ff'
                }
            });
        }

        this.adminBoundaryDrawHandler.enable();

        // Listen for draw created event
        // We use a specific handler function reference so we can remove it later
        this.boundHandleBoundaryCreated = this.handleBoundaryCreated.bind(this);
        this.map.on(L.Draw.Event.CREATED, this.boundHandleBoundaryCreated);

        this.updateStatus('✏️ Draw a polygon for the administrative boundary. Use toolbar or double-click to finish.');

    } else {
        if (btn) {
            btn.classList.remove('btn-warning');
            btn.classList.add('btn-secondary');
            btn.textContent = '✏️ Draw New';
        }

        // Hide the draw toolbar
        if (toolbar) {
            toolbar.style.display = 'none';
        }

        if (this.adminBoundaryDrawHandler) {
            this.adminBoundaryDrawHandler.disable();
        }

        // Remove listener
        if (this.boundHandleBoundaryCreated) {
            this.map.off(L.Draw.Event.CREATED, this.boundHandleBoundaryCreated);
        }

        // Clean up any active advanced drawing sub-modes
        if (this.roadMiddleBoundaryMode) this.clearRoadMiddleMode();
        if (this.parallelBoundaryMode) this.clearParallelMode();
        if (this.contiguousBoundaryMode) this.clearParallelMode();

        this.updateStatus('Drawing mode deactivated.');

    }
};

/**
 * Set up event handlers for the boundary draw toolbar buttons.
 * Called when draw mode is enabled.
 */
EnhancedCadastralMappingApp.prototype.setupDrawToolbarEvents = function () {
    const finishBtn = document.getElementById('boundaryDrawFinish');
    const deleteLastBtn = document.getElementById('boundaryDrawDeleteLast');
    const cancelBtn = document.getElementById('boundaryDrawCancel');
    const parallelBtn = document.getElementById('boundaryDrawParallel');

    // Remove existing listeners to prevent duplicates
    if (finishBtn) {
        finishBtn.onclick = () => this.finishBoundaryDraw();
    }
    if (deleteLastBtn) {
        deleteLastBtn.onclick = () => this.deleteLastBoundaryPoint();
    }
    if (cancelBtn) {
        cancelBtn.onclick = () => this.cancelBoundaryDraw();
    }
    if (parallelBtn) {
        parallelBtn.onclick = () => this.toggleParallelBoundaryMode();
    }
    const contiguousBtn = document.getElementById('boundaryDrawContiguous');
    if (contiguousBtn) {
        contiguousBtn.onclick = () => this.toggleContiguousBoundaryMode();
    }
    const roadMiddleBtn = document.getElementById('boundaryDrawRoadMiddle');
    if (roadMiddleBtn) {
        roadMiddleBtn.onclick = () => this.toggleRoadMiddleBoundaryMode();
    }
};

/**
 * Finish drawing the boundary polygon (same as double-click).
 */
EnhancedCadastralMappingApp.prototype.finishBoundaryDraw = function () {
    if (this.roadMiddleBoundaryMode) {
        if (this.roadMiddleStep === 2 && this.roadMiddleFinalSegment) {
            // Finalize active street tracing first — this injects vertices AND appends to roadMiddleExistingDrawPoints
            this.generateRoadMiddleGeometry();
        }
        // Save points BEFORE clearRoadMiddleMode wipes them
        const savedPoints = [...(this.roadMiddleExistingDrawPoints || [])];
        this.clearRoadMiddleMode();

        // Re-enable the draw handler with ALL accumulated points, then complete the polygon
        if (this.boundaryDrawMode && this.adminBoundaryDrawHandler) {
            this.adminBoundaryDrawHandler.disable();
            this.adminBoundaryDrawHandler.enable();

            const origAllowIntersection = this.adminBoundaryDrawHandler.options.allowIntersection;
            const origDrawError = this.adminBoundaryDrawHandler.options.drawError;
            this.adminBoundaryDrawHandler.options.allowIntersection = true;
            this.adminBoundaryDrawHandler.options.drawError = false;

            if (savedPoints.length > 0) {
                const cleanSaved = [];
                savedPoints.forEach(pt => {
                    if (cleanSaved.length === 0) {
                        cleanSaved.push(pt);
                    } else {
                        const prev = cleanSaved[cleanSaved.length - 1];
                        if (prev.distanceTo(pt) > 0.35) {
                            cleanSaved.push(pt);
                        }
                    }
                });
                cleanSaved.forEach(pt => this.adminBoundaryDrawHandler.addVertex(pt));
            }

            // IMPORTANT: Keep allowIntersection=true through completeShape() call below.
            // Restoring it here would cause the closing segment to trigger
            // "shape edges cannot cross" validation in Leaflet.Draw.
            // It will be restored after completeShape fires the draw:created event.
        }
    } else if (this.parallelBoundaryMode) {
        if (this.parallelStep === 3 && this.finalParallelSegment) {
            this.generateParallelGeometry();
        } else {
            this.clearParallelMode();
            if (this.boundaryDrawMode && this.adminBoundaryDrawHandler) {
                this.adminBoundaryDrawHandler.enable();
                if (this.parallelExistingDrawPoints && this.parallelExistingDrawPoints.length > 0) {
                    this.parallelExistingDrawPoints.forEach(pt => this.adminBoundaryDrawHandler.addVertex(pt));
                }
            }
        }
    }

    if (this.adminBoundaryDrawHandler && this.boundaryDrawMode) {
        // Ensure intersection validation is OFF during programmatic polygon close
        const origAllow = this.adminBoundaryDrawHandler.options.allowIntersection;
        const origErr = this.adminBoundaryDrawHandler.options.drawError;
        this.adminBoundaryDrawHandler.options.allowIntersection = true;
        this.adminBoundaryDrawHandler.options.drawError = false;

        try {
            this.adminBoundaryDrawHandler.completeShape();
        } catch (e) {
            console.warn('[finishBoundaryDraw] completeShape error (suppressed):', e);
        }

        // Restore original validation settings
        this.adminBoundaryDrawHandler.options.allowIntersection = origAllow;
        this.adminBoundaryDrawHandler.options.drawError = origErr;
    }
};

/**
 * Delete the last point added to the boundary polygon.
 * If in Road Middle mode (Step 2), resets Point A selection.
 */
EnhancedCadastralMappingApp.prototype.deleteLastBoundaryPoint = function () {
    if (this.roadMiddleBoundaryMode) {
        if (this.roadMiddleStep === 2) {
            if (this.roadMiddleSegmentHistory && this.roadMiddleSegmentHistory.length > 0) {
                // Multi-street undo: Pop the last completed street segment from history
                const lastSegment = this.roadMiddleSegmentHistory.pop();
                this.roadMiddleChainedCount = Math.max(0, this.roadMiddleChainedCount - 1);

                const ptsCountToRemove = (lastSegment.pointsAddedCount !== undefined) ? lastSegment.pointsAddedCount : lastSegment.points.length;
                this.roadMiddleExistingDrawPoints.splice(Math.max(0, this.roadMiddleExistingDrawPoints.length - ptsCountToRemove), ptsCountToRemove);

                // Rebuild draw handler vertices
                if (this.adminBoundaryDrawHandler) {
                    this.adminBoundaryDrawHandler.disable();
                    this.adminBoundaryDrawHandler.enable();
                    this.roadMiddleExistingDrawPoints.forEach(pt => this.adminBoundaryDrawHandler.addVertex(pt));
                    this.adminBoundaryDrawHandler.disable();
                }

                // Restore previous anchor point
                this.roadMiddlePointA = lastSegment.previousAnchor;
                this.roadMiddleTargetRoad = lastSegment.road;
                this.roadMiddleRoadGeometry = lastSegment.roadGeometry;

                // Update anchor marker
                if (this.roadMiddlePointMarkers) {
                    this.roadMiddlePointMarkers.forEach(m => this.map.removeLayer(m));
                    this.roadMiddlePointMarkers = [];
                }
                if (this.roadMiddlePointA) {
                    const anchorMarker = L.circleMarker(this.roadMiddlePointA, {
                        radius: 7,
                        fillColor: '#00bc8c',
                        fillOpacity: 1,
                        color: '#ffffff',
                        weight: 2
                    }).addTo(this.map);
                    anchorMarker.bindTooltip(this.roadMiddleChainedCount > 0 ? `Anchor #${this.roadMiddleChainedCount}` : 'A', { permanent: true, direction: 'top', className: 'road-middle-tooltip' });
                    this.roadMiddlePointMarkers.push(anchorMarker);
                }

                // Update visual polyline
                if (this.roadMiddleTempDrawLayer) {
                    this.map.removeLayer(this.roadMiddleTempDrawLayer);
                    this.roadMiddleTempDrawLayer = null;
                }
                if (this.roadMiddleExistingDrawPoints.length > 0) {
                    this.roadMiddleTempDrawLayer = L.polyline(this.roadMiddleExistingDrawPoints, {
                        color: '#00bc8c',
                        weight: 3,
                        opacity: 0.75,
                        dashArray: '5, 8'
                    }).addTo(this.map);
                }

                // Remove preview polylines
                if (this.roadMiddlePreviewLayer) {
                    this.map.removeLayer(this.roadMiddlePreviewLayer);
                    this.roadMiddlePreviewLayer = null;
                }
                if (this.roadMiddleHaloLayer) {
                    this.map.removeLayer(this.roadMiddleHaloLayer);
                    this.roadMiddleHaloLayer = null;
                }

                // Re-split corridor at restored anchor
                if (this.roadMiddleRoadGeometry && this.roadMiddlePointA) {
                    const pt = turf.point([this.roadMiddlePointA.lng, this.roadMiddlePointA.lat]);
                    const snap = turf.nearestPointOnLine(this.roadMiddleRoadGeometry, pt);
                    const paths = this.splitOpenLineAtPoint(this.roadMiddleRoadGeometry, snap);
                    this.roadMiddleForwardPath = paths.forward;
                    this.roadMiddleBackwardPath = paths.backward;
                }

                this.updateStatus(`↩️ Undid last street segment (${this.roadMiddleChainedCount} chained remaining). Continue tracing or click Finish.`);
                return;
            } else {
                // No segments committed yet: cancel Point A selection and go back to step 1
                if (this.roadMiddlePointMarkers) {
                    this.roadMiddlePointMarkers.forEach(m => this.map.removeLayer(m));
                    this.roadMiddlePointMarkers = [];
                }
                if (this.roadMiddlePreviewLayer) {
                    this.map.removeLayer(this.roadMiddlePreviewLayer);
                    this.roadMiddlePreviewLayer = null;
                }
                if (this.roadMiddleHaloLayer) {
                    this.map.removeLayer(this.roadMiddleHaloLayer);
                    this.roadMiddleHaloLayer = null;
                }
                if (this.roadMiddleConnectionLine) {
                    this.map.removeLayer(this.roadMiddleConnectionLine);
                    this.roadMiddleConnectionLine = null;
                }
                this.roadMiddlePointA = null;
                this.roadMiddlePointB = null;
                this.roadMiddleForwardPath = null;
                this.roadMiddleBackwardPath = null;
                this.roadMiddleFinalSegment = null;
                // Remove stale mousemove handler so it doesn't interfere with new Point A selection
                if (this.roadMiddleMouseMoveHandler) {
                    this.map.off('mousemove', this.roadMiddleMouseMoveHandler);
                    this.roadMiddleMouseMoveHandler = null;
                }
                this.roadMiddleStep = 1;
                this.updateStatus('↩️ Point A reset. Click on any street to select Point A.');
                return;
            }
        } else {
            // Exit road middle mode and restore manual drawing
            this.restoreManualDrawingAfterRoadMiddle();
            this.updateStatus('↩️ Exited Middle Street mode. Continue drawing polygon.');
            return;
        }
    }

    if (this.parallelBoundaryMode) {
        if (this.parallelStep === 3) {
            if (this.parallelPointMarkers) {
                this.parallelPointMarkers.forEach(m => this.map.removeLayer(m));
                this.parallelPointMarkers = [];
            }
            if (this.parallelPreviewLayer) {
                this.map.removeLayer(this.parallelPreviewLayer);
                this.parallelPreviewLayer = null;
            }
            if (this.parallelMouseMoveHandler) {
                this.map.off('mousemove', this.parallelMouseMoveHandler);
                this.parallelMouseMoveHandler = null;
            }
            this.parallelPointA = null;
            this.parallelPointB = null;
            this.parallelStep = 2;
            this.updateStatus('↩️ Point A reset. Click to re-define offset.');
            return;
        } else {
            this.clearParallelMode();
            if (this.boundaryDrawMode && this.adminBoundaryDrawHandler) {
                this.adminBoundaryDrawHandler.enable();
                if (this.parallelExistingDrawPoints && this.parallelExistingDrawPoints.length > 0) {
                    this.parallelExistingDrawPoints.forEach(pt => this.adminBoundaryDrawHandler.addVertex(pt));
                }
            }
            return;
        }
    }

    if (this.adminBoundaryDrawHandler && this.boundaryDrawMode) {
        // Remove the last vertex
        this.adminBoundaryDrawHandler.deleteLastVertex();
        this.updateStatus('↩️ Last point deleted. Continue drawing or click Finish.');
    }
};

/**
 * Cancel the boundary drawing completely and discard any points.
 */
EnhancedCadastralMappingApp.prototype.cancelBoundaryDraw = function () {
    if (this.roadMiddleBoundaryMode) this.clearRoadMiddleMode();
    if (this.parallelBoundaryMode) this.clearParallelMode();

    if (this.adminBoundaryDrawHandler && this.boundaryDrawMode) {
        // Disable the handler (discards current drawing)
        this.adminBoundaryDrawHandler.disable();
        // Toggle off the draw mode which also hides toolbar
        this.toggleBoundaryDrawMode();
        this.updateStatus('❌ Boundary drawing cancelled.');
    }
};

EnhancedCadastralMappingApp.prototype.handleBoundaryCreated = function (e) {

    // Only process if in our specific mode (to avoid conflict with other draw tools)
    if (!this.boundaryDrawMode) return;

    const layer = e.layer;
    const type = e.layerType;

    if (type !== 'polygon') return;

    // Initialize empty tags so that only manually input tags are exported
    const tags = {};

    const boundaryData = {
        id: --this.nextBoundaryId, // Negative IDs for local
        type: 'way',
        name: '', // Empty by default
        level: '', // Empty by default
        tags: tags,
        coordinates: layer.getLatLngs(),
        center: layer.getBounds().getCenter(),
        layer: layer
    };

    // Add to map immediately (layer is already created but not added to our group)
    // The draw tool adds it to map, but we want it in our management system

    // Stop drawing mode
    this.toggleBoundaryDrawMode();

    // Add to our system
    this.addBoundary(boundaryData);

    // Select it automatically so user can edit in the sidebar
    this.selectBoundary(boundaryData.id);

    this.updateStatus('✅ New boundary created. Edit details in the sidebar.');
};

EnhancedCadastralMappingApp.prototype.editBoundaryDetails = function (id) {
    const boundary = this.adminBoundaryData.find(b => b.id === id);
    if (!boundary) return;

    const name = prompt('Enter Boundary Name:', boundary.name);
    if (name !== null) boundary.name = name;

    const level = prompt('Enter Admin Level (2-10):', boundary.level);
    if (level !== null && !isNaN(parseInt(level))) boundary.level = level;

    // Check/Edit Suburb Tag
    const isSuburb = confirm('Tag as "is_in:suburb"?');
    if (isSuburb) {
        boundary.tags['is_in:suburb'] = 'yes';
    } else {
        delete boundary.tags['is_in:suburb'];
    }

    // Refresh display
    if (boundary.layer) {
        boundary.layer.unbindTooltip();
        boundary.layer.bindTooltip(`${boundary.name} (L${boundary.level})`, {
            permanent: false,
            direction: 'center'
        });
        boundary.layer.setStyle({ color: this.getBoundaryColor(boundary), fillColor: this.getBoundaryColor(boundary) });
    }

    this.updateAdminBoundaryTable();
    this.selectBoundary(id); // Re-select to update info panel
};


// ==================== POSITIVE ID MODE UI UPDATE ====================

/**
 * Updates the Boundary Positive ID Mode button UI to reflect current state.
 * This syncs with the main positiveIdMode state (shared with pins/roads).
 */
EnhancedCadastralMappingApp.prototype.updateBoundaryPositiveIdModeUI = function () {
    const btn = document.getElementById('toggleBoundaryPositiveIdMode');
    if (!btn) return;

    if (this.positiveIdMode) {
        btn.textContent = '🆔 Positive ID Mode (Active)';
        btn.classList.remove('btn-secondary');
        btn.classList.add('btn-info');
        btn.style.background = 'linear-gradient(135deg, #2980b9 0%, #2c3e50 100%)';
        btn.style.color = 'white';
        btn.style.fontWeight = 'bold';
    } else {
        btn.textContent = '🆔 Positive ID Mode (Off)';
        btn.classList.remove('btn-info');
        btn.classList.add('btn-secondary');
        btn.style.background = '';
        btn.style.color = '';
        btn.style.fontWeight = '600';
    }
};

// ==================== VERTEX EDITING ====================

/**
 * Toggle vertex editing mode for a specific boundary polygon.
 * Enables drag handles on vertices using Leaflet.Draw's editing capabilities.
 */
EnhancedCadastralMappingApp.prototype.toggleBoundaryShapeEdit = function (id) {
    const boundary = this.adminBoundaryData.find(b => b.id === id);
    if (!boundary || !boundary.layer) {
        this.updateStatus('❌ Cannot edit: Boundary layer not found', true);
        return;
    }

    // If already editing another boundary, save/cancel that first
    if (this.editingBoundaryId && this.editingBoundaryId !== id) {
        this.cancelBoundaryShapeEdit(this.editingBoundaryId);
    }

    // Store original coordinates for cancel functionality
    this.originalBoundaryCoords = boundary.layer.getLatLngs();
    this.editingBoundaryId = id;

    // Enable editing on the polygon layer
    if (boundary.layer.editing) {
        boundary.layer.editing.enable();
    } else {
        // Fallback: Leaflet.Draw adds editing to layers, but if not available, warn
        this.updateStatus('⚠️ Editing not available. Ensure Leaflet.Draw is loaded.', true);
        this.editingBoundaryId = null;
        return;
    }

    // Visual feedback
    boundary.layer.setStyle({ color: '#e74c3c', weight: 4, dashArray: '5, 10' });

    this.updateAdminBoundaryTable(); // Refresh to show Save/Cancel buttons
    this.updateStatus('✏️ Editing boundary shape. Drag vertices to adjust. Click Save when done.');
};

/**
 * Save the edited boundary shape and update the data model.
 */
EnhancedCadastralMappingApp.prototype.saveBoundaryShapeEdit = function (id) {
    const boundary = this.adminBoundaryData.find(b => b.id === id);
    if (!boundary || !boundary.layer) return;

    // Disable editing
    if (boundary.layer.editing) {
        boundary.layer.editing.disable();
    }

    // Update coordinates in the data model
    boundary.coordinates = boundary.layer.getLatLngs();
    boundary.center = boundary.layer.getBounds().getCenter();

    // Remove the old hitArea
    if (boundary.hitAreaLayer) {
        this.adminBoundaryLayer.removeLayer(boundary.hitAreaLayer);
        boundary.hitAreaLayer = null;
    }

    // Recreate hitArea with new coordinates
    let hitArea = null;
    const lvl = parseInt(boundary.level);
    const isSmallBoundary = !isNaN(lvl) && lvl >= 9; // Level 9/10 are neighborhoods/suburbs, level 8 and below are cities/counties (large)
    try {
        const turfCoordRings = this.convertToTurfPolygonCoords(boundary.coordinates);
        if (turfCoordRings && turfCoordRings[0].length >= 4) {
            const outerPolygon = turf.polygon(turfCoordRings);

            // Create inward buffer (-4 meters = inside the polygon)
            const innerPolygon = turf.buffer(outerPolygon, -0.004, { units: 'kilometers' }); // -4m

            if (innerPolygon && innerPolygon.geometry && innerPolygon.geometry.coordinates.length > 0) {
                // Create the RING by subtracting inner from outer
                const ringPolygon = turf.difference(outerPolygon, innerPolygon);

                if (ringPolygon && ringPolygon.geometry) {
                    // Handle MultiPolygon vs Polygon
                    let polys = [];
                    if (ringPolygon.geometry.type === 'MultiPolygon') {
                        polys = ringPolygon.geometry.coordinates;
                    } else {
                        polys = [ringPolygon.geometry.coordinates];
                    }

                    // Convert all rings to Leaflet [lat, lng]
                    const leafletRings = [];
                    polys.forEach(poly => {
                        poly.forEach(ring => {
                            leafletRings.push(ring.map(c => [c[1], c[0]]));
                        });
                    });

                    hitArea = L.polygon(leafletRings, {
                        color: 'transparent',
                        weight: 0,
                        opacity: 0,
                        fill: true,
                        fillColor: 'transparent',
                        fillOpacity: 0,
                        interactive: !!this.adminBoundaryMode,
                        bubblingMouseEvents: false,
                        className: 'admin-boundary-hit-area'
                    });
                }
            } else if (isSmallBoundary) {
                // Fallback for small boundaries: use the full polygon as hitArea
                hitArea = L.polygon(boundary.coordinates, {
                    color: 'transparent',
                    weight: 0,
                    opacity: 0,
                    fill: true,
                    fillColor: 'transparent',
                    fillOpacity: 0,
                    interactive: !!this.adminBoundaryMode,
                    bubblingMouseEvents: false,
                    className: 'admin-boundary-hit-area'
                });
            } else {
                // Fallback for large boundaries: use a thick outline (stroke only, fill: false)
                // so that the interior is not interactive and doesn't block nested boundaries.
                hitArea = L.polygon(boundary.coordinates, {
                    color: 'transparent',
                    weight: 24, // Thick outline for easy clicking
                    opacity: 0,
                    fill: false, // CRITICAL: No fill to keep the interior free
                    interactive: !!this.adminBoundaryMode,
                    bubblingMouseEvents: false,
                    className: 'admin-boundary-hit-area'
                });
            }
        }
    } catch (e) {
        console.warn('[HitArea] Error recreating hit area on save:', e);
        if (isSmallBoundary) {
            try {
                hitArea = L.polygon(boundary.coordinates, {
                    color: 'transparent',
                    weight: 0,
                    opacity: 0,
                    fill: true,
                    fillColor: 'transparent',
                    fillOpacity: 0,
                    interactive: !!this.adminBoundaryMode,
                    bubblingMouseEvents: false,
                    className: 'admin-boundary-hit-area'
                });
            } catch (_) { }
        } else {
            try {
                hitArea = L.polygon(boundary.coordinates, {
                    color: 'transparent',
                    weight: 24,
                    opacity: 0,
                    fill: false,
                    interactive: !!this.adminBoundaryMode,
                    bubblingMouseEvents: false,
                    className: 'admin-boundary-hit-area'
                });
            } catch (_) { }
        }
    }

    if (hitArea) {
        const clickHandler = (e) => {
            if (!this.adminBoundaryMode) return; // Ignore clicks when not in boundary mode

            // Never intercept clicks or select boundaries when in Draw, Middle Street, Parallel, or Contiguous mode!
            if (this.boundaryDrawMode || this.roadMiddleBoundaryMode || this.parallelBoundaryMode || this.contiguousBoundaryMode) {
                if (this.roadMiddleBoundaryMode && this.roadMiddleMapClickHandler) {
                    this.roadMiddleMapClickHandler(e);
                }
                return;
            }

            L.DomEvent.stopPropagation(e);
            this.selectBoundary(boundary.id);
        };
        hitArea.on('click', clickHandler);
        this.adminBoundaryLayer.addLayer(hitArea);
        boundary.hitAreaLayer = hitArea;
    }

    // Reset style
    const color = this.getBoundaryColor(boundary);
    const weight = this.getBoundaryWeight(boundary.level);
    boundary.layer.setStyle({ color: color, weight: weight, dashArray: null });

    // Clear editing state
    this.editingBoundaryId = null;
    this.originalBoundaryCoords = null;

    // Reorder layers to maintain proper z-indexing with the new hitArea
    this.reorderBoundaryLayers();

    this.updateAdminBoundaryTable();
    this.updateStatus('✅ Boundary shape saved successfully.');
};

/**
 * Cancel the shape edit and restore original coordinates.
 */
EnhancedCadastralMappingApp.prototype.cancelBoundaryShapeEdit = function (id) {
    const boundary = this.adminBoundaryData.find(b => b.id === id);
    if (!boundary || !boundary.layer) return;

    // Disable editing
    if (boundary.layer.editing) {
        boundary.layer.editing.disable();
    }

    // Restore original coordinates if we have them
    if (this.originalBoundaryCoords) {
        boundary.layer.setLatLngs(this.originalBoundaryCoords);
        boundary.coordinates = this.originalBoundaryCoords;
    }

    // Reset style
    const color = this.getBoundaryColor(boundary);
    const weight = this.getBoundaryWeight(boundary.level);
    boundary.layer.setStyle({ color: color, weight: weight, dashArray: null });

    // Clear editing state
    this.editingBoundaryId = null;
    this.originalBoundaryCoords = null;

    this.updateAdminBoundaryTable();
    this.updateStatus('↩️ Shape edit cancelled. Original shape restored.');
};

// ==================== PARALLEL / OFFSET BOUNDARY MODE ====================

/**
 * Initialize parallel boundary mode state
 */
EnhancedCadastralMappingApp.prototype.initParallelBoundaryState = function () {
    if (this.parallelBoundaryMode === undefined) this.parallelBoundaryMode = false;
    if (this.contiguousBoundaryMode === undefined) this.contiguousBoundaryMode = false;
    if (this.parallelStep === undefined) this.parallelStep = 0; // 0=inactive, 1=select ref, 2=set A, 3=set B
    this.parallelReferenceBoundary = null;
    this.parallelReferenceGeometry = null; // Turf LineString
    this.parallelOffsetDistance = 0;
    this.parallelOffsetSide = 1; // 1 or -1
    this.parallelPointA = null;
    this.parallelPointB = null;
    this.parallelPreviewLayer = null;
    this.parallelPointMarkers = [];
    this.parallelMapClickHandler = null;

    // For continuous drawing workflow
    this.parallelExistingDrawPoints = [];
    this.parallelAutoPointA = null;
};

/**
 * Toggle parallel boundary drawing mode
 */
EnhancedCadastralMappingApp.prototype.toggleParallelBoundaryMode = function () {
    const btn = document.getElementById('boundaryDrawParallel');

    if (!this.parallelBoundaryMode || this.contiguousBoundaryMode) {
        if (this.roadMiddleBoundaryMode) this.clearRoadMiddleMode();
        if (this.parallelBoundaryMode) this.clearParallelMode();

        this.initParallelBoundaryState();

        this.parallelBoundaryMode = true;
        this.contiguousBoundaryMode = false;
        this.parallelStep = 1;

        if (btn) btn.classList.add('active');

        this.parallelMapClickHandler = (e) => this.handleParallelMapClick(e.latlng);
        this.map.on('click', this.parallelMapClickHandler);

        if (this.boundaryDrawMode && this.adminBoundaryDrawHandler) {
            if (this.adminBoundaryDrawHandler._markers && this.adminBoundaryDrawHandler._markers.length > 0) {
                const markers = this.adminBoundaryDrawHandler._markers;
                this.parallelExistingDrawPoints = markers.map(m => m.getLatLng());
                this.parallelAutoPointA = this.parallelExistingDrawPoints[this.parallelExistingDrawPoints.length - 1];
                this.updateStatus('∥ Continuing from last point. Select a reference boundary.');

                this.parallelTempDrawLayer = L.polyline(this.parallelExistingDrawPoints, {
                    color: '#3388ff',
                    weight: 4,
                    opacity: 0.5,
                    dashArray: '5, 10'
                }).addTo(this.map);

                this.parallelTempMarkers = this.parallelExistingDrawPoints.map(p =>
                    L.circleMarker(p, {
                        color: '#3388ff',
                        radius: 5,
                        fillOpacity: 0.8
                    }).addTo(this.map)
                );
            }
            this.adminBoundaryDrawHandler.disable();
        } else {
            this.updateStatus('∥ PARALLEL MODE: Click on an existing boundary to use as reference.');
        }

        this.enableParallelReferenceSelection();

    } else {
        this.clearParallelMode();
        if (this.boundaryDrawMode && this.adminBoundaryDrawHandler) {
            this.adminBoundaryDrawHandler.enable();
            if (this.parallelExistingDrawPoints && this.parallelExistingDrawPoints.length > 0) {
                this.parallelExistingDrawPoints.forEach(pt => this.adminBoundaryDrawHandler.addVertex(pt));
            }
        }
    }
};

/**
 * Toggle contiguous (shared) boundary drawing mode
 */
EnhancedCadastralMappingApp.prototype.toggleContiguousBoundaryMode = function () {
    const btn = document.getElementById('boundaryDrawContiguous');

    if (!this.parallelBoundaryMode || !this.contiguousBoundaryMode) {
        if (this.roadMiddleBoundaryMode) this.clearRoadMiddleMode();
        if (this.parallelBoundaryMode) this.clearParallelMode();

        this.initParallelBoundaryState();

        this.parallelBoundaryMode = true;
        this.contiguousBoundaryMode = true;
        this.parallelStep = 1;

        if (btn) btn.classList.add('active');

        this.parallelMapClickHandler = (e) => this.handleParallelMapClick(e.latlng);
        this.map.on('click', this.parallelMapClickHandler);

        if (this.boundaryDrawMode && this.adminBoundaryDrawHandler) {
            if (this.adminBoundaryDrawHandler._markers && this.adminBoundaryDrawHandler._markers.length > 0) {
                const markers = this.adminBoundaryDrawHandler._markers;
                this.parallelExistingDrawPoints = markers.map(m => m.getLatLng());
                this.parallelAutoPointA = this.parallelExistingDrawPoints[this.parallelExistingDrawPoints.length - 1];
                this.updateStatus('🔗 Continuing from last point. Select a reference boundary to share edge.');

                this.parallelTempDrawLayer = L.polyline(this.parallelExistingDrawPoints, {
                    color: '#3388ff',
                    weight: 4,
                    opacity: 0.5,
                    dashArray: '5, 10'
                }).addTo(this.map);

                this.parallelTempMarkers = this.parallelExistingDrawPoints.map(p =>
                    L.circleMarker(p, {
                        color: '#3388ff',
                        radius: 5,
                        fillOpacity: 0.8
                    }).addTo(this.map)
                );
            }
            this.adminBoundaryDrawHandler.disable();
        } else {
            this.updateStatus('🔗 CONTIGUOUS MODE: Click on an existing boundary to share an edge.');
        }

        this.enableParallelReferenceSelection();

    } else {
        this.clearParallelMode();
        if (this.boundaryDrawMode && this.adminBoundaryDrawHandler) {
            this.adminBoundaryDrawHandler.enable();
            if (this.parallelExistingDrawPoints && this.parallelExistingDrawPoints.length > 0) {
                this.parallelExistingDrawPoints.forEach(pt => this.adminBoundaryDrawHandler.addVertex(pt));
            }
        }
    }
};

/**
 * Unified click handler for map and boundary clicks during parallel drawing mode
 */
EnhancedCadastralMappingApp.prototype.handleParallelMapClick = function (latlng) {
    if (!this.parallelBoundaryMode) return;

    if (this.parallelStep === 2) {
        this.onParallelPointAClick(latlng);
    } else if (this.parallelStep === 3) {
        this.onParallelPointBClick(latlng);
    }
};

/**
 * Enable click handlers on existing boundaries for reference selection
 */
EnhancedCadastralMappingApp.prototype.enableParallelReferenceSelection = function () {
    this.adminBoundaryData.forEach(boundary => {
        if (boundary.layer) {
            boundary.layer.off('click'); // Remove existing handlers
            boundary.layer.on('click', (e) => {
                L.DomEvent.stopPropagation(e);
                if (this.parallelStep === 1) {
                    this.onParallelReferenceClick(boundary, e.latlng); // Pass click location
                } else {
                    this.handleParallelMapClick(e.latlng); // Forward to active step (Point A or Point B selection)
                }
            });
            // Add hover effect
            boundary.layer.on('mouseover', () => {
                if (this.parallelStep === 1) {
                    boundary.layer.setStyle({ weight: 5, dashArray: '10, 5' });
                }
            });
            boundary.layer.on('mouseout', () => {
                if (this.parallelStep === 1 && boundary !== this.parallelReferenceBoundary) {
                    const color = this.getBoundaryColor(boundary);
                    const weight = this.getBoundaryWeight(boundary.level);
                    boundary.layer.setStyle({ color, weight, dashArray: null });
                }
            });
        }
    });
};

/**
 * Handle reference boundary selection
 * @param {Object} boundary - The boundary object
 * @param {L.LatLng} clickLatLng - Optional click location (used for contiguous mode)
 */
EnhancedCadastralMappingApp.prototype.onParallelReferenceClick = function (boundary, clickLatLng) {
    if (this.parallelStep !== 1) return;

    this.parallelReferenceBoundary = boundary;

    // Highlight the reference boundary
    boundary.layer.setStyle({
        color: '#e74c3c',
        weight: 5,
        dashArray: '10, 5'
    });

    // Convert boundary to Turf LineString for offset calculations
    const rawCoords = boundary.layer.getLatLngs();

    // Helper to find the first flat array of LatLngs (outer ring)
    // Leaflet can return [LatLng], [[LatLng]], or [[[LatLng]]] depending on shape type
    const findOuterRing = (coords) => {
        if (!Array.isArray(coords)) return [coords]; // Single LatLng? catch-all
        if (coords.length === 0) return [];
        if (coords[0].lat !== undefined && coords[0].lng !== undefined) return coords; // Found the ring
        return findOuterRing(coords[0]); // Dig deeper
    };

    const flatCoords = findOuterRing(rawCoords);

    // Defensive check
    if (!flatCoords || flatCoords.length < 2) {
        console.error('Invalid reference geometry coords:', rawCoords);
        this.updateStatus('❌ Error: Reference boundary has invalid geometry.');
        return;
    }

    const turfCoords = flatCoords.map(ll => [ll.lng, ll.lat]);

    // Close the ring if not closed
    if (turfCoords.length > 0 &&
        (turfCoords[0][0] !== turfCoords[turfCoords.length - 1][0] ||
            turfCoords[0][1] !== turfCoords[turfCoords.length - 1][1])) {
        turfCoords.push(turfCoords[0]);
    }
    this.parallelReferenceGeometry = turf.lineString(turfCoords);
    console.log(`[Parallel Debug] Reference geometry created. Points: ${turfCoords.length}`);

    this.parallelStep = 2; // Move to Point A selection

    // --- CONTIGUOUS MODE: Click location = Point A ---
    if (this.contiguousBoundaryMode && clickLatLng) {
        // Snap click to the reference line
        const clickPoint = turf.point([clickLatLng.lng, clickLatLng.lat]);
        const snappedPoint = turf.nearestPointOnLine(this.parallelReferenceGeometry, clickPoint);
        const snappedLatLng = L.latLng(snappedPoint.geometry.coordinates[1], snappedPoint.geometry.coordinates[0]);

        console.log('[Contiguous Debug] Click snapped to reference line:', snappedLatLng);
        this.updateStatus('🔗 Point A set. Move cursor along edge, click Point B to finish.');

        // VISUAL FX: Draw connection line from last manual point to Point A
        if (this.parallelExistingDrawPoints && this.parallelExistingDrawPoints.length > 0) {
            const lastPoint = this.parallelExistingDrawPoints[this.parallelExistingDrawPoints.length - 1];
            this.contiguousConnectionLine = L.polyline([lastPoint, snappedLatLng], {
                color: '#3388ff',
                weight: 2,
                dashArray: '5, 5',
                opacity: 0.7
            }).addTo(this.map);
        }

        this.onParallelPointAClick(snappedLatLng);
        return;
    }

    // --- PARALLEL MODE: Standard flow ---
    if (this.parallelAutoPointA) {
        // Automatically use the last point from the previous draw session
        this.updateStatus('∥ Using last point as anchor. Defining offset...');
        this.onParallelPointAClick(this.parallelAutoPointA);
    } else {
        // Manual Point A selection (handled by unified map/boundary click handler)
        this.updateStatus('∥ Reference selected: "' + boundary.name + '". Click Point A to define offset distance and side.');
    }
};

/**
 * Handle Point A click - defines offset distance and side
 */
EnhancedCadastralMappingApp.prototype.onParallelPointAClick = function (latlng) {
    if (this.parallelStep !== 2) return;

    this.parallelPointA = latlng;

    // Validate Point A
    if (!latlng || typeof latlng.lat !== 'number' || typeof latlng.lng !== 'number') {
        console.error('Invalid Point A coordinates:', latlng);
        this.updateStatus('❌ Error: Start point coordinates are invalid.');
        return;
    }

    // Calculate perpendicular distance to reference
    const point = turf.point([latlng.lng, latlng.lat]);
    const nearestPoint = turf.nearestPointOnLine(this.parallelReferenceGeometry, point);

    // Store projected point for slicing
    this.parallelPointA_Projected = nearestPoint;

    // Distance in meters
    this.parallelOffsetDistance = turf.distance(point, nearestPoint, { units: 'meters' });
    console.log('[Parallel Debug] Point A selected. Offset distance:', this.parallelOffsetDistance);

    let fullParallelLine;

    // --- CONTIGUOUS MODE (ZERO OFFSET) ---
    if (this.contiguousBoundaryMode) {
        console.log('[Parallel Debug] Contiguous Mode Active - Forcing Zero Offset');
        this.parallelOffsetDistance = 0;
        this.parallelOffsetSide = 1; // Default

        // Use reference geometry directly - NO OFFSET
        fullParallelLine = this.parallelReferenceGeometry;
        console.log('[Parallel Debug] Using original reference geometry for contiguous path');

    } else {
        // --- PARALLEL MODE (CALCULATE OFFSET) ---

        // Determine side using cross product
        const refCoords = this.parallelReferenceGeometry.geometry.coordinates;
        const nearestIdx = Math.floor(nearestPoint.properties.index);
        const p1 = refCoords[nearestIdx];
        const p2 = refCoords[Math.min(nearestIdx + 1, refCoords.length - 1)];

        // Vector from p1 to p2
        const vx = p2[0] - p1[0];
        const vy = p2[1] - p1[1];
        // Vector from p1 to clicked point
        const px = latlng.lng - p1[0];
        const py = latlng.lat - p1[1];
        // Cross product z-component determines side
        const cross = vx * py - vy * px;
        // Invert sign: turf.lineOffset uses positive for left, but we need to match Point A position
        this.parallelOffsetSide = cross >= 0 ? -1 : 1;

        // --- BI-DIRECTIONAL DRAWING: Create Forward and Backward Paths ---
        // 1. Calculate the full parallel offset of the reference geometry
        const totalOffsetMeters = this.parallelOffsetDistance * this.parallelOffsetSide;
        console.log(`[Parallel Debug] Calculated Offset: ${totalOffsetMeters}m (Side factor: ${this.parallelOffsetSide})`);

        // Potentially dangerous step: Inspect the result of turf.lineOffset
        fullParallelLine = turf.lineOffset(this.parallelReferenceGeometry, totalOffsetMeters / 1000, { units: 'kilometers' });
        console.log(`[Parallel Debug] Full Parallel Geometry points: ${fullParallelLine.geometry.coordinates.length}`);
        console.log('[Parallel Debug] Full Parallel Coords:', JSON.stringify(fullParallelLine.geometry.coordinates));
        if (fullParallelLine.geometry.coordinates.length === 0) console.error('❌ Error: turf.lineOffset returned empty coordinates!');
    }

    // 2. Project Point A onto this full parallel line to find the start index
    const startOnParallel = turf.nearestPointOnLine(fullParallelLine, point);

    // 3. Generate the FORWARD path (maintains original vertex order from Point A)
    const unrolledForwardLine = this.unrollClosedLine(fullParallelLine, startOnParallel);
    console.log('[Parallel Debug] Unrolled Forward Path:', unrolledForwardLine);
    this.unrolledForwardLine = unrolledForwardLine;

    // 4. Generate the BACKWARD path by reversing the forward path's coordinates
    // Deep copy the coordinates to prevent modifying the original
    const backwardCoords = JSON.parse(JSON.stringify(unrolledForwardLine.geometry.coordinates)).reverse();
    const unrolledBackwardLine = turf.lineString(backwardCoords);
    this.unrolledBackwardLine = unrolledBackwardLine;

    // Add marker for Point A
    const markerA = L.circleMarker(latlng, {
        radius: 8,
        fillColor: '#8e44ad',
        fillOpacity: 1,
        color: 'white',
        weight: 2
    }).addTo(this.map);
    markerA.bindTooltip('A', { permanent: true, direction: 'right' });
    this.parallelPointMarkers.push(markerA);

    this.parallelStep = 3; // Move to live preview and Point B

    // Set up mousemove for live preview
    this.parallelMouseMoveHandler = (e) => this.onParallelMouseMove(e.latlng);
    this.map.on('mousemove', this.parallelMouseMoveHandler);

    // Set up click for Point B (handled by unified map/boundary click handler)

    const sideText = this.parallelOffsetSide > 0 ? 'left' : 'right';
    this.updateStatus(`∥ Offset: ${this.parallelOffsetDistance.toFixed(1)}m to the ${sideText}. Move cursor to preview. Click Point B to finish.`);
};

/**
 * Helper to unroll a closed LineString starting from a specific point.
 * Returns a new LineString that starts at splitPoint, goes to end, wraps to start, and ends at splitPoint.
 */
EnhancedCadastralMappingApp.prototype.unrollClosedLine = function (lineString, splitPoint) {
    const coords = lineString.geometry.coordinates;
    const splitIdx = splitPoint.properties.index; // Segment index where point lies

    console.log(`[Parallel Debug] Unrolling line. Total coords: ${coords.length}, Split index: ${splitIdx}`);

    // Since nearestPointOnLine returns an index of the segment start (e.g. 5 if on segment 5-6),
    // and the point itself is ON that segment.
    // If coords are [0, 1, 2, 3, 0] (closed), and split is on 1-2 (idx=1).
    // The sequence should be: splitPoint -> 2 -> 3 -> 0 -> 1 -> splitPoint.

    // 1. Start with the split point itself
    const newCoords = [splitPoint.geometry.coordinates];

    // 2. Add points from splitIdx + 1 to end
    for (let i = splitIdx + 1; i < coords.length; i++) {
        // Skip the very last point if it's identical to the first (closure), 
        // effectively 0 and N-1 are same. 
        // But for unroll, we want to go 2->3->0(end). 
        // 0(end) is same as 0(start).
        newCoords.push(coords[i]);
    }

    // 3. Add points from start (0) up to splitIdx
    // Note: If original was closed, coords[0] == coords[last]. 
    // We already added coords[last] in step 2 (as the closure point).
    // So we skip 0?
    // Let's trace: [0, 1, 2, 3, 0]. split on 1-2.
    // Step 1: [P]
    // Step 2: Push 2, 3, 0. Coords now: [P, 2, 3, 0].
    // Step 3: Loop 0 to 1. Push 0? No, 0 is already at end of Step 2.
    // Actually, "0" at end of Step 2 IS "0" at start of Step 3.
    // We want the path to be continuous.
    // If we push 0 again, we get duplicate vertex.
    // So start loop from 1.
    for (let i = 1; i <= splitIdx; i++) {
        newCoords.push(coords[i]);
    }

    // 4. Add split point again to close the loop (or just end the line)
    newCoords.push(splitPoint.geometry.coordinates);

    return turf.lineString(newCoords);
};

/**
 * Live preview on mouse move using Turf.js lineOffset
 */
/**
 * Live preview on mouse move using unrolled pre-calculated line
 */
/**
 * Live preview on mouse move - BI-DIRECTIONAL PATH SELECTION
 * User's cursor determines direction by proximity to forward or backward path
 */
/**
 * Live preview on mouse move - DIRECTION LOCK ALGORITHM
 * Direction is determined by INITIAL movement and then LOCKED
 * No more flipping - cursor direction is decided once and stays fixed
 */
EnhancedCadastralMappingApp.prototype.onParallelMouseMove = function (latlng) {
    if (this.parallelStep !== 3) return;

    // Ensure both forward and backward paths have been created
    if (!this.unrolledForwardLine || !this.unrolledBackwardLine) return;

    try {
        const cursorPoint = turf.point([latlng.lng, latlng.lat]);

        // === DIRECTION LOCK ALGORITHM ===

        // If direction is not yet locked, determine it based on which path the cursor is closer to
        // BUT only lock after moving a minimum distance from Point A to avoid accidental lock
        if (!this.parallelDirectionLocked) {
            const nearestFwd = turf.nearestPointOnLine(this.unrolledForwardLine, cursorPoint);
            const nearestBwd = turf.nearestPointOnLine(this.unrolledBackwardLine, cursorPoint);

            // USE TURF.LENGTH FOR ROBUST DISTANCE ALONG PATH
            const startFwd = turf.point(this.unrolledForwardLine.geometry.coordinates[0]);
            const startBwd = turf.point(this.unrolledBackwardLine.geometry.coordinates[0]);

            const distAlongFwd = turf.length(turf.lineSlice(startFwd, nearestFwd, this.unrolledForwardLine), { units: 'meters' });
            const distAlongBwd = turf.length(turf.lineSlice(startBwd, nearestBwd, this.unrolledBackwardLine), { units: 'meters' });

            const lockThresholdMeters = 5; // Lock after 5 meters of dragging

            if (distAlongFwd <= distAlongBwd) {
                // Closer to Forward path start (Forward intent)
                // Lock if significantly moved
                if (distAlongFwd > lockThresholdMeters) {
                    this.parallelDirectionLocked = true;
                    this.parallelLockedPath = this.unrolledForwardLine;
                    console.log('[Parallel Debug] DIRECTION LOCKED: FORWARD');
                }
            } else {
                // Closer to Backward path start (Backward intent)
                // Lock if significantly moved
                if (distAlongBwd > lockThresholdMeters) {
                    this.parallelDirectionLocked = true;
                    this.parallelLockedPath = this.unrolledBackwardLine;
                    console.log('[Parallel Debug] DIRECTION LOCKED: BACKWARD');
                }
            }
        }

        let activePath;
        let nearestPoint;

        // Use the locked path, or default to forward if not locked yet
        if (this.parallelDirectionLocked && this.parallelLockedPath) {
            // 1. ALREADY LOCKED? Just use the locked path.
            // This prevents flipping when user crosses the "halfway" point of the perimeter.
            // console.log('[Parallel Debug] Direction Locked. Following active path.');
            activePath = this.parallelLockedPath;
            nearestPoint = turf.nearestPointOnLine(activePath, cursorPoint);
        } else {
            // If not locked yet, default to forward path for initial preview
            activePath = this.unrolledForwardLine;
            nearestPoint = turf.nearestPointOnLine(activePath, cursorPoint);
        }

        // Generate the preview segment from start to cursor position
        const startOfPath = turf.point(activePath.geometry.coordinates[0]);
        const previewSegment = turf.lineSlice(startOfPath, nearestPoint, activePath);

        // Store for finalization
        this.finalParallelSegment = previewSegment;

        // Update the preview layer on the map
        const previewCoords = previewSegment.geometry.coordinates.map(c => [c[1], c[0]]);

        if (this.parallelPreviewLayer) {
            this.parallelPreviewLayer.setLatLngs(previewCoords);
        } else {
            // Use BLACK for contiguous mode, RED for parallel mode
            const previewColor = this.contiguousBoundaryMode ? '#000000' : '#ff0000';
            this.parallelPreviewLayer = L.polyline(previewCoords, {
                color: previewColor,
                weight: 4,
                dashArray: '10, 10',
                opacity: 0.9
            }).addTo(this.map);
        }

    } catch (err) {
        // Suppress errors during move
    }
};

/**
 * Handle Point B click - finalize the parallel boundary
 */
EnhancedCadastralMappingApp.prototype.onParallelPointBClick = function (latlng) {
    if (this.parallelStep !== 3) return;

    this.parallelPointB = latlng;

    // Remove mousemove handler
    if (this.parallelMouseMoveHandler) {
        this.map.off('mousemove', this.parallelMouseMoveHandler);
    }

    // Add marker for Point B
    const markerB = L.circleMarker(latlng, {
        radius: 8,
        fillColor: '#27ae60',
        fillOpacity: 1,
        color: 'white',
        weight: 2
    }).addTo(this.map);
    markerB.bindTooltip('B', { permanent: true, direction: 'right' });
    this.parallelPointMarkers.push(markerB);

    // Generate final geometry with JSTS
    this.generateParallelGeometry();
};

/**
 * Generate the final parallel boundary using JSTS for topology-safe offset
 */
/**
 * Generate the final parallel boundary using JSTS for topology-safe offset
 */
/**
 * Generate the final parallel boundary
 * Note: Switched to Turf.js exclusively implementation to ensure WYSIWYG
 * (User requested final draw matches the dotted preview exactly).
 */
/**
 * Generate the final parallel boundary
 * Note: Switched to Turf.js exclusively implementation to ensure WYSIWYG
 * (User requested final draw matches the dotted preview exactly).
 */
/**
 * Generate the final parallel boundary
 * Uses pre-calculated finalParallelSegment from mouse move - NO recalculation
 */
EnhancedCadastralMappingApp.prototype.generateParallelGeometry = function () {
    try {
        // Use the pre-calculated segment from onParallelMouseMove
        // This is the exact segment the user saw in the preview
        if (!this.finalParallelSegment) {
            console.error('No parallel segment calculated - move cursor first');
            this.updateStatus('⚠️ Move cursor to define the parallel line first.');
            return;
        }

        // Get coordinates from the final segment
        console.log('[Parallel Debug] Generating final geometry from segment:', this.finalParallelSegment);
        const resultCoords = this.finalParallelSegment.geometry.coordinates.map(c => [c[1], c[0]]);

        // Remove preview
        if (this.parallelPreviewLayer) {
            this.map.removeLayer(this.parallelPreviewLayer);
        }

        // START CONTINUOUS MANUAL DRAWING WITH PARALLEL SEGMENT
        this.updateStatus('✅ Parallel segment generated. Continue drawing or click Finish.');

        if (!this.boundaryDrawMode) {
            this.toggleBoundaryDrawMode();
        }

        if (this.adminBoundaryDrawHandler) {
            this.adminBoundaryDrawHandler.disable();
            this.adminBoundaryDrawHandler.enable();

            // CRITICAL FIX: GLOBALLY Disable validation for the entire programmatic drawing phase
            // Capture original settings
            const originalAllowIntersection = this.adminBoundaryDrawHandler.options.allowIntersection;
            const originalDrawError = this.adminBoundaryDrawHandler.options.drawError;

            // Force allow intersection and hide errors
            this.adminBoundaryDrawHandler.options.allowIntersection = true;
            this.adminBoundaryDrawHandler.options.drawError = false;

            // 1. Restore previous manual points (if any)
            if (this.parallelExistingDrawPoints && this.parallelExistingDrawPoints.length > 0) {
                this.parallelExistingDrawPoints.forEach(pt => {
                    this.adminBoundaryDrawHandler.addVertex(pt);
                });
            }

            // 2. Add new parallel segment points
            // LOGIC FIX: Filter ALL consecutive duplicates (both from existing points and within the generated segment itself)
            // This prevents "ghost node" marker stacking and JOSM zero-length segment errors.
            let pointsToAdd = [];
            let lastAdded = null;

            if (this.parallelExistingDrawPoints && this.parallelExistingDrawPoints.length > 0) {
                lastAdded = this.parallelExistingDrawPoints[this.parallelExistingDrawPoints.length - 1]; // L.LatLng
            }

            resultCoords.forEach(coord => {
                if (!lastAdded) {
                    pointsToAdd.push(coord);
                    lastAdded = L.latLng(coord[0], coord[1]);
                } else {
                    // Check for duplicate (tolerance ~5cm) against the last added point
                    if (Math.abs(lastAdded.lat - coord[0]) > 0.0000005 ||
                        Math.abs(lastAdded.lng - coord[1]) > 0.0000005) {
                        pointsToAdd.push(coord);
                        lastAdded = L.latLng(coord[0], coord[1]);
                    }
                }
            });

            pointsToAdd.forEach(coord => {
                this.adminBoundaryDrawHandler.addVertex(L.latLng(coord[0], coord[1]));
            });

            // Restore original settings for manual drawing continuation
            this.adminBoundaryDrawHandler.options.allowIntersection = originalAllowIntersection;
            this.adminBoundaryDrawHandler.options.drawError = originalDrawError;
        }

        this.clearParallelMode();

    } catch (err) {
        console.error('Parallel generation error:', err);
        this.updateStatus('❌ Error generating parallel boundary: ' + err.message);
        this.clearParallelMode();
    }
};


/**
 * Fallback using Turf.js only if JSTS fails
 */
/**
 * Fallback using Turf.js only if JSTS fails
 */
EnhancedCadastralMappingApp.prototype.generateParallelGeometryFallback = function () {
    try {
        // Determine direction: are we moving forward or backward along reference?
        const pointA = turf.point([this.parallelPointA.lng, this.parallelPointA.lat]);
        const pointB = turf.point([this.parallelPointB.lng, this.parallelPointB.lat]);
        const nearestA = turf.nearestPointOnLine(this.parallelReferenceGeometry, pointA);
        const nearestB = turf.nearestPointOnLine(this.parallelReferenceGeometry, pointB);

        const idxA = nearestA.properties.index;
        const idxB = nearestB.properties.index;
        const shouldReverse = idxB < idxA;

        // Extract segment
        let segmentLine;
        try {
            segmentLine = turf.lineSlice(nearestA, nearestB, this.parallelReferenceGeometry);
        } catch (e) {
            console.log('Slice error', e);
            return;
        }

        const offsetMeters = this.parallelOffsetDistance * this.parallelOffsetSide;
        const offsetLine = turf.lineOffset(segmentLine, offsetMeters / 1000, { units: 'kilometers' });

        const resultCoords = offsetLine.geometry.coordinates.map(c => [c[1], c[0]]);

        // CRITICAL FIX: Reverse if moving backwards
        if (shouldReverse) {
            resultCoords.reverse();
        }

        // Remove preview
        if (this.parallelPreviewLayer) {
            this.map.removeLayer(this.parallelPreviewLayer);
        }

        // START CONTINUOUS MANUAL DRAWING WITH PARALLEL SEGMENT
        this.updateStatus('✅ Parallel segment generated (Turf fallback). Continue drawing or click Finish.');

        // 1. Ensure Draw Mode is Active
        if (!this.boundaryDrawMode) {
            this.toggleBoundaryDrawMode();
        }

        // 2. Add points to the draw handler's polygon
        if (this.adminBoundaryDrawHandler) {
            // Disable/Enable to reset any partial drawing if any
            this.adminBoundaryDrawHandler.disable();
            this.adminBoundaryDrawHandler.enable();

            // 1. Restore previous manual points (if any)
            if (this.parallelExistingDrawPoints && this.parallelExistingDrawPoints.length > 0) {
                this.parallelExistingDrawPoints.forEach(pt => {
                    this.adminBoundaryDrawHandler.addVertex(pt);
                });
            }

            // 2. Add new parallel segment points
            // LOGIC FIX: Filter ALL consecutive duplicates (both from existing points and within the generated segment itself)
            // This prevents "ghost node" marker stacking and JOSM zero-length segment errors.
            let pointsToAdd = [];
            let lastAdded = null;

            if (this.parallelExistingDrawPoints && this.parallelExistingDrawPoints.length > 0) {
                lastAdded = this.parallelExistingDrawPoints[this.parallelExistingDrawPoints.length - 1]; // L.LatLng
            }

            resultCoords.forEach(coord => {
                if (!lastAdded) {
                    pointsToAdd.push(coord);
                    lastAdded = L.latLng(coord[0], coord[1]);
                } else {
                    // Check for duplicate (tolerance ~5cm) against the last added point
                    if (Math.abs(lastAdded.lat - coord[0]) > 0.0000005 ||
                        Math.abs(lastAdded.lng - coord[1]) > 0.0000005) {
                        pointsToAdd.push(coord);
                        lastAdded = L.latLng(coord[0], coord[1]);
                    }
                }
            });

            pointsToAdd.forEach(coord => {
                this.adminBoundaryDrawHandler.addVertex(L.latLng(coord[0], coord[1]));
            });
        }

        // Clean up parallel mode
        this.clearParallelMode();

    } catch (err) {
        console.error('Turf fallback error:', err);
        this.updateStatus('❌ Failed to create parallel boundary.');
        this.clearParallelMode();
    }
};


/**
 * Clear and reset parallel boundary mode
 */
EnhancedCadastralMappingApp.prototype.clearParallelMode = function () {
    this.parallelBoundaryMode = false;
    this.contiguousBoundaryMode = false;
    this.parallelStep = 0;

    // Remove button active state
    const btnParallel = document.getElementById('boundaryDrawParallel');
    if (btnParallel) btnParallel.classList.remove('active');
    const btnContiguous = document.getElementById('boundaryDrawContiguous');
    if (btnContiguous) btnContiguous.classList.remove('active');

    // Remove preview layer
    if (this.parallelPreviewLayer) {
        this.map.removeLayer(this.parallelPreviewLayer);
        this.parallelPreviewLayer = null;
    }
    if (this.contiguousConnectionLine) {
        this.map.removeLayer(this.contiguousConnectionLine);
        this.contiguousConnectionLine = null;
    }

    // Remove point markers
    if (this.parallelPointMarkers) {
        this.parallelPointMarkers.forEach(m => this.map.removeLayer(m));
        this.parallelPointMarkers = [];
    }

    // Reset reference boundary style
    if (this.parallelReferenceBoundary && this.parallelReferenceBoundary.layer) {
        const color = this.getBoundaryColor(this.parallelReferenceBoundary);
        const weight = this.getBoundaryWeight(this.parallelReferenceBoundary.level);
        this.parallelReferenceBoundary.layer.setStyle({ color, weight, dashArray: null });
    }

    // Remove event handlers
    if (this.parallelMouseMoveHandler) {
        this.map.off('mousemove', this.parallelMouseMoveHandler);
    }
    if (this.parallelMapClickHandler) {
        this.map.off('click', this.parallelMapClickHandler);
        this.parallelMapClickHandler = null;
    }

    // Clean up temporary draw visualization
    if (this.parallelTempDrawLayer) {
        this.map.removeLayer(this.parallelTempDrawLayer);
        this.parallelTempDrawLayer = null;
    }
    if (this.parallelTempMarkers) {
        this.parallelTempMarkers.forEach(m => this.map.removeLayer(m));
        this.parallelTempMarkers = null;
    }
    this.parallelExistingDrawPoints = [];
    this.parallelAutoPointA = null;

    // Reset state
    this.parallelReferenceBoundary = null;
    this.parallelReferenceGeometry = null;
    this.parallelOffsetDistance = 0;
    this.parallelOffsetSide = 1;
    this.parallelPointA = null;
    this.parallelPointB = null;

    // Clean up bi-directional paths and direction lock
    this.unrolledForwardLine = null;
    this.unrolledBackwardLine = null;
    this.finalParallelSegment = null;
    this.parallelDirectionLocked = false;
    this.parallelLockedPath = null;

    // Restore normal boundary click behavior
    this.adminBoundaryData.forEach(boundary => {
        if (boundary.layer) {
            boundary.layer.off('click');
            boundary.layer.off('mouseover');
            boundary.layer.off('mouseout');
            boundary.layer.on('click', (e) => {
                if (!this.adminBoundaryMode) return;

                // Never intercept clicks or select boundaries when in Draw, Middle Street, Parallel, or Contiguous mode!
                if (this.boundaryDrawMode || this.roadMiddleBoundaryMode || this.parallelBoundaryMode || this.contiguousBoundaryMode) {
                    if (this.roadMiddleBoundaryMode && this.roadMiddleMapClickHandler) {
                        this.roadMiddleMapClickHandler(e);
                    }
                    return;
                }

                L.DomEvent.stopPropagation(e);
                this.selectBoundary(boundary.id);
            });
        }
    });
};

// ==================== ROAD NETWORK TOPOLOGY GRAPH ENGINE ====================
//
// A high-performance topological road network graph with A* pathfinding.
// Connects OpenStreetMap road centerlines at junctions and finds continuous,
// smooth paths between any two points on the street network without jumping or gaps.

function RoadNetworkGraph() {
    this.nodes = new Map(); // key -> { id, lng, lat, neighbors: Map(neighborId -> { dist, coords, road }) }
    this.edges = [];        // array of segment objects for spatial snapping: { p1, p2, n1Key, n2Key, road, len }
    this.grid = new Map();  // spatial hash grid (key -> array of edge indices)
    this.cellSize = 0.001;  // ~100m grid cell size in degrees
}

RoadNetworkGraph.prototype.nodeKey = function (lng, lat) {
    const factor = 100000; // ~1.1m precision
    const rLng = Math.round(lng * factor) / factor;
    const rLat = Math.round(lat * factor) / factor;
    return `${rLng.toFixed(5)},${rLat.toFixed(5)}`;
};

RoadNetworkGraph.prototype.addNode = function (lng, lat) {
    const key = this.nodeKey(lng, lat);
    if (!this.nodes.has(key)) {
        this.nodes.set(key, {
            id: key,
            lng: Number(lng),
            lat: Number(lat),
            neighbors: new Map()
        });
    }
    return this.nodes.get(key);
};

RoadNetworkGraph.prototype.addEdge = function (n1, n2, road, coords) {
    if (n1.id === n2.id) return;
    const dist = turf.distance(turf.point([n1.lng, n1.lat]), turf.point([n2.lng, n2.lat]), { units: 'meters' });
    if (dist < 0.01) return;

    // Use shortest edge if multiple roads share the same two nodes (intersection-safe)
    const existingFwd = n1.neighbors.get(n2.id);
    if (!existingFwd || dist < existingFwd.dist) {
        n1.neighbors.set(n2.id, { dist, coords: coords || [[n1.lng, n1.lat], [n2.lng, n2.lat]], road });
    }
    const existingBwd = n2.neighbors.get(n1.id);
    if (!existingBwd || dist < existingBwd.dist) {
        n2.neighbors.set(n1.id, { dist, coords: coords ? [...coords].reverse() : [[n2.lng, n2.lat], [n1.lng, n1.lat]], road });
    }

    const edgeIdx = this.edges.length;
    const edgeObj = {
        p1: [n1.lng, n1.lat],
        p2: [n2.lng, n2.lat],
        n1Key: n1.id,
        n2Key: n2.id,
        road,
        len: dist
    };
    this.edges.push(edgeObj);

    // Index into spatial grid
    const minLng = Math.min(n1.lng, n2.lng);
    const maxLng = Math.max(n1.lng, n2.lng);
    const minLat = Math.min(n1.lat, n2.lat);
    const maxLat = Math.max(n1.lat, n2.lat);

    const minGx = Math.floor(minLng / this.cellSize);
    const maxGx = Math.floor(maxLng / this.cellSize);
    const minGy = Math.floor(minLat / this.cellSize);
    const maxGy = Math.floor(maxLat / this.cellSize);

    for (let gx = minGx; gx <= maxGx; gx++) {
        for (let gy = minGy; gy <= maxGy; gy++) {
            const gk = `${gx},${gy}`;
            if (!this.grid.has(gk)) this.grid.set(gk, []);
            this.grid.get(gk).push(edgeIdx);
        }
    }
};

RoadNetworkGraph.prototype.addRoad = function (road) {
    if (!road) return;

    // Support three data formats: nodes array, geometry array, or pre-built turfLine
    let coords;
    const pathPoints = road.nodes || road.geometry;
    if (pathPoints && pathPoints.length >= 2) {
        coords = pathPoints.map(p => {
            const lng = (typeof p.lon !== 'undefined') ? p.lon : ((typeof p.lng !== 'undefined') ? p.lng : p[0]);
            const lat = (typeof p.lat !== 'undefined') ? p.lat : p[1];
            return [Number(lng), Number(lat)];
        }).filter(c => !isNaN(c[0]) && !isNaN(c[1]));
    } else if (road.turfLine && road.turfLine.geometry && road.turfLine.geometry.coordinates) {
        // Overpass-fetched roads only have turfLine (no raw nodes/geometry array)
        coords = road.turfLine.geometry.coordinates.map(c => [Number(c[0]), Number(c[1])]);
    }

    if (!coords || coords.length < 2) return;

    for (let i = 0; i < coords.length - 1; i++) {
        const n1 = this.addNode(coords[i][0], coords[i][1]);
        const n2 = this.addNode(coords[i + 1][0], coords[i + 1][1]);
        this.addEdge(n1, n2, road, [coords[i], coords[i + 1]]);
    }
};

RoadNetworkGraph.prototype.buildFromRoads = function (roads) {
    this.nodes.clear();
    this.edges = [];
    this.grid.clear();
    if (!roads || !Array.isArray(roads)) return;
    for (const r of roads) {
        this.addRoad(r);
    }
};

RoadNetworkGraph.prototype.snapToNetwork = function (lng, lat, maxDistanceMeters) {
    maxDistanceMeters = maxDistanceMeters || 80;
    if (this.edges.length === 0) return null;

    const pt = turf.point([lng, lat]);
    const gx = Math.floor(lng / this.cellSize);
    const gy = Math.floor(lat / this.cellSize);

    let bestEdge = null;
    let bestDist = Infinity;
    let bestPoint = null;

    const searchedEdges = new Set();

    // Check surrounding grid cells (-2 to +2 for wide ~250m catchment)
    for (let dx = -2; dx <= 2; dx++) {
        for (let dy = -2; dy <= 2; dy++) {
            const gk = `${gx + dx},${gy + dy}`;
            const edgeList = this.grid.get(gk);
            if (!edgeList) continue;

            for (const edgeIdx of edgeList) {
                if (searchedEdges.has(edgeIdx)) continue;
                searchedEdges.add(edgeIdx);

                const edge = this.edges[edgeIdx];
                const line = turf.lineString([edge.p1, edge.p2]);
                const snapped = turf.nearestPointOnLine(line, pt);
                const d = turf.distance(pt, snapped, { units: 'meters' });

                if (d < bestDist) {
                    bestDist = d;
                    bestEdge = edge;
                    bestPoint = snapped;
                }
            }
        }
    }

    // Exhaustive fallback if not found in grid
    if (!bestEdge && this.edges.length > 0) {
        for (let i = 0; i < this.edges.length; i++) {
            const edge = this.edges[i];
            const line = turf.lineString([edge.p1, edge.p2]);
            const snapped = turf.nearestPointOnLine(line, pt);
            const d = turf.distance(pt, snapped, { units: 'meters' });
            if (d < bestDist) {
                bestDist = d;
                bestEdge = edge;
                bestPoint = snapped;
            }
        }
    }

    if (bestEdge && bestDist <= maxDistanceMeters) {
        return {
            point: bestPoint.geometry.coordinates, // [lng, lat]
            distance: bestDist,
            edge: bestEdge
        };
    }
    return null;
};

RoadNetworkGraph.prototype.findPath = function (startLatLng, endLatLng) {
    const snapStart = this.snapToNetwork(startLatLng.lng, startLatLng.lat, 80);
    const snapEnd = this.snapToNetwork(endLatLng.lng, endLatLng.lat, 80);

    if (!snapStart || !snapEnd) return null;

    const startPt = snapStart.point; // [lng, lat]
    const endPt = snapEnd.point;     // [lng, lat]

    // Case 1: Same edge segment
    if (snapStart.edge === snapEnd.edge) {
        const edgeLine = turf.lineString([snapStart.edge.p1, snapStart.edge.p2]);
        try {
            const slice = turf.lineSlice(turf.point(startPt), turf.point(endPt), edgeLine);
            let coords = slice.geometry.coordinates;
            const d1 = turf.distance(turf.point(coords[0]), turf.point(startPt));
            const d2 = turf.distance(turf.point(coords[coords.length - 1]), turf.point(startPt));
            if (d2 < d1) coords.reverse();
            coords[0] = [startLatLng.lng, startLatLng.lat];
            coords[coords.length - 1] = endPt;
            return {
                coordinates: coords,
                road: snapStart.edge.road,
                lengthMeters: turf.length(turf.lineString(coords), { units: 'meters' })
            };
        } catch (_) { }
    }

    // Case 2: A* Graph Search across road network
    const targetNodes = [snapEnd.edge.n1Key, snapEnd.edge.n2Key];
    const targetPt = turf.point(endPt);

    const h = (nodeId) => {
        const node = this.nodes.get(nodeId);
        if (!node) return Infinity;
        return turf.distance(turf.point([node.lng, node.lat]), targetPt, { units: 'meters' });
    };

    const openSet = [];
    const gScore = new Map();
    const fScore = new Map();
    const cameFrom = new Map(); // nodeId -> { prevId, edgeCoords, road }

    const pushOpen = (id, f) => {
        openSet.push({ id, f });
        openSet.sort((a, b) => a.f - b.f);
    };

    const startEndpoints = [
        { id: snapStart.edge.n1Key, pt: snapStart.edge.p1 },
        { id: snapStart.edge.n2Key, pt: snapStart.edge.p2 }
    ];

    for (const ep of startEndpoints) {
        const d = turf.distance(turf.point(startPt), turf.point(ep.pt), { units: 'meters' });
        gScore.set(ep.id, d);
        const f = d + h(ep.id);
        fScore.set(ep.id, f);
        cameFrom.set(ep.id, { prevId: 'START', edgeCoords: [startPt, ep.pt], road: snapStart.edge.road });
        pushOpen(ep.id, f);
    }

    let reachedTargetNode = null;
    let iterations = 0;
    const maxIterations = 5000;
    const closedSet = new Set(); // Prevent re-exploring already-settled nodes

    while (openSet.length > 0 && iterations < maxIterations) {
        iterations++;
        const current = openSet.shift().id;

        if (closedSet.has(current)) continue;
        closedSet.add(current);

        if (targetNodes.includes(current)) {
            reachedTargetNode = current;
            break;
        }

        const currentNode = this.nodes.get(current);
        if (!currentNode) continue;

        const currentG = gScore.get(current) || Infinity;

        for (const [neighborId, edgeInfo] of currentNode.neighbors) {
            if (closedSet.has(neighborId)) continue;
            const tentativeG = currentG + edgeInfo.dist;
            const existingG = gScore.get(neighborId) || Infinity;

            if (tentativeG < existingG) {
                cameFrom.set(neighborId, { prevId: current, edgeCoords: edgeInfo.coords, road: edgeInfo.road });
                gScore.set(neighborId, tentativeG);
                const f = tentativeG + h(neighborId);
                fScore.set(neighborId, f);
                pushOpen(neighborId, f);
            }
        }
    }

    if (!reachedTargetNode) {
        return {
            coordinates: [[startLatLng.lng, startLatLng.lat], endPt],
            road: snapEnd.edge.road || snapStart.edge.road,
            lengthMeters: turf.distance(turf.point([startLatLng.lng, startLatLng.lat]), turf.point(endPt), { units: 'meters' })
        };
    }

    // Reconstruct full coordinate path
    const pathCoords = [];
    let curr = reachedTargetNode;
    let lastRoad = snapEnd.edge.road;

    while (curr && curr !== 'START') {
        const step = cameFrom.get(curr);
        if (!step) break;
        if (step.edgeCoords && step.edgeCoords.length > 0) {
            for (let i = step.edgeCoords.length - 1; i >= 0; i--) {
                pathCoords.push(step.edgeCoords[i]);
            }
        }
        lastRoad = step.road || lastRoad;
        curr = step.prevId;
    }

    pathCoords.reverse();
    pathCoords.push(endPt);

    // Clean duplicate consecutive coordinates
    const cleanCoords = [];
    for (const c of pathCoords) {
        if (cleanCoords.length === 0) {
            cleanCoords.push(c);
        } else {
            const last = cleanCoords[cleanCoords.length - 1];
            if (Math.abs(last[0] - c[0]) > 0.000005 || Math.abs(last[1] - c[1]) > 0.000005) {
                cleanCoords.push(c);
            }
        }
    }

    if (cleanCoords.length >= 2) {
        cleanCoords[0] = [startLatLng.lng, startLatLng.lat];
        cleanCoords[cleanCoords.length - 1] = endPt;
    }

    return {
        coordinates: cleanCoords,
        road: lastRoad,
        lengthMeters: cleanCoords.length >= 2 ? turf.length(turf.lineString(cleanCoords), { units: 'meters' }) : 0
    };
};

// ==================== DRAW MIDDLE STREET (ROAD CENTERLINE) MODE ====================

/**
 * Initialize state variables for Road Middle (street centerline) drawing mode.
 */
EnhancedCadastralMappingApp.prototype.initRoadMiddleBoundaryState = function () {
    if (this.roadMiddleBoundaryMode === undefined) this.roadMiddleBoundaryMode = false;
    this.roadMiddleStep = 0; // 0=inactive, 1=select road/point A, 2=drag to point B / chain next street
    this.roadMiddleTargetRoad = null;
    this.roadMiddleRoadGeometry = null;  // Turf LineString of active chained road centerline
    this.roadMiddlePointA = null;        // L.LatLng of current anchor (Point A)
    this.roadMiddlePointB = null;        // L.LatLng of snapped Point B
    this.roadMiddlePreviewLayer = null;  // L.Polyline (core preview line)
    this.roadMiddleHaloLayer = null;     // L.Polyline (glowing background halo)
    this.roadMiddlePointMarkers = [];    // Array of L.CircleMarker (Point A)
    this.roadMiddleMapClickHandler = null;
    this.roadMiddleMouseMoveHandler = null;
    this.roadMiddleKeyDownHandler = null;
    this.roadMiddleExistingDrawPoints = [];
    this.roadMiddleConnectionLine = null;
    this.roadMiddleForwardPath = null;
    this.roadMiddleBackwardPath = null;
    this.roadMiddleFinalSegment = null;
    this.roadMiddleTempDrawLayer = null;
    this.roadMiddleTempMarkers = null;
    this._overpassFetching = false;
    this.roadMiddleActivePath = null;
    this.roadMiddleSegmentHistory = [];  // History stack for multi-street undo
    this.roadMiddleChainedCount = 0;     // Number of chained street segments
    this.roadMiddleMoveEndHandler = null;
    this._roadMiddleMoveEndTimeout = null;
    this._renderedOverpassWayIds = new Set();
    this._lastIntersectionCheckTime = 0;
    this._roadNetworkGraph = new RoadNetworkGraph();

    // Cache for Overpass-fetched roads
    if (!this._overpassRoadCache) this._overpassRoadCache = [];
    if (!this._overpassRoadLayers) this._overpassRoadLayers = [];
};

/**
 * Update the topological road network graph with all available roads.
 */
EnhancedCadastralMappingApp.prototype.updateRoadNetworkGraph = function () {
    if (!this._roadNetworkGraph) {
        this._roadNetworkGraph = new RoadNetworkGraph();
    }
    const allRoads = [];
    if (this.osmRoadData && this.osmRoadData.length > 0) {
        allRoads.push(...this.osmRoadData);
    }
    if (this._overpassRoadCache && this._overpassRoadCache.length > 0) {
        allRoads.push(...this._overpassRoadCache);
    }
    this._roadNetworkGraph.buildFromRoads(allRoads);
    console.log(`[RoadMiddle] RoadNetworkGraph updated: ${this._roadNetworkGraph.nodes.size} nodes, ${this._roadNetworkGraph.edges.length} edges.`);
};

/**
 * Helper to convert an OSM road object (local or Overpass) into a valid Turf LineString.
 */
EnhancedCadastralMappingApp.prototype.getRoadTurfLineString = function (road) {
    if (!road) return null;
    if (road.turfLine) return road.turfLine;

    const pathPoints = road.nodes || road.geometry;
    if (!pathPoints || pathPoints.length < 2) return null;

    const coords = pathPoints.map(p => {
        const lng = (typeof p.lon !== 'undefined') ? p.lon : ((typeof p.lng !== 'undefined') ? p.lng : p[0]);
        const lat = (typeof p.lat !== 'undefined') ? p.lat : p[1];
        return [Number(lng), Number(lat)];
    }).filter(c => !isNaN(c[0]) && !isNaN(c[1]));

    if (coords.length < 2) return null;
    return turf.lineString(coords);
};

/**
 * Intelligent Road Chaining helper.
 */
EnhancedCadastralMappingApp.prototype.chainConnectedRoadWays = function (seedRoad, allRoads) {
    const seedLine = this.getRoadTurfLineString(seedRoad);
    if (!seedLine) return null;
    if (!allRoads || allRoads.length <= 1) return seedLine;

    const seedName = (seedRoad.name && seedRoad.name !== 'Unnamed Road') ? seedRoad.name.trim().toLowerCase() : null;
    const visitedIds = new Set();
    if (seedRoad.id) visitedIds.add(String(seedRoad.id));
    if (seedRoad.osmId) visitedIds.add(String(seedRoad.osmId));

    let chainCoords = seedLine.geometry.coordinates.map(c => [c[0], c[1]]);
    const coordMatchThreshold = 0.00004;

    const coordsMatch = (c1, c2) => {
        return Math.abs(c1[0] - c2[0]) < coordMatchThreshold && Math.abs(c1[1] - c2[1]) < coordMatchThreshold;
    };

    let extended = true;
    let iterations = 0;
    const maxIterations = 25;

    while (extended && iterations < maxIterations) {
        extended = false;
        iterations++;

        const headCoord = chainCoords[0];
        const tailCoord = chainCoords[chainCoords.length - 1];

        for (const candidate of allRoads) {
            const candId = String(candidate.id || candidate.osmId || '');
            if (candId && visitedIds.has(candId)) continue;

            if (seedName) {
                const candName = candidate.name ? candidate.name.trim().toLowerCase() : null;
                if (candName && candName !== seedName && candName !== 'unnamed road') continue;
            }

            const candLine = this.getRoadTurfLineString(candidate);
            if (!candLine) continue;

            const candCoords = candLine.geometry.coordinates;
            if (candCoords.length < 2) continue;

            const candStart = candCoords[0];
            const candEnd = candCoords[candCoords.length - 1];

            if (coordsMatch(tailCoord, candStart)) {
                for (let i = 1; i < candCoords.length; i++) {
                    chainCoords.push([candCoords[i][0], candCoords[i][1]]);
                }
                if (candId) visitedIds.add(candId);
                extended = true;
                break;
            } else if (coordsMatch(tailCoord, candEnd)) {
                for (let i = candCoords.length - 2; i >= 0; i--) {
                    chainCoords.push([candCoords[i][0], candCoords[i][1]]);
                }
                if (candId) visitedIds.add(candId);
                extended = true;
                break;
            } else if (coordsMatch(headCoord, candEnd)) {
                const prependCoords = [];
                for (let i = 0; i < candCoords.length - 1; i++) {
                    prependCoords.push([candCoords[i][0], candCoords[i][1]]);
                }
                chainCoords = prependCoords.concat(chainCoords);
                if (candId) visitedIds.add(candId);
                extended = true;
                break;
            } else if (coordsMatch(headCoord, candStart)) {
                const prependCoords = [];
                for (let i = candCoords.length - 1; i >= 1; i--) {
                    prependCoords.push([candCoords[i][0], candCoords[i][1]]);
                }
                chainCoords = prependCoords.concat(chainCoords);
                if (candId) visitedIds.add(candId);
                extended = true;
                break;
            }
        }
    }

    return turf.lineString(chainCoords);
};

/**
 * Split an OPEN LineString at a given projected point.
 */
EnhancedCadastralMappingApp.prototype.splitOpenLineAtPoint = function (lineString, splitPoint) {
    const coords = lineString.geometry.coordinates;
    const splitIdx = splitPoint.properties.index;
    const splitCoord = splitPoint.geometry.coordinates;

    const forwardCoords = [splitCoord];
    for (let i = Math.floor(splitIdx) + 1; i < coords.length; i++) {
        forwardCoords.push(coords[i]);
    }

    const backwardCoords = [splitCoord];
    for (let i = Math.floor(splitIdx); i >= 0; i--) {
        backwardCoords.push(coords[i]);
    }

    return {
        forward: forwardCoords.length >= 2 ? turf.lineString(forwardCoords) : null,
        backward: backwardCoords.length >= 2 ? turf.lineString(backwardCoords) : null
    };
};

/**
 * Instantly render all cached Overpass roads to the map (0ms latency).
 */
EnhancedCadastralMappingApp.prototype.renderCachedOverpassRoads = function () {
    if (!this._overpassRoadCache || this._overpassRoadCache.length === 0) return 0;
    if (!this._renderedOverpassWayIds) this._renderedOverpassWayIds = new Set();
    if (!this._overpassRoadLayers) this._overpassRoadLayers = [];

    let count = 0;
    this._overpassRoadCache.forEach(road => {
        const wayId = String(road.id || road.osmId || '');
        if (wayId && this._renderedOverpassWayIds.has(wayId)) return;
        if (wayId) this._renderedOverpassWayIds.add(wayId);

        const leafletCoords = road.turfLine.geometry.coordinates.map(c => [c[1], c[0]]);
        const polyline = L.polyline(leafletCoords, {
            color: '#00bc8c',
            weight: 3,
            opacity: 0.65,
            dashArray: '6, 6',
            interactive: false
        }).addTo(this.map);

        road.layer = polyline;
        this._overpassRoadLayers.push(polyline);
        count++;
    });

    return count;
};

/**
 * Fetch nearby OSM road geometry with parallel mirror racing, in-flight abort, and instant caching.
 * Uses exact viewport bounding box queries with spatial margin for 100% complete street coverage.
 *
 * @param {L.LatLngBounds|L.LatLng} locationOrBounds - Viewport bounds or center point
 * @param {number} [radiusMeters] - Optional radius if center point passed
 * @returns {Promise<Array>} - Array of road objects
 */
EnhancedCadastralMappingApp.prototype.fetchNearbyRoadsFromOverpass = async function (locationOrBounds, radiusMeters) {
    let south, west, north, east;

    if (locationOrBounds && typeof locationOrBounds.getSouth === 'function') {
        const bounds = locationOrBounds;
        const latPad = (bounds.getNorth() - bounds.getSouth()) * 0.25; // 25% buffer around viewport
        const lngPad = (bounds.getEast() - bounds.getWest()) * 0.25;
        south = Math.max(-90, bounds.getSouth() - latPad);
        north = Math.min(90, bounds.getNorth() + latPad);
        west = Math.max(-180, bounds.getWest() - lngPad);
        east = Math.min(180, bounds.getEast() + lngPad);
    } else if (locationOrBounds && typeof locationOrBounds.lat === 'number') {
        const center = locationOrBounds;
        radiusMeters = radiusMeters || 350;
        const degLat = radiusMeters / 111320;
        const degLng = radiusMeters / (111320 * Math.max(0.1, Math.cos(center.lat * Math.PI / 180)));
        south = center.lat - degLat;
        north = center.lat + degLat;
        west = center.lng - degLng;
        east = center.lng + degLng;
    } else {
        const bounds = this.map.getBounds();
        const latPad = (bounds.getNorth() - bounds.getSouth()) * 0.25;
        const lngPad = (bounds.getEast() - bounds.getWest()) * 0.25;
        south = Math.max(-90, bounds.getSouth() - latPad);
        north = Math.min(90, bounds.getNorth() + latPad);
        west = Math.max(-180, bounds.getWest() - lngPad);
        east = Math.min(180, bounds.getEast() + lngPad);
    }

    // 1. Spatial Containment Check: Verify if requested bbox is 100% inside any previously queried bbox
    if (this._queriedOverpassBBoxes && this._queriedOverpassBBoxes.length > 0) {
        const isFullyContained = this._queriedOverpassBBoxes.some(b =>
            south >= b[0] && west >= b[1] && north <= b[2] && east <= b[3]
        );

        if (isFullyContained && this._overpassRoadCache && this._overpassRoadCache.length > 0) {
            this.renderCachedOverpassRoads();
            this.updateRoadNetworkGraph();
            return this._overpassRoadCache;
        }
    }

    // 2. Abort previous in-flight request if user rapidly pans to a new area
    if (this._activeOverpassAbortController) {
        try { this._activeOverpassAbortController.abort(); } catch (_) { }
    }
    this._activeOverpassAbortController = new AbortController();
    const abortSignal = this._activeOverpassAbortController.signal;

    this._overpassFetching = true;

    const mirrors = [
        'https://overpass-api.de/api/interpreter',
        'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
        'https://overpass.kumi.systems/api/interpreter',
        'https://lz4.overpass-api.de/api/interpreter',
        'https://z.overpass-api.de/api/interpreter'
    ];

    const highwayFilter = '^(residential|primary|secondary|tertiary|unclassified|service|living_street|pedestrian|trunk|motorway|footway|path|track)$';
    const query = `[out:json][timeout:10];(way["highway"~"${highwayFilter}"](${south.toFixed(6)},${west.toFixed(6)},${north.toFixed(6)},${east.toFixed(6)}););out geom;`;

    if (!this.roadMiddleStep || this.roadMiddleStep <= 1) {
        const cachedCount = this._overpassRoadCache ? this._overpassRoadCache.length : 0;
        if (cachedCount > 0) {
            this.updateStatus(`🛣️ Loaded ${cachedCount} cached streets. Checking for new streets in this viewport...`);
        } else {
            this.updateStatus('🛣️ Fetching street centerlines for this viewport from OpenStreetMap...');
        }
    }

    const fetchMirror = async (mirrorUrl) => {
        const timeoutController = new AbortController();
        const onParentAbort = () => timeoutController.abort();
        abortSignal.addEventListener('abort', onParentAbort);
        const timeoutId = setTimeout(() => timeoutController.abort(), 4500);

        try {
            const resp = await fetch(`${mirrorUrl}?data=${encodeURIComponent(query)}`, {
                signal: timeoutController.signal
            });
            clearTimeout(timeoutId);
            abortSignal.removeEventListener('abort', onParentAbort);
            if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
            const json = await resp.json();
            if (json && Array.isArray(json.elements) && json.elements.length > 0) {
                return json;
            }
            throw new Error('Empty elements');
        } catch (err) {
            clearTimeout(timeoutId);
            abortSignal.removeEventListener('abort', onParentAbort);
            throw err;
        }
    };

    let data = null;

    try {
        data = await Promise.any(mirrors.slice(0, 3).map(m => fetchMirror(m)));
    } catch (_) {
        for (const mirror of mirrors.slice(3)) {
            if (abortSignal.aborted) break;
            try {
                data = await fetchMirror(mirror);
                if (data) break;
            } catch (_) { }
        }
    }

    this._overpassFetching = false;
    this._activeOverpassAbortController = null;

    if (!data || !data.elements || data.elements.length === 0) {
        return this._overpassRoadCache || [];
    }

    // 3. Record queried bounding box to avoid redundant queries
    if (!this._queriedOverpassBBoxes) this._queriedOverpassBBoxes = [];
    this._queriedOverpassBBoxes.push([south, west, north, east]);
    if (this._queriedOverpassBBoxes.length > 50) {
        this._queriedOverpassBBoxes = this._queriedOverpassBBoxes.slice(-50);
    }

    const roads = (data.elements || [])
        .filter(el => el.type === 'way' && el.geometry && el.geometry.length >= 2)
        .map(way => {
            const coords = way.geometry.map(p => [p.lon, p.lat]);
            return {
                id: way.id,
                osmId: way.id,
                name: (way.tags && way.tags.name) ? way.tags.name : 'Unnamed Road',
                type: (way.tags && way.tags.highway) ? way.tags.highway : 'road',
                tags: way.tags || {},
                turfLine: turf.lineString(coords),
                layer: null
            };
        });

    console.log(`[RoadMiddle] Overpass loaded ${roads.length} road segment(s) for viewport.`);

    // 4. Merge new roads into persistent cache without duplicates
    if (!this._overpassRoadCache) this._overpassRoadCache = [];
    roads.forEach(r => {
        if (!this._overpassRoadCache.find(cached => String(cached.id) === String(r.id))) {
            this._overpassRoadCache.push(r);
        }
    });
    if (this._overpassRoadCache.length > 4000) {
        this._overpassRoadCache = this._overpassRoadCache.slice(-4000);
    }

    this.renderCachedOverpassRoads();
    this.updateRoadNetworkGraph();

    if (!this.roadMiddleStep || this.roadMiddleStep <= 1) {
        this.updateStatus(`🛣️ MIDDLE STREET MODE: ${this._overpassRoadCache.length} street centerlines ready. Click on any street to start tracing.`);
    }

    return this._overpassRoadCache;
};

/**
 * Clear temporary Overpass road visualization layers from the map.
 */
EnhancedCadastralMappingApp.prototype.clearOverpassRoadLayers = function () {
    if (this._overpassRoadLayers) {
        this._overpassRoadLayers.forEach(layer => {
            if (this.map.hasLayer(layer)) this.map.removeLayer(layer);
        });
        this._overpassRoadLayers = [];
    }
    if (this._renderedOverpassWayIds) {
        this._renderedOverpassWayIds.clear();
    }
};

/**
 * Find the closest road from the pool.
 */
EnhancedCadastralMappingApp.prototype.findClosestRoadFromPool = function (latlng, extraRoads) {
    if (!latlng || typeof latlng.lat !== 'number' || typeof latlng.lng !== 'number' || isNaN(latlng.lat) || isNaN(latlng.lng)) {
        return null;
    }

    if (this._roadNetworkGraph) {
        const snap = this._roadNetworkGraph.snapToNetwork(latlng.lng, latlng.lat, 70);
        if (snap) {
            return {
                point: { lat: snap.point[1], lng: snap.point[0] },
                road: snap.edge.road,
                distance: snap.distance,
                turfLine: turf.lineString([snap.edge.p1, snap.edge.p2]),
                snappedPoint: turf.point(snap.point)
            };
        }
    }

    const allRoads = [];
    if (this.osmRoadData) allRoads.push(...this.osmRoadData);
    if (extraRoads) allRoads.push(...extraRoads);
    if (this._overpassRoadCache) allRoads.push(...this._overpassRoadCache);

    if (allRoads.length === 0) return null;

    const pt = turf.point([latlng.lng, latlng.lat]);
    let bestRoad = null;
    let bestDist = Infinity;

    allRoads.forEach(road => {
        const line = this.getRoadTurfLineString(road);
        if (!line) return;
        const snapped = turf.nearestPointOnLine(line, pt);
        const dist = turf.distance(pt, snapped, { units: 'meters' });
        if (dist < bestDist) {
            bestDist = dist;
            bestRoad = road;
        }
    });

    if (bestRoad && bestDist < 60) {
        const finalLine = this.getRoadTurfLineString(bestRoad);
        const snappedPoint = turf.nearestPointOnLine(finalLine, pt);
        return {
            point: { lat: snappedPoint.geometry.coordinates[1], lng: snappedPoint.geometry.coordinates[0] },
            road: bestRoad,
            distance: bestDist,
            turfLine: finalLine,
            snappedPoint: snappedPoint
        };
    }

    return null;
};

/**
 * Toggle Middle Street (Road Centerline) Drawing Mode.
 */
EnhancedCadastralMappingApp.prototype.toggleRoadMiddleBoundaryMode = function () {
    const btn = document.getElementById('boundaryDrawRoadMiddle');

    if (!this.roadMiddleBoundaryMode) {
        this.initRoadMiddleBoundaryState();

        if (this.parallelBoundaryMode) this.clearParallelMode();

        this.roadMiddleBoundaryMode = true;
        this.roadMiddleStep = 1;

        if (btn) btn.classList.add('active');

        if (this.boundaryDrawMode && this.adminBoundaryDrawHandler) {
            if (this.adminBoundaryDrawHandler._markers && this.adminBoundaryDrawHandler._markers.length > 0) {
                const markers = this.adminBoundaryDrawHandler._markers;
                this.roadMiddleExistingDrawPoints = markers.map(m => m.getLatLng());

                this.roadMiddleTempDrawLayer = L.polyline(this.roadMiddleExistingDrawPoints, {
                    color: '#00bc8c',
                    weight: 3,
                    opacity: 0.7,
                    dashArray: '5, 8'
                }).addTo(this.map);

                this.roadMiddleTempMarkers = this.roadMiddleExistingDrawPoints.map(p =>
                    L.circleMarker(p, {
                        color: '#00bc8c',
                        fillColor: '#00bc8c',
                        radius: 4,
                        fillOpacity: 0.8
                    }).addTo(this.map)
                );
            }
            this.adminBoundaryDrawHandler.disable();
        }

        this.roadMiddleKeyDownHandler = (e) => {
            if (e.key === 'Escape' && this.roadMiddleBoundaryMode) {
                this.updateStatus('↩️ Middle Street mode cancelled. Restoring polygon drawing.');
                this.restoreManualDrawingAfterRoadMiddle();
            }
        };
        document.addEventListener('keydown', this.roadMiddleKeyDownHandler);

        this.renderCachedOverpassRoads();
        this.updateRoadNetworkGraph();

        const bounds = this.map.getBounds();
        this.fetchNearbyRoadsFromOverpass(bounds);

        this.roadMiddleMoveEndHandler = () => {
            if (!this.roadMiddleBoundaryMode) return;
            if (this._roadMiddleMoveEndTimeout) clearTimeout(this._roadMiddleMoveEndTimeout);
            this._roadMiddleMoveEndTimeout = setTimeout(() => {
                if (!this.roadMiddleBoundaryMode) return;
                this.fetchNearbyRoadsFromOverpass(this.map.getBounds());
            }, 150);
        };
        this.map.on('moveend', this.roadMiddleMoveEndHandler);
        this.map.on('zoomend', this.roadMiddleMoveEndHandler);

        const totalAvailable = (this.osmRoadData ? this.osmRoadData.length : 0) + (this._overpassRoadCache ? this._overpassRoadCache.length : 0);
        if (totalAvailable > 0) {
            this.updateStatus(`🛣️ MIDDLE STREET MODE: ${totalAvailable} street centerlines ready. Click on any street to start tracing.`);
        } else {
            this.updateStatus('🛣️ MIDDLE STREET MODE: Detecting street centerlines from OpenStreetMap...');
        }

        this.enableRoadMiddleReferenceSelection();

    } else {
        const savedPoints = [...(this.roadMiddleExistingDrawPoints || [])];
        this.clearRoadMiddleMode();
        if (this.boundaryDrawMode && this.adminBoundaryDrawHandler) {
            this.adminBoundaryDrawHandler.enable();
            if (savedPoints.length > 0) {
                savedPoints.forEach(pt => this.adminBoundaryDrawHandler.addVertex(pt));
            }
        }
    }
};

/**
 * Enable map click listener for road centerline selection and continuous street chaining.
 */
EnhancedCadastralMappingApp.prototype.enableRoadMiddleReferenceSelection = function () {
    this.roadMiddleMapClickHandler = async (e) => {
        if (!this.roadMiddleBoundaryMode) return;

        if (this.roadMiddleStep === 1) {
            this.updateRoadNetworkGraph();
            let snap = this._roadNetworkGraph.snapToNetwork(e.latlng.lng, e.latlng.lat, 80);

            if (!snap) {
                const poolSnap = this.findClosestRoadFromPool(e.latlng, null);
                if (poolSnap && poolSnap.road) {
                    this.onRoadMiddlePointAClick(
                        L.latLng(poolSnap.point.lat, poolSnap.point.lng),
                        poolSnap.road
                    );
                    return;
                }
            }

            if (!snap) {
                const overpassRoads = await this.fetchNearbyRoadsFromOverpass(e.latlng, 250);
                if (overpassRoads && overpassRoads.length > 0) {
                    this.updateRoadNetworkGraph();
                    snap = this._roadNetworkGraph.snapToNetwork(e.latlng.lng, e.latlng.lat, 80);
                    if (!snap) {
                        const poolSnap = this.findClosestRoadFromPool(e.latlng, overpassRoads);
                        if (poolSnap && poolSnap.road) {
                            this.onRoadMiddlePointAClick(
                                L.latLng(poolSnap.point.lat, poolSnap.point.lng),
                                poolSnap.road
                            );
                            return;
                        }
                    }
                }
            }

            if (snap) {
                this.onRoadMiddlePointAClick(
                    L.latLng(snap.point[1], snap.point[0]),
                    snap.edge.road
                );
            } else {
                this.updateStatus('⚠️ No street found near click. Please click closer to a visible street centerline.');
            }

        } else if (this.roadMiddleStep === 2) {
            // Check if click is far away on a disconnected street to shift starting anchor
            if (this.roadMiddlePointA) {
                const distFromAnchor = this.roadMiddlePointA.distanceTo(e.latlng);
                if (distFromAnchor > 50) {
                    const snap = this._roadNetworkGraph.snapToNetwork(e.latlng.lng, e.latlng.lat, 80);
                    if (snap) {
                        const snapLatLng = L.latLng(snap.point[1], snap.point[0]);
                        // If path along graph from Anchor to this click is too long (> 2x direct distance) or direct shift desired
                        const pathTest = this._roadNetworkGraph.findPath(this.roadMiddlePointA, snapLatLng);
                        if (!pathTest || pathTest.lengthMeters > (distFromAnchor * 2.5)) {
                            this.onRoadMiddlePointAClick(snapLatLng, snap.edge.road);
                            return;
                        }
                    }
                }
            }

            this.onRoadMiddlePointBClick(e.latlng);
        }
    };
    this.map.on('click', this.roadMiddleMapClickHandler);

    if (this.osmRoadData) {
        this.osmRoadData.forEach(road => {
            if (road.layer) {
                road.layer.on('mouseover', () => {
                    if (this.roadMiddleStep === 1) {
                        road.layer.setStyle({ weight: 6, color: '#00bc8c', dashArray: '6, 6' });
                    }
                });
                road.layer.on('mouseout', () => {
                    if (this.roadMiddleStep === 1 && road !== this.roadMiddleTargetRoad) {
                        if (typeof this.getRoadColor === 'function') {
                            road.layer.setStyle({ color: this.getRoadColor(road), weight: 3, dashArray: null });
                        } else {
                            road.layer.setStyle({ color: '#3498db', weight: 3, dashArray: null });
                        }
                    }
                });
            }
        });
    }
};

/**
 * Handle Point A click on an OSM road centerline corridor.
 */
EnhancedCadastralMappingApp.prototype.onRoadMiddlePointAClick = function (latlng, road) {
    this.updateRoadNetworkGraph();
    const snap = this._roadNetworkGraph.snapToNetwork(latlng.lng, latlng.lat, 80);

    const snappedLatLng = snap ? L.latLng(snap.point[1], snap.point[0]) : latlng;
    this.roadMiddlePointA = snappedLatLng;
    this.roadMiddleTargetRoad = road || (snap ? snap.edge.road : null);

    if (this.roadMiddleExistingDrawPoints && this.roadMiddleExistingDrawPoints.length > 0) {
        const lastPt = this.roadMiddleExistingDrawPoints[this.roadMiddleExistingDrawPoints.length - 1];
        if (this.roadMiddleConnectionLine) {
            this.map.removeLayer(this.roadMiddleConnectionLine);
        }
        this.roadMiddleConnectionLine = L.polyline([lastPt, snappedLatLng], {
            color: '#00bc8c',
            weight: 2,
            dashArray: '4, 6',
            opacity: 0.85
        }).addTo(this.map);
    }

    if (this.roadMiddlePointMarkers) {
        this.roadMiddlePointMarkers.forEach(m => this.map.removeLayer(m));
        this.roadMiddlePointMarkers = [];
    }

    const markerA = L.circleMarker(snappedLatLng, {
        radius: 8,
        fillColor: '#00bc8c',
        fillOpacity: 1,
        color: '#ffffff',
        weight: 3
    }).addTo(this.map);
    markerA.bindTooltip(this.roadMiddleChainedCount > 0 ? `Anchor #${this.roadMiddleChainedCount + 1}` : 'Anchor #1', { permanent: true, direction: 'top', className: 'road-middle-tooltip' });
    this.roadMiddlePointMarkers.push(markerA);

    this.roadMiddleStep = 2;

    if (!this.roadMiddleMouseMoveHandler) {
        this.roadMiddleMouseMoveHandler = (e) => this.onRoadMiddleMouseMove(e.latlng);
        this.map.on('mousemove', this.roadMiddleMouseMoveHandler);
    }

    const roadName = (road && road.name && road.name !== 'Unnamed Road') ? road.name : 'Street';
    this.updateStatus(`🛣️ Tracing from Anchor on "${roadName}". Move mouse along streets/corners → click next corner or ✓ Finish.`);
};

/**
 * Helper to clean and deduplicate coordinates before injecting into the polygon boundary.
 * Prevents duplicate vertices at corners (< 0.8m), micro-distance nodes (< 0.4m),
 * and self-intersecting collinear spikes.
 *
 * @param {Array<L.LatLng>} existingPoints - Array of already committed LatLngs
 * @param {Array<[number, number]>} newCoords - Array of [lat, lng] to append
 * @param {number} minDistanceMeters - Minimum distance threshold (default 0.4m)
 * @returns {Array<[number, number]>} - Filtered and sanitized array of [lat, lng]
 */
EnhancedCadastralMappingApp.prototype.cleanAndDeduplicateVertices = function (existingPoints, newCoords, minDistanceMeters) {
    minDistanceMeters = minDistanceMeters || 0.4;
    if (!newCoords || newCoords.length === 0) return [];

    let lastPoint = (existingPoints && existingPoints.length > 0)
        ? existingPoints[existingPoints.length - 1]
        : null;

    const pointsToAdd = [];

    newCoords.forEach((coord, idx) => {
        const curLatLng = L.latLng(coord[0], coord[1]);
        if (!lastPoint) {
            pointsToAdd.push(coord);
            lastPoint = curLatLng;
            return;
        }

        const dist = lastPoint.distanceTo(curLatLng); // Distance in meters

        // If this is the first point of a new segment and it's within 0.8m of the previous anchor,
        // it's the SAME corner node — skip it to prevent stacked duplicate corner vertices!
        if (idx === 0 && dist < 0.8) {
            return;
        }

        // Filter out intermediate micro-nodes that are closer than minDistanceMeters
        if (dist < minDistanceMeters) {
            return;
        }

        // Prevent collinear 180-degree backtracking spikes
        if (pointsToAdd.length >= 1) {
            const prevCoord = pointsToAdd[pointsToAdd.length - 1];
            const prevLatLng = L.latLng(prevCoord[0], prevCoord[1]);
            const distFromPrev = prevLatLng.distanceTo(curLatLng);
            if (distFromPrev < minDistanceMeters) {
                return;
            }
        }

        pointsToAdd.push(coord);
        lastPoint = curLatLng;
    });

    return pointsToAdd;
};

/**
 * Live, fluid bi-directional centerline tracing preview using RoadNetworkGraph.
 * Connects seamlessly across junctions, turns, and multiple streets with A* routing!
 */
EnhancedCadastralMappingApp.prototype.onRoadMiddleMouseMove = function (latlng) {
    if (this.roadMiddleStep !== 2 || !this.roadMiddlePointA) return;

    try {
        if (!this._roadNetworkGraph || this._roadNetworkGraph.edges.length === 0) {
            this.updateRoadNetworkGraph();
        }

        const pathResult = this._roadNetworkGraph.findPath(this.roadMiddlePointA, latlng);
        if (!pathResult || !pathResult.coordinates || pathResult.coordinates.length < 2) return;

        const coords = pathResult.coordinates;
        // Ensure first point is strictly anchored at Point A
        coords[0] = [this.roadMiddlePointA.lng, this.roadMiddlePointA.lat];

        this.roadMiddleFinalSegment = turf.lineString(coords);
        const previewLatLngs = coords.map(c => [c[1], c[0]]);
        const segDistance = pathResult.lengthMeters.toFixed(1);

        // 1. Glowing Halo Layer
        if (this.roadMiddleHaloLayer) {
            this.roadMiddleHaloLayer.setLatLngs(previewLatLngs);
        } else {
            this.roadMiddleHaloLayer = L.polyline(previewLatLngs, {
                color: '#00bc8c',
                weight: 9,
                opacity: 0.35,
                interactive: false
            }).addTo(this.map);
        }

        // 2. High-Visibility Core Centerline Layer
        if (this.roadMiddlePreviewLayer) {
            this.roadMiddlePreviewLayer.setLatLngs(previewLatLngs);
        } else {
            this.roadMiddlePreviewLayer = L.polyline(previewLatLngs, {
                color: '#00e6a8',
                weight: 4,
                dashArray: '6, 6',
                opacity: 0.95,
                interactive: false
            }).addTo(this.map);
        }

        const chainedInfo = this.roadMiddleChainedCount > 0 ? ` [${this.roadMiddleChainedCount} chained]` : '';
        this.updateStatus(`🛣️ Tracing (${segDistance}m)${chainedInfo} → Click next corner/street, or click ✓ Finish.`);

    } catch (_) {
        // Suppress transient errors
    }
};

/**
 * Handle Point B click to commit street centerline tracing.
 * COMMITS THE PREVIEW PATH the user already sees — no recalculation!
 * This is the standard GIS "what you see is what you get" approach.
 */
EnhancedCadastralMappingApp.prototype.onRoadMiddlePointBClick = function (latlng) {
    if (this.roadMiddleStep !== 2 || !this.roadMiddlePointA) return;

    try {
        // Use the EXISTING preview path (roadMiddleFinalSegment) that was computed
        // by the last onRoadMiddleMouseMove call — this is what the user sees on screen.
        // Do NOT recalculate from scratch, because A* may hit iteration limits on long routes
        // and fall back to a straight line.
        if (this.roadMiddleFinalSegment &&
            this.roadMiddleFinalSegment.geometry &&
            this.roadMiddleFinalSegment.geometry.coordinates &&
            this.roadMiddleFinalSegment.geometry.coordinates.length >= 2) {

            const previewLength = turf.length(this.roadMiddleFinalSegment, { units: 'meters' });

            // Guard against accidental double click
            if (previewLength < 1.0) {
                this.updateStatus('⚠️ Segment too short (< 1m). Move further along the street before clicking.');
                return;
            }

            console.log(`[RoadMiddle] Committing preview path: ${this.roadMiddleFinalSegment.geometry.coordinates.length} vertices, ${previewLength.toFixed(1)}m`);
            this.generateRoadMiddleGeometry();
            return;
        }

        // Fallback: if no preview segment exists yet (e.g. user clicked very fast before mousemove),
        // compute the path now
        if (!this._roadNetworkGraph || this._roadNetworkGraph.edges.length === 0) {
            this.updateRoadNetworkGraph();
        }

        const pathResult = this._roadNetworkGraph.findPath(this.roadMiddlePointA, latlng);
        if (!pathResult || !pathResult.coordinates || pathResult.coordinates.length < 2) {
            this.updateStatus('⚠️ Could not compute path. Try clicking closer to a street.');
            return;
        }

        if (pathResult.lengthMeters < 1.0) {
            this.updateStatus('⚠️ Segment too short (< 1m). Move further along the street before clicking.');
            return;
        }

        const coords = pathResult.coordinates;
        coords[0] = [this.roadMiddlePointA.lng, this.roadMiddlePointA.lat];
        this.roadMiddleFinalSegment = turf.lineString(coords);

        this.generateRoadMiddleGeometry();

    } catch (err) {
        console.error('[RoadMiddle] Point B finalization error:', err);
    }
};

/**
 * Generate and programmatically inject road centerline nodes into the active boundary.
 * CONTINUOUS MULTI-STREET CHAINING: Promotes Point B to the new starting anchor (Point A),
 * updates visual layers, and keeps Middle Street Mode active!
 */
EnhancedCadastralMappingApp.prototype.generateRoadMiddleGeometry = function () {
    try {
        if (!this.roadMiddleFinalSegment) {
            this.updateStatus('⚠️ Could not generate centerline segment. Please try again.');
            return;
        }

        const rawCoords = this.roadMiddleFinalSegment.geometry.coordinates.map(c => [c[1], c[0]]);
        if (rawCoords.length === 0) return;

        // Clean, sanitize and deduplicate vertices to eliminate corner stacking and micro-nodes
        const pointsToAdd = this.cleanAndDeduplicateVertices(this.roadMiddleExistingDrawPoints, rawCoords, 0.4);

        if (pointsToAdd.length === 0) {
            console.log('[RoadMiddle] No new vertices needed (all coordinates deduplicated).');
            return;
        }

        // 1. Inject vertices into Leaflet.Draw handler safely
        if (this.adminBoundaryDrawHandler) {
            this.adminBoundaryDrawHandler.disable();
            this.adminBoundaryDrawHandler.enable();

            const origAllowIntersection = this.adminBoundaryDrawHandler.options.allowIntersection;
            const origDrawError = this.adminBoundaryDrawHandler.options.drawError;

            this.adminBoundaryDrawHandler.options.allowIntersection = true;
            this.adminBoundaryDrawHandler.options.drawError = false;

            // Restore previous manual vertices
            if (this.roadMiddleExistingDrawPoints && this.roadMiddleExistingDrawPoints.length > 0) {
                this.roadMiddleExistingDrawPoints.forEach(pt => {
                    this.adminBoundaryDrawHandler.addVertex(pt);
                });
            }

            console.log(`[RoadMiddle] Successfully injected ${pointsToAdd.length} street centerline vertices.`);

            pointsToAdd.forEach(coord => {
                const ll = L.latLng(coord[0], coord[1]);
                this.adminBoundaryDrawHandler.addVertex(ll);
                this.roadMiddleExistingDrawPoints.push(ll);
            });

            // Restore validation options
            this.adminBoundaryDrawHandler.options.allowIntersection = origAllowIntersection;
            this.adminBoundaryDrawHandler.options.drawError = origDrawError;

            // Keep draw handler disabled while in Middle Street mode so map clicks don't place raw manual nodes
            this.adminBoundaryDrawHandler.disable();
        } else {
            // Fallback: update array directly
            pointsToAdd.forEach(coord => {
                this.roadMiddleExistingDrawPoints.push(L.latLng(coord[0], coord[1]));
            });
        }

        // 2. Record segment in history for multi-step Undo
        const newAnchor = this.roadMiddleExistingDrawPoints[this.roadMiddleExistingDrawPoints.length - 1];

        this.roadMiddleSegmentHistory.push({
            points: pointsToAdd.map(c => L.latLng(c[0], c[1])),
            pointsAddedCount: pointsToAdd.length,
            previousAnchor: this.roadMiddlePointA,
            road: this.roadMiddleTargetRoad,
            roadGeometry: this.roadMiddleRoadGeometry
        });

        this.roadMiddleChainedCount++;

        // 3. Promote Point B (last injected vertex) to new Anchor (Point A)
        this.roadMiddlePointA = newAnchor;
        this.roadMiddlePointB = null;
        this.roadMiddleFinalSegment = null;

        // 4. Update Anchor Marker on map
        if (this.roadMiddlePointMarkers) {
            this.roadMiddlePointMarkers.forEach(m => this.map.removeLayer(m));
            this.roadMiddlePointMarkers = [];
        }

        if (newAnchor) {
            const anchorMarker = L.circleMarker(newAnchor, {
                radius: 7,
                fillColor: '#00bc8c',
                fillOpacity: 1,
                color: '#ffffff',
                weight: 2
            }).addTo(this.map);
            anchorMarker.bindTooltip(`Anchor #${this.roadMiddleChainedCount}`, { permanent: true, direction: 'top', className: 'road-middle-tooltip' });
            this.roadMiddlePointMarkers.push(anchorMarker);
        }

        // 5. Remove preview polylines
        if (this.roadMiddlePreviewLayer) {
            this.map.removeLayer(this.roadMiddlePreviewLayer);
            this.roadMiddlePreviewLayer = null;
        }
        if (this.roadMiddleHaloLayer) {
            this.map.removeLayer(this.roadMiddleHaloLayer);
            this.roadMiddleHaloLayer = null;
        }
        if (this.roadMiddleConnectionLine) {
            this.map.removeLayer(this.roadMiddleConnectionLine);
            this.roadMiddleConnectionLine = null;
        }

        // 6. Update frozen visual line with all points so far
        if (this.roadMiddleTempDrawLayer) {
            this.map.removeLayer(this.roadMiddleTempDrawLayer);
        }
        this.roadMiddleTempDrawLayer = L.polyline(this.roadMiddleExistingDrawPoints, {
            color: '#00bc8c',
            weight: 3,
            opacity: 0.75,
            dashArray: '5, 8'
        }).addTo(this.map);

        // 7. Split active road corridor at new Point A
        if (this.roadMiddleRoadGeometry && newAnchor) {
            const pt = turf.point([newAnchor.lng, newAnchor.lat]);
            const snap = turf.nearestPointOnLine(this.roadMiddleRoadGeometry, pt);
            const paths = this.splitOpenLineAtPoint(this.roadMiddleRoadGeometry, snap);
            this.roadMiddleForwardPath = paths.forward;
            this.roadMiddleBackwardPath = paths.backward;
        }

        // 8. STAY IN STEP 2 — Continuous Chaining Active!
        this.roadMiddleStep = 2;
        this.updateStatus(`✅ Street #${this.roadMiddleChainedCount} added! Move mouse along next street/intersection or click ✓ Finish.`);

    } catch (err) {
        console.error('[RoadMiddle] Generation error:', err);
        this.updateStatus('❌ Error generating road centerline: ' + err.message);
    }
};

/**
 * Restore manual drawing if Middle Street mode was cancelled without injecting geometry.
 */
EnhancedCadastralMappingApp.prototype.restoreManualDrawingAfterRoadMiddle = function () {
    const savedPoints = [...(this.roadMiddleExistingDrawPoints || [])];
    this.clearRoadMiddleMode();

    if (savedPoints.length > 0 && this.adminBoundaryDrawHandler) {
        this.adminBoundaryDrawHandler.disable();
        this.adminBoundaryDrawHandler.enable();
        savedPoints.forEach(pt => this.adminBoundaryDrawHandler.addVertex(pt));
    } else if (this.adminBoundaryDrawHandler) {
        this.adminBoundaryDrawHandler.enable();
    }
};

/**
 * Clear and reset Road Middle Mode — removes all temporary layers, markers, and event listeners.
 */
EnhancedCadastralMappingApp.prototype.clearRoadMiddleMode = function () {
    this.roadMiddleBoundaryMode = false;
    this.roadMiddleStep = 0;

    const btn = document.getElementById('boundaryDrawRoadMiddle');
    if (btn) btn.classList.remove('active');

    // Remove preview layers
    if (this.roadMiddlePreviewLayer) {
        this.map.removeLayer(this.roadMiddlePreviewLayer);
        this.roadMiddlePreviewLayer = null;
    }
    if (this.roadMiddleHaloLayer) {
        this.map.removeLayer(this.roadMiddleHaloLayer);
        this.roadMiddleHaloLayer = null;
    }
    if (this.roadMiddleConnectionLine) {
        this.map.removeLayer(this.roadMiddleConnectionLine);
        this.roadMiddleConnectionLine = null;
    }

    // Remove point markers
    if (this.roadMiddlePointMarkers) {
        this.roadMiddlePointMarkers.forEach(m => this.map.removeLayer(m));
        this.roadMiddlePointMarkers = [];
    }

    // Remove event handlers
    if (this.roadMiddleMouseMoveHandler) {
        this.map.off('mousemove', this.roadMiddleMouseMoveHandler);
        this.roadMiddleMouseMoveHandler = null;
    }
    if (this.roadMiddleMoveEndHandler) {
        this.map.off('moveend', this.roadMiddleMoveEndHandler);
        this.map.off('zoomend', this.roadMiddleMoveEndHandler);
        this.roadMiddleMoveEndHandler = null;
    }
    if (this._roadMiddleMoveEndTimeout) {
        clearTimeout(this._roadMiddleMoveEndTimeout);
        this._roadMiddleMoveEndTimeout = null;
    }
    if (this.roadMiddleMapClickHandler) {
        this.map.off('click', this.roadMiddleMapClickHandler);
        this.roadMiddleMapClickHandler = null;
    }
    if (this.roadMiddleKeyDownHandler) {
        document.removeEventListener('keydown', this.roadMiddleKeyDownHandler);
        this.roadMiddleKeyDownHandler = null;
    }

    // Remove frozen draw visualization
    if (this.roadMiddleTempDrawLayer) {
        this.map.removeLayer(this.roadMiddleTempDrawLayer);
        this.roadMiddleTempDrawLayer = null;
    }
    if (this.roadMiddleTempMarkers) {
        this.roadMiddleTempMarkers.forEach(m => this.map.removeLayer(m));
        this.roadMiddleTempMarkers = null;
    }

    // Cancel any active in-flight Overpass request
    if (this._activeOverpassAbortController) {
        try { this._activeOverpassAbortController.abort(); } catch (_) { }
        this._activeOverpassAbortController = null;
    }

    // Clean up Overpass road visualization on map (remove polylines)
    this.clearOverpassRoadLayers();

    // Reset internal drawing session state
    this.roadMiddleExistingDrawPoints = [];
    this.roadMiddleTargetRoad = null;
    this.roadMiddleRoadGeometry = null;
    this.roadMiddlePointA = null;
    this.roadMiddlePointB = null;
    this.roadMiddleForwardPath = null;
    this.roadMiddleBackwardPath = null;
    this.roadMiddleFinalSegment = null;
    this._overpassFetching = false;
    this.roadMiddleActivePath = null;
    this.roadMiddleSegmentHistory = [];
    this.roadMiddleChainedCount = 0;

    // DO NOT wipe this._overpassRoadCache or this._queriedOverpassBBoxes!
    // Keeping cache alive makes activating Middle Street mode instantaneous (0ms)!

    // Restore local road layer styles
    if (this.osmRoadData) {
        this.osmRoadData.forEach(road => {
            if (road.layer) {
                road.layer.off('mouseover');
                road.layer.off('mouseout');
                if (typeof this.getRoadColor === 'function') {
                    road.layer.setStyle({ color: this.getRoadColor(road), weight: 3, dashArray: null });
                } else {
                    road.layer.setStyle({ color: '#3498db', weight: 3, dashArray: null });
                }
            }
        });
    }
};

// ==================== FRONTIÈRE BOUNDARY STREETS GENERATOR ====================

/**
 * Open the Frontière Streets configuration modal for the specified boundary.
 *
 * @param {string|number} [boundaryId] - Optional boundary ID (defaults to this.selectedBoundaryId)
 */
EnhancedCadastralMappingApp.prototype.openFrontierStreetsModal = function (boundaryId) {
    if (!this.adminBoundaryData || this.adminBoundaryData.length === 0) {
        this.updateStatus('⚠️ No boundaries available. Please import or draw a boundary first.', true);
        alert('No administrative boundaries found. Please import or draw a boundary first.');
        return;
    }

    let targetId = (boundaryId !== undefined && boundaryId !== null) ? boundaryId : this.selectedBoundaryId;
    let boundary = targetId ? this.adminBoundaryData.find(b => String(b.id) === String(targetId)) : null;

    // If no boundary is currently selected:
    // Case A: Only 1 boundary exists -> auto-select it!
    if (!boundary && this.adminBoundaryData.length === 1) {
        boundary = this.adminBoundaryData[0];
        targetId = boundary.id;
        this.selectBoundary(targetId);
    }

    // Case B: Multiple boundaries exist -> default to the first one if none selected
    if (!boundary && this.adminBoundaryData.length > 0) {
        boundary = this.adminBoundaryData[0];
        targetId = boundary.id;
        this.selectBoundary(targetId);
    }

    if (!boundary) {
        this.updateStatus('⚠️ Please select an administrative boundary first.', true);
        alert('Please select a boundary on the map or from the list first.');
        return;
    }

    const modal = document.getElementById('frontierStreetsModal');
    const nameEl = document.getElementById('frontierModalBoundaryName');
    const prefixInput = document.getElementById('frontierNamePrefix');

    if (nameEl) {
        if (this.adminBoundaryData.length > 1) {
            // Show a dropdown so user can pick which boundary
            nameEl.innerHTML = '';
            const select = document.createElement('select');
            select.id = 'frontierBoundarySelectDropdown';
            select.style.cssText = 'width: 100%; padding: 6px 10px; font-size: 12px; font-weight: 600; color: #1e293b; border: 1px solid #cbd5e1; border-radius: 6px; background: #ffffff; outline: none; cursor: pointer;';

            this.adminBoundaryData.forEach(b => {
                const opt = document.createElement('option');
                opt.value = String(b.id);
                opt.textContent = `${b.name || 'Unnamed'} (L${b.level || '?'}, #${b.id})`;
                if (String(b.id) === String(boundary.id)) opt.selected = true;
                select.appendChild(opt);
            });

            select.addEventListener('change', (e) => {
                const newId = e.target.value;
                const newB = this.adminBoundaryData.find(b => String(b.id) === String(newId));
                if (newB) {
                    if (modal) modal.dataset.targetBoundaryId = String(newB.id);
                    if (prefixInput && newB.name) {
                        prefixInput.value = `Rue Frontière ${newB.name}`;
                    }
                    this.selectBoundary(newB.id);
                }
            });

            nameEl.appendChild(select);
        } else {
            nameEl.textContent = `${boundary.name || 'Unnamed Boundary'} (Level ${boundary.level || '?'}, ID: ${boundary.id})`;
        }
    }

    if (prefixInput && boundary.name) {
        prefixInput.value = `Rue Frontière ${boundary.name}`;
    }

    if (modal) {
        modal.style.display = 'flex';
        modal.dataset.targetBoundaryId = String(boundary.id);
    }
};

/**
 * Close the Frontière Streets configuration modal.
 */
EnhancedCadastralMappingApp.prototype.closeFrontierStreetsModal = function () {
    const modal = document.getElementById('frontierStreetsModal');
    if (modal) {
        modal.style.display = 'none';
        delete modal.dataset.targetBoundaryId;
    }
};

/**
 * Reverse geocodes an array of generated frontier streets using Yandex to capture
 * their real-world street names (e.g. Avenue, Rue, Boulevard, etc.).
 *
 * @param {Array<Object>} frontierRoads - Array of roadData objects
 * @returns {Promise<number>} - Count of successfully named streets
 */
EnhancedCadastralMappingApp.prototype.geocodeFrontierStreets = async function (frontierRoads) {
    if (!frontierRoads || frontierRoads.length === 0) return 0;

    // Ensure API keys exist
    if (!this.yandexApiKeys || this.yandexApiKeys.length === 0) {
        this.yandexApiKeys = ['0b804f1d-8ce2-4998-9cc5-1a9ceb4b90df'];
        this.currentYandexApiKeyIndex = 0;
        this.yandexApiRequestCount = 0;
        this.yandexApiRequestLimit = 50;
    }

    // Build complete context of all roads to avoid:
    // Use this.osmRoadData directly — frontierRoads have already been pushed into it
    // by registerFrontierStreetsInOsmData() before this function is called.
    // This includes existing OSM roads + all sibling generated frontier street segments.
    const allContextRoads = this.osmRoadData || [];

    let successCount = 0;
    const total = frontierRoads.length;

    for (let i = 0; i < total; i++) {
        const road = frontierRoads[i];
        if (!road || !road.nodes || road.nodes.length < 2) continue;

        // Context roads to avoid = all roads except THIS specific road segment
        const otherRoads = allContextRoads.filter(r => r !== road && r.osmId !== road.osmId && r.id !== road.id);

        // ──────────────────────────────────────────────────────────────────────
        // DIRECTION-AWARE FILTERING FOR FRONTIER STREETS
        // ──────────────────────────────────────────────────────────────────────
        // The frontier street is a CLONE running parallel to the real boundary street.
        // We WANT to capture the name of the parallel real street (e.g. "Rue PA14-02").
        // We must ONLY avoid perpendicular/intersecting streets (e.g. "Rue PA14-19")
        // that cross the boundary at intersections.
        //
        // Strategy:
        //   1. Compute the bearing (direction) of THIS frontier segment
        //   2. For each nearby road, compute its bearing
        //   3. If the angle difference is small (< 35°) → road is PARALLEL → EXCLUDE from avoidance
        //   4. If the angle difference is large (35°-145°) → road is PERPENDICULAR → INCLUDE in avoidance
        // ──────────────────────────────────────────────────────────────────────

        // Compute bearing of a road from first to last node (simplified equirectangular)
        const computeBearing = (nodes) => {
            if (!nodes || nodes.length < 2) return null;
            const first = nodes[0];
            const last = nodes[nodes.length - 1];
            const dLat = last.lat - first.lat;
            const dLon = (last.lon - first.lon) * Math.cos(first.lat * Math.PI / 180);
            return (Math.atan2(dLon, dLat) * 180 / Math.PI + 360) % 360;
        };

        const frontierBearing = computeBearing(road.nodes);

        // Filter: only keep roads that are NOT parallel to this frontier segment
        const perpendicularRoadsToAvoid = otherRoads.filter(r => {
            if (!r.nodes || r.nodes.length < 2) return false;
            const otherBearing = computeBearing(r.nodes);
            if (otherBearing === null || frontierBearing === null) return true; // Can't compute → keep as hostile

            // Minimum angle between two bearings (handles wraparound)
            let angleDiff = Math.abs(frontierBearing - otherBearing) % 360;
            if (angleDiff > 180) angleDiff = 360 - angleDiff;

            // Parallel: angle < 35° or anti-parallel (> 145°) → EXCLUDE (we want their name!)
            // Perpendicular/intersecting: angle between 35° and 145° → INCLUDE (avoid them)
            const isParallel = angleDiff < 35 || angleDiff > 145;
            if (isParallel) {
                console.log(`[FrontierAvoidance]   ↔️ PARALLEL (exempt): "${r.name || 'Unnamed'}" angle=${angleDiff.toFixed(1)}°`);
            }
            return !isParallel;
        });

        console.log(`[FrontierAvoidance] Segment ${i + 1}/${total} (#${road.osmId}): ${otherRoads.length} nearby roads → ${perpendicularRoadsToAvoid.length} perpendicular threats (${otherRoads.length - perpendicularRoadsToAvoid.length} parallel exempted)`);

        // USE CLEARANCE SCANNING WITH ONLY PERPENDICULAR ROADS AS THREATS
        let sampleLat, sampleLon;
        let scanInfo = '';

        if (typeof this.calculateRoadPointAtPercentage === 'function' && perpendicularRoadsToAvoid.length > 0) {
            const optimalPoint = this.calculateRoadPointAtPercentage(
                road.nodes,
                0.38,
                perpendicularRoadsToAvoid,
                road.name
            );
            sampleLat = optimalPoint.lat;
            sampleLon = optimalPoint.lon;
            const chosenPct = (optimalPoint.newPercent || 38).toFixed(0);
            scanInfo = ` (at ${chosenPct}% clearance from intersections)`;
            console.log(`[FrontierAvoidance] Segment ${i + 1}/${total} (#${road.osmId}): Optimal safe point at ${chosenPct}% (lat: ${sampleLat.toFixed(6)}, lon: ${sampleLon.toFixed(6)})`);
        } else {
            // No perpendicular threats or no avoidance function → use 38% distance point
            if (typeof this.getPointAtPercentage === 'function' && road.nodes.length >= 2) {
                // Build segments for accurate 38% distance interpolation
                let totalDist = 0;
                const segs = [];
                for (let s = 0; s < road.nodes.length - 1; s++) {
                    const n1 = road.nodes[s], n2 = road.nodes[s + 1];
                    const d = this.calculateDistance(n1.lat, n1.lon, n2.lat, n2.lon);
                    segs.push({ start: n1, end: n2, distance: d, cumulativeDistance: totalDist });
                    totalDist += d;
                }
                const pt = this.getPointAtPercentage(segs, totalDist, 0.38);
                if (pt) {
                    sampleLat = pt.lat;
                    sampleLon = pt.lon;
                } else {
                    sampleLat = road.lat;
                    sampleLon = road.lon;
                }
            } else {
                sampleLat = road.lat;
                sampleLon = road.lon;
            }
            scanInfo = ' (at 38% distance, no perpendicular threats)';
            console.log(`[FrontierAvoidance] Segment ${i + 1}/${total} (#${road.osmId}): No perpendicular threats, using 38% distance point`);
        }

        if (!sampleLat || !sampleLon) continue;

        // Synchronize road's representative center to the optimal avoidance point
        road.lat = sampleLat;
        road.lon = sampleLon;

        const currentKey = this.yandexApiKeys[this.currentYandexApiKeyIndex];
        const proxyUrl = `/api/geocode?apikey=${encodeURIComponent(currentKey)}&lat=${sampleLat}&lng=${sampleLon}`;

        try {
            this.updateStatus(`🎯 Yandex Geocoding frontier street ${i + 1}/${total}${scanInfo}...`);

            let response = await fetch(proxyUrl);
            let data = null;

            if (response.ok) {
                data = await response.json();
            } else {
                // Fallback to direct Yandex API URL if server proxy returns an error
                const directUrl = `https://geocode-maps.yandex.ru/1.x/?apikey=${encodeURIComponent(currentKey)}&geocode=${sampleLon},${sampleLat}&format=json&kind=street&results=1`;
                const directRes = await fetch(directUrl);
                if (directRes.ok) {
                    data = await directRes.json();
                }
            }

            if (data) {
                const featureMember = data?.response?.GeoObjectCollection?.featureMember;
                if (featureMember && featureMember.length > 0) {
                    const geoObj = featureMember[0]?.GeoObject;
                    const realStreetName = (geoObj?.name || geoObj?.description || '').trim();

                    if (realStreetName && realStreetName.toLowerCase() !== 'unknown' && realStreetName !== 'Unnamed Road') {
                        // Apply captured real street name
                        road.name = realStreetName;
                        road.yandexStreetName = realStreetName;
                        road.osmOriginalName = realStreetName;
                        if (road.tags) {
                            road.tags.name = realStreetName;
                        }
                        if (road.originalTags) {
                            road.originalTags.name = realStreetName;
                        }

                        // Update Leaflet Hit Area Tooltip & Popup
                        if (road.hitArea) {
                            road.hitArea.unbindTooltip();
                            road.hitArea.bindTooltip(realStreetName, {
                                permanent: false,
                                sticky: true,
                                direction: 'top',
                                className: 'road-tooltip',
                                opacity: 0.9,
                                offset: [0, -10]
                            });

                            const lineColor = '#27ae60';
                            road.hitArea.setPopupContent(`
                                <div style="font-size: 13px;">
                                    <strong>${road.name}</strong><br>
                                    <small>Type: ${road.type}</small><br>
                                    <small>ID: ${road.osmId}</small><br>
                                    <small>Status: ✅ Named (Yandex + Avoidance)</small><br>
                                    <small style="color: ${lineColor};">● Green (has name)</small>
                                </div>
                            `);
                        }

                        // Update polyline style
                        if (road.polyline) {
                            if (road.polyline.originalStyle) {
                                road.polyline.originalStyle.color = '#27ae60';
                            }
                            if (!road.selected) {
                                road.polyline.setStyle({ color: '#27ae60' });
                            }
                        }

                        successCount++;
                        console.log(`[FrontierStreets] ✅ Captured real street name for segment #${road.osmId}: "${realStreetName}"`);
                    }
                }
            }

            // Key rotation handling
            this.yandexApiRequestCount++;
            if (this.yandexApiRequestCount >= this.yandexApiRequestLimit) {
                this.currentYandexApiKeyIndex = (this.currentYandexApiKeyIndex + 1) % this.yandexApiKeys.length;
                this.yandexApiRequestCount = 0;
            }

            // Friendly delay between geocode requests (120ms)
            if (i < total - 1) {
                await new Promise(r => setTimeout(r, 120));
            }

        } catch (err) {
            console.warn(`[FrontierStreets] Failed to reverse geocode frontier street #${road.osmId}:`, err);
        }
    }

    console.log(`[FrontierStreets] Finished geocoding with avoidance. ${successCount}/${total} frontier streets assigned real names.`);
    return successCount;
};

/**
 * Automatically merges contiguous frontier street segments that share the exact same
 * captured real-world street name into single, continuous OSM street ways.
 *
 * @param {Array<Object>} frontierRoads - Array of roadData objects in sequential boundary perimeter order
 * @param {Object} boundary - The administrative boundary object
 * @returns {Array<Object>} - Array of merged roadData objects (without duplicate segments)
 */
EnhancedCadastralMappingApp.prototype.mergeContiguousFrontierStreets = function (frontierRoads, boundary) {
    if (!frontierRoads || frontierRoads.length <= 1) return frontierRoads || [];

    console.log(`[FrontierMerge] Evaluating ${frontierRoads.length} frontier segments for same-name contiguous merging...`);

    const N = frontierRoads.length;

    // Helper: Check topological connection between roadA's last node and roadB's first node
    const areConnected = (roadA, roadB) => {
        if (!roadA || !roadB || !roadA.nodes || !roadB.nodes || roadA.nodes.length === 0 || roadB.nodes.length === 0) return false;
        const lastNode = roadA.nodes[roadA.nodes.length - 1];
        const firstNode = roadB.nodes[0];
        if (lastNode.id !== undefined && firstNode.id !== undefined && lastNode.id === firstNode.id) {
            return true;
        }
        if (typeof this.calculateDistance === 'function') {
            const dist = this.calculateDistance(lastNode.lat, lastNode.lon, firstNode.lat, firstNode.lon);
            return dist < 0.4;
        }
        return false;
    };

    const isValidName = (name) => {
        const s = (name || '').trim();
        return s !== '' && s.toLowerCase() !== 'unknown' && s.toLowerCase() !== 'unnamed road';
    };

    // ──────────────────────────────────────────────────────────────────────────
    // STEP 1: SANDWICH / OUTLIER HEALING (A - B - A Bridge Pattern)
    // When 3 consecutive connected segments have:
    //   - Start segment: Name A
    //   - Middle segment: Name B (different name / misidentified by geocoding)
    //   - End segment: Name A
    // The middle segment caught a wrong name by mistake.
    // Correct middle segment's name to Name A so they unify into 1 continuous street.
    // ──────────────────────────────────────────────────────────────────────────
    if (N >= 3) {
        let healedAny = true;
        let pass = 0;
        while (healedAny && pass < 3) {
            healedAny = false;
            pass++;

            for (let i = 0; i < N; i++) {
                const prevIdx = (i - 1 + N) % N;
                const nextIdx = (i + 1) % N;

                const prevRoad = frontierRoads[prevIdx];
                const currRoad = frontierRoads[i];
                const nextRoad = frontierRoads[nextIdx];

                const prevName = (prevRoad.name || '').trim();
                const currName = (currRoad.name || '').trim();
                const nextName = (nextRoad.name || '').trim();

                // Check: Start and End have identical valid street names, but Middle has a different name
                if (isValidName(prevName) && prevName === nextName && currName !== prevName) {
                    // Check: Continuous connection: prev -> curr -> next along the boundary ring
                    if (areConnected(prevRoad, currRoad) && areConnected(currRoad, nextRoad)) {
                        console.log(`[FrontierMerge] 🩹 Healed sandwich outlier segment #${currRoad.osmId || currRoad.id}: "${currName}" -> "${prevName}" (between #${prevRoad.osmId || prevRoad.id} and #${nextRoad.osmId || nextRoad.id})`);
                        currRoad.name = prevName;
                        currRoad.osmOriginalName = prevName;
                        if (currRoad.tags) currRoad.tags.name = prevName;
                        healedAny = true;
                    }
                }
            }
        }
    }

    // ──────────────────────────────────────────────────────────────────────────
    // STEP 2: Group sequential segments that have the exact same name and are connected
    // ──────────────────────────────────────────────────────────────────────────
    const groups = [];
    let currentGroup = [frontierRoads[0]];

    for (let i = 1; i < frontierRoads.length; i++) {
        const prevRoad = currentGroup[currentGroup.length - 1];
        const currRoad = frontierRoads[i];

        const prevName = (prevRoad.name || '').trim();
        const currName = (currRoad.name || '').trim();

        // Check if names match (and are valid names)
        const sameName = (prevName === currName) && isValidName(prevName);
        const isConnected = areConnected(prevRoad, currRoad);

        if (sameName && isConnected) {
            currentGroup.push(currRoad);
        } else {
            groups.push(currentGroup);
            currentGroup = [currRoad];
        }
    }
    if (currentGroup.length > 0) {
        groups.push(currentGroup);
    }

    // ──────────────────────────────────────────────────────────────────────────
    // STEP 3: Check closed ring wrap-around: if first group and last group share the same name and are connected
    // ──────────────────────────────────────────────────────────────────────────
    if (groups.length > 1) {
        const firstGroup = groups[0];
        const lastGroup = groups[groups.length - 1];
        const firstName = (firstGroup[0].name || '').trim();
        const lastName = (lastGroup[0].name || '').trim();

        if (firstName === lastName && isValidName(firstName)) {
            const firstStartRoad = firstGroup[0];
            const lastEndRoad = lastGroup[lastGroup.length - 1];
            const isRingConnected = areConnected(lastEndRoad, firstStartRoad);

            if (isRingConnected) {
                // Merge lastGroup onto the front of firstGroup
                const popped = groups.pop();
                groups[0] = [...popped, ...firstGroup];
            }
        }
    }

    const mergedRoads = [];

    // 3. Process each group and merge nodes
    groups.forEach((group) => {
        if (group.length === 1) {
            mergedRoads.push(group[0]);
            return;
        }

        // Multiple segments to merge into the first road in the group
        const mainRoad = group[0];
        console.log(`[FrontierMerge] 🔗 Merging ${group.length} consecutive segments of "${mainRoad.name}" (IDs: ${group.map(r => r.osmId).join(', ')})`);

        // Combine nodes without duplicate junction points
        const combinedNodes = [...mainRoad.nodes];
        for (let k = 1; k < group.length; k++) {
            const subRoad = group[k];
            // Slice off first node since it is shared with the previous road's end node
            combinedNodes.push(...subRoad.nodes.slice(1));

            // Remove subRoad from this.osmRoadData
            const osmIdx = this.osmRoadData.indexOf(subRoad);
            if (osmIdx !== -1) {
                this.osmRoadData.splice(osmIdx, 1);
            }

            // Remove subRoad's Leaflet layers from the osmRoadLayer group (where they were added)
            // Layers are added to this.osmRoadLayer, NOT directly to this.map
            if (subRoad.polyline) {
                if (this.osmRoadLayer && this.osmRoadLayer.hasLayer(subRoad.polyline)) {
                    this.osmRoadLayer.removeLayer(subRoad.polyline);
                } else if (this.map && this.map.hasLayer(subRoad.polyline)) {
                    this.map.removeLayer(subRoad.polyline);
                }
            }
            if (subRoad.hitArea) {
                if (this.osmRoadLayer && this.osmRoadLayer.hasLayer(subRoad.hitArea)) {
                    this.osmRoadLayer.removeLayer(subRoad.hitArea);
                } else if (this.map && this.map.hasLayer(subRoad.hitArea)) {
                    this.map.removeLayer(subRoad.hitArea);
                }
            }

            // Remove subRoad from this.osmRoadMarkers tracking array
            if (this.osmRoadMarkers) {
                const markerIdx = this.osmRoadMarkers.findIndex(m => m.roadData === subRoad);
                if (markerIdx !== -1) {
                    this.osmRoadMarkers.splice(markerIdx, 1);
                }
            }

            // Null out references to prevent ghost interactions
            subRoad.polyline = null;
            subRoad.hitArea = null;
        }

        // Update mainRoad with combined nodes
        mainRoad.nodes = combinedNodes;

        // Recalculate polyline and hitArea coordinates on the map
        const latlngs = combinedNodes.map(n => [n.lat, n.lon]);
        if (mainRoad.polyline) {
            mainRoad.polyline.setLatLngs(latlngs);
        }
        if (mainRoad.hitArea) {
            mainRoad.hitArea.setLatLngs(latlngs);
        }

        // Recalculate representative center (lat/lon) at 38% distance of the merged road
        if (typeof this.getPointAtPercentage === 'function' && typeof this.calculateDistance === 'function' && combinedNodes.length >= 2) {
            let totalDist = 0;
            const segs = [];
            for (let s = 0; s < combinedNodes.length - 1; s++) {
                const n1 = combinedNodes[s], n2 = combinedNodes[s + 1];
                const d = this.calculateDistance(n1.lat, n1.lon, n2.lat, n2.lon);
                segs.push({ start: n1, end: n2, distance: d, cumulativeDistance: totalDist });
                totalDist += d;
            }
            const pt = this.getPointAtPercentage(segs, totalDist, 0.38);
            if (pt) {
                mainRoad.lat = pt.lat;
                mainRoad.lon = pt.lon;
            }
        }

        mergedRoads.push(mainRoad);
    });

    console.log(`[FrontierMerge] ✅ Successfully merged ${frontierRoads.length} segments into ${mergedRoads.length} clean unique street ways!`);
    return mergedRoads;
};

/**
 * Generate connected OpenStreetMap boundary streets running parallel (0.5 meter offset)
 * along the perimeter of the specified administrative boundary.
 *
 * @param {string|number} [boundaryId] - The ID of the boundary
 * @param {Object} [customOptions] - Optional configuration overrides
 * @returns {Promise<Array<Object>>} - Array of generated road objects
 */
EnhancedCadastralMappingApp.prototype.generateFrontierStreetsForBoundary = async function (boundaryId, customOptions) {
    const targetId = (boundaryId !== undefined && boundaryId !== null) ? boundaryId : this.selectedBoundaryId;
    const boundary = this.adminBoundaryData ? this.adminBoundaryData.find(b => String(b.id) === String(targetId)) : null;

    if (!boundary || !boundary.coordinates) {
        this.updateStatus('❌ Cannot generate streets: Selected boundary has no coordinates.', true);
        return [];
    }

    const options = Object.assign({
        offsetMeters: 0.5,           // exactly 0.5 meter offset
        side: 'inward',              // 'inward' (inside polygon), 'outward', or 'center' (0m)
        highwayType: 'residential',
        namePrefix: 'Rue Frontière',
        minSegmentLength: 25.0,      // min meters before creating a new corner split
        maxSegmentLength: 180.0,     // max meters along a curve before subdividing into next street
        cornerAngleThreshold: 22.0,  // degrees deflection to detect a street corner
        switchToRoadMode: true,
        autoGeocode: true            // Auto-capture real street names via Yandex Reverse Geocoding
    }, customOptions || {});

    this.updateStatus(`🛣️ Generating Frontière streets (offset: ${options.offsetMeters}m, side: ${options.side})...`);

    // 1. Extract outer coordinate ring: Array of [lng, lat]
    const outerRing = this.extractOuterRingCoordinates(boundary.coordinates);
    if (!outerRing || outerRing.length < 3) {
        this.updateStatus('❌ Error: Boundary geometry is degenerate or invalid.', true);
        return [];
    }

    // 2. Compute the 0.5-meter offset contour
    const offsetRing = this.computeContourOffsetRing(outerRing, options.offsetMeters, options.side);
    if (!offsetRing || offsetRing.length < 3) {
        this.updateStatus('❌ Error: Could not compute offset contour for boundary.', true);
        return [];
    }

    // 3. Segment the offset contour into multiple connected street coordinate arrays
    const streetSegments = this.segmentOffsetRingIntoStreets(offsetRing, options);
    if (!streetSegments || streetSegments.length === 0) {
        this.updateStatus('❌ Error: Failed to segment perimeter into streets.', true);
        return [];
    }

    // 4. Register connected street ways into OSM Road Data & render on map
    const createdRoads = this.registerFrontierStreetsInOsmData(streetSegments, boundary, options);

    // 5. Update UI counters and table
    this.updateOSMRoadCount();
    this.updateOSMRoadTable();
    try {
        if (typeof this.updateAllRoadColors === 'function') {
            this.updateAllRoadColors();
        }
    } catch (e) {
        console.warn('[FrontierStreets] updateAllRoadColors warning:', e);
    }

    const boundaryName = boundary.name || `Boundary #${boundary.id}`;

    let finalRoads = createdRoads;

    // 6. Reverse geocode real street names using Yandex if enabled
    if (options.autoGeocode && createdRoads.length > 0) {
        this.updateStatus(`🎯 Auto-capturing real street names with Yandex for ${createdRoads.length} frontier segments...`);
        const namedCount = await this.geocodeFrontierStreets(createdRoads);

        // 6b. POST-GEOCODING AUTO-MERGE: Merge contiguous segments with the same street name!
        if (typeof this.mergeContiguousFrontierStreets === 'function') {
            finalRoads = this.mergeContiguousFrontierStreets(createdRoads, boundary);
        }

        this.updateOSMRoadCount();
        this.updateOSMRoadTable();
        try {
            if (typeof this.updateAllRoadColors === 'function') {
                this.updateAllRoadColors();
            }
        } catch (e) {
            console.warn('[FrontierStreets] updateAllRoadColors warning:', e);
        }
        this.updateStatus(`✅ Generated ${finalRoads.length} unique Frontière streets (${namedCount} named via Yandex) around "${boundaryName}"!`);
    } else {
        this.updateStatus(`✅ Successfully generated ${createdRoads.length} connected Frontière streets (0.5m offset) around "${boundaryName}"!`);
    }

    // 7. Switch to OSM Road Panel if requested
    if (options.switchToRoadMode) {
        if (!this.osmRoadMode) {
            this.toggleOSMRoadMode();
        }
    }

    // 8. Update topological graph
    if (typeof this.updateRoadNetworkGraph === 'function') {
        this.updateRoadNetworkGraph();
    }

    return finalRoads;
};

/**
 * Helper to extract a normalized outer coordinate ring as an array of [lng, lat].
 * Handles Leaflet LatLng arrays, nested arrays, and GeoJSON formats.
 *
 * @param {*} rawCoords - Raw coordinates in any format
 * @returns {Array<[number, number]>|null} - Array of [lng, lat]
 */
EnhancedCadastralMappingApp.prototype.extractOuterRingCoordinates = function (rawCoords) {
    if (!rawCoords) return null;

    let ring = null;
    if (typeof this.convertToTurfPolygonCoords === 'function') {
        const turfPolys = this.convertToTurfPolygonCoords(rawCoords);
        if (turfPolys && turfPolys[0] && turfPolys[0].length >= 3) {
            ring = turfPolys[0];
        }
    }

    if (!ring) {
        const findOuter = (coords) => {
            if (!Array.isArray(coords) || coords.length === 0) return [];
            if (coords[0] && typeof coords[0] === 'object' && coords[0].lat !== undefined) {
                return coords.map(c => [Number(c.lng !== undefined ? c.lng : c.lon), Number(c.lat)]);
            }
            if (Array.isArray(coords[0])) {
                if (typeof coords[0][0] === 'number' && typeof coords[0][1] === 'number') {
                    const a = Number(coords[0][0]);
                    const b = Number(coords[0][1]);
                    if (Math.abs(a) <= 90 && Math.abs(b) > 90) {
                        return coords.map(c => [Number(c[1]), Number(c[0])]);
                    }
                    if (Math.abs(b) <= 90 && Math.abs(a) > 90) {
                        return coords.map(c => [Number(c[0]), Number(c[1])]);
                    }
                    return coords.map(c => [Number(c[1]), Number(c[0])]);
                }
                return findOuter(coords[0]);
            }
            return [];
        };
        ring = findOuter(rawCoords);
    }

    if (!ring || ring.length < 3) return null;

    // Filter consecutive duplicate coordinates
    const cleanRing = [];
    for (let i = 0; i < ring.length; i++) {
        const curr = ring[i];
        if (cleanRing.length === 0) {
            cleanRing.push(curr);
        } else {
            const last = cleanRing[cleanRing.length - 1];
            if (Math.abs(curr[0] - last[0]) > 0.0000005 || Math.abs(curr[1] - last[1]) > 0.0000005) {
                cleanRing.push(curr);
            }
        }
    }

    // Close ring if not closed
    if (cleanRing.length >= 3) {
        const first = cleanRing[0];
        const last = cleanRing[cleanRing.length - 1];
        if (first[0] !== last[0] || first[1] !== last[1]) {
            cleanRing.push([first[0], first[1]]);
        }
    }

    return cleanRing.length >= 4 ? cleanRing : null;
};

/**
 * Compute the 0.5-meter parallel offset contour ring around a polygon boundary.
 *
 * @param {Array<[number, number]>} outerRing - Closed array of [lng, lat]
 * @param {number} offsetMeters - Offset distance in meters (e.g. 0.5)
 * @param {string} side - 'inward', 'outward', or 'center'
 * @returns {Array<[number, number]>} - Offset closed ring coordinates [lng, lat]
 */
EnhancedCadastralMappingApp.prototype.computeContourOffsetRing = function (outerRing, offsetMeters, side) {
    if (!outerRing || outerRing.length < 4) return null;
    if (side === 'center' || offsetMeters === 0) {
        return outerRing.slice();
    }

    const distKm = (offsetMeters !== undefined ? offsetMeters : 0.5) / 1000.0;
    const bufferDistKm = (side === 'outward') ? distKm : -distKm;

    // Method 1: Turf.buffer on Polygon
    try {
        const poly = turf.polygon([outerRing]);
        const buffered = turf.buffer(poly, bufferDistKm, { units: 'kilometers' });

        if (buffered && buffered.geometry) {
            let coords = null;
            if (buffered.geometry.type === 'Polygon') {
                coords = buffered.geometry.coordinates[0];
            } else if (buffered.geometry.type === 'MultiPolygon' && buffered.geometry.coordinates.length > 0) {
                // Pick largest polygon by area
                let maxArea = -1;
                buffered.geometry.coordinates.forEach(polyCoords => {
                    const subPoly = turf.polygon(polyCoords);
                    const a = turf.area(subPoly);
                    if (a > maxArea) {
                        maxArea = a;
                        coords = polyCoords[0];
                    }
                });
            }

            if (coords && coords.length >= 4) {
                // Close if needed
                const f = coords[0];
                const l = coords[coords.length - 1];
                if (f[0] !== l[0] || f[1] !== l[1]) {
                    coords.push([f[0], f[1]]);
                }
                return coords;
            }
        }
    } catch (e) {
        console.warn('[FrontierStreets] Turf buffer failed, falling back to lineOffset:', e);
    }

    // Method 2: Fallback using turf.lineOffset on closed LineString
    try {
        const line = turf.lineString(outerRing);
        const offsetLine = turf.lineOffset(line, bufferDistKm, { units: 'kilometers' });
        if (offsetLine && offsetLine.geometry && offsetLine.geometry.coordinates.length >= 3) {
            const coords = offsetLine.geometry.coordinates.slice();
            const f = coords[0];
            const l = coords[coords.length - 1];
            if (f[0] !== l[0] || f[1] !== l[1]) {
                coords.push([f[0], f[1]]);
            }
            return coords;
        }
    } catch (e2) {
        console.error('[FrontierStreets] lineOffset fallback also failed:', e2);
    }

    return outerRing.slice();
};

/**
 * Advanced Anchor-Based Straight-to-Curve Tangent Segmentation Engine.
 * Accurately segments a closed boundary contour into discrete connected street ways
 * by identifying:
 *   1. Genuine geometric sharp corner vertices (heading deflection >= 20°)
 *   2. Tangent Onset points (where a straight road ends and a curve begins)
 *   3. Tangent Exit points (where a curve finishes and a straight road begins)
 *   4. Arc midpoints for extended sweeping curves (>= 60° turn over >= 60m)
 *
 * Primary Anchor Junctions are preserved as the exact physical street boundaries,
 * preventing curved streets (like Rue PA8-27) from overlapping into straight roads (like Rue PA8-02).
 *
 * @param {Array<[number, number]>} offsetRing - Closed array of [lng, lat]
 * @param {Object} options - Segmentation options
 * @returns {Array<Array<[number, number]>>} - Array of street coordinate arrays
 */
EnhancedCadastralMappingApp.prototype.segmentOffsetRingIntoStreets = function (offsetRing, options) {
    if (!offsetRing || offsetRing.length < 4) return [];

    const opts = options || {};
    const minSegLen = opts.minSegmentLength || 18.0;   // min meters before a new street split
    const maxSegLen = opts.maxSegmentLength || 180.0;  // max meters along a straight road before subdividing
    const sharpCornerDeg = opts.cornerAngleThreshold || 20.0; // degrees deflection for sharp corner candidates

    // Helper: Distance in meters between two [lng, lat] points
    const distMeters = (p1, p2) => {
        if (typeof turf !== 'undefined' && turf.distance) {
            return turf.distance(turf.point(p1), turf.point(p2), { units: 'meters' });
        }
        const lat1 = p1[1], lon1 = p1[0];
        const lat2 = p2[1], lon2 = p2[0];
        const R = 6371000;
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLon = (lon2 - lon1) * Math.PI / 180;
        const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    };

    // 1. Remove duplicate closure vertex for indexing: array [0 ... N-1]
    let pts = offsetRing.slice(0, offsetRing.length - 1);

    // 2. Filter micro-segments (< 0.4 meters) created by buffer corner fillets
    const cleanedPts = [];
    for (let i = 0; i < pts.length; i++) {
        const curr = pts[i];
        if (cleanedPts.length === 0) {
            cleanedPts.push(curr);
        } else {
            const prev = cleanedPts[cleanedPts.length - 1];
            const d = distMeters(prev, curr);
            if (d >= 0.4) {
                cleanedPts.push(curr);
            }
        }
    }
    if (cleanedPts.length >= 3) {
        pts = cleanedPts;
    }

    const N = pts.length;
    if (N < 3) return [];

    // Case 1: Simple geometric polygons with very few vertices (Triangle N=3, Quad N=4, Pentagon N=5, Hexagon N=6)
    if (N <= 6) {
        const streetSegments = [];
        for (let i = 0; i < N; i++) {
            const nextIdx = (i + 1) % N;
            streetSegments.push([pts[i], pts[nextIdx]]);
        }
        return streetSegments;
    }

    // 3. Compute per-segment distances and directional bearings
    const dists = new Array(N);
    const bearings = new Array(N);
    let totalPerimeter = 0;

    for (let i = 0; i < N; i++) {
        const p1 = pts[i];
        const p2 = pts[(i + 1) % N];
        const d = distMeters(p1, p2);
        dists[i] = d;
        totalPerimeter += d;

        const dLat = p2[1] - p1[1];
        const dLon = (p2[0] - p1[0]) * Math.cos(p1[1] * Math.PI / 180);
        bearings[i] = (Math.atan2(dLon, dLat) * 180 / Math.PI + 360) % 360;
    }

    const cumDists = new Array(N + 1);
    cumDists[0] = 0;
    for (let i = 0; i < N; i++) {
        cumDists[i + 1] = cumDists[i] + dists[i];
    }

    // Helper: perimeter distance between two indices along forward ring
    const ringDistForward = (from, to) => {
        if (to >= from) return cumDists[to] - cumDists[from];
        return (totalPerimeter - cumDists[from]) + cumDists[to];
    };

    // Helper: symmetric shortest distance along ring
    const ringDistance = (idxA, idxB) => {
        const d1 = ringDistForward(idxA, idxB);
        const d2 = ringDistForward(idxB, idxA);
        return Math.min(d1, d2);
    };

    // Helper: find point index at relative distance forward/backward
    const findIndexAtDist = (startIdx, targetDist, forward = true) => {
        let accumulated = 0;
        let curr = startIdx;
        while (accumulated < targetDist) {
            const stepDist = forward ? dists[curr] : dists[(curr - 1 + N) % N];
            if (accumulated + stepDist >= targetDist) {
                return forward ? (curr + 1) % N : (curr - 1 + N) % N;
            }
            accumulated += stepDist;
            curr = forward ? (curr + 1) % N : (curr - 1 + N) % N;
            if (curr === startIdx) break;
        }
        return curr;
    };

    // 4. Compute angular deflection (turn angle) at every vertex
    const turnAngles = new Array(N);
    const signedDeflection = new Array(N);
    for (let i = 0; i < N; i++) {
        const bIn = bearings[(i - 1 + N) % N];
        const bOut = bearings[i];
        let diff = bOut - bIn;
        while (diff > 180) diff -= 360;
        while (diff < -180) diff += 360;
        signedDeflection[i] = diff;
        turnAngles[i] = Math.abs(diff);
    }

    // 5. Detect Primary Geometric Anchor Junctions:
    //    A) Sharp corner vertices (deflection >= sharpCornerDeg)
    const anchorJunctions = new Set();
    for (let i = 0; i < N; i++) {
        if (turnAngles[i] >= sharpCornerDeg) {
            anchorJunctions.add(i);
        }
    }

    //    B) Straight-to-Curve Tangent Onset (where straight road ends and curve begins)
    //    C) Curve-to-Straight Tangent Exit (where curve finishes and straight road begins)
    for (let i = 0; i < N; i++) {
        // --- Tangent Onset Check ---
        // Look backwards: was the road straight (< 2.0° deflection) for >= 20m?
        let straightDistBack = 0;
        let isStraightBack = true;
        let scanBack = (i - 1 + N) % N;
        while (straightDistBack < 25.0) {
            if (turnAngles[scanBack] > 2.0) {
                isStraightBack = false;
                break;
            }
            straightDistBack += dists[(scanBack - 1 + N) % N];
            scanBack = (scanBack - 1 + N) % N;
            if (scanBack === i) break;
        }

        // Look forwards: does the road start curving (accumulates >= 15° turn over >= 15m)?
        let curveDistFwd = 0;
        let curveAccumAngleFwd = 0;
        let scanFwd = i;
        while (curveDistFwd < 80.0) {
            curveAccumAngleFwd += signedDeflection[scanFwd];
            curveDistFwd += dists[scanFwd];
            scanFwd = (scanFwd + 1) % N;
            if (scanFwd === i) break;
        }

        if (isStraightBack && straightDistBack >= 20.0 && Math.abs(curveAccumAngleFwd) >= 15.0) {
            anchorJunctions.add(i);
        }

        // --- Tangent Exit Check ---
        // Look forwards: is the upcoming road straight (< 2.0° deflection) for >= 20m?
        let straightDistFwd = 0;
        let isStraightFwd = true;
        let scanFwdStraight = (i + 1) % N;
        while (straightDistFwd < 25.0) {
            if (turnAngles[scanFwdStraight] > 2.0) {
                isStraightFwd = false;
                break;
            }
            straightDistFwd += dists[scanFwdStraight];
            scanFwdStraight = (scanFwdStraight + 1) % N;
            if (scanFwdStraight === i) break;
        }

        // Look backwards: was the road curving (accumulated >= 15° turn)?
        let curveDistBack = 0;
        let curveAccumAngleBack = 0;
        let scanBackCurve = i;
        while (curveDistBack < 80.0) {
            curveAccumAngleBack += signedDeflection[scanBackCurve];
            curveDistBack += dists[(scanBackCurve - 1 + N) % N];
            scanBackCurve = (scanBackCurve - 1 + N) % N;
            if (scanBackCurve === i) break;
        }

        if (isStraightFwd && straightDistFwd >= 20.0 && Math.abs(curveAccumAngleBack) >= 15.0) {
            anchorJunctions.add(i);
        }
    }

    // 6. Sort Primary Anchor Junctions
    let sortedAnchors = Array.from(anchorJunctions).sort((a, b) => a - b);

    // Fallback: If no anchors found (e.g. perfect circle), pick vertex of maximum deflection
    if (sortedAnchors.length === 0) {
        let maxIdx = 0, maxVal = -1;
        for (let i = 0; i < N; i++) {
            if (turnAngles[i] > maxVal) { maxVal = turnAngles[i]; maxIdx = i; }
        }
        sortedAnchors.push(maxIdx);
    }

    // 7. Sanitize Anchor Junctions: If two anchors are closer than minSegLen (18m), keep the higher deflection
    const sanitizedAnchors = [];
    for (let i = 0; i < sortedAnchors.length; i++) {
        const curr = sortedAnchors[i];
        if (sanitizedAnchors.length === 0) {
            sanitizedAnchors.push(curr);
        } else {
            const prev = sanitizedAnchors[sanitizedAnchors.length - 1];
            if (ringDistForward(prev, curr) >= minSegLen) {
                sanitizedAnchors.push(curr);
            } else {
                if (turnAngles[curr] > turnAngles[prev]) {
                    sanitizedAnchors[sanitizedAnchors.length - 1] = curr;
                }
            }
        }
    }

    if (sanitizedAnchors.length > 1) {
        const first = sanitizedAnchors[0];
        const last = sanitizedAnchors[sanitizedAnchors.length - 1];
        if (ringDistForward(last, first) < minSegLen) {
            if (turnAngles[last] > turnAngles[first]) {
                sanitizedAnchors.shift();
            } else {
                sanitizedAnchors.pop();
            }
        }
    }

    // 8. Subdivide long spans BETWEEN Anchor Junctions (> maxSegLen, e.g. 180m)
    // Preserves the Anchor Junctions so curve onsets and exits are never moved
    const finalJunctions = [];
    for (let j = 0; j < sanitizedAnchors.length; j++) {
        const fromIdx = sanitizedAnchors[j];
        const toIdx = sanitizedAnchors[(j + 1) % sanitizedAnchors.length];
        finalJunctions.push(fromIdx);

        const spanDist = ringDistForward(fromIdx, toIdx);
        if (spanDist > maxSegLen) {
            const numSubs = Math.ceil(spanDist / maxSegLen);
            const subDist = spanDist / numSubs;
            for (let s = 1; s < numSubs; s++) {
                const subIdx = findIndexAtDist(fromIdx, s * subDist, true);
                if (subIdx !== fromIdx && subIdx !== toIdx) {
                    finalJunctions.push(subIdx);
                }
            }
        }
    }

    finalJunctions.sort((a, b) => a - b);

    // Fallback: Ensure at least 3 balanced junctions for a closed perimeter
    if (finalJunctions.length < 3) {
        finalJunctions.length = 0;
        const targetParts = Math.min(4, Math.max(3, Math.floor(totalPerimeter / 35.0)));
        const stepDist = totalPerimeter / targetParts;
        for (let p = 0; p < targetParts; p++) {
            finalJunctions.push(findIndexAtDist(0, p * stepDist, true));
        }
    }

    // 9. Build connected sequential street segments
    const streetSegments = [];
    for (let j = 0; j < finalJunctions.length; j++) {
        const fromIdx = finalJunctions[j];
        const toIdx = finalJunctions[(j + 1) % finalJunctions.length];

        const segCoords = [];
        let curr = fromIdx;
        while (true) {
            segCoords.push(pts[curr]);
            if (curr === toIdx) break;
            curr = (curr + 1) % N;
        }

        if (segCoords.length >= 2) {
            streetSegments.push(segCoords);
        }
    }

    return streetSegments;
};

/**
 * Register generated connected frontier street segments into this.osmRoadData,
 * create interactive Leaflet polylines, and update network graphs.
 *
 * @param {Array<Array<[number, number]>>} streetSegments - Array of street coordinate arrays
 * @param {Object} boundary - Source boundary object
 * @param {Object} options - Configuration options
 * @returns {Array<Object>} - Array of created roadData objects
 */
EnhancedCadastralMappingApp.prototype.registerFrontierStreetsInOsmData = function (streetSegments, boundary, options) {
    if (!streetSegments || streetSegments.length === 0) return [];

    if (!this.osmRoadData) this.osmRoadData = [];
    if (!this.osmRoadLayer) this.osmRoadLayer = L.layerGroup().addTo(this.map);

    const boundaryName = boundary.name ? boundary.name.trim() : `PA-${boundary.id}`;
    const namePrefix = options.namePrefix || 'Rue Frontière';
    const highwayType = options.highwayType || 'residential';
    const totalCount = streetSegments.length;

    // Node ID generator
    let nodeIdCounter = Date.now() % 100000000;
    if (this.positiveIdMode) {
        nodeIdCounter = Math.floor(Math.random() * 500000000) + 10000000;
    }

    // Junction Nodes Map so connecting streets share the EXACT same node ID & coordinates
    const junctionNodeMap = new Map();

    const getSharedNode = (lng, lat) => {
        const key = `${lng.toFixed(6)},${lat.toFixed(6)}`;
        if (!junctionNodeMap.has(key)) {
            const nId = this.positiveIdMode ? (nodeIdCounter++) : (-Math.abs(nodeIdCounter++));
            junctionNodeMap.set(key, { id: nId, lat: Number(lat), lon: Number(lng) });
        }
        return junctionNodeMap.get(key);
    };

    const createdRoads = [];

    streetSegments.forEach((segCoords, index) => {
        // Build road nodes
        const roadNodes = [];

        segCoords.forEach((coord, coordIdx) => {
            const lng = coord[0];
            const lat = coord[1];
            const isEndpoint = (coordIdx === 0 || coordIdx === segCoords.length - 1);

            if (isEndpoint) {
                // Shared junction node with adjacent street
                roadNodes.push(getSharedNode(lng, lat));
            } else {
                // Intermediate node
                const nId = this.positiveIdMode ? (nodeIdCounter++) : (-Math.abs(nodeIdCounter++));
                roadNodes.push({ id: nId, lat: Number(lat), lon: Number(lng) });
            }
        });

        // Unique road ID
        let roadId;
        if (this.positiveIdMode) {
            roadId = this.nextPositiveRoadId ? this.nextPositiveRoadId++ : (Date.now() % 100000000 + index);
        } else {
            roadId = this.nextPositiveRoadId ? this.nextPositiveRoadId++ : (Date.now() % 100000000 + index);
        }

        const streetName = totalCount > 1
            ? `${namePrefix} ${boundaryName} ${index + 1}`
            : `${namePrefix} ${boundaryName}`;

        // Compute representative center coordinates for label (simple 38% distance point)
        // The actual collision-free coordinate will be computed later in geocodeFrontierStreets()
        // with direction-aware filtering (perpendicular-only avoidance)
        let centerNode;
        if (typeof this.getPointAtPercentage === 'function' && typeof this.calculateDistance === 'function' && roadNodes.length >= 2) {
            let totalDist = 0;
            const segs = [];
            for (let s = 0; s < roadNodes.length - 1; s++) {
                const n1 = roadNodes[s], n2 = roadNodes[s + 1];
                const d = this.calculateDistance(n1.lat, n1.lon, n2.lat, n2.lon);
                segs.push({ start: n1, end: n2, distance: d, cumulativeDistance: totalDist });
                totalDist += d;
            }
            const pt = this.getPointAtPercentage(segs, totalDist, 0.38);
            centerNode = pt ? { lat: pt.lat, lon: pt.lon } : (roadNodes[Math.floor(roadNodes.length * 0.38)] || roadNodes[0]);
        } else {
            const centerIdx = Math.max(0, Math.floor(roadNodes.length * 0.38));
            centerNode = roadNodes[centerIdx] || roadNodes[0];
        }

        const tags = {
            highway: highwayType,
            name: streetName,
            'frontier:boundary': boundary.name || String(boundary.id),
            'frontier:offset': `${options.offsetMeters !== undefined ? options.offsetMeters : 0.5}m`,
            'source': 'boundary_frontier_generator'
        };

        const roadData = {
            id: String(roadId),
            osmId: String(roadId),
            name: streetName,
            osmOriginalName: streetName,
            type: highwayType,
            lat: centerNode.lat,
            lon: centerNode.lon,
            tags: tags,
            wayAttributes: {},
            nodes: roadNodes,
            yandexStreetName: null,
            originalTags: JSON.parse(JSON.stringify(tags)),
            isFrontierStreet: true,
            boundarySourceId: boundary.id
        };

        this.osmRoadData.push(roadData);
        this.addOSMRoadMarker(roadData);
        createdRoads.push(roadData);
    });

    // Update the topological RoadNetworkGraph so other tools can immediately route across these streets
    if (typeof this.updateRoadNetworkGraph === 'function') {
        this.updateRoadNetworkGraph();
    }

    return createdRoads;
};

