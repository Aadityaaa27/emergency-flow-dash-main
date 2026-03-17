import { useEffect, useMemo, useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import { Droplets, Send, Plane, Clock } from "lucide-react";
import { toast } from "sonner";
import { DroneRouteMap } from "@/components/DroneRouteMap";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  createDroneMission,
  getDroneMissions,
  subscribeDroneUpdates,
  tickDroneMissions,
  type DroneMission,
} from "@/lib/drone-store";

const inventory = [
  { group: "A+", units: 45, updated: "2m ago", status: "adequate" },
  { group: "A-", units: 12, updated: "5m ago", status: "adequate" },
  { group: "B+", units: 38, updated: "1m ago", status: "adequate" },
  { group: "B-", units: 8, updated: "3m ago", status: "low" },
  { group: "AB+", units: 22, updated: "8m ago", status: "adequate" },
  { group: "AB-", units: 5, updated: "12m ago", status: "critical" },
  { group: "O+", units: 56, updated: "1m ago", status: "adequate" },
  { group: "O-", units: 7, updated: "4m ago", status: "critical" },
];

type InventoryItem = (typeof inventory)[number];

export default function BloodBank() {
  const [inventoryState, setInventoryState] = useState<InventoryItem[]>(inventory);
  const [droneDeliveriesState, setDroneDeliveriesState] = useState<DroneMission[]>([]);

  useEffect(() => {
    setDroneDeliveriesState(getDroneMissions());

    const unsubscribe = subscribeDroneUpdates(() => {
      setDroneDeliveriesState(getDroneMissions());
    });

    const timer = window.setInterval(() => {
      tickDroneMissions();
    }, 1500);

    return () => {
      unsubscribe();
      window.clearInterval(timer);
    };
  }, []);

  const mapMissions = useMemo(
    () => {
      const active = droneDeliveriesState.filter((mission) => mission.status !== "delivered");
      return active.length > 0 ? active : droneDeliveriesState;
    },
    [droneDeliveriesState],
  );

  const handleEmergencyBloodRequest = () => {
    const criticalType = inventoryState
      .filter((item) => item.status === "critical")
      .sort((a, b) => a.units - b.units)[0];

    if (!criticalType || criticalType.units <= 0) {
      toast.error("No critical blood units available for dispatch.");
      return;
    }

    setInventoryState((current) =>
      current.map((item) =>
        item.group === criticalType.group
          ? {
              ...item,
              units: Math.max(0, item.units - 1),
              updated: "just now",
              status: item.units - 1 <= 5 ? "critical" : item.units - 1 <= 10 ? "low" : "adequate",
            }
          : item,
      ),
    );

    createDroneMission({
      requestId: `MANUAL-${Date.now()}`,
      bloodGroup: criticalType.group,
      toName: "City General Hospital",
      toLat: 12.9352,
      toLon: 77.6245,
    });

    toast.success(`Emergency dispatch created for ${criticalType.group}. Drone queued.`);
  };

  const handleRequestUnits = (group: string) => {
    setInventoryState((current) =>
      current.map((item) =>
        item.group === group
          ? {
              ...item,
              units: item.units + 10,
              updated: "just now",
              status: item.units + 10 <= 5 ? "critical" : item.units + 10 <= 10 ? "low" : "adequate",
            }
          : item,
      ),
    );

    toast.success(`Additional units requested for ${group}`);
  };

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Blood Bank Dashboard</h1>
            <p className="text-sm text-muted-foreground">Inventory management and emergency distribution</p>
          </div>
          <Button
            className="bg-emergency hover:bg-emergency/90 text-emergency-foreground glow-emergency"
            onClick={handleEmergencyBloodRequest}
          >
            <Send className="mr-2 h-4 w-4" />
            Send Emergency Blood Request
          </Button>
        </div>

        {/* Inventory table */}
        <div className="card-elevated p-0 overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Blood Group</TableHead>
                <TableHead>Units Available</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Last Updated</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {inventoryState.map((item, i) => (
                <motion.tr
                  key={item.group}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.05 }}
                  className={`border-b transition-colors hover:bg-accent/50 ${item.status === "critical" ? "bg-emergency/5" : item.status === "low" ? "bg-warning/5" : ""}`}
                >
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className="h-9 w-9 rounded-full bg-muted flex items-center justify-center font-bold text-sm">
                        {item.group}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="font-mono-nums font-bold text-lg">{item.units}</span>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={
                        item.status === "critical"
                          ? "bg-emergency/10 text-emergency border-emergency/20"
                          : item.status === "low"
                          ? "bg-warning/10 text-warning border-warning/20"
                          : "bg-success/10 text-success border-success/20"
                      }
                    >
                      {item.status === "critical" ? "Critical" : item.status === "low" ? "Low Stock" : "Adequate"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm text-muted-foreground flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {item.updated}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    {(item.status === "critical" || item.status === "low") && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-emergency border-emergency/30 hover:bg-emergency/5"
                        onClick={() => handleRequestUnits(item.group)}
                      >
                        Request Units
                      </Button>
                    )}
                  </TableCell>
                </motion.tr>
              ))}
            </TableBody>
          </Table>
        </div>

        <div className="card-elevated">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold">Live Drone Corridor</h2>
            <span className="text-xs text-muted-foreground">Layered multi-drone map</span>
          </div>
          <DroneRouteMap missions={mapMissions} />
        </div>

        {/* Drone deliveries */}
        <div>
          <h2 className="font-semibold mb-4 flex items-center gap-2">
            <Plane className="h-5 w-5 text-primary" />
            Active Drone Deliveries
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            {droneDeliveriesState.map((drone, i) => (
              <motion.div
                key={drone.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="card-elevated"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono text-xs text-muted-foreground">{drone.id}</span>
                  <Badge variant="outline" className={drone.status === "in_flight" ? "bg-primary/10 text-primary border-primary/20" : drone.status === "preparing" ? "bg-muted text-muted-foreground" : "bg-success/10 text-success border-success/20"}>
                    {drone.status === "in_flight" ? "In Flight" : drone.status === "preparing" ? "Preparing" : "Delivered"}
                  </Badge>
                </div>
                <p className="text-sm font-medium">→ {drone.toName}</p>
                <p className="text-xs text-muted-foreground">Blood Type: <strong className="text-emergency">{drone.bloodGroup}</strong> · Linked to {drone.requestId}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Distance {drone.distanceKm.toFixed(2)} km · Speed {drone.speedKmph} km/h
                </p>
                <p className="text-xs text-muted-foreground">
                  ETA {drone.etaMinutes.toFixed(2)} min · Remaining {drone.remainingMinutes.toFixed(2)} min
                </p>
                <div className="mt-3">
                  <div className="flex justify-between text-xs text-muted-foreground mb-1">
                    <span>Delivery Progress</span>
                    <span>{drone.progress}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <motion.div
                      className="h-full rounded-full bg-primary"
                      initial={{ width: 0 }}
                      animate={{ width: `${drone.progress}%` }}
                      transition={{ duration: 1, ease: "easeOut" }}
                    />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
