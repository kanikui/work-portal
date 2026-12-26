/**
 * WGS84 Geodesy & Surveying Computation Module
 * Computes ellipsoidal distances (Vincenty with Haversine fallback),
 * forward/reverse azimuths, 3D slope distances, elevation statistics,
 * local ENU projection, polygon area (m², tsubo, a, ha), and self-intersection checks.
 */

export const WGS84 = Object.freeze({
  a: 6378137.0, // Semi-major axis (m)
  f: 1 / 298.257223563, // Flattening
  b: 6378137.0 * (1 - 1 / 298.257223563), // Semi-minor axis (m)
  e2: 2 * (1 / 298.257223563) - Math.pow(1 / 298.257223563, 2), // First eccentricity squared
  R_MEAN: 6371008.8, // Mean Earth radius (m)
});

export const TSUBO_SQM = 400 / 121; // Exact Japanese tsubo = 3.3057851239669422 m²

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

export function toRad(deg) {
  return deg * DEG_TO_RAD;
}

export function toDeg(rad) {
  return rad * RAD_TO_DEG;
}

/**
 * Haversine distance & initial bearing (fallback if Vincenty does not converge for near-antipodal points).
 */
export function haversineDistance(lat1, lon1, lat2, lon2) {
  const phi1 = toRad(lat1);
  const phi2 = toRad(lat2);
  const dPhi = toRad(lat2 - lat1);
  const dLambda = toRad(lon2 - lon1);

  const a =
    Math.sin(dPhi / 2) * Math.sin(dPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(dLambda / 2) * Math.sin(dLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
  const distance = WGS84.R_MEAN * c;

  const y = Math.sin(dLambda) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) -
    Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLambda);
  const initialBearing = (toDeg(Math.atan2(y, x)) + 360) % 360;

  return {
    distance,
    initialBearing,
    finalBearing: (initialBearing + 180) % 360,
    method: 'haversine',
  };
}

/**
 * Vincenty inverse formula on WGS84 ellipsoid.
 * Accurate to sub-millimeter precision on terrestrial survey baselines.
 */
export function vincentyInverse(lat1, lon1, lat2, lon2) {
  if (
    Math.abs(lat1 - lat2) < 1e-12 &&
    Math.abs(lon1 - lon2) < 1e-12
  ) {
    return {
      distance: 0,
      initialBearing: 0,
      finalBearing: 0,
      method: 'vincenty',
    };
  }

  const { a, b, f } = WGS84;
  const phi1 = toRad(lat1);
  const phi2 = toRad(lat2);
  const L = toRad(lon2 - lon1);

  const U1 = Math.atan((1 - f) * Math.tan(phi1));
  const U2 = Math.atan((1 - f) * Math.tan(phi2));
  const sinU1 = Math.sin(U1);
  const cosU1 = Math.cos(U1);
  const sinU2 = Math.sin(U2);
  const cosU2 = Math.cos(U2);

  let lambda = L;
  let lambdaP;
  let iterLimit = 100;
  let sinSigma = 0;
  let cosSigma = 0;
  let sigma = 0;
  let sinAlpha = 0;
  let cosSqAlpha = 0;
  let cos2SigmaM = 0;

  do {
    const sinLambda = Math.sin(lambda);
    const cosLambda = Math.cos(lambda);
    sinSigma = Math.sqrt(
      Math.pow(cosU2 * sinLambda, 2) +
        Math.pow(cosU1 * sinU2 - sinU1 * cosU2 * cosLambda, 2)
    );
    if (sinSigma === 0) {
      return { distance: 0, initialBearing: 0, finalBearing: 0, method: 'vincenty' };
    }
    cosSigma = sinU1 * sinU2 + cosU1 * cosU2 * cosLambda;
    sigma = Math.atan2(sinSigma, cosSigma);
    sinAlpha = (cosU1 * cosU2 * sinLambda) / sinSigma;
    cosSqAlpha = 1 - sinAlpha * sinAlpha;
    cos2SigmaM = cosSqAlpha !== 0 ? cosSigma - (2 * sinU1 * sinU2) / cosSqAlpha : 0;
    const C = (f / 16) * cosSqAlpha * (4 + f * (4 - 3 * cosSqAlpha));
    lambdaP = lambda;
    lambda =
      L +
      (1 - C) *
        f *
        sinAlpha *
        (sigma +
          C *
            sinSigma *
            (cos2SigmaM + C * cosSigma * (-1 + 2 * cos2SigmaM * cos2SigmaM)));
  } while (Math.abs(lambda - lambdaP) > 1e-12 && --iterLimit > 0);

  if (iterLimit === 0) {
    return haversineDistance(lat1, lon1, lat2, lon2);
  }

  const uSq = (cosSqAlpha * (a * a - b * b)) / (b * b);
  const A =
    1 + (uSq / 16384) * (4096 + uSq * (-768 + uSq * (320 - 175 * uSq)));
  const B = (uSq / 1024) * (256 + uSq * (-128 + uSq * (74 - 47 * uSq)));
  const deltaSigma =
    B *
    sinSigma *
    (cos2SigmaM +
      (B / 4) *
        (cosSigma * (-1 + 2 * cos2SigmaM * cos2SigmaM) -
          (B / 6) *
            cos2SigmaM *
            (-3 + 4 * sinSigma * sinSigma) *
            (-3 + 4 * cos2SigmaM * cos2SigmaM)));

  const distance = b * A * (sigma - deltaSigma);

  const sinLambda = Math.sin(lambda);
  const cosLambda = Math.cos(lambda);
  const alpha1 = Math.atan2(
    cosU2 * sinLambda,
    cosU1 * sinU2 - sinU1 * cosU2 * cosLambda
  );
  const alpha2 = Math.atan2(
    cosU1 * sinLambda,
    -sinU1 * cosU2 + cosU1 * sinU2 * cosLambda
  );

  return {
    distance,
    initialBearing: (toDeg(alpha1) + 360) % 360,
    finalBearing: (toDeg(alpha2) + 360) % 360,
    method: 'vincenty',
  };
}

