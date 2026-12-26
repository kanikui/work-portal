/**
 * 測点ノート (Sokuten Note) — Main Application Controller
 * Connects Geodesy engine, GPS tracker, multi-project storage, Leaflet map,
 * offline ENU CAD plot, and CSV / GeoJSON / KML / JSON exporters.
 */

import {
  computeSurveySummary,
  formatArea,
  formatDistance,
  formatDMS,
  formatSignedMeters,
  vincentyInverse,
  bearingToCompassJa,
} from './geodesy.js';
import { GpsTracker, classifyAccuracy } from './gps.js';
import {
  loadState,
  saveState,
  getActiveProject,
  createProjectRecord,
  addPointToProject,
  nextPointLabel,
  validateImportedProjectPayload,
} from './storage.js';
import {
  buildCsv,
  buildGeoJson,
  buildKml,
  buildProjectBackupJson,
  sanitizeFilename,
  triggerFileDownload,
} from './exporters.js';
import { SurveyMapView } from './mapView.js';
import { renderCadPlot } from './cadView.js';

const $ = (id) => document.getElementById(id);

class SurveyApp {
  constructor() {
    this.state = loadState();
    this.selectedPointId = null;
    this.isSampling = false;
    this.simWalkStep = 0;
    this.toastTimer = null;

    this.mapView = new SurveyMapView('map-container', {
      onMapClick: (latlng) => this.handleMapClick(latlng),
      onPointSelect: (ptId) => this.openPointModal(ptId),
    });

    this.gps = new GpsTracker({
      onUpdate: (fix) => this.handleGpsUpdate(fix),
      onError: () => {},
      onStatusChange: (status, msg) => this.handleGpsStatus(status, msg),
    });
  }

  init() {
    this.registerServiceWorker();
    this.bindEvents();

    const mapReady = this.mapView.init(this.state.settings.baseLayer);
    if (!mapReady) {
      // Automatic fallback to offline CAD view if Leaflet CDN could not load
      this.state.settings.baseLayer = 'cad';
    }
    this.applyBaseLayer(this.state.settings.baseLayer);
    this.renderAll();

    // Start real GPS tracking automatically
    const started = this.gps.startRealGps();
    if (!started) {
      this.showToast('実機GPSが利用できない環境です。テスト測位モードをお試しください。');
    }

    window.addEventListener('resize', () => {
      if (this.state.settings.baseLayer === 'cad') {
        this.renderCad();
      } else {
        this.mapView.invalidateSize();
      }
    });
  }

