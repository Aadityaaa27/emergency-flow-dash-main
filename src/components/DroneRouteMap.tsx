import { useId, useMemo } from "react";
import { motion } from "framer-motion";
import { Building2, Droplets, Plane } from "lucide-react";
import type { DroneMission } from "@/lib/drone-store";

const ROUTE_COLORS = [
  "hsl(173, 80%, 40%)",
  "hsl(217, 91%, 56%)",
  "hsl(31, 90%, 50%)",
  "hsl(342, 75%, 51%)",
  "hsl(262, 83%, 58%)",
  "hsl(142, 76%, 36%)",
];

const ROUTE_DOT_CLASSES = [
  "bg-emerald-400",
  "bg-blue-400",
  "bg-amber-400",
  "bg-rose-400",
  "bg-violet-400",
  "bg-green-400",
];

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function getBounds(missions: DroneMission[]): { minLat: number; maxLat: number; minLon: number; maxLon: number } {
  const lats = missions.flatMap((mission) => [mission.fromLat, mission.toLat]);
  const lons = missions.flatMap((mission) => [mission.fromLon, mission.toLon]);

  return {
    minLat: Math.min(...lats),
    maxLat: Math.max(...lats),
    minLon: Math.min(...lons),
    maxLon: Math.max(...lons),
  };
}

function getRoutePoints(
  mission: DroneMission,
  bounds: { minLat: number; maxLat: number; minLon: number; maxLon: number },
): { fromX: number; fromY: number; toX: number; toY: number } {
  const latRange = Math.max(0.01, bounds.maxLat - bounds.minLat);
  const lonRange = Math.max(0.01, bounds.maxLon - bounds.minLon);

  const toRelativeX = (lon: number) => 15 + ((lon - bounds.minLon) / lonRange) * 70;
  const toRelativeY = (lat: number) => 15 + (1 - (lat - bounds.minLat) / latRange) * 70;

  return {
    fromX: clamp(toRelativeX(mission.fromLon), 10, 90),
    fromY: clamp(toRelativeY(mission.fromLat), 10, 90),
    toX: clamp(toRelativeX(mission.toLon), 10, 90),
    toY: clamp(toRelativeY(mission.toLat), 10, 90),
  };
}

export function DroneRouteMap({ missions }: { missions: DroneMission[] }) {
  const mapId = useId().replace(/:/g, "");
  const layeredMissions = useMemo(() => missions.slice(0, 6), [missions]);

  if (layeredMissions.length === 0) {
    return (
      <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
        No active drone route.
      </div>
    );
  }

  const bounds = getBounds(layeredMissions);

  const renderedRoutes = layeredMissions.map((mission, index) => {
    const points = getRoutePoints(mission, bounds);
    const droneX = points.fromX + (points.toX - points.fromX) * (mission.progress / 100);
    const droneY = points.fromY + (points.toY - points.fromY) * (mission.progress / 100);

    return {
      mission,
      points,
      droneX,
      droneY,
      color: ROUTE_COLORS[index % ROUTE_COLORS.length],
      dotClass: ROUTE_DOT_CLASSES[index % ROUTE_DOT_CLASSES.length],
    };
  });

  return (
    <div className="relative h-64 rounded-2xl border overflow-hidden bg-[linear-gradient(145deg,#0f172a,#1e293b)]">
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
        <defs>
          <pattern id={`drone-grid-${mapId}`} width="7" height="7" patternUnits="userSpaceOnUse">
            <path d="M 7 0 L 0 0 0 7" fill="none" stroke="rgba(148,163,184,0.24)" strokeWidth="0.3" />
          </pattern>
        </defs>

        <rect x="0" y="0" width="100" height="100" fill={`url(#drone-grid-${mapId})`} />

        {renderedRoutes.map(({ mission, points, droneX, droneY, color }) => (
          <g key={mission.id}>
            <motion.line
              x1={points.fromX}
              y1={points.fromY}
              x2={points.toX}
              y2={points.toY}
              stroke={color}
              strokeWidth="1"
              strokeDasharray="2.4,1.8"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.9 }}
            />
            <circle cx={points.toX} cy={points.toY} r="1.8" fill={color} />
            <motion.circle
              cx={droneX}
              cy={droneY}
              r="1.8"
              fill={color}
              animate={{ r: [1.8, 2.3, 1.8] }}
              transition={{ duration: 1.2, repeat: Infinity }}
            />
          </g>
        ))}
      </svg>

      <div className="absolute left-3 top-3 flex items-center gap-1 text-[11px] text-white/85">
        <Droplets className="h-3 w-3" />
        Central Blood Bank
      </div>

      <div className="absolute right-3 top-3 rounded-md bg-black/35 px-2 py-1 text-[11px] text-white">
        {layeredMissions.length} active routes
      </div>

      <div className="absolute bottom-3 left-3 right-3 grid grid-cols-1 md:grid-cols-2 gap-2">
        {renderedRoutes.slice(0, 4).map(({ mission, dotClass }) => (
          <div key={`${mission.id}-legend`} className="rounded-md bg-black/35 px-2 py-1 text-[10px] text-white flex items-center justify-between gap-2">
            <span className="flex items-center gap-1 truncate">
              <span className={`h-2 w-2 rounded-full ${dotClass}`} />
              <Plane className="h-3 w-3" />
              {mission.id} to {mission.toName}
            </span>
            <span className="shrink-0">{mission.remainingMinutes.toFixed(1)}m</span>
          </div>
        ))}
      </div>

      <div className="absolute right-3 bottom-3 flex items-center gap-1 text-[11px] text-white/85">
        <Building2 className="h-3 w-3" />
        Hospital Targets
      </div>
    </div>
  );
}
