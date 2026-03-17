export interface Coordinates {
  lat: number;
  lon: number;
}

export interface NearbyHospital {
  name: string;
  address: string;
  lat: number;
  lon: number;
  distanceKm: number;
}

export type GeoPermissionState = PermissionState | "unsupported";

interface NominatimSearchItem {
  lat: string;
  lon: string;
  display_name: string;
}

interface OverpassElement {
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

function toRadians(value: number): number {
  return (value * Math.PI) / 180;
}

function distanceInKm(a: Coordinates, b: Coordinates): number {
  const earthRadiusKm = 6371;
  const dLat = toRadians(b.lat - a.lat);
  const dLon = toRadians(b.lon - a.lon);
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);

  const haversine =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.sin(dLon / 2) * Math.sin(dLon / 2) * Math.cos(lat1) * Math.cos(lat2);

  const arc = 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
  return earthRadiusKm * arc;
}

function buildHospitalAddress(tags?: Record<string, string>): string {
  if (!tags) return "Address unavailable";

  const full = tags["addr:full"];
  if (full) return full;

  const parts = [
    tags["addr:housenumber"],
    tags["addr:street"],
    tags["addr:suburb"],
    tags["addr:city"],
    tags["addr:state"],
  ].filter(Boolean);

  return parts.length > 0 ? parts.join(", ") : "Address unavailable";
}

export function getCurrentPosition(): Promise<Coordinates> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Geolocation is not supported on this device."));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lon: position.coords.longitude,
        });
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          reject(new Error("Location permission denied. Please allow location access in browser settings."));
          return;
        }
        if (error.code === error.POSITION_UNAVAILABLE) {
          reject(new Error("Location is currently unavailable. Please check GPS/network."));
          return;
        }
        if (error.code === error.TIMEOUT) {
          reject(new Error("Location request timed out. Try again."));
          return;
        }
        reject(new Error("Unable to access your live location."));
      },
      {
        enableHighAccuracy: true,
        timeout: 15_000,
        maximumAge: 0,
      },
    );
  });
}

export async function getGeolocationPermissionState(): Promise<GeoPermissionState> {
  if (!navigator.permissions || !navigator.permissions.query) {
    return "unsupported";
  }

  try {
    const status = await navigator.permissions.query({ name: "geolocation" });
    return status.state;
  } catch {
    return "unsupported";
  }
}

export async function geocodeAddress(query: string): Promise<{ coords: Coordinates; label: string }> {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(query)}`;
  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error("Unable to resolve the entered location.");
  }

  const data = (await response.json()) as NominatimSearchItem[];
  const first = data[0];
  if (!first) {
    throw new Error("No matching location found.");
  }

  return {
    coords: {
      lat: Number.parseFloat(first.lat),
      lon: Number.parseFloat(first.lon),
    },
    label: first.display_name,
  };
}

export async function reverseGeocode(coords: Coordinates): Promise<string> {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${coords.lat}&lon=${coords.lon}`;
  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    return `${coords.lat.toFixed(5)}, ${coords.lon.toFixed(5)}`;
  }

  const data = (await response.json()) as { display_name?: string };
  return data.display_name ?? `${coords.lat.toFixed(5)}, ${coords.lon.toFixed(5)}`;
}

export async function fetchNearbyHospitals(origin: Coordinates, radiusMeters = 7000): Promise<NearbyHospital[]> {
  const overpassQuery = `
    [out:json][timeout:15];
    (
      node["amenity"="hospital"](around:${radiusMeters},${origin.lat},${origin.lon});
      way["amenity"="hospital"](around:${radiusMeters},${origin.lat},${origin.lon});
      relation["amenity"="hospital"](around:${radiusMeters},${origin.lat},${origin.lon});
    );
    out center tags;
  `;

  const response = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    headers: {
      "Content-Type": "text/plain;charset=UTF-8",
    },
    body: overpassQuery,
  });

  if (!response.ok) {
    throw new Error("Hospital discovery service is unavailable right now.");
  }

  const payload = (await response.json()) as { elements?: OverpassElement[] };
  const elements = payload.elements ?? [];

  const seen = new Set<string>();
  const nearby = elements
    .map((entry) => {
      const lat = entry.lat ?? entry.center?.lat;
      const lon = entry.lon ?? entry.center?.lon;
      if (typeof lat !== "number" || typeof lon !== "number") return null;

      const name = entry.tags?.name ?? "Unnamed Hospital";
      const dedupeKey = `${name}:${lat.toFixed(5)}:${lon.toFixed(5)}`;
      if (seen.has(dedupeKey)) return null;
      seen.add(dedupeKey);

      const target = { lat, lon };
      return {
        name,
        address: buildHospitalAddress(entry.tags),
        lat,
        lon,
        distanceKm: distanceInKm(origin, target),
      } as NearbyHospital;
    })
    .filter((item): item is NearbyHospital => Boolean(item))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 6);

  return nearby;
}