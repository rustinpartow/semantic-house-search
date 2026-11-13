// Spatial Preferences System
// Interactive map for defining location preferences with weighted centroids

class SpatialPreferences {
    constructor() {
        this.map = null;
        this.centroids = [];
        this.currentCircleType = 'love'; // love, like
        this.circleTypes = {
            'love': { color: '#ff4444', alpha: 1.0, label: 'Love it!' },
            'like': { color: '#44aa44', alpha: 0.7, label: 'Like it' }
        };
        this.isDrawing = false;
        this.visualizationLayer = null;
    }

    initMap(containerId, centerLat = 37.7749, centerLng = -122.4194) {
        console.log(`Initializing map in container: ${containerId}`);
        
        // Ensure container exists and is visible
        const container = document.getElementById(containerId);
        if (!container) {
            console.error(`Map container ${containerId} not found`);
            return null;
        }
        
        // Wait a bit for the container to be properly sized
        setTimeout(() => {
            try {
                this.map = L.map(containerId).setView([centerLat, centerLng], 13);
                
                // Add simple Google Maps tile layer
                L.tileLayer('https://mt1.google.com/vt/lyrs=r&x={x}&y={y}&z={z}', {
                    attribution: '© Google Maps',
                    maxZoom: 20
                }).addTo(this.map);

                // Add drag-drop handler for creating centroids
                let isMouseDown = false;
                let startLatLng = null;
                let tempCircle = null;

                this.map.on('mousedown', (e) => {
                    if (this.isDrawing) {
                        isMouseDown = true;
                        startLatLng = e.latlng;
                        
                        // Create temporary circle for preview
                        const config = this.circleTypes[this.currentCircleType];
                        tempCircle = L.circle(startLatLng, {
                            radius: 100,
                            color: config.color,
                            weight: 2,
                            opacity: 0.5,
                            fillOpacity: 0.1
                        }).addTo(this.map);
                        
                        this.map.dragging.disable();
                        e.originalEvent.preventDefault();
                    }
                });

                this.map.on('mousemove', (e) => {
                    if (this.isDrawing && isMouseDown && tempCircle && startLatLng) {
                        const distance = this.calculateDistance(
                            startLatLng.lat, startLatLng.lng,
                            e.latlng.lat, e.latlng.lng
                        );
                        
                        const radius = Math.max(50, Math.min(2000, distance));
                        tempCircle.setRadius(radius);
                    }
                });

                this.map.on('mouseup', (e) => {
                    if (this.isDrawing && isMouseDown && tempCircle && startLatLng) {
                        const distance = this.calculateDistance(
                            startLatLng.lat, startLatLng.lng,
                            e.latlng.lat, e.latlng.lng
                        );
                        
                        const radius = Math.max(50, Math.min(2000, distance));
                        
                        this.map.removeLayer(tempCircle);
                        this.createCentroidWithRadius(startLatLng, radius);
                        
                        isMouseDown = false;
                        startLatLng = null;
                        tempCircle = null;
                        this.map.dragging.enable();
                    }
                });

                this.addDrawingControls();
                
                console.log('Map initialized successfully');
                
                setTimeout(() => {
                    if (this.map) {
                        this.map.invalidateSize();
                        console.log('Map size invalidated');
                    }
                }, 100);
                
            } catch (error) {
                console.error('Error initializing map:', error);
            }
        }, 100);
        
        return this.map;
    }