  registerServiceWorker() {
    if ('serviceWorker' in navigator && window.isSecureContext) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  get project() {
    return getActiveProject(this.state);
  }

  persist() {
    saveState(this.state);
  }

  bindEvents() {
    // Layer switcher
    document.querySelectorAll('.layer-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        const layer = btn.getAttribute('data-layer');
        this.state.settings.baseLayer = layer;
        this.persist();
        this.applyBaseLayer(layer);
      });
    });

    // Map utilities
    $('btn-center-gps').addEventListener('click', () => {
      if (this.gps.latestFix) {
        if (this.state.settings.baseLayer === 'cad') {
          this.renderCad();
        } else {
          this.mapView.centerOn(this.gps.latestFix.lat, this.gps.latestFix.lon, 18);
        }
      } else {
        this.showToast('現在地をまだ受信していません');
      }
    });

    $('btn-fit-bounds').addEventListener('click', () => {
      if (this.project.points.length === 0) {
        this.showToast('記録された測点がまだありません');
        return;
      }
      if (this.state.settings.baseLayer === 'cad') {
        this.renderCad();
      } else {
        this.mapView.fitSurveyBounds(this.project.points);
      }
    });

    // Tabs
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.getAttribute('data-tab');
        this.switchTab(tab);
      });
    });

    // Coordinate format toggle
    $('btn-toggle-coord-fmt').addEventListener('click', () => {
      this.state.settings.coordFormat =
        this.state.settings.coordFormat === 'dd' ? 'dms' : 'dd';
      this.persist();
      this.renderLiveTelemetry();
      this.renderPointsList();
    });

    // Survey mode (Polygon vs Route)
    $('mode-polygon').addEventListener('click', () => {
      this.project.closedPolygon = true;
      this.persist();
      this.renderAll();
    });
    $('mode-route').addEventListener('click', () => {
      this.project.closedPolygon = false;
      this.persist();
      this.renderAll();
    });

    // Sampling duration
    document.querySelectorAll('[data-duration]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.state.settings.samplingDurationSec = Number(btn.getAttribute('data-duration'));
        this.persist();
        this.renderSettings();
      });
    });

    // Simulation toggle & GPS pill shortcut
    $('btn-toggle-sim').addEventListener('click', () => this.toggleSimulationMode());
    $('btn-gps-status').addEventListener('click', () => {
      this.switchTab('measure');
    });
    $('btn-sim-step').addEventListener('click', () => {
      this.gps.stepSimulationWalk(this.simWalkStep++);
      if (this.gps.latestFix) {
        this.mapView.centerOn(this.gps.latestFix.lat, this.gps.latestFix.lon, 18);
      }
      this.showToast('次の測点付近へ模擬移動しました');
    });

    // Record & Undo
    $('btn-record-point').addEventListener('click', () => this.handleRecordPoint());
    $('btn-cancel-sampling').addEventListener('click', () => this.gps.cancelCapture());
    $('btn-undo-point').addEventListener('click', () => this.handleUndoPoint());
    $('btn-clear-points').addEventListener('click', () => this.handleClearPoints());

    // Modals open/close
    $('btn-open-projects').addEventListener('click', () => this.openProjectsModal());
    $('btn-open-export').addEventListener('click', () => this.openExportModal());

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        $(btn.getAttribute('data-close-modal')).classList.add('is-hidden');
      });
    });
    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) backdrop.classList.add('is-hidden');
      });
    });

    // New Project Form
    $('form-new-project').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = $('input-project-name').value.trim();
      const memo = $('input-project-memo').value.trim();
      if (!name) return;
      const prj = createProjectRecord({ name, memo, closedPolygon: true });
      this.state.projects.unshift(prj);
      this.state.activeProjectId = prj.id;
      this.persist();
      $('input-project-name').value = '';
      $('input-project-memo').value = '';
      this.renderAll();
      this.renderProjectsList();
      $('modal-projects').classList.add('is-hidden');
      this.showToast(`現場「${prj.name}」を作成しました`);
    });

    // JSON Backup Import
    $('input-import-json').addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        const imported = validateImportedProjectPayload(parsed);
        this.state.projects = [...imported, ...this.state.projects];
        this.state.activeProjectId = imported[0].id;
        this.persist();
        this.renderAll();
        this.renderProjectsList();
        this.showToast(`${imported.length}件の現場データを復元しました`);
      } catch (err) {
        this.showToast(`復元エラー: ${err.message}`);
      } finally {
        e.target.value = '';
      }
    });

    // Exporters
    $('btn-export-csv').addEventListener('click', () => this.exportData('csv'));
    $('btn-export-geojson').addEventListener('click', () => this.exportData('geojson'));
    $('btn-export-kml').addEventListener('click', () => this.exportData('kml'));
    $('btn-export-json').addEventListener('click', () => this.exportData('json'));

    // Edit Point Form
    $('form-edit-point').addEventListener('submit', (e) => {
      e.preventDefault();
      this.savePointEdits();
    });
    $('btn-point-delete').addEventListener('click', () => this.deleteEditingPoint());
    $('btn-point-up').addEventListener('click', () => this.reorderEditingPoint(-1));
    $('btn-point-down').addEventListener('click', () => this.reorderEditingPoint(1));
  }

  switchTab(tab) {
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      const active = btn.getAttribute('data-tab') === tab;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    document.querySelectorAll('.tab-panel').forEach((panel) => {
      panel.classList.toggle('is-active', panel.id === `panel-${tab}`);
    });
  }

  applyBaseLayer(layer) {
    document.querySelectorAll('.layer-chip').forEach((chip) => {
      chip.classList.toggle('is-active', chip.getAttribute('data-layer') === layer);
    });

    const isCad = layer === 'cad' || !this.mapView.available;
    $('map-container').classList.toggle('is-hidden', isCad);
    $('cad-container').classList.toggle('is-hidden', !isCad);

    if (isCad) {
      this.renderCad();
    } else {
      this.mapView.setBaseLayer(layer);
      this.mapView.invalidateSize();
      const summary = computeSurveySummary(this.project.points, this.project.closedPolygon);
      this.mapView.renderSurvey(this.project.points, summary, this.selectedPointId);
    }
  }

  toggleSimulationMode() {
    if (this.gps.simulationMode) {
      this.gps.startRealGps();
      this.showToast('実機GPSモードに切り替えました');
    } else {
      const pts = this.project.points;
      const startCenter = pts.length
        ? { lat: pts[pts.length - 1].lat, lon: pts[pts.length - 1].lon }
        : null;
      this.gps.startSimulation(startCenter);
      this.showToast('テスト測位モードを開始しました（地図タップで移動可）');
    }
    this.renderSimUi();
  }

  renderSimUi() {
    const isSim = this.gps.simulationMode;
    $('sim-banner').classList.toggle('is-hidden', !isSim);
    const btn = $('btn-toggle-sim');
    btn.textContent = isSim ? '実機GPSへ戻す' : 'テスト測位をON';
    btn.classList.toggle('is-on', isSim);
  }

  handleMapClick(latlng) {
    if (this.gps.simulationMode) {
      this.gps.moveSimulationTo(latlng.lat, latlng.lon);
      this.showToast('仮想現在地を移動しました');
    }
  }

  handleGpsStatus(status, message) {
    $('gps-status-message').textContent = message;
    const pill = $('gps-pill-text');
    const pillBtn = $('btn-gps-status');
    pillBtn.className = 'gps-pill';

    if (status === 'simulated') {
      pillBtn.classList.add('is-simulated');
      pill.textContent = 'SIM 稼働中';
    } else if (status === 'error' || status === 'unsupported' || status === 'insecure') {
      pillBtn.classList.add('is-error');
      pill.textContent = 'GPS停止';
    } else if (status === 'searching') {
      pillBtn.classList.add('is-searching');
      pill.textContent = '測位中…';
    }
    this.renderSimUi();
  }

  handleGpsUpdate(fix) {
    const pillBtn = $('btn-gps-status');
    const pillText = $('gps-pill-text');
    const q = classifyAccuracy(fix.accuracy);

    pillBtn.className = 'gps-pill';
    if (fix.simulated) {
      pillBtn.classList.add('is-simulated');
      pillText.textContent = `SIM ±${fix.accuracy.toFixed(1)}m`;
    } else {
      pillBtn.classList.add(`is-${q.level}`);
      pillText.textContent = fix.accuracy !== null ? `±${fix.accuracy.toFixed(1)}m ${q.label}` : '測位中';
    }

    this.mapView.updateLiveGps(fix, false);
    this.renderLiveTelemetry();
    if (this.state.settings.baseLayer === 'cad') {
      this.renderCad();
    }
  }

  async handleRecordPoint() {
    if (this.isSampling) return;
    if (!this.gps.latestFix) {
      this.showToast('GPS測位が完了していません。屋内なら「テスト測位をON」をお試しください。');
      return;
    }

    const durationSec = this.state.settings.samplingDurationSec;
    const overlay = $('sampling-progress');
    const fill = $('sampling-fill');
    const meta = $('sampling-meta');

    if (durationSec > 0) {
      this.isSampling = true;
      overlay.classList.remove('is-hidden');
      fill.style.width = '0%';
      meta.textContent = `1件 / 残り ${durationSec.toFixed(1)}秒`;
    }

    try {
      const captured = await this.gps.capturePoint({
        durationSec,
        onProgress: ({ elapsedMs, durationMs, sampleCount, latestAccuracy }) => {
          const pct = Math.min(100, (elapsedMs / durationMs) * 100);
          const rem = Math.max(0, (durationMs - elapsedMs) / 1000);
          fill.style.width = `${pct.toFixed(1)}%`;
          meta.textContent = `${sampleCount}件 (±${latestAccuracy ? latestAccuracy.toFixed(1) : '—'}m) / 残り ${rem.toFixed(1)}秒`;
        },
      });

      const point = addPointToProject(this.project, captured);
      this.selectedPointId = point.id;
      this.persist();
      this.renderAll();

      if (navigator.vibrate) {
        try { navigator.vibrate(40); } catch {}
      }

      const accStr = point.accuracy !== null ? `（±${point.accuracy.toFixed(1)}m）` : '';
      this.showToast(`測点 ${point.label} を記録しました${accStr}`);
    } catch (err) {
      if (err.message === 'CANCELLED') {
        this.showToast('サンプリングを中止しました');
      } else {
        this.showToast(err.message || '測点の記録に失敗しました');
      }
    } finally {
      this.isSampling = false;
      overlay.classList.add('is-hidden');
    }
  }

  handleUndoPoint() {
    if (this.project.points.length === 0) return;
    const removed = this.project.points.pop();
    this.project.updatedAt = new Date().toISOString();
    if (this.selectedPointId === removed.id) this.selectedPointId = null;
    this.persist();
    this.renderAll();
    this.showToast(`測点 ${removed.label} を取り消しました`);
  }

  handleClearPoints() {
    if (this.project.points.length === 0) return;
    if (!window.confirm(`「${this.project.name}」の測点（${this.project.points.length}点）をすべて消去しますか？`)) {
      return;
    }
    this.project.points = [];
    this.project.updatedAt = new Date().toISOString();
    this.selectedPointId = null;
    this.persist();
    this.renderAll();
    this.showToast('測点をすべて消去しました');
  }

  renderAll() {
    const summary = computeSurveySummary(this.project.points, this.project.closedPolygon);

    $('active-project-name').textContent = this.project.name;
    $('badge-point-count').textContent = String(this.project.points.length);
    $('btn-undo-point').disabled = this.project.points.length === 0;

    // Next point label on capture button
    const nextLbl = nextPointLabel(this.project.points);
    $('record-btn-title').textContent = `測点を記録（${nextLbl}）`;

    // Summary strip
    const isClosedArea = this.project.closedPolygon && this.project.points.length >= 3;
    $('metric-dist-label').textContent = isClosedArea ? '外周長（閉合）' : '総水平距離';
    $('metric-distance').textContent = formatDistance(
      isClosedArea ? summary.perimeterHorizontal : summary.totalHorizontal
    );
    $('metric-slope-dist').textContent =
      this.project.points.length >= 2
        ? `斜距離 ${formatDistance(isClosedArea ? summary.perimeterSlope : summary.totalSlope)}`
        : '斜距離 —';

    if (isClosedArea && summary.area.areaSqm > 0) {
      const aFmt = formatArea(summary.area.areaSqm);
      $('metric-area').textContent = aFmt.primary;
      $('metric-area-sub').textContent = aFmt.secondary;
    } else if (!this.project.closedPolygon) {
      $('metric-area').textContent = '路線モード';
      $('metric-area-sub').textContent = '面積算出オフ';
    } else {
      $('metric-area').textContent = '—';
      $('metric-area-sub').textContent = `あと${Math.max(0, 3 - this.project.points.length)}点で算出`;
    }

    if (summary.elevation.hasAltitude && this.project.points.length >= 2) {
      $('metric-elev').textContent = `${summary.elevation.elevationSpan.toFixed(2)} m`;
      $('metric-elev-sub').textContent = `始→終 ${formatSignedMeters(summary.elevation.netElevation)}`;
    } else if (summary.elevation.hasAltitude) {
      $('metric-elev').textContent = `${summary.elevation.minAlt.toFixed(1)} m`;
      $('metric-elev-sub').textContent = '現在1点の標高';
    } else {
      $('metric-elev').textContent = '—';
      $('metric-elev-sub').textContent = '標高未取得';
    }

    // Self-intersection warning
    $('intersect-warning').classList.toggle('is-hidden', !summary.area.selfIntersects);

    this.renderSettings();
    this.renderLiveTelemetry();
    this.renderPointsList(summary);
    this.renderSegmentsList(summary);

    // Update map and CAD views
    this.mapView.renderSurvey(this.project.points, summary, this.selectedPointId);
    if (this.state.settings.baseLayer === 'cad') {
      this.renderCad(summary);
    }
  }

  renderCad(precomputedSummary = null) {
    const summary =
      precomputedSummary || computeSurveySummary(this.project.points, this.project.closedPolygon);
    renderCadPlot($('cad-svg'), {
      points: this.project.points,
      summary,
      liveFix: this.gps.latestFix,
      selectedPointId: this.selectedPointId,
      onPointSelect: (ptId) => this.openPointModal(ptId),
    });
  }

  renderSettings() {
    $('mode-polygon').classList.toggle('is-active', this.project.closedPolygon);
    $('mode-route').classList.toggle('is-active', !this.project.closedPolygon);

    const dur = this.state.settings.samplingDurationSec;
    document.querySelectorAll('[data-duration]').forEach((btn) => {
      btn.classList.toggle('is-active', Number(btn.getAttribute('data-duration')) === dur);
    });
    $('record-btn-sub').textContent =
      dur > 0 ? `${dur}秒サンプリング平均モード` : 'ワンタップ即時記録モード';
    this.renderSimUi();
  }

  renderLiveTelemetry() {
    const fix = this.gps.latestFix;
    const fmt = this.state.settings.coordFormat;
    $('btn-toggle-coord-fmt').textContent = fmt === 'dd' ? '10進法 (DD)' : '度分秒 (DMS)';

    if (!fix) {
      $('live-lat').textContent = '—';
      $('live-lon').textContent = '—';
      $('live-alt').textContent = '—';
      $('live-acc').textContent = '—';
      $('live-heading').textContent = '—';
      $('live-dist-prev').textContent = '—';
      return;
    }

    $('live-lat').textContent = fmt === 'dd' ? fix.lat.toFixed(7) : formatDMS(fix.lat, true);
    $('live-lon').textContent = fmt === 'dd' ? fix.lon.toFixed(7) : formatDMS(fix.lon, false);
    $('live-alt').textContent =
      fix.alt !== null
        ? `${fix.alt.toFixed(2)} m${fix.altAccuracy ? ` (±${fix.altAccuracy.toFixed(1)})` : ''}`
        : '未取得';
    $('live-acc').textContent = fix.accuracy !== null ? `±${fix.accuracy.toFixed(2)} m` : '—';
    $('live-heading').textContent =
      fix.heading !== null
        ? `${bearingToCompassJa(fix.heading)} (${fix.heading.toFixed(0)}°)`
        : '—';

    if (this.project.points.length > 0) {
      const last = this.project.points[this.project.points.length - 1];
      const inv = vincentyInverse(last.lat, last.lon, fix.lat, fix.lon);
      $('live-dist-prev').textContent = `${formatDistance(inv.distance)} (${bearingToCompassJa(inv.initialBearing)})`;
    } else {
      $('live-dist-prev').textContent = '最初の測点';
    }
  }

  renderPointsList(precomputedSummary = null) {
    const summary =
      precomputedSummary || computeSurveySummary(this.project.points, this.project.closedPolygon);
    const listEl = $('points-list');
    const fmt = this.state.settings.coordFormat;

    if (this.project.points.length === 0) {
      listEl.innerHTML =
        '<div class="empty-state">まだ測点がありません。<br>下の「測点を記録」ボタンを押して最初のポイントを記録してください。</div>';
      return;
    }

    listEl.innerHTML = this.project.points
      .map((pt, idx) => {
        const seg = idx > 0 ? summary.segments[idx - 1] : null;
        const latStr = fmt === 'dd' ? pt.lat.toFixed(6) : formatDMS(pt.lat, true);
        const lonStr = fmt === 'dd' ? pt.lon.toFixed(6) : formatDMS(pt.lon, false);
        const selectedCls = pt.id === this.selectedPointId ? ' is-selected' : '';
        return `
          <div class="point-row${selectedCls}" data-pt-id="${pt.id}">
            <div class="point-tag">${this.escapeHtml(pt.label)}</div>
            <div class="point-main">
              <div class="point-top">
                <span class="point-coords mono">${latStr}, ${lonStr}</span>
                ${pt.simulated ? '<span class="point-chip is-sim">SIM</span>' : ''}
                ${pt.sampleCount > 1 ? `<span class="point-chip mono">${pt.sampleCount}回平均</span>` : ''}
              </div>
              <div class="point-sub mono">
                <span>標高 ${pt.alt !== null ? `${pt.alt.toFixed(2)}m` : '—'}</span>
                <span>精度 ${pt.accuracy !== null ? `±${pt.accuracy.toFixed(1)}m` : '—'}</span>
                ${seg ? `<span>前点 ${formatDistance(seg.horizontalDistance)}</span>` : ''}
              </div>
              ${pt.memo ? `<div class="point-memo-line">${this.escapeHtml(pt.memo)}</div>` : ''}
            </div>
          </div>
        `;
      })
      .join('');

    listEl.querySelectorAll('.point-row').forEach((row) => {
      row.addEventListener('click', () => {
        const id = row.getAttribute('data-pt-id');
        this.selectedPointId = id;
        const pt = this.project.points.find((p) => p.id === id);
        if (pt && this.state.settings.baseLayer !== 'cad') {
          this.mapView.centerOn(pt.lat, pt.lon, 18);
        }
        this.openPointModal(id);
      });
    });
  }

  renderSegmentsList(summary) {
    const el = summary.elevation;
    $('stat-min-alt').textContent = el.minAlt !== null ? `${el.minAlt.toFixed(2)} m` : '—';
    $('stat-max-alt').textContent = el.maxAlt !== null ? `${el.maxAlt.toFixed(2)} m` : '—';
    $('stat-ascent').textContent = el.hasAltitude ? `+${el.totalAscent.toFixed(2)} m` : '—';
    $('stat-descent').textContent = el.hasAltitude ? `-${el.totalDescent.toFixed(2)} m` : '—';

    const listEl = $('segments-list');
    if (summary.segments.length === 0) {
      listEl.innerHTML =
        '<div class="empty-state">2点以上記録すると、各地点間の水平距離・斜距離・高低差・勾配・方位角が自動計算されます。</div>';
      return;
    }

    const renderSeg = (seg, isClosing = false) => `
      <div class="segment-row${isClosing ? ' is-closing' : ''}">
        <div class="segment-head">
          <span class="segment-title mono">${this.escapeHtml(seg.fromLabel)} → ${this.escapeHtml(seg.toLabel)}${isClosing ? '（閉合辺）' : ''}</span>
          <span class="segment-bearing mono">${seg.compass} ${seg.azimuth.toFixed(1)}°</span>
        </div>
        <div class="segment-metrics mono">
          <div class="seg-m-cell">
            <span>水平距離</span>
            <strong>${formatDistance(seg.horizontalDistance)}</strong>
          </div>
          <div class="seg-m-cell">
            <span>斜距離</span>
            <strong>${formatDistance(seg.slopeDistance)}</strong>
          </div>
          <div class="seg-m-cell">
            <span>高低差</span>
            <strong>${formatSignedMeters(seg.deltaAlt)}</strong>
          </div>
          <div class="seg-m-cell">
            <span>勾配</span>
            <strong>${seg.gradePercent !== null ? `${seg.gradePercent >= 0 ? '+' : ''}${seg.gradePercent.toFixed(1)}%` : '—'}</strong>
          </div>
        </div>
      </div>
    `;

    let html = summary.segments.map((s) => renderSeg(s, false)).join('');
    if (summary.closingSegment) {
      html += renderSeg(summary.closingSegment, true);
    }
    listEl.innerHTML = html;
  }

  openProjectsModal() {
    this.renderProjectsList();
    $('modal-projects').classList.remove('is-hidden');
  }

  renderProjectsList() {
    const container = $('projects-list');
    container.innerHTML = this.state.projects
      .map((prj) => {
        const isActive = prj.id === this.state.activeProjectId;
        const summary = computeSurveySummary(prj.points, prj.closedPolygon);
        const areaText =
          prj.closedPolygon && summary.area.areaSqm > 0
            ? ` / 面積 ${formatArea(summary.area.areaSqm).primary}`
            : '';
        return `
          <div class="project-item${isActive ? ' is-active' : ''}" data-project-id="${prj.id}">
            <div class="project-item-info">
              <div class="project-item-title">
                <span>${this.escapeHtml(prj.name)}</span>
                ${isActive ? '<span class="point-chip">使用中</span>' : ''}
              </div>
              <div class="project-item-meta mono">
                ${prj.points.length}点 / ${formatDistance(summary.perimeterHorizontal)}${areaText}
              </div>
            </div>
            ${
              this.state.projects.length > 1
                ? `<button type="button" class="project-del-btn" data-del-project="${prj.id}">削除</button>`
                : ''
            }
          </div>
        `;
      })
      .join('');

    container.querySelectorAll('.project-item').forEach((item) => {
      item.addEventListener('click', (e) => {
        if (e.target.closest('[data-del-project]')) return;
        this.state.activeProjectId = item.getAttribute('data-project-id');
        this.selectedPointId = null;
        this.persist();
        this.renderAll();
        if (this.project.points.length > 0 && this.state.settings.baseLayer !== 'cad') {
          this.mapView.fitSurveyBounds(this.project.points);
        }
        $('modal-projects').classList.add('is-hidden');
        this.showToast(`現場「${this.project.name}」に切り替えました`);
      });
    });

    container.querySelectorAll('[data-del-project]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-del-project');
        const target = this.state.projects.find((p) => p.id === id);
        if (!target) return;
        if (!window.confirm(`現場「${target.name}」を削除しますか？`)) return;
        this.state.projects = this.state.projects.filter((p) => p.id !== id);
        if (this.state.activeProjectId === id) {
          this.state.activeProjectId = this.state.projects[0].id;
        }
        this.persist();
        this.renderAll();
        this.renderProjectsList();
      });
    });
  }

  openExportModal() {
    $('export-project-name').textContent = this.project.name;
    $('modal-export').classList.remove('is-hidden');
  }

  exportData(format) {
    const base = sanitizeFilename(this.project.name);
    const stamp = new Date().toISOString().slice(0, 10);

    if (format === 'json') {
      const json = buildProjectBackupJson(this.state.projects);
      triggerFileDownload(json, `sokuten_backup_${stamp}.json`, 'application/json;charset=utf-8');
      this.showToast('全現場のJSONバックアップを保存しました');
      $('modal-export').classList.add('is-hidden');
      return;
    }

    if (this.project.points.length === 0) {
      this.showToast('書き出す測点がありません。まず測点を記録してください。');
      return;
    }

    if (format === 'csv') {
      triggerFileDownload(buildCsv(this.project), `${base}_${stamp}.csv`, 'text/csv;charset=utf-8');
      this.showToast('CSVファイルを書き出しました');
    } else if (format === 'geojson') {
      triggerFileDownload(
        buildGeoJson(this.project),
        `${base}_${stamp}.geojson`,
        'application/geo+json;charset=utf-8'
      );
      this.showToast('GeoJSONファイルを書き出しました');
    } else if (format === 'kml') {
      triggerFileDownload(
        buildKml(this.project),
        `${base}_${stamp}.kml`,
        'application/vnd.google-earth.kml+xml;charset=utf-8'
      );
      this.showToast('KMLファイルを書き出しました');
    }
    $('modal-export').classList.add('is-hidden');
  }

  openPointModal(pointId) {
    const idx = this.project.points.findIndex((p) => p.id === pointId);
    if (idx === -1) return;
    const pt = this.project.points[idx];
    this.selectedPointId = pt.id;

    $('edit-point-id').value = pt.id;
    $('edit-point-label').value = pt.label;
    $('edit-point-alt').value = pt.alt !== null ? pt.alt : '';
    $('edit-point-memo').value = pt.memo || '';

    const timeFormatted = new Date(pt.timestamp).toLocaleString('ja-JP');
    $('edit-point-meta').innerHTML = [
      `緯度: ${pt.lat.toFixed(7)} (${formatDMS(pt.lat, true)})`,
      `経度: ${pt.lon.toFixed(7)} (${formatDMS(pt.lon, false)})`,
      `水平精度: ${pt.accuracy !== null ? `±${pt.accuracy.toFixed(2)} m` : '—'} / 鉛直精度: ${pt.altAccuracy !== null ? `±${pt.altAccuracy.toFixed(2)} m` : '—'}`,
      `サンプリング: ${pt.sampleCount || 1}回（ばらつき ${pt.spreadM ? pt.spreadM.toFixed(2) : '0.00'} m）${pt.simulated ? ' [SIM]' : ''}`,
      `記録日時: ${timeFormatted}`,
    ].join('<br>');

    $('btn-point-up').disabled = idx === 0;
    $('btn-point-down').disabled = idx === this.project.points.length - 1;
    $('modal-point').classList.remove('is-hidden');
  }

  savePointEdits() {
    const id = $('edit-point-id').value;
    const pt = this.project.points.find((p) => p.id === id);
    if (!pt) return;

    pt.label = $('edit-point-label').value.trim() || pt.label;
    const altVal = $('edit-point-alt').value.trim();
    pt.alt = altVal === '' ? null : Number(parseFloat(altVal).toFixed(2));
    pt.memo = $('edit-point-memo').value.trim();
    this.project.updatedAt = new Date().toISOString();

    this.persist();
    this.renderAll();
    $('modal-point').classList.add('is-hidden');
    this.showToast(`測点 ${pt.label} を更新しました`);
  }

  deleteEditingPoint() {
    const id = $('edit-point-id').value;
    const pt = this.project.points.find((p) => p.id === id);
    if (!pt) return;
    this.project.points = this.project.points.filter((p) => p.id !== id);
    this.project.updatedAt = new Date().toISOString();
    this.selectedPointId = null;
    this.persist();
    this.renderAll();
    $('modal-point').classList.add('is-hidden');
    this.showToast(`測点 ${pt.label} を削除しました`);
  }

  reorderEditingPoint(delta) {
    const id = $('edit-point-id').value;
    const idx = this.project.points.findIndex((p) => p.id === id);
    const targetIdx = idx + delta;
    if (idx < 0 || targetIdx < 0 || targetIdx >= this.project.points.length) return;

    const [moved] = this.project.points.splice(idx, 1);
    this.project.points.splice(targetIdx, 0, moved);
    this.project.updatedAt = new Date().toISOString();
    this.persist();
    this.renderAll();
    this.openPointModal(id);
  }

  showToast(message) {
    const el = $('toast');
    el.textContent = message;
    el.classList.remove('is-hidden');
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      el.classList.add('is-hidden');
    }, 3000);
  }

  escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const app = new SurveyApp();
  app.init();
  window.__sokutenApp = app;
});
