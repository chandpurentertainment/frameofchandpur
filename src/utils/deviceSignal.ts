import type { QuizSubmission } from '../types';
import { dbGet, persistData } from './persistentDb';

const DEVICE_ID_STORAGE_KEY = 'foc_quiz_device_id_v1';
const IP_SESSION_CACHE_KEY = 'foc_quiz_net_ip_v1';

let memoryDeviceId: string | null = null;
let memoryNetworkIp: string | null = null;
let ipFetchInFlight: Promise<string | undefined> | null = null;

export interface SilentDeviceSignals {
  deviceId: string;
  deviceFingerprint: string;
  networkIp?: string;
  deviceSummary: string;
}

export interface DuplicateDeviceAnalysis {
  hasSameDeviceId: boolean;
  hasSameFingerprint: boolean;
  hasSameIp: boolean;
  isFlagged: boolean;
  sameDeviceCount: number;
  sameIpCount: number;
  matchedNames: string[];
  badgeLabel: string;
}

function generateDeviceToken(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `dev_${crypto.randomUUID().replace(/-/g, '')}`.slice(0, 64);
    }
  } catch {
    // fallback below
  }
  return `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`.slice(0, 64);
}

export async function getOrCreateQuizDeviceId(): Promise<string> {
  if (memoryDeviceId) return memoryDeviceId;

  if (typeof window !== 'undefined') {
    try {
      const fromLs = localStorage.getItem(DEVICE_ID_STORAGE_KEY);
      if (fromLs && fromLs.trim()) {
        memoryDeviceId = fromLs.trim().slice(0, 100);
        void persistData(DEVICE_ID_STORAGE_KEY, memoryDeviceId);
        return memoryDeviceId;
      }
    } catch {
      // ignore localStorage read failure
    }
  }

  try {
    const fromIdb = await dbGet<string>(DEVICE_ID_STORAGE_KEY);
    if (fromIdb && typeof fromIdb === 'string' && fromIdb.trim()) {
      memoryDeviceId = fromIdb.trim().slice(0, 100);
      try {
        localStorage.setItem(DEVICE_ID_STORAGE_KEY, memoryDeviceId);
      } catch {
        // ignore
      }
      return memoryDeviceId;
    }
  } catch {
    // ignore IndexedDB read failure
  }

  const created = generateDeviceToken();
  memoryDeviceId = created;
  void persistData(DEVICE_ID_STORAGE_KEY, created);
  return created;
}

export function getShortDeviceSummary(): string {
  if (typeof navigator === 'undefined') return 'Web Browser';
  const ua = navigator.userAgent || '';

  let os = 'Desktop';
  if (/Android/i.test(ua)) os = 'Android';
  else if (/iPhone/i.test(ua)) os = 'iPhone';
  else if (/iPad/i.test(ua)) os = 'iPad';
  else if (/Windows/i.test(ua)) os = 'Windows';
  else if (/Mac OS X|Macintosh/i.test(ua)) os = 'Mac';
  else if (/Linux/i.test(ua)) os = 'Linux';

  let browser = 'Browser';
  if (/Edg\//i.test(ua)) browser = 'Edge';
  else if (/OPR\/|Opera/i.test(ua)) browser = 'Opera';
  else if (/Firefox\//i.test(ua)) browser = 'Firefox';
  else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browser = 'Chrome';
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = 'Safari';

  return `${os} • ${browser}`.slice(0, 100);
}

export async function computeBrowserDeviceFingerprint(): Promise<string> {
  if (typeof window === 'undefined') return 'fp_server';
  try {
    const nav = window.navigator;
    const scr = window.screen;
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    const raw = [
      scr?.width || 0,
      scr?.height || 0,
      scr?.colorDepth || 0,
      window.devicePixelRatio || 1,
      tz,
      nav?.language || '',
      nav?.hardwareConcurrency || 0,
      nav?.maxTouchPoints || 0,
      getShortDeviceSummary(),
    ].join('|');

    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
      const hex = Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      return `fp_${hex.slice(0, 32)}`;
    }

    let hash = 0;
    for (let i = 0; i < raw.length; i++) {
      hash = (hash << 5) - hash + raw.charCodeAt(i);
      hash |= 0;
    }
    return `fp_${Math.abs(hash).toString(16)}`;
  } catch {
    return 'fp_unknown';
  }
}

async function fetchIpWithTimeout(url: string, timeoutMs = 2200): Promise<string | undefined> {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? window.setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const res = await fetch(url, {
      method: 'GET',
      cache: 'no-store',
      signal: controller?.signal,
    });
    if (!res.ok) return undefined;
    const data = (await res.json()) as { ip?: string };
    const ip = typeof data?.ip === 'string' ? data.ip.trim() : '';
    if (ip && ip.length >= 7 && ip.length <= 64) {
      return ip;
    }
    return undefined;
  } catch {
    return undefined;
  } finally {
    if (timer !== null) window.clearTimeout(timer);
  }
}

