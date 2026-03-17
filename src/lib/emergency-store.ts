export type EmergencySeverity = "critical" | "moderate" | "stable";

export interface EmergencyRequest {
  id: string;
  severity: EmergencySeverity;
  blood: string;
  eta: number;
  ambulance: string;
  condition: string;
  location: string;
  createdAt: string;
}

interface CreateEmergencyRequestInput {
  severity: EmergencySeverity;
  blood: string;
  condition: string;
  location: string;
}

const STORAGE_KEY = "lifelink:emergency-requests";
const EMERGENCY_UPDATE_EVENT = "lifelink:emergency-requests-updated";

const defaultEmergencyRequests: EmergencyRequest[] = [
  {
    id: "EM-2847",
    severity: "critical",
    blood: "O-",
    eta: 4.2,
    ambulance: "AMB-01",
    condition: "Multi-vehicle collision, internal bleeding",
    location: "MG Road Junction",
    createdAt: new Date(Date.now() - 2 * 60_000).toISOString(),
  },
  {
    id: "EM-2846",
    severity: "moderate",
    blood: "A+",
    eta: 6.1,
    ambulance: "AMB-03",
    condition: "Fall injury, suspected fracture",
    location: "Brigade Road",
    createdAt: new Date(Date.now() - 8 * 60_000).toISOString(),
  },
  {
    id: "EM-2845",
    severity: "critical",
    blood: "B+",
    eta: 8.8,
    ambulance: "AMB-07",
    condition: "Cardiac arrest, CPR ongoing",
    location: "Koramangala",
    createdAt: new Date(Date.now() - 14 * 60_000).toISOString(),
  },
];

function getNextId(requests: EmergencyRequest[]): string {
  const numericIds = requests
    .map((request) => Number.parseInt(request.id.replace("EM-", ""), 10))
    .filter((value) => Number.isFinite(value));

  const next = numericIds.length > 0 ? Math.max(...numericIds) + 1 : 2800;
  return `EM-${next}`;
}

function notifyEmergencyUpdates(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(EMERGENCY_UPDATE_EVENT));
}

function writeEmergencyRequests(requests: EmergencyRequest[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(requests));
  notifyEmergencyUpdates();
}

export function getEmergencyRequests(): EmergencyRequest[] {
  if (typeof window === "undefined") return [...defaultEmergencyRequests];

  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultEmergencyRequests));
    return [...defaultEmergencyRequests];
  }

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [...defaultEmergencyRequests];
    return parsed as EmergencyRequest[];
  } catch {
    return [...defaultEmergencyRequests];
  }
}

export function createEmergencyRequest(input: CreateEmergencyRequestInput): EmergencyRequest {
  const requests = getEmergencyRequests();
  const nextRequest: EmergencyRequest = {
    id: getNextId(requests),
    severity: input.severity,
    blood: input.blood,
    eta: input.severity === "critical" ? 4.2 : input.severity === "moderate" ? 6.1 : 8.5,
    ambulance: `AMB-${String(Math.floor(Math.random() * 20) + 1).padStart(2, "0")}`,
    condition: input.condition,
    location: input.location,
    createdAt: new Date().toISOString(),
  };

  writeEmergencyRequests([nextRequest, ...requests]);
  return nextRequest;
}

export function removeEmergencyRequest(requestId: string): void {
  const next = getEmergencyRequests().filter((request) => request.id !== requestId);
  writeEmergencyRequests(next);
}

export function subscribeEmergencyUpdates(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  window.addEventListener(EMERGENCY_UPDATE_EVENT, listener);
  return () => window.removeEventListener(EMERGENCY_UPDATE_EVENT, listener);
}