    addDrawingControls() {
        const controlPanel = L.control({ position: 'topright' });
        
        controlPanel.onAdd = () => {
            const div = L.DomUtil.create('div', 'spatial-controls');
            div.innerHTML = `
                <div class="spatial-panel">
                    <h4>Spatial Preferences</h4>
                    
                    <div class="circle-types">
                        <label>Circle Type:</label>
                        <div class="type-buttons">
                            ${Object.entries(this.circleTypes).map(([type, config]) => `
                                <button class="type-btn ${type}" data-type="${type}" 
                                        style="background-color: ${config.color}">
                                    ${config.label}
                                </button>
                            `).join('')}
                        </div>
                    </div>
                    
                    <div class="drawing-controls">
                        <button id="startDrawing" class="btn btn-primary">Start Drawing</button>
                        <button id="stopDrawing" class="btn btn-secondary" disabled>Stop Drawing</button>
                        <button id="undoLast" class="btn btn-warning">Undo Last</button>
                        <button id="clearAll" class="btn btn-danger">Reset All</button>
                    </div>
                    
                    <div class="centroid-list">
                        <h5>Centroids (<span id="centroidCount">0</span>)</h5>
                        <div id="centroidList"></div>
                    </div>
                </div>
            `;
            
            this.attachControlEvents(div);
            return div;
        };
        
        controlPanel.addTo(this.map);
    }