export async function fetchSilentNetworkIp(): Promise<string | undefined> {
  if (memoryNetworkIp) return memoryNetworkIp;
  if (typeof window === 'undefined') return undefined;

  try {
    const cached = sessionStorage.getItem(IP_SESSION_CACHE_KEY);
    if (cached && cached.trim()) {
      memoryNetworkIp = cached.trim().slice(0, 64);
      return memoryNetworkIp;
    }
  } catch {
    // ignore
  }

  if (ipFetchInFlight) return ipFetchInFlight;

  ipFetchInFlight = (async () => {
    const endpoints = [
      'https://api.ipify.org?format=json',
      'https://api64.ipify.org?format=json',
    ];
    for (const url of endpoints) {
      const ip = await fetchIpWithTimeout(url, 2200);
      if (ip) {
        memoryNetworkIp = ip;
        try {
          sessionStorage.setItem(IP_SESSION_CACHE_KEY, ip);
        } catch {
          // ignore
        }
        return ip;
      }
    }
    return undefined;
  })().finally(() => {
    ipFetchInFlight = null;
  });

  return ipFetchInFlight;
}

/**
 * Collects silent browser device ID, hardware fingerprint, and public IP without prompting the user.
 * Never throws or blocks quiz submission.
 */
export async function collectSilentQuizDeviceSignals(): Promise<SilentDeviceSignals> {
  const [deviceId, deviceFingerprint, networkIp] = await Promise.all([
    getOrCreateQuizDeviceId(),
    computeBrowserDeviceFingerprint(),
    fetchSilentNetworkIp(),
  ]);

  return {
    deviceId,
    deviceFingerprint,
    networkIp,
    deviceSummary: getShortDeviceSummary(),
  };
}

/**
 * Groups quiz submissions by deviceId, deviceFingerprint, and networkIp
 * so Admin can spot repeat submissions from the same phone/PC or IP network.
 */
export function analyzeQuizDeviceDuplicates(
  submissions: QuizSubmission[]
): Record<string, DuplicateDeviceAnalysis> {
  const byDeviceId = new Map<string, QuizSubmission[]>();
  const byFingerprint = new Map<string, QuizSubmission[]>();
  const byIp = new Map<string, QuizSubmission[]>();

  for (const sub of submissions) {
    if (sub.deviceId) {
      const list = byDeviceId.get(sub.deviceId) || [];
      list.push(sub);
      byDeviceId.set(sub.deviceId, list);
    }
    if (sub.deviceFingerprint) {
      const list = byFingerprint.get(sub.deviceFingerprint) || [];
      list.push(sub);
      byFingerprint.set(sub.deviceFingerprint, list);
    }
    if (sub.networkIp) {
      const list = byIp.get(sub.networkIp) || [];
      list.push(sub);
      byIp.set(sub.networkIp, list);
    }
  }

  const result: Record<string, DuplicateDeviceAnalysis> = {};

  for (const sub of submissions) {
    const sameIdPeers = sub.deviceId ? byDeviceId.get(sub.deviceId) || [] : [];
    const sameFpPeers = sub.deviceFingerprint ? byFingerprint.get(sub.deviceFingerprint) || [] : [];
    const sameIpPeers = sub.networkIp ? byIp.get(sub.networkIp) || [] : [];

    const hasSameDeviceId = sameIdPeers.length > 1;
    // Match fingerprint across peers only when there are multiple submissions with same fingerprint
    // (helps catch incognito/cleared storage on identical device + browser)
    const hasSameFingerprint =
      sameFpPeers.length > 1 &&
      sameFpPeers.some(
        (peer) =>
          peer.id !== sub.id &&
          (peer.deviceId === sub.deviceId || (Boolean(sub.networkIp) && peer.networkIp === sub.networkIp))
      );
    const hasSameIp = sameIpPeers.length > 1;

    const matchedMap = new Map<string, string>();
    if (hasSameDeviceId) {
      for (const p of sameIdPeers) {
        if (p.id !== sub.id) matchedMap.set(p.id, p.fullName);
      }
    }
    if (hasSameFingerprint) {
      for (const p of sameFpPeers) {
        if (p.id !== sub.id) matchedMap.set(p.id, p.fullName);
      }
    }
    if (hasSameIp) {
      for (const p of sameIpPeers) {
        if (p.id !== sub.id) matchedMap.set(p.id, p.fullName);
      }
    }

    const sameDeviceFlag = hasSameDeviceId || hasSameFingerprint;
    const isFlagged = sameDeviceFlag || hasSameIp;

    let badgeLabel = '';
    if (sameDeviceFlag && hasSameIp) badgeLabel = 'একই ডিভাইস ও IP';
    else if (sameDeviceFlag) badgeLabel = 'একই ডিভাইস';
    else if (hasSameIp) badgeLabel = 'একই IP';

    result[sub.id] = {
      hasSameDeviceId,
      hasSameFingerprint,
      hasSameIp,
      isFlagged,
      sameDeviceCount: Math.max(hasSameDeviceId ? sameIdPeers.length : 0, hasSameFingerprint ? sameFpPeers.length : 0),
      sameIpCount: hasSameIp ? sameIpPeers.length : 0,
      matchedNames: Array.from(matchedMap.values()),
      badgeLabel,
    };
  }

  return result;
}
