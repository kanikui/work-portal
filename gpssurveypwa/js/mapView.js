/**
 * Interactive Leaflet Map Controller
 * Supports GSI Standard Map (国土地理院 標準地図), GSI Seamless Aerial Photo (航空写真),
 * and OpenStreetMap, with live GPS reticle + accuracy circle, numbered survey markers,
 * edge distance tooltips, shaded area polygon, and tap-to-move in simulation mode.
 */

import { formatDistance } from './geodesy.js';

const TILE_CONFIGS = {
  gsi_std: {
    url: 'https://cyberjapandata.gsi.go.jp/xyz/std/{z}/{x}/{y}.png',
    options: {
      maxZoom: 18,
      attribution: '<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener">国土地理院</a>',
    },
  },
  gsi_photo: {
    url: 'https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg',
    options: {
      maxZoom: 18,
      attribution: '<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener">国土地理院 航空写真</a>',
    },
  },
  osm: {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    options: {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    },
  },
};

export class SurveyMapView {
  constructor(containerId, { onMapClick, onPointSelect }) {
    this.containerId = containerId;
    this.onMapClick = onMapClick || (() => {});
    this.onPointSelect = onPointSelect || (() => {});

    this.map = null;
    this.tileLayer = null;
    this.currentLayerKey = 'gsi_std';
    this.available = typeof window !== 'undefined' && typeof window.L !== 'undefined';

    this.surveyLayerGroup = null;
    this.gpsMarker = null;
    this.gpsAccuracyCircle = null;
    this.hasCenteredOnce = false;
  }

  init(initialLayer = 'gsi_std') {
    if (!this.available) return false;
    const L = window.L;
    const el = document.getElementById(this.containerId);
    if (!el) return false;

    this.map = L.map(el, {
      center: [35.681236, 139.767125],
      zoom: 17,
      zoomControl: false,
      attributionControl: true,
    });

    L.control.scale({ metric: true, imperial: false, position: 'bottomleft' }).addTo(this.map);

    this.surveyLayerGroup = L.layerGroup().addTo(this.map);
    this.setBaseLayer(initialLayer === 'cad' ? 'gsi_std' : initialLayer);

    this.map.on('click', (e) => {
      this.onMapClick({ lat: e.latlng.lat, lon: e.latlng.lng });
    });

    return true;
  }

  setBaseLayer(key) {
    if (!this.map || !TILE_CONFIGS[key]) return;
    const L = window.L;
    if (this.tileLayer) {
      this.map.removeLayer(this.tileLayer);
    }
    const cfg = TILE_CONFIGS[key];
    this.tileLayer = L.tileLayer(cfg.url, cfg.options).addTo(this.map);
    this.currentLayerKey = key;
  }

  invalidateSize() {
    if (this.map) {
      setTimeout(() => this.map.invalidateSize(), 60);
    }
  }

  updateLiveGps(fix, autoPan = false) {
    if (!this.map || !fix) return;
    const L = window.L;
    const latlng = [fix.lat, fix.lon];

    if (!this.gpsAccuracyCircle) {
      this.gpsAccuracyCircle = L.circle(latlng, {
        radius: Math.max(1, fix.accuracy || 5),
        color: fix.simulated ? '#C88200' : '#0E6B5E',
        weight: 1.5,
        fillColor: fix.simulated ? '#C88200' : '#0E6B5E',
        fillOpacity: 0.14,
        interactive: false,
      }).addTo(this.map);
    } else {
      this.gpsAccuracyCircle.setLatLng(latlng);
      this.gpsAccuracyCircle.setRadius(Math.max(1, fix.accuracy || 5));
      this.gpsAccuracyCircle.setStyle({
        color: fix.simulated ? '#C88200' : '#0E6B5E',
        fillColor: fix.simulated ? '#C88200' : '#0E6B5E',
      });
    }

    if (!this.gpsMarker) {
      const icon = L.divIcon({
        className: 'gps-live-marker',
        html: '<div class="gps-live-pulse"></div><div class="gps-live-dot"></div>',
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      });
      this.gpsMarker = L.marker(latlng, { icon, zIndexOffset: 900, interactive: false }).addTo(this.map);
    } else {
      this.gpsMarker.setLatLng(latlng);
    }

    if (autoPan || !this.hasCenteredOnce) {
      this.map.setView(latlng, Math.max(this.map.getZoom(), 17), { animate: true });
      this.hasCenteredOnce = true;
    }
  }