    attachControlEvents(container) {
        // Circle type selection - prevent form submission
        container.querySelectorAll('.type-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                container.querySelectorAll('.type-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.currentCircleType = e.target.dataset.type;
                console.log(`Selected circle type: ${this.currentCircleType}`);
            });
        });

        // Drawing controls
        container.querySelector('#startDrawing').addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.startDrawing();
        });

        container.querySelector('#stopDrawing').addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.stopDrawing();
        });

        container.querySelector('#undoLast').addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.undoLast();
        });

        container.querySelector('#clearAll').addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.clearAll();
        });

        // Set default active type
        container.querySelector('.type-btn.love').classList.add('active');
    }

    startDrawing() {
        this.isDrawing = true;
        document.querySelector('#startDrawing').disabled = true;
        document.querySelector('#stopDrawing').disabled = false;
        this.map.getContainer().style.cursor = 'crosshair';
        console.log('Started drawing mode');
    }

    stopDrawing() {
        this.isDrawing = false;
        document.querySelector('#startDrawing').disabled = false;
        document.querySelector('#stopDrawing').disabled = true;
        this.map.getContainer().style.cursor = '';
        
        // Auto-generate visualization when stopping drawing
        if (this.centroids.length > 0) {
            console.log('Auto-generating preference visualization...');
            this.updateVisualization();
        }
        
        console.log('Stopped drawing mode');
    }

    createCentroidWithRadius(latlng, radius) {
        const config = this.circleTypes[this.currentCircleType];
        
        // Create marker
        const marker = L.circleMarker(latlng, {
            radius: 8,
            fillColor: config.color,
            color: '#000',
            weight: 2,
            opacity: 1,
            fillOpacity: 0.8
        }).addTo(this.map);

        // Create circle
        const circle = L.circle(latlng, {
            radius: radius,
            color: config.color,
            weight: 2,
            opacity: 0.7,
            fillOpacity: 0.2
        }).addTo(this.map);

        // Create centroid object
        const centroid = {
            id: Date.now(),
            lat: latlng.lat,
            lng: latlng.lng,
            radius: radius,
            type: this.currentCircleType,
            alpha: config.alpha,
            color: config.color,
            marker: marker,
            circle: circle
        };

        this.centroids.push(centroid);
        this.updateCentroidList();
        
        // Add delete functionality
        marker.on('click', () => {
            this.removeCentroid(centroid);
        });
        
        console.log(`Created ${this.currentCircleType} centroid with ${radius}m radius`);
    }

    removeCentroid(centroid) {
        this.map.removeLayer(centroid.marker);
        this.map.removeLayer(centroid.circle);
        this.centroids = this.centroids.filter(c => c.id !== centroid.id);
        this.updateCentroidList();
    }

    updateCentroidList() {
        const list = document.querySelector('#centroidList');
        const count = document.querySelector('#centroidCount');
        
        if (count) count.textContent = this.centroids.length;
        if (!list) return;

        list.innerHTML = this.centroids.map(centroid => `
            <div class="centroid-item" data-id="${centroid.id}">
                <span class="centroid-type" style="color: ${centroid.color}">
                    ${this.circleTypes[centroid.type].label}
                </span>
                <span class="centroid-radius">${Math.round(centroid.radius)}m</span>
                <button class="btn-remove" onclick="window.spatialPrefs.removeCentroidById(${centroid.id})">×</button>
            </div>
        `).join('');
    }

    removeCentroidById(id) {
        const centroid = this.centroids.find(c => c.id === id);
        if (centroid) {
            this.removeCentroid(centroid);
        }
    }

    undoLast() {
        if (this.centroids.length === 0) {
            console.log('No centroids to undo');
            return;
        }
        
        const lastCentroid = this.centroids.pop();
        this.map.removeLayer(lastCentroid.marker);
        this.map.removeLayer(lastCentroid.circle);
        this.updateCentroidList();
        
        console.log(`Removed last centroid (${lastCentroid.type})`);
    }

    clearAll() {
        this.centroids.forEach(centroid => {
            this.map.removeLayer(centroid.marker);
            this.map.removeLayer(centroid.circle);
        });
        this.centroids = [];
        this.updateCentroidList();
        
        if (this.visualizationLayer) {
            this.map.removeLayer(this.visualizationLayer);
            this.visualizationLayer = null;
        }
        
        console.log('Reset all centroids');
    }

    updateVisualization() {
        if (this.centroids.length === 0) {
            console.log('No centroids to visualize');
            return;
        }

        // Remove existing visualization
        if (this.visualizationLayer) {
            this.map.removeLayer(this.visualizationLayer);
        }

        // Create visual feedback
        const overlayGroup = L.layerGroup();
        
        this.centroids.forEach(centroid => {
            // Add influence circle
            const influenceCircle = L.circle([centroid.lat, centroid.lng], {
                radius: centroid.radius * 1.5,
                color: centroid.color,
                weight: 1,
                opacity: 0.3,
                fillOpacity: 0.05,
                dashArray: '5, 5'
            });
            overlayGroup.addLayer(influenceCircle);
            
            // Add score label
            const scoreLabel = L.marker([centroid.lat, centroid.lng], {
                icon: L.divIcon({
                    className: 'score-label',
                    html: `<div style="background: ${centroid.color}; color: white; padding: 2px 6px; border-radius: 10px; font-size: 10px; font-weight: bold; text-align: center;">
                        ${centroid.type === 'love' ? '❤️' : '👍'} ${centroid.alpha.toFixed(1)}
                    </div>`,
                    iconSize: [40, 20],
                    iconAnchor: [20, 10]
                })
            });
            overlayGroup.addLayer(scoreLabel);
        });
        
        this.visualizationLayer = overlayGroup.addTo(this.map);
        
        console.log(`Preference visualization updated for ${this.centroids.length} centroids`);
    }

    // Spatial scoring function
    calculateLocationScore(lat, lng) {
        if (this.centroids.length === 0) return 0;

        let maxScore = -Infinity;

        for (const centroid of this.centroids) {
            const distance = this.calculateDistance(lat, lng, centroid.lat, centroid.lng);
            const normalizedDistance = Math.min(distance / centroid.radius, 1);
            
            let score;
            if (normalizedDistance >= 1) {
                score = -1000;
            } else {
                const proximity = 1 - normalizedDistance;
                score = centroid.alpha * proximity * proximity;
            }
            
            maxScore = Math.max(maxScore, score);
        }

        return maxScore;
    }

    calculateDistance(lat1, lng1, lat2, lng2) {
        // Haversine formula
        const R = 6371000;
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLng = (lng2 - lng1) * Math.PI / 180;
        const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                  Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
                  Math.sin(dLng/2) * Math.sin(dLng/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
        return R * c;
    }

    exportPreferences() {
        return {
            centroids: this.centroids.map(c => ({
                lat: c.lat,
                lng: c.lng,
                radius: c.radius,
                type: c.type,
                alpha: c.alpha
            }))
        };
    }
}

// Make globally available
window.SpatialPreferences = SpatialPreferences;
window.spatialPrefs = null;

