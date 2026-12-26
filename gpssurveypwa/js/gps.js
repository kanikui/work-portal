/**
 * Live GPS & Precision Averaging Controller
 * Manages browser Geolocation API watchPosition, accuracy quality tiering,
 * timed multi-sample averaging with progress callback, and an optional
 * realistic outdoor field simulation mode for indoor/desktop testing.
 */

import { aggregateGpsSamples } from './geodesy.js';

export const GPS_QUALITY = Object.freeze({
  EXCELLENT: { level: 'excellent', label: '高精度', maxM: 5 },
  GOOD: { level: 'good', label: '良好', maxM: 12 },
  FAIR: { level: 'fair', label: 'やや粗い', maxM: 25 },
  POOR: { level: 'poor', label: '低精度', maxM: Infinity },
});

export function classifyAccuracy(accuracy) {
  if (typeof accuracy !== 'number' || !Number.isFinite(accuracy)) {
    return { level: 'unknown', label: '測位中' };
  }
  if (accuracy <= GPS_QUALITY.EXCELLENT.maxM) return GPS_QUALITY.EXCELLENT;
  if (accuracy <= GPS_QUALITY.GOOD.maxM) return GPS_QUALITY.GOOD;
  if (accuracy <= GPS_QUALITY.FAIR.maxM) return GPS_QUALITY.FAIR;
  return GPS_QUALITY.POOR;
}

export class GpsTracker {
  constructor({ onUpdate, onError, onStatusChange }) {
    this.onUpdate = onUpdate || (() => {});
    this.onError = onError || (() => {});
    this.onStatusChange = onStatusChange || (() => {});

    this.watchId = null;
    this.latestFix = null;
    this.isTracking = false;
    this.simulationMode = false;
    this.simTimer = null;
    this.simPosition = {
      lat: 35.681236, // Tokyo Station area default for simulation
      lon: 139.767125,
      alt: 12.4,
      heading: 35,
    };
    this.samplingState = null;
    this.compassHeading = null;
    this._bindOrientation();
  }

  _bindOrientation() {
    if (typeof window === 'undefined') return;
    const handler = (event) => {
      if (typeof event.webkitCompassHeading === 'number') {
        this.compassHeading = event.webkitCompassHeading;
      } else if (event.absolute && typeof event.alpha === 'number') {
        this.compassHeading = (360 - event.alpha) % 360;
      }
    };
    window.addEventListener('deviceorientationabsolute', handler, true);
    window.addEventListener('deviceorientation', handler, true);
  }

  isSecureForGps() {
    if (typeof window === 'undefined') return false;
    const host = window.location.hostname;
    return (
      window.isSecureContext ||
      host === 'localhost' ||
      host === '127.0.0.1'
    );
  }

  startRealGps() {
    this.stop();
    this.simulationMode = false;

    if (!('geolocation' in navigator)) {
      this.onStatusChange('unsupported', 'この端末・ブラウザはGPS機能に対応していません');
      this.onError(new Error('Geolocation API unavailable'));
      return false;
    }

    if (!this.isSecureForGps()) {
      this.onStatusChange(
        'insecure',
        'HTTPS接続が必要です（実機GPSを使うにはHTTPS公開するかテスト測位モードをご利用ください）'
      );
      return false;
    }

    this.isTracking = true;
    this.onStatusChange('searching', 'GPS衛星を捕捉中…');

    this.watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const c = pos.coords;
        const fix = {
          lat: c.latitude,
          lon: c.longitude,
          alt: typeof c.altitude === 'number' && Number.isFinite(c.altitude) ? c.altitude : null,
          accuracy: typeof c.accuracy === 'number' ? Number(c.accuracy.toFixed(2)) : null,
          altAccuracy:
            typeof c.altitudeAccuracy === 'number' && Number.isFinite(c.altitudeAccuracy)
              ? Number(c.altitudeAccuracy.toFixed(2))
              : null,
          heading:
            typeof c.heading === 'number' && Number.isFinite(c.heading)
              ? Number(c.heading.toFixed(1))
              : this.compassHeading !== null
              ? Number(this.compassHeading.toFixed(1))
              : null,
          speed:
            typeof c.speed === 'number' && Number.isFinite(c.speed)
              ? Number(c.speed.toFixed(2))
              : null,
          timestamp: new Date(pos.timestamp).toISOString(),
          simulated: false,
        };
        this._handleFix(fix);
      },
      (err) => {
        let msg = 'GPS測位エラーが発生しました';
        if (err.code === 1) {
          msg = '位置情報の許可が拒否されました。ブラウザの設定から位置情報を許可してください。';
        } else if (err.code === 2) {
          msg = '現在地を取得できません。屋外の空が開けた場所でお試しください。';
        } else if (err.code === 3) {
          msg = '測位がタイムアウトしました。再試行中…';
        }
        this.onStatusChange('error', msg);
        this.onError(err);
      },
      {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: 15000,
      }
    );

    return true;
  }

  /**
   * Starts realistic simulated GPS stream (for indoor or desktop verification).
   */
  startSimulation(initialCenter = null) {
    this.stop();
    this.simulationMode = true;
    this.isTracking = true;
    if (initialCenter && Number.isFinite(initialCenter.lat) && Number.isFinite(initialCenter.lon)) {
      this.simPosition.lat = initialCenter.lat;
      this.simPosition.lon = initialCenter.lon;
    }
    this.onStatusChange('simulated', 'テスト測位モード（シミュレーション稼働中）');

    const emitSimFix = () => {
      // Simulate realistic 2.5m - 5.5m GPS jitter
      const jitterLat = (Math.random() - 0.5) * 0.000028;
      const jitterLon = (Math.random() - 0.5) * 0.000034;
      const jitterAlt = (Math.random() - 0.5) * 0.9;
      const acc = Number((2.6 + Math.random() * 2.8).toFixed(2));
      const fix = {
        lat: Number((this.simPosition.lat + jitterLat).toFixed(7)),
        lon: Number((this.simPosition.lon + jitterLon).toFixed(7)),
        alt: Number((this.simPosition.alt + jitterAlt).toFixed(2)),
        accuracy: acc,
        altAccuracy: Number((acc * 1.4).toFixed(2)),
        heading: this.simPosition.heading,
        speed: 0.2,
        timestamp: new Date().toISOString(),
        simulated: true,
      };
      this._handleFix(fix);
    };

    emitSimFix();
    this.simTimer = setInterval(emitSimFix, 800);
  }

  moveSimulationTo(lat, lon, deltaAlt = null) {
    this.simPosition.lat = lat;
    this.simPosition.lon = lon;
    if (typeof deltaAlt === 'number') {
      this.simPosition.alt = Number((this.simPosition.alt + deltaAlt).toFixed(2));
    } else {
      // Gentle synthetic terrain variation
      this.simPosition.alt = Number((12 + Math.sin(lat * 4000) * 3.5 + Math.cos(lon * 4000) * 2.5).toFixed(2));
    }
    if (this.simulationMode) {
      this._handleFix({
        lat: Number(lat.toFixed(7)),
        lon: Number(lon.toFixed(7)),
        alt: this.simPosition.alt,
        accuracy: Number((2.8 + Math.random() * 1.8).toFixed(2)),
        altAccuracy: 4.1,
        heading: this.simPosition.heading,
        speed: 0,
        timestamp: new Date().toISOString(),
        simulated: true,
      });
    }
  }

  /**
   * Simulate walking ~20-35m in a realistic rectangular survey parcel for quick demo testing.
   */
  stepSimulationWalk(stepIndex) {
    const offsets = [
      { dLat: 0.00000, dLon: 0.00000, dAlt: 0.0 },
      { dLat: 0.00024, dLon: 0.00005, dAlt: 1.8 },
      { dLat: 0.00019, dLon: 0.00038, dAlt: 3.1 },
      { dLat: -0.00006, dLon: 0.00032, dAlt: 0.9 },
    ];
    const baseLat = 35.681236;
    const baseLon = 139.767125;
    const o = offsets[stepIndex % offsets.length];
    this.simPosition.alt = Number((12.4 + o.dAlt).toFixed(2));
    this.moveSimulationTo(baseLat + o.dLat, baseLon + o.dLon, 0);
  }

  _handleFix(fix) {
    this.latestFix = fix;
    if (!this.simulationMode) {
      this.onStatusChange('locked', 'GPS測位中');
    }
    this.onUpdate(fix);

    if (this.samplingState) {
      this.samplingState.samples.push(fix);
      this.samplingState.onProgress?.({
        elapsedMs: Date.now() - this.samplingState.startTime,
        durationMs: this.samplingState.durationMs,
        sampleCount: this.samplingState.samples.length,
        latestAccuracy: fix.accuracy,
      });
    }
  }

  /**
   * Capture either an instant point (durationSec === 0) or a precision-averaged point
   * over `durationSec` seconds using inverse-variance weighting.
   */
  capturePoint({ durationSec = 0, onProgress }) {
    if (!this.latestFix) {
      return Promise.reject(new Error('現在地がまだ取得できていません。数秒お待ちいただくかテスト測位をお試しください。'));
    }

    if (durationSec <= 0) {
      const fix = { ...this.latestFix };
      return Promise.resolve({
        ...fix,
        sampleCount: 1,
        rejectedCount: 0,
        spreadM: 0,
        mode: 'instant',
      });
    }

    if (this.samplingState) {
      this.cancelCapture();
    }

    return new Promise((resolve, reject) => {
      const durationMs = durationSec * 1000;
      const startTime = Date.now();
      const samples = [{ ...this.latestFix }];

      const tickTimer = setInterval(() => {
        const elapsedMs = Date.now() - startTime;
        onProgress?.({
          elapsedMs: Math.min(elapsedMs, durationMs),
          durationMs,
          sampleCount: samples.length,
          latestAccuracy: this.latestFix?.accuracy ?? null,
        });

        if (elapsedMs >= durationMs) {
          clearInterval(tickTimer);
          this.samplingState = null;
          try {
            const aggregated = aggregateGpsSamples(samples);
            resolve({
              ...aggregated,
              simulated: this.simulationMode,
              mode: 'averaged',
              durationSec,
            });
          } catch (err) {
            reject(err);
          }
        }
      }, 120);

      this.samplingState = {
        samples,
        startTime,
        durationMs,
        onProgress,
        cancel: () => {
          clearInterval(tickTimer);
          reject(new Error('CANCELLED'));
        },
      };
    });
  }

  cancelCapture() {
    if (this.samplingState) {
      const state = this.samplingState;
      this.samplingState = null;
      state.cancel();
    }
  }

  stop() {
    this.cancelCapture();
    if (this.watchId !== null && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
    if (this.simTimer !== null) {
      clearInterval(this.simTimer);
      this.simTimer = null;
    }
    this.isTracking = false;
  }
}
