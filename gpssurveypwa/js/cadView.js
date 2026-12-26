/**
 * Offline Local Metric Survey Drawing (平面測量図 / SVG CAD View)
 * Renders an accurate North-up local ENU (East-North) metric coordinate plot
 * with dynamic meter grid, scale bar, north arrow, area shading, edge lengths,
 * elevation deltas, and live GPS position. Works 100% offline.
 */

import { formatDistance, formatArea } from './geodesy.js';

function niceGridStep(spanMeters) {
  const target = Math.max(spanMeters / 5, 1);
  const mag = Math.pow(10, Math.floor(Math.log10(target)));
  const norm = target / mag;
  if (norm < 1.5) return mag;
  if (norm < 3.5) return 2 * mag;
  if (norm < 7.5) return 5 * mag;
  return 10 * mag;
}

export function renderCadPlot(svgEl, { points, summary, liveFix, selectedPointId, onPointSelect }) {
  if (!svgEl) return;

  const rect = svgEl.getBoundingClientRect();
  const width = Math.max(320, Math.round(rect.width || 380));
  const height = Math.max(280, Math.round(rect.height || 360));
  svgEl.setAttribute('viewBox', `0 0 ${width} ${height}`);

  const coords = summary.enu.coords || [];

  // Project live GPS into the same ENU frame if we have an origin
  let liveEnu = null;
  if (liveFix && summary.enu.origin) {
    const o = summary.enu.origin;
    const dPhi = ((liveFix.lat - o.lat) * Math.PI) / 180;
    const dLam = ((liveFix.lon - o.lon) * Math.PI) / 180;
    const cosPhi0 = Math.cos((o.lat * Math.PI) / 180);
    liveEnu = {
      east: dLam * o.N * cosPhi0,
      north: dPhi * o.M,
      accuracy: liveFix.accuracy || 5,
    };
  }

  if (coords.length === 0) {
    svgEl.innerHTML = `
      <rect width="${width}" height="${height}" fill="#F2F4EE"/>
      <g stroke="#DCE2D7" stroke-width="1">
        ${Array.from({ length: 12 }, (_, i) => {
          const x = Math.round(((i + 1) * width) / 13);
          return `<line x1="${x}" y1="0" x2="${x}" y2="${height}"/>`;
        }).join('')}
        ${Array.from({ length: 10 }, (_, i) => {
          const y = Math.round(((i + 1) * height) / 11);
          return `<line x1="0" y1="${y}" x2="${width}" y2="${y}"/>`;
        }).join('')}
      </g>
      <text x="${width / 2}" y="${height / 2 - 8}" text-anchor="middle" fill="#4B5A68" font-size="14" font-weight="600" font-family="Noto Sans JP, sans-serif">
        オフライン平面測量図（北上 / メートル座標）
      </text>
      <text x="${width / 2}" y="${height / 2 + 16}" text-anchor="middle" fill="#70808F" font-size="12" font-family="Noto Sans JP, sans-serif">
        測点を記録すると実寸比率で自動作図されます
      </text>
    `;
    return;
  }

  // Determine bounding box in meters
  let minE = Infinity;
  let maxE = -Infinity;
  let minN = Infinity;
  let maxN = -Infinity;
  for (const c of coords) {
    minE = Math.min(minE, c.east);
    maxE = Math.max(maxE, c.east);
    minN = Math.min(minN, c.north);
    maxN = Math.max(maxN, c.north);
  }
  if (liveEnu && Math.hypot(liveEnu.east, liveEnu.north) < 5000) {
    minE = Math.min(minE, liveEnu.east);
    maxE = Math.max(maxE, liveEnu.east);
    minN = Math.min(minN, liveEnu.north);
    maxN = Math.max(maxN, liveEnu.north);
  }

  const spanE = Math.max(maxE - minE, 12);
  const spanN = Math.max(maxN - minN, 12);
  const padSide = 52;
  const padTop = 98;
  const padBottom = 48;
  const availW = Math.max(120, width - padSide * 2);
  const availH = Math.max(100, height - padTop - padBottom);
  const scale = Math.min(availW / spanE, availH / spanN);

  const midE = (minE + maxE) / 2;
  const midN = (minN + maxN) / 2;
  const centerX = width / 2;
  const centerY = padTop + availH / 2;
  const toX = (e) => centerX + (e - midE) * scale;
  const toY = (n) => centerY - (n - midN) * scale;

  const gridStep = niceGridStep(Math.max(spanE, spanN));
  const startE = Math.floor((midE - centerX / scale) / gridStep) * gridStep;
  const endE = Math.ceil((midE + (width - centerX) / scale) / gridStep) * gridStep;
  const startN = Math.floor((midN - (height - centerY) / scale) / gridStep) * gridStep;
  const endN = Math.ceil((midN + centerY / scale) / gridStep) * gridStep;

  const parts = [];
  parts.push(`<rect width="${width}" height="${height}" fill="#F3F5EF"/>`);

  // Grid lines
  parts.push('<g stroke="#DDE3D8" stroke-width="1">');
  for (let e = startE; e <= endE; e += gridStep) {
    const x = toX(e);
    parts.push(`<line x1="${x.toFixed(1)}" y1="0" x2="${x.toFixed(1)}" y2="${height}"/>`);
  }
  for (let n = startN; n <= endN; n += gridStep) {
    const y = toY(n);
    parts.push(`<line x1="0" y1="${y.toFixed(1)}" x2="${width}" y2="${y.toFixed(1)}"/>`);
  }
  parts.push('</g>');

  // Origin axes (E=0, N=0)
  const ox = toX(0);
  const oy = toY(0);
  parts.push(
    `<g stroke="#C6D0C1" stroke-width="1.2" stroke-dasharray="4 4">
      <line x1="${ox.toFixed(1)}" y1="0" x2="${ox.toFixed(1)}" y2="${height}"/>
      <line x1="0" y1="${oy.toFixed(1)}" x2="${width}" y2="${oy.toFixed(1)}"/>
    </g>`
  );

  // Polygon fill
  if (summary.closedPolygon && coords.length >= 3) {
    const polyPts = coords.map((c) => `${toX(c.east).toFixed(1)},${toY(c.north).toFixed(1)}`).join(' ');
    const fill = summary.area.selfIntersects ? 'rgba(196,43,43,0.14)' : 'rgba(14,107,94,0.15)';
    const stroke = summary.area.selfIntersects ? '#C42B2B' : '#0E6B5E';
    parts.push(`<polygon points="${polyPts}" fill="${fill}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round"/>`);
  } else if (coords.length >= 2) {
    const linePts = coords.map((c) => `${toX(c.east).toFixed(1)},${toY(c.north).toFixed(1)}`).join(' ');
    parts.push(`<polyline points="${linePts}" fill="none" stroke="#0E6B5E" stroke-width="2.5" stroke-linejoin="round"/>`);
  }

  // Closing dashed stroke
  if (summary.closingSegment && coords.length >= 3) {
    const last = coords[coords.length - 1];
    const first = coords[0];
    parts.push(
      `<line x1="${toX(last.east).toFixed(1)}" y1="${toY(last.north).toFixed(1)}" x2="${toX(first.east).toFixed(1)}" y2="${toY(first.north).toFixed(1)}" stroke="#0E6B5E" stroke-width="2" stroke-dasharray="6 5"/>`
    );
  }

  // Edge distance badges
  const allEdges = [...summary.segments];
  if (summary.closingSegment) allEdges.push(summary.closingSegment);
  allEdges.forEach((seg, idx) => {
    const isClosing = summary.closingSegment && idx === allEdges.length - 1;
    const c1 = isClosing ? coords[coords.length - 1] : coords[idx];
    const c2 = isClosing ? coords[0] : coords[idx + 1];
    if (!c1 || !c2) return;
    const mx = (toX(c1.east) + toX(c2.east)) / 2;
    const my = (toY(c1.north) + toY(c2.north)) / 2;
    const text = formatDistance(seg.horizontalDistance);
    const boxW = Math.max(46, text.length * 7 + 12);
    parts.push(`
      <g transform="translate(${mx.toFixed(1)}, ${my.toFixed(1)})">
        <rect x="${(-boxW / 2).toFixed(1)}" y="-10" width="${boxW}" height="20" rx="4" fill="#FFFFFF" fill-opacity="0.92" stroke="#C7D1C5" stroke-width="1"/>
        <text x="0" y="4" text-anchor="middle" fill="#141C24" font-size="10.5" font-weight="600" font-family="JetBrains Mono, monospace">${text}</text>
      </g>
    `);
  });

  // Area watermark in center of polygon
  if (summary.closedPolygon && coords.length >= 3 && summary.area.areaSqm > 0) {
    const areaFmt = formatArea(summary.area.areaSqm);
    parts.push(`
      <g transform="translate(${toX(0).toFixed(1)}, ${toY(0).toFixed(1)})">
        <rect x="-66" y="-20" width="132" height="40" rx="8" fill="#16202A" fill-opacity="0.82"/>
        <text x="0" y="-2" text-anchor="middle" fill="#FFFFFF" font-size="12" font-weight="700" font-family="JetBrains Mono, monospace">${areaFmt.primary}</text>
        <text x="0" y="13" text-anchor="middle" fill="#B5D8D2" font-size="10" font-family="Noto Sans JP, sans-serif">${summary.area.tsubo.toFixed(1)} 坪</text>
      </g>
    `);
  }

  // Live GPS marker
  if (liveEnu) {
    const gx = toX(liveEnu.east);
    const gy = toY(liveEnu.north);
    const r = Math.min(80, Math.max(6, liveEnu.accuracy * scale));
    parts.push(`
      <circle cx="${gx.toFixed(1)}" cy="${gy.toFixed(1)}" r="${r.toFixed(1)}" fill="#0E6B5E" fill-opacity="0.14" stroke="#0E6B5E" stroke-width="1.2"/>
      <circle cx="${gx.toFixed(1)}" cy="${gy.toFixed(1)}" r="5.5" fill="#0E6B5E" stroke="#FFFFFF" stroke-width="2"/>
    `);
  }

  // Survey point nodes
  coords.forEach((c, idx) => {
    const x = toX(c.east);
    const y = toY(c.north);
    const isSelected = c.id === selectedPointId;
    const isLatest = idx === coords.length - 1;
    const fill = isSelected || isLatest ? '#D9531E' : '#16202A';
    parts.push(`
      <g class="cad-point-node" data-point-id="${c.id}" style="cursor:pointer">
        ${isSelected ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="17" fill="#D9531E" fill-opacity="0.22"/>` : ''}
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="12" fill="${fill}" stroke="#FFFFFF" stroke-width="2.2"/>
        <text x="${x.toFixed(1)}" y="${(y + 3.5).toFixed(1)}" text-anchor="middle" fill="#FFFFFF" font-size="9.5" font-weight="700" font-family="JetBrains Mono, monospace">${c.label.slice(0, 4)}</text>
      </g>
    `);
  });

  // North arrow (top right)
  const nx = width - 32;
  const ny = 36;
  parts.push(`
    <g transform="translate(${nx}, ${ny})">
      <circle cx="0" cy="0" r="18" fill="#FFFFFF" fill-opacity="0.92" stroke="#C7D1C5"/>
      <polygon points="0,-12 5,5 0,2 -5,5" fill="#D9531E"/>
      <text x="0" y="14" text-anchor="middle" fill="#16202A" font-size="8.5" font-weight="700" font-family="Inter, sans-serif">N</text>
    </g>
  `);

  // Dynamic Scale bar (bottom left)
  const barMeters = gridStep;
  const barPx = Math.max(36, Math.min(130, barMeters * scale));
  const actualMeters = barPx / scale;
  const barLabel = actualMeters >= 1000 ? `${(actualMeters / 1000).toFixed(2)} km` : `${actualMeters.toFixed(1)} m`;
  parts.push(`
    <g transform="translate(18, ${height - 26})">
      <rect x="-6" y="-14" width="${(barPx + 12).toFixed(1)}" height="24" rx="4" fill="#FFFFFF" fill-opacity="0.88" stroke="#D1D8CE"/>
      <line x1="0" y1="2" x2="${barPx.toFixed(1)}" y2="2" stroke="#16202A" stroke-width="2.5"/>
      <line x1="0" y1="-2" x2="0" y2="5" stroke="#16202A" stroke-width="2"/>
      <line x1="${barPx.toFixed(1)}" y1="-2" x2="${barPx.toFixed(1)}" y2="5" stroke="#16202A" stroke-width="2"/>
      <text x="${(barPx / 2).toFixed(1)}" y="-4" text-anchor="middle" fill="#16202A" font-size="9.5" font-weight="600" font-family="JetBrains Mono, monospace">${barLabel}</text>
    </g>
  `);

  svgEl.innerHTML = parts.join('');

  if (onPointSelect) {
    svgEl.querySelectorAll('.cad-point-node').forEach((node) => {
      node.addEventListener('click', () => {
        onPointSelect(node.getAttribute('data-point-id'));
      });
    });
  }
}
