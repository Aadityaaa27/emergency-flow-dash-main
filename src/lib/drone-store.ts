export type DroneMissionStatus = "preparing" | "in_flight" | "delivered";

export interface DroneMission {
  id: string;
  requestId: string;
  bloodGroup: string;
  fromName: string;
  toName: string;
  fromLat: number;
  fromLon: number;
  toLat: number;
  toLon: number;
  distanceKm: number;
  speedKmph: number;
  etaMinutes: number;
  remainingMinutes: number;
  progress: number;
  status: DroneMissionStatus;
  createdAt: string;
  deliveredAt?: string;
}

interface CreateDroneMissionInput {
  requestId: string;
  bloodGroup: string;
  toName: string;
  toLat: number;
  toLon: number;
}

const STORAGE_KEY = "lifelink:drone-missions";
const UPDATE_EVENT = "lifelink:drone-missions-updated";

const BLOOD_BANK_ORIGIN = {
  name: "Central Blood Bank",
  lat: 12.9721,
  lon: 77.5933,
};

const SIMULATED_MINUTES_PER_TICK = 1.5;

function toRadians(value: number): number {
  return (value * Math.PI) / 180;
}

function haversineDistanceKm(fromLat: number, fromLon: number, toLat: number, toLon: number): number {
  const earthRadiusKm = 6371;
  const dLat = toRadians(toLat - fromLat);
  const dLon = toRadians(toLon - fromLon);
  const lat1 = toRadians(fromLat);
  const lat2 = toRadians(toLat);

  const haversine =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.sin(dLon / 2) * Math.sin(dLon / 2) * Math.cos(lat1) * Math.cos(lat2);

  const arc = 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
  return earthRadiusKm * arc;
}

function notifyUpdate(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(UPDATE_EVENT));
}

function writeMissions(missions: DroneMission[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(missions));
  notifyUpdate();
}

function nextMissionId(missions: DroneMission[]): string {
  const max = missions
    .map((mission) => Number.parseInt(mission.id.replace("DRN-", ""), 10))
    .filter((value) => Number.isFinite(value))
    .reduce((acc, value) => Math.max(acc, value), 0);

  return `DRN-${String(max + 1).padStart(2, "0")}`;
}

export function getDroneMissions(): DroneMission[] {
  if (typeof window === "undefined") return [];

  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => {
      const fromLat = Number(item.fromLat ?? BLOOD_BANK_ORIGIN.lat);
      const fromLon = Number(item.fromLon ?? BLOOD_BANK_ORIGIN.lon);
      const toLat = Number(item.toLat ?? BLOOD_BANK_ORIGIN.lat);
      const toLon = Number(item.toLon ?? BLOOD_BANK_ORIGIN.lon);
      const distanceKm =
        Number(item.distanceKm) > 0
          ? Number(item.distanceKm)
          : Math.max(0.5, haversineDistanceKm(fromLat, fromLon, toLat, toLon));
      const speedKmph = Number(item.speedKmph) > 0 ? Number(item.speedKmph) : 72;
      const etaMinutes = Number(item.etaMinutes) > 0 ? Number(item.etaMinutes) : (distanceKm / speedKmph) * 60;
      const progress = Number(item.progress) > 0 ? Number(item.progress) : 0;
      const remainingMinutes =
        Number(item.remainingMinutes) >= 0
          ? Number(item.remainingMinutes)
          : Math.max(0, etaMinutes * (1 - progress / 100));

      return {
        ...item,
        fromLat,
        fromLon,
        toLat,
        toLon,
        distanceKm,
        speedKmph,
        etaMinutes,
        remainingMinutes,
        progress,
      } as DroneMission;
    });
  } catch {
    return [];
  }
}

export function createDroneMission(input: CreateDroneMissionInput): DroneMission {
  const missions = getDroneMissions();
  const distanceKm = Math.max(
    0.5,
    haversineDistanceKm(BLOOD_BANK_ORIGIN.lat, BLOOD_BANK_ORIGIN.lon, input.toLat, input.toLon),
  );
  const speedKmph = 72;
  const etaMinutes = (distanceKm / speedKmph) * 60;

  const mission: DroneMission = {
    id: nextMissionId(missions),
    requestId: input.requestId,
    bloodGroup: input.bloodGroup,
    fromName: BLOOD_BANK_ORIGIN.name,
    toName: input.toName,
    fromLat: BLOOD_BANK_ORIGIN.lat,
    fromLon: BLOOD_BANK_ORIGIN.lon,
    toLat: input.toLat,
    toLon: input.toLon,
    distanceKm,
    speedKmph,
    etaMinutes,
    remainingMinutes: etaMinutes,
    progress: 8,
    status: "preparing",
    createdAt: new Date().toISOString(),
  };

  writeMissions([mission, ...missions]);
  return mission;
}

export function tickDroneMissions(): void {
  const next = getDroneMissions().map((mission) => {
    if (mission.status === "delivered") return mission;

    const progressStep = (SIMULATED_MINUTES_PER_TICK / Math.max(1, mission.etaMinutes)) * 100;
    const progress = Math.min(100, mission.progress + progressStep);
    const remainingMinutes = Math.max(0, mission.etaMinutes * (1 - progress / 100));

    let status: DroneMissionStatus = mission.status;
    if (progress >= 100) {
      status = "delivered";
    } else if (progress >= 20) {
      status = "in_flight";
    }

    return {
      ...mission,
      progress,
      remainingMinutes,
      status,
      deliveredAt: status === "delivered" ? new Date().toISOString() : undefined,
    };
  });

  writeMissions(next);
}

export function subscribeDroneUpdates(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(UPDATE_EVENT, listener);
  return () => window.removeEventListener(UPDATE_EVENT, listener);
}