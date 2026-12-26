/**
 * Survey Data Exporters: CSV (UTF-8 BOM for Japanese Excel), GeoJSON (RFC 7946),
 * KML 2.2 (Google Earth / Google My Maps), and Lossless Project JSON Backup.
 */

import { computeSurveySummary, formatDMS } from './geodesy.js';

function escapeCsvCell(val) {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function sanitizeFilename(name) {
  const cleaned = String(name || 'survey')
    .trim()
    .replace(/[\\/:*?"<>|\s]+/g, '_')
    .slice(0, 48);
  return cleaned || 'survey';
}

export function buildCsv(project) {
  const summary = computeSurveySummary(project.points, project.closedPolygon);
  const lines = [];

  lines.push(`# 測点ノート GPS測量データ`);
  lines.push(`# 現場名,${escapeCsvCell(project.name)}`);
  if (project.memo) lines.push(`# 現場メモ,${escapeCsvCell(project.memo)}`);
  lines.push(`# 出力日時,${new Date().toISOString()}`);
  lines.push(`# 測点数,${summary.pointCount}`);
  lines.push(
    `# 総水平距離(m),${summary.totalHorizontal.toFixed(3)},外周長(m),${summary.perimeterHorizontal.toFixed(3)}`
  );
  if (summary.area.areaSqm > 0) {
    lines.push(
      `# 面積(m2),${summary.area.areaSqm.toFixed(3)},坪,${summary.area.tsubo.toFixed(3)},アール,${summary.area.ares.toFixed(4)},ヘクタール,${summary.area.hectares.toFixed(5)}`
    );
  }
  if (summary.elevation.hasAltitude) {
    lines.push(
      `# 最低標高(m),${summary.elevation.minAlt.toFixed(2)},最高標高(m),${summary.elevation.maxAlt.toFixed(2)},高低差(m),${summary.elevation.elevationSpan.toFixed(2)}`
    );
  }
  lines.push('');

  const headers = [
    'No',
    '測点名',
    '緯度(度)',
    '経度(度)',
    '緯度(DMS)',
    '経度(DMS)',
    '標高(m)',
    '水平精度(m)',
    '鉛直精度(m)',
    '前点からの水平距離(m)',
    '前点からの斜距離(m)',
    '前点からの高低差(m)',
    '勾配(%)',
    '方位角(度)',
    '方位',
    '測位モード',
    'サンプル数',
    'ばらつき(m)',
    'シミュレーション',
    '記録日時(ISO)',
    'メモ',
  ];
  lines.push(headers.map(escapeCsvCell).join(','));

  project.points.forEach((pt, idx) => {
    const seg = idx > 0 ? summary.segments[idx - 1] : null;
    const row = [
      idx + 1,
      pt.label,
      pt.lat.toFixed(7),
      pt.lon.toFixed(7),
      formatDMS(pt.lat, true),
      formatDMS(pt.lon, false),
      pt.alt !== null ? pt.alt.toFixed(2) : '',
      pt.accuracy !== null ? pt.accuracy.toFixed(2) : '',
      pt.altAccuracy !== null ? pt.altAccuracy.toFixed(2) : '',
      seg ? seg.horizontalDistance.toFixed(3) : '',
      seg ? seg.slopeDistance.toFixed(3) : '',
      seg && seg.deltaAlt !== null ? seg.deltaAlt.toFixed(2) : '',
      seg && seg.gradePercent !== null ? seg.gradePercent.toFixed(2) : '',
      seg ? seg.azimuth.toFixed(1) : '',
      seg ? seg.compass : '',
      pt.mode === 'averaged' ? '高精度平均' : '即時',
      pt.sampleCount || 1,
      pt.spreadM ? pt.spreadM.toFixed(2) : '0',
      pt.simulated ? 'SIM' : 'GPS',
      pt.timestamp,
      pt.memo || '',
    ];
    lines.push(row.map(escapeCsvCell).join(','));
  });

  if (summary.closingSegment) {
    const c = summary.closingSegment;
    lines.push('');
    lines.push(
      [
        '閉合辺',
        `${c.fromLabel}→${c.toLabel}`,
        '', '', '', '', '', '', '',
        c.horizontalDistance.toFixed(3),
        c.slopeDistance.toFixed(3),
        c.deltaAlt !== null ? c.deltaAlt.toFixed(2) : '',
        c.gradePercent !== null ? c.gradePercent.toFixed(2) : '',
        c.azimuth.toFixed(1),
        c.compass,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  // UTF-8 BOM for clean Excel compatibility on Windows/macOS
  return '\uFEFF' + lines.join('\r\n');
}

export function buildGeoJson(project) {
  const summary = computeSurveySummary(project.points, project.closedPolygon);
  const features = [];

  project.points.forEach((pt, idx) => {
    const coord = pt.alt !== null ? [pt.lon, pt.lat, pt.alt] : [pt.lon, pt.lat];
    const seg = idx > 0 ? summary.segments[idx - 1] : null;
    features.push({
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: coord,
      },
      properties: {
        index: idx + 1,
        label: pt.label,
        memo: pt.memo || '',
        accuracy_m: pt.accuracy,
        alt_accuracy_m: pt.altAccuracy,
        sample_count: pt.sampleCount || 1,
        spread_m: pt.spreadM || 0,
        mode: pt.mode,
        simulated: Boolean(pt.simulated),
        timestamp: pt.timestamp,
        dist_from_prev_m: seg ? Number(seg.horizontalDistance.toFixed(3)) : null,
        delta_alt_m: seg && seg.deltaAlt !== null ? Number(seg.deltaAlt.toFixed(2)) : null,
        azimuth_deg: seg ? Number(seg.azimuth.toFixed(1)) : null,
      },
    });
  });

  if (project.points.length >= 2) {
    const lineCoords = project.points.map((pt) =>
      pt.alt !== null ? [pt.lon, pt.lat, pt.alt] : [pt.lon, pt.lat]
    );
    if (project.closedPolygon && project.points.length >= 3) {
      lineCoords.push(lineCoords[0]);
    }
    features.push({
      type: 'Feature',
      geometry: {
        type: 'LineString',
        coordinates: lineCoords,
      },
      properties: {
        name: `${project.name}（測線）`,
        closed: project.closedPolygon && project.points.length >= 3,
        total_horizontal_m: Number(summary.totalHorizontal.toFixed(3)),
        perimeter_m: Number(summary.perimeterHorizontal.toFixed(3)),
        total_slope_m: Number(summary.perimeterSlope.toFixed(3)),
      },
    });
  }

  if (project.closedPolygon && project.points.length >= 3) {
    const ring = project.points.map((pt) =>
      pt.alt !== null ? [pt.lon, pt.lat, pt.alt] : [pt.lon, pt.lat]
    );
    ring.push(ring[0]);
    features.push({
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: [ring],
      },
      properties: {
        name: `${project.name}（測量エリア）`,
        area_sqm: Number(summary.area.areaSqm.toFixed(3)),
        area_tsubo: Number(summary.area.tsubo.toFixed(3)),
        area_ares: Number(summary.area.ares.toFixed(4)),
        area_hectares: Number(summary.area.hectares.toFixed(5)),
        perimeter_m: Number(summary.perimeterHorizontal.toFixed(3)),
        self_intersects: summary.area.selfIntersects,
      },
    });
  }

  return JSON.stringify(
    {
      type: 'FeatureCollection',
      name: project.name,
      properties: {
        generator: 'Sokuten Note GPS Survey PWA',
        exportedAt: new Date().toISOString(),
        memo: project.memo || '',
      },
      features,
    },
    null,
    2
  );
}

export function buildKml(project) {
  const summary = computeSurveySummary(project.points, project.closedPolygon);
  const coordsList = project.points
    .map((pt) => `${pt.lon.toFixed(7)},${pt.lat.toFixed(7)},${pt.alt !== null ? pt.alt.toFixed(2) : 0}`)
    .join(' ');
  const closedCoordsList =
    project.points.length >= 3
      ? `${coordsList} ${project.points[0].lon.toFixed(7)},${project.points[0].lat.toFixed(7)},${
          project.points[0].alt !== null ? project.points[0].alt.toFixed(2) : 0
        }`
      : coordsList;

  const pointPlacemarks = project.points
    .map((pt, idx) => {
      const seg = idx > 0 ? summary.segments[idx - 1] : null;
      const descLines = [
        `緯度: ${pt.lat.toFixed(7)} / 経度: ${pt.lon.toFixed(7)}`,
        pt.alt !== null ? `標高: ${pt.alt.toFixed(2)} m` : '標高: なし',
        pt.accuracy !== null ? `水平精度: ±${pt.accuracy.toFixed(1)} m (${pt.sampleCount || 1}回)` : '',
        seg ? `前点から: ${seg.horizontalDistance.toFixed(2)} m (${seg.compass} ${seg.azimuth.toFixed(1)}°)` : '',
        pt.memo ? `メモ: ${pt.memo}` : '',
        `記録日時: ${pt.timestamp}`,
      ].filter(Boolean);
      return `    <Placemark>
      <name>${escapeXml(pt.label)}</name>
      <description>${escapeXml(descLines.join('\n'))}</description>
      <styleUrl>#surveyPoint</styleUrl>
      <Point>
        <coordinates>${pt.lon.toFixed(7)},${pt.lat.toFixed(7)},${pt.alt !== null ? pt.alt.toFixed(2) : 0}</coordinates>
      </Point>
    </Placemark>`;
    })
    .join('\n');

  const pathPlacemark =
    project.points.length >= 2
      ? `    <Placemark>
      <name>${escapeXml(project.name)} 測線</name>
      <description>${escapeXml(`総延長: ${summary.perimeterHorizontal.toFixed(2)} m`)}</description>
      <styleUrl>#surveyLine</styleUrl>
      <LineString>
        <tessellate>1</tessellate>
        <coordinates>${project.closedPolygon && project.points.length >= 3 ? closedCoordsList : coordsList}</coordinates>
      </LineString>
    </Placemark>`
      : '';

  const polygonPlacemark =
    project.closedPolygon && project.points.length >= 3
      ? `    <Placemark>
      <name>${escapeXml(project.name)} 測量エリア</name>
      <description>${escapeXml(
        `面積: ${summary.area.areaSqm.toFixed(2)} m² (${summary.area.tsubo.toFixed(2)} 坪) / 外周長: ${summary.perimeterHorizontal.toFixed(2)} m`
      )}</description>
      <styleUrl>#surveyPolygon</styleUrl>
      <Polygon>
        <tessellate>1</tessellate>
        <outerBoundaryIs>
          <LinearRing>
            <coordinates>${closedCoordsList}</coordinates>
          </LinearRing>
        </outerBoundaryIs>
      </Polygon>
    </Placemark>`
      : '';

  return `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>${escapeXml(project.name)}</name>
    <description>${escapeXml(project.memo || '測点ノート GPS測量データ')}</description>
    <Style id="surveyPoint">
      <IconStyle>
        <color>ff1e53d9</color>
        <scale>1.1</scale>
      </IconStyle>
    </Style>
    <Style id="surveyLine">
      <LineStyle>
        <color>ff5e6b0e</color>
        <width>3</width>
      </LineStyle>
    </Style>
    <Style id="surveyPolygon">
      <LineStyle>
        <color>ff5e6b0e</color>
        <width>2.5</width>
      </LineStyle>
      <PolyStyle>
        <color>4d5e6b0e</color>
      </PolyStyle>
    </Style>
${polygonPlacemark}
${pathPlacemark}
${pointPlacemarks}
  </Document>
</kml>`;
}

export function buildProjectBackupJson(projects) {
  return JSON.stringify(
    {
      format: 'sokuten-note-backup',
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      projects: Array.isArray(projects) ? projects : [projects],
    },
    null,
    2
  );
}

export function triggerFileDownload(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 200);
}