  centerOn(lat, lon, zoom = 18) {
    if (!this.map) return;
    this.map.setView([lat, lon], zoom, { animate: true });
  }

  fitSurveyBounds(points) {
    if (!this.map || !points || points.length === 0) return;
    const L = window.L;
    if (points.length === 1) {
      this.map.setView([points[0].lat, points[0].lon], 18, { animate: true });
      return;
    }
    const bounds = L.latLngBounds(points.map((p) => [p.lat, p.lon]));
    this.map.fitBounds(bounds, { padding: [52, 52], maxZoom: 18, animate: true });
  }

  renderSurvey(points, summary, selectedPointId = null) {
    if (!this.map || !this.surveyLayerGroup) return;
    const L = window.L;
    this.surveyLayerGroup.clearLayers();

    if (!points || points.length === 0) return;

    const latlngs = points.map((p) => [p.lat, p.lon]);

    // Shaded polygon when closed and >= 3 points
    if (summary.closedPolygon && points.length >= 3) {
      L.polygon(latlngs, {
        color: summary.area.selfIntersects ? '#C42B2B' : '#0E6B5E',
        weight: 2.5,
        fillColor: summary.area.selfIntersects ? '#C42B2B' : '#0E6B5E',
        fillOpacity: 0.18,
      }).addTo(this.surveyLayerGroup);
    } else if (points.length >= 2) {
      L.polyline(latlngs, {
        color: '#0E6B5E',
        weight: 3,
      }).addTo(this.surveyLayerGroup);
    }

    // Closing leg dashed highlight if polygon is closed
    if (summary.closingSegment) {
      L.polyline([latlngs[latlngs.length - 1], latlngs[0]], {
        color: '#0E6B5E',
        weight: 2,
        dashArray: '6 6',
      }).addTo(this.surveyLayerGroup);
    }

    // Edge distance mid-point labels
    const allEdges = [...summary.segments];
    if (summary.closingSegment) allEdges.push(summary.closingSegment);

    allEdges.forEach((seg, idx) => {
      const isClosing = summary.closingSegment && idx === allEdges.length - 1;
      const p1 = isClosing ? points[points.length - 1] : points[idx];
      const p2 = isClosing ? points[0] : points[idx + 1];
      if (!p1 || !p2) return;
      const midLat = (p1.lat + p2.lat) / 2;
      const midLon = (p1.lon + p2.lon) / 2;

      const labelIcon = L.divIcon({
        className: 'map-edge-label',
        html: `<span>${formatDistance(seg.horizontalDistance)}</span>`,
        iconSize: [0, 0],
      });
      L.marker([midLat, midLon], { icon: labelIcon, interactive: false, zIndexOffset: 100 }).addTo(this.surveyLayerGroup);
    });

    // Point markers
    points.forEach((pt, idx) => {
      const isSelected = pt.id === selectedPointId;
      const isLast = idx === points.length - 1;
      const cls = [
        'survey-pin',
        isSelected ? 'is-selected' : '',
        isLast ? 'is-latest' : '',
      ]
        .filter(Boolean)
        .join(' ');

      const icon = L.divIcon({
        className: 'survey-pin-wrap',
        html: `<div class="${cls}"><span>${pt.label}</span></div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const marker = L.marker([pt.lat, pt.lon], { icon, zIndexOffset: isSelected ? 800 : 550 });
      marker.on('click', (ev) => {
        L.DomEvent.stopPropagation(ev);
        this.onPointSelect(pt.id);
      });
      marker.addTo(this.surveyLayerGroup);
    });
  }
}
