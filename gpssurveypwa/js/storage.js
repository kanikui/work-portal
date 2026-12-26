/**
 * Multi-Project Local Storage & State Persistence
 * Stores multiple survey sites/projects safely in localStorage with schema versioning
 * and supports full JSON export/import for backups (e.g. Google Drive).
 */

const STORAGE_KEY = 'sokuten_gps_survey_v1';

export function generateId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function createProjectRecord({ name = '新規現場', memo = '', closedPolygon = true } = {}) {
  const now = new Date().toISOString();
  return {
    id: generateId('prj'),
    name: name.trim() || '新規現場',
    memo: memo.trim(),
    closedPolygon,
    createdAt: now,
    updatedAt: now,
    points: [],
  };
}

export function createDefaultState() {
  const defaultProject = createProjectRecord({
    name: '現場 01（サンプル未記録）',
    memo: '屋外でGPSを受信し「測点を記録」を押して計測を開始してください',
    closedPolygon: true,
  });
  return {
    schemaVersion: 1,
    activeProjectId: defaultProject.id,
    settings: {
      samplingDurationSec: 5, // 0 = instant, 5 / 10 / 15 = precision average
      coordFormat: 'dd', // 'dd' or 'dms'
      baseLayer: 'gsi_std', // 'gsi_std' | 'gsi_photo' | 'osm' | 'cad'
      accuracyWarnThresholdM: 12,
    },
    projects: [defaultProject],
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.projects) || parsed.projects.length === 0) {
      return createDefaultState();
    }
    const defaults = createDefaultState();
    const state = {
      schemaVersion: 1,
      activeProjectId: parsed.activeProjectId || parsed.projects[0].id,
      settings: { ...defaults.settings, ...(parsed.settings || {}) },
      projects: parsed.projects,
    };
    if (!state.projects.some((p) => p.id === state.activeProjectId)) {
      state.activeProjectId = state.projects[0].id;
    }
    return state;
  } catch {
    return createDefaultState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (err) {
    console.error('Failed to persist state:', err);
    return false;
  }
}

export function getActiveProject(state) {
  return state.projects.find((p) => p.id === state.activeProjectId) || state.projects[0];
}

export function nextPointLabel(points) {
  const existing = new Set(points.map((p) => p.label));
  let idx = points.length + 1;
  while (existing.has(`P${idx}`)) idx += 1;
  return `P${idx}`;
}

export function addPointToProject(project, fix, { label = '', memo = '' } = {}) {
  const point = {
    id: generateId('pt'),
    label: label.trim() || nextPointLabel(project.points),
    lat: Number(fix.lat.toFixed(7)),
    lon: Number(fix.lon.toFixed(7)),
    alt: typeof fix.alt === 'number' && Number.isFinite(fix.alt) ? Number(fix.alt.toFixed(2)) : null,
    accuracy:
      typeof fix.accuracy === 'number' && Number.isFinite(fix.accuracy)
        ? Number(fix.accuracy.toFixed(2))
        : null,
    altAccuracy:
      typeof fix.altAccuracy === 'number' && Number.isFinite(fix.altAccuracy)
        ? Number(fix.altAccuracy.toFixed(2))
        : null,
    heading:
      typeof fix.heading === 'number' && Number.isFinite(fix.heading)
        ? Number(fix.heading.toFixed(1))
        : null,
    speed:
      typeof fix.speed === 'number' && Number.isFinite(fix.speed)
        ? Number(fix.speed.toFixed(2))
        : null,
    sampleCount: fix.sampleCount || 1,
    spreadM: typeof fix.spreadM === 'number' ? Number(fix.spreadM.toFixed(2)) : 0,
    mode: fix.mode || 'instant',
    simulated: Boolean(fix.simulated),
    timestamp: fix.timestamp || new Date().toISOString(),
    memo: memo.trim(),
  };
  project.points.push(point);
  project.updatedAt = new Date().toISOString();
  return point;
}

export function validateImportedProjectPayload(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('JSONデータの形式が正しくありません。');
  }
  const incomingProjects = Array.isArray(payload.projects)
    ? payload.projects
    : payload.project
    ? [payload.project]
    : Array.isArray(payload.points)
    ? [payload]
    : null;

  if (!incomingProjects || incomingProjects.length === 0) {
    throw new Error('読み込める測量プロジェクトが見つかりません。');
  }

  return incomingProjects.map((prj, idx) => {
    const cleanPoints = (Array.isArray(prj.points) ? prj.points : [])
      .filter((pt) => typeof pt.lat === 'number' && typeof pt.lon === 'number')
      .map((pt, pIdx) => ({
        id: generateId('pt'),
        label: String(pt.label || `P${pIdx + 1}`),
        lat: Number(pt.lat),
        lon: Number(pt.lon),
        alt: typeof pt.alt === 'number' && Number.isFinite(pt.alt) ? Number(pt.alt) : null,
        accuracy: typeof pt.accuracy === 'number' ? Number(pt.accuracy) : null,
        altAccuracy: typeof pt.altAccuracy === 'number' ? Number(pt.altAccuracy) : null,
        heading: typeof pt.heading === 'number' ? Number(pt.heading) : null,
        speed: typeof pt.speed === 'number' ? Number(pt.speed) : null,
        sampleCount: Number(pt.sampleCount) || 1,
        spreadM: Number(pt.spreadM) || 0,
        mode: pt.mode || 'instant',
        simulated: Boolean(pt.simulated),
        timestamp: pt.timestamp || new Date().toISOString(),
        memo: String(pt.memo || ''),
      }));

    return {
      id: generateId('prj'),
      name: String(prj.name || `インポート現場 ${idx + 1}`),
      memo: String(prj.memo || ''),
      closedPolygon: prj.closedPolygon !== false,
      createdAt: prj.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      points: cleanPoints,
    };
  });
}