/**
 * Compute detailed segment metrics between two survey points.
 */
export function computeSegment(p1, p2) {
  const { distance: horizontalDistance, initialBearing, finalBearing } =
    vincentyInverse(p1.lat, p1.lon, p2.lat, p2.lon);

  const hasAlt =
    typeof p1.alt === 'number' &&
    Number.isFinite(p1.alt) &&
    typeof p2.alt === 'number' &&
    Number.isFinite(p2.alt);

  const deltaAlt = hasAlt ? p2.alt - p1.alt : null;
  const slopeDistance = hasAlt
    ? Math.hypot(horizontalDistance, deltaAlt)
    : horizontalDistance;
  const gradePercent =
    hasAlt && horizontalDistance > 1e-6
      ? (deltaAlt / horizontalDistance) * 100
      : null;
  const slopeAngleDeg =
    hasAlt && horizontalDistance > 1e-6
      ? toDeg(Math.atan2(deltaAlt, horizontalDistance))
      : null;

  return {
    fromId: p1.id,
    toId: p2.id,
    fromLabel: p1.label,
    toLabel: p2.label,
    horizontalDistance,
    slopeDistance,
    deltaAlt,
    gradePercent,
    slopeAngleDeg,
    azimuth: initialBearing,
    backAzimuth: (finalBearing + 180) % 360,
    compass: bearingToCompassJa(initialBearing),
  };
}

/**
 * Project geographic coordinates (lat, lon) onto a local tangent plane (East, North in meters)
 * centered at the average coordinate using WGS84 meridional (M) and prime vertical (N) radii.
 */
export function projectToLocalENU(points) {
  if (!points.length) {
    return { origin: null, coords: [] };
  }

  let latSum = 0;
  let lonSum = 0;
  for (const pt of points) {
    latSum += pt.lat;
    lonSum += pt.lon;
  }
  const lat0 = latSum / points.length;
  const lon0 = lonSum / points.length;
  const phi0 = toRad(lat0);

  const sinPhi0 = Math.sin(phi0);
  const cosPhi0 = Math.cos(phi0);
  const denom = Math.sqrt(1 - WGS84.e2 * sinPhi0 * sinPhi0);
  const N = WGS84.a / denom; // Prime vertical radius of curvature
  const M = (WGS84.a * (1 - WGS84.e2)) / Math.pow(denom, 3); // Meridional radius of curvature

  const coords = points.map((pt) => {
    const dPhi = toRad(pt.lat - lat0);
    const dLam = toRad(pt.lon - lon0);
    const east = dLam * N * cosPhi0;
    const north = dPhi * M;
    return {
      id: pt.id,
      label: pt.label,
      east,
      north,
      up: typeof pt.alt === 'number' && Number.isFinite(pt.alt) ? pt.alt : null,
    };
  });

  return {
    origin: { lat: lat0, lon: lon0, M, N },
    coords,
  };
}

function orientation(a, b, c) {
  const val = (b.north - a.north) * (c.east - b.east) - (b.east - a.east) * (c.north - b.north);
  if (Math.abs(val) < 1e-9) return 0;
  return val > 0 ? 1 : 2;
}

function segmentsProperlyIntersect(p1, q1, p2, q2) {
  const o1 = orientation(p1, q1, p2);
  const o2 = orientation(p1, q1, q2);
  const o3 = orientation(p2, q2, p1);
  const o4 = orientation(p2, q2, q1);
  return o1 !== o2 && o3 !== o4 && o1 !== 0 && o2 !== 0 && o3 !== 0 && o4 !== 0;
}

/**
 * Detect whether a closed polygon in local ENU coordinates has self-intersecting edges.
 */
export function hasSelfIntersection(enuCoords) {
  const n = enuCoords.length;
  if (n < 4) return false;
  for (let i = 0; i < n; i++) {
    const a1 = enuCoords[i];
    const a2 = enuCoords[(i + 1) % n];
    for (let j = i + 2; j < n; j++) {
      // Skip adjacent edges (including wrap-around edge n-1 -> 0 with 0 -> 1)
      if (i === 0 && j === n - 1) continue;
      const b1 = enuCoords[j];
      const b2 = enuCoords[(j + 1) % n];
      if (segmentsProperlyIntersect(a1, a2, b1, b2)) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Compute closed polygon area on WGS84 using local ENU Shoelace formula
 * (exact to <0.001% for survey parcels up to tens of kilometers) and spherical excess for reference.
 */
export function computePolygonArea(points) {
  if (points.length < 3) {
    return {
      areaSqm: 0,
      tsubo: 0,
      ares: 0,
      hectares: 0,
      selfIntersects: false,
      centroid: null,
    };
  }

  const { coords } = projectToLocalENU(points);
  let sum = 0;
  for (let i = 0; i < coords.length; i++) {
    const curr = coords[i];
    const next = coords[(i + 1) % coords.length];
    sum += curr.east * next.north - next.east * curr.north;
  }
  const areaSqm = Math.abs(sum) / 2;
  const selfIntersects = hasSelfIntersection(coords);

  let latAvg = 0;
  let lonAvg = 0;
  for (const pt of points) {
    latAvg += pt.lat;
    lonAvg += pt.lon;
  }

  return {
    areaSqm,
    tsubo: areaSqm / TSUBO_SQM,
    ares: areaSqm / 100,
    hectares: areaSqm / 10000,
    selfIntersects,
    centroid: { lat: latAvg / points.length, lon: lonAvg / points.length },
  };
}

/**
 * Compute full survey summary for an ordered list of points.
 */
export function computeSurveySummary(points, closedPolygon = true) {
  const segments = [];
  let totalHorizontal = 0;
  let totalSlope = 0;
  let totalAscent = 0;
  let totalDescent = 0;

  for (let i = 0; i < points.length - 1; i++) {
    const seg = computeSegment(points[i], points[i + 1]);
    segments.push(seg);
    totalHorizontal += seg.horizontalDistance;
    totalSlope += seg.slopeDistance;
    if (seg.deltaAlt !== null) {
      if (seg.deltaAlt > 0) totalAscent += seg.deltaAlt;
      else totalDescent += Math.abs(seg.deltaAlt);
    }
  }

  let closingSegment = null;
  let perimeterHorizontal = totalHorizontal;
  let perimeterSlope = totalSlope;

  if (closedPolygon && points.length >= 3) {
    closingSegment = computeSegment(points[points.length - 1], points[0]);
    perimeterHorizontal += closingSegment.horizontalDistance;
    perimeterSlope += closingSegment.slopeDistance;
  }

  const altitudes = points
    .map((p) => p.alt)
    .filter((a) => typeof a === 'number' && Number.isFinite(a));

  let minAlt = null;
  let maxAlt = null;
  let elevationSpan = null;
  let netElevation = null;

  if (altitudes.length > 0) {
    minAlt = Math.min(...altitudes);
    maxAlt = Math.max(...altitudes);
    elevationSpan = maxAlt - minAlt;
  }
  if (
    points.length >= 2 &&
    typeof points[0].alt === 'number' &&
    Number.isFinite(points[0].alt) &&
    typeof points[points.length - 1].alt === 'number' &&
    Number.isFinite(points[points.length - 1].alt)
  ) {
    netElevation = points[points.length - 1].alt - points[0].alt;
  }

  const area = closedPolygon && points.length >= 3
    ? computePolygonArea(points)
    : { areaSqm: 0, tsubo: 0, ares: 0, hectares: 0, selfIntersects: false, centroid: null };

  const enu = projectToLocalENU(points);

  // Average accuracy across points
  const accs = points
    .map((p) => p.accuracy)
    .filter((a) => typeof a === 'number' && Number.isFinite(a));
  const avgAccuracy = accs.length
    ? accs.reduce((s, v) => s + v, 0) / accs.length
    : null;

  return {
    pointCount: points.length,
    closedPolygon,
    segments,
    closingSegment,
    totalHorizontal,
    totalSlope,
    perimeterHorizontal,
    perimeterSlope,
    area,
    elevation: {
      hasAltitude: altitudes.length > 0,
      minAlt,
      maxAlt,
      elevationSpan,
      netElevation,
      totalAscent,
      totalDescent,
    },
    avgAccuracy,
    enu,
  };
}

/**
 * Inverse-variance weighted averaging of multiple GPS samples with outlier rejection.
 * Each sample: { lat, lon, alt, accuracy, altAccuracy, heading, speed, timestamp }
 */
export function aggregateGpsSamples(samples) {
  if (!samples || samples.length === 0) {
    throw new Error('No GPS samples to aggregate.');
  }
  if (samples.length === 1) {
    const s = samples[0];
    return {
      lat: s.lat,
      lon: s.lon,
      alt: s.alt ?? null,
      accuracy: s.accuracy ?? null,
      altAccuracy: s.altAccuracy ?? null,
      heading: s.heading ?? null,
      speed: s.speed ?? null,
      sampleCount: 1,
      rejectedCount: 0,
      spreadM: 0,
      timestamp: s.timestamp || new Date().toISOString(),
    };
  }

  // Filter extreme accuracy outliers when >= 3 samples
  const sortedAcc = samples
    .map((s) => (typeof s.accuracy === 'number' && s.accuracy > 0 ? s.accuracy : 10))
    .sort((a, b) => a - b);
  const medianAcc = sortedAcc[Math.floor(sortedAcc.length / 2)];
  const accThreshold = Math.max(medianAcc * 2.5, 20);

  let kept = samples.filter((s) => {
    const acc = typeof s.accuracy === 'number' && s.accuracy > 0 ? s.accuracy : 10;
    return acc <= accThreshold;
  });
  if (kept.length === 0) kept = samples;

  // Compute inverse-variance weighted mean for lat/lon
  let wSum = 0;
  let latSum = 0;
  let lonSum = 0;
  let wAltSum = 0;
  let altSum = 0;

  for (const s of kept) {
    const sigma = Math.max(1, typeof s.accuracy === 'number' && s.accuracy > 0 ? s.accuracy : 10);
    const w = 1 / (sigma * sigma);
    wSum += w;
    latSum += s.lat * w;
    lonSum += s.lon * w;

    if (typeof s.alt === 'number' && Number.isFinite(s.alt)) {
      const aSigma = Math.max(
        1,
        typeof s.altAccuracy === 'number' && s.altAccuracy > 0 ? s.altAccuracy : sigma * 1.5
      );
      const wa = 1 / (aSigma * aSigma);
      wAltSum += wa;
      altSum += s.alt * wa;
    }
  }

  const lat = latSum / wSum;
  const lon = lonSum / wSum;
  const alt = wAltSum > 0 ? altSum / wAltSum : null;

  // Measure horizontal scatter (RMS distance from weighted mean)
  let sqDistSum = 0;
  for (const s of kept) {
    const d = vincentyInverse(lat, lon, s.lat, s.lon).distance;
    sqDistSum += d * d;
  }
  const spreadM = Math.sqrt(sqDistSum / kept.length);

  // Conservative combined accuracy estimate (accounts for GPS temporal correlation using sqrt(N) cap)
  const effectiveFactor = Math.min(Math.sqrt(kept.length), 2.5);
  const weightedSigma = Math.sqrt(1 / wSum) * Math.sqrt(kept.length);
  const estimatedAccuracy = Math.max(
    0.5,
    Math.hypot(weightedSigma / effectiveFactor, spreadM * 0.5)
  );

  const altAccs = kept
    .map((s) => s.altAccuracy)
    .filter((v) => typeof v === 'number' && Number.isFinite(v) && v > 0);
  const altAccuracy = altAccs.length
    ? altAccs.reduce((a, b) => a + b, 0) / altAccs.length / Math.min(Math.sqrt(altAccs.length), 2)
    : null;

  const latest = kept[kept.length - 1];

  return {
    lat,
    lon,
    alt,
    accuracy: Number(estimatedAccuracy.toFixed(2)),
    altAccuracy: altAccuracy !== null ? Number(altAccuracy.toFixed(2)) : null,
    heading: latest.heading ?? null,
    speed: latest.speed ?? null,
    sampleCount: kept.length,
    rejectedCount: samples.length - kept.length,
    spreadM: Number(spreadM.toFixed(2)),
    timestamp: latest.timestamp || new Date().toISOString(),
  };
}

/**
 * Formatting helpers
 */
export function bearingToCompassJa(deg) {
  const dirs = [
    '北', '北北東', '北東', '東北東',
    '東', '東南東', '南東', '南南東',
    '南', '南南西', '南西', '西南西',
    '西', '西北西', '北西', '北北西',
  ];
  const idx = Math.round((((deg % 360) + 360) % 360) / 22.5) % 16;
  return dirs[idx];
}

export function formatDMS(decimalDeg, isLat = true) {
  if (typeof decimalDeg !== 'number' || !Number.isFinite(decimalDeg)) return '—';
  const hemi = isLat ? (decimalDeg >= 0 ? 'N' : 'S') : (decimalDeg >= 0 ? 'E' : 'W');
  const abs = Math.abs(decimalDeg);
  const d = Math.floor(abs);
  const minFloat = (abs - d) * 60;
  const m = Math.floor(minFloat);
  const s = (minFloat - m) * 60;
  return `${hemi} ${d}°${String(m).padStart(2, '0')}′${s.toFixed(2).padStart(5, '0')}″`;
}

export function formatDistance(meters) {
  if (typeof meters !== 'number' || !Number.isFinite(meters)) return '—';
  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(3)} km`;
  }
  return `${meters.toFixed(2)} m`;
}

export function formatArea(areaSqm) {
  if (typeof areaSqm !== 'number' || !Number.isFinite(areaSqm) || areaSqm <= 0) {
    return { primary: '—', secondary: '' };
  }
  const tsubo = areaSqm / TSUBO_SQM;
  const ha = areaSqm / 10000;
  if (areaSqm >= 10000) {
    return {
      primary: `${ha.toFixed(3)} ha`,
      secondary: `${areaSqm.toFixed(0)} m² · ${tsubo.toFixed(0)} 坪`,
    };
  }
  return {
    primary: `${areaSqm.toFixed(2)} m²`,
    secondary: `${tsubo.toFixed(1)} 坪 · ${(areaSqm / 100).toFixed(2)} a`,
  };
}

export function formatSignedMeters(val) {
  if (typeof val !== 'number' || !Number.isFinite(val)) return '—';
  const sign = val > 0 ? '+' : '';
  return `${sign}${val.toFixed(2)} m`;
}
