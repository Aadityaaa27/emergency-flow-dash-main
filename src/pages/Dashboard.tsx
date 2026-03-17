import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { StatCard } from "@/components/StatCard";
import { MapPlaceholder } from "@/components/MapPlaceholder";
import { SeverityBadge } from "@/components/SeverityBadge";
import { Building2, Truck, Droplets, BedDouble, Clock } from "lucide-react";
import { motion } from "framer-motion";
import {
  getEmergencyRequests,
  subscribeEmergencyUpdates,
  type EmergencyRequest,
} from "@/lib/emergency-store";

function formatTimeAgo(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const diffMinutes = Math.max(0, Math.floor(diffMs / 60_000));
  return diffMinutes <= 0 ? "just now" : `${diffMinutes}m ago`;
}

export default function Dashboard() {
  const [emergencies, setEmergencies] = useState<EmergencyRequest[]>([]);

  useEffect(() => {
    setEmergencies(getEmergencyRequests());

    return subscribeEmergencyUpdates(() => {
      setEmergencies(getEmergencyRequests());
    });
  }, []);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Command Center</h1>
          <p className="text-sm text-muted-foreground">Real-time emergency coordination overview</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Hospital Beds" value={247} icon={BedDouble} color="primary" trend="↑ 12 available" index={0} />
          <StatCard label="ICU Available" value={18} icon={Building2} color="emergency" trend="↓ 3 from yesterday" index={1} />
          <StatCard label="Active Ambulances" value={34} icon={Truck} color="secondary" trend="↑ 5 dispatched" index={2} />
          <StatCard label="Blood Units" value={1284} icon={Droplets} color="warning" trend="O- critically low" index={3} />
        </div>

        {/* Map + Alerts */}
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <MapPlaceholder />
          </div>
          <div className="card-elevated p-0 overflow-hidden">
            <div className="p-4 border-b flex items-center justify-between">
              <h3 className="font-semibold text-sm">Live Emergency Feed</h3>
              <span className="h-2 w-2 rounded-full bg-emergency animate-pulse-red" />
            </div>
            <div className="divide-y max-h-[400px] overflow-y-auto">
              {emergencies.map((em, i) => (
                <motion.div
                  key={em.id}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.08 }}
                  className="p-4 hover:bg-accent/50 transition-colors cursor-pointer"
                >
                  <div className="flex items-start justify-between mb-1">
                    <span className="text-xs font-mono text-muted-foreground">{em.id}</span>
                    <SeverityBadge severity={em.severity} />
                  </div>
                  <p className="text-sm font-medium">{em.condition}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{em.location}</p>
                  <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    <span>{formatTimeAgo(em.createdAt)}</span>
                    <span className="text-primary font-mono-nums font-medium">ETA {em.eta.toFixed(1)}m</span>
                  </div>
                </motion.div>
              ))}
              {emergencies.length === 0 && (
                <div className="p-8 text-center text-sm text-muted-foreground">
                  No active emergencies right now.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
