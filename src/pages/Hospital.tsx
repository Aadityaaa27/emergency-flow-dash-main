import { useEffect, useMemo, useRef, useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { SeverityBadge } from "@/components/SeverityBadge";
import { Progress } from "@/components/ui/progress";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Plane } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { DroneRouteMap } from "@/components/DroneRouteMap";
import {
  getEmergencyRequests,
  removeEmergencyRequest,
  subscribeEmergencyUpdates,
  type EmergencyRequest,
} from "@/lib/emergency-store";
import {
  getDroneMissions,
  subscribeDroneUpdates,
  tickDroneMissions,
  type DroneMission,
} from "@/lib/drone-store";

export default function Hospital() {
  interface DeliveryLogEntry {
    id: string;
    missionId: string;
    text: string;
    createdAt: string;
  }

  const [beds, setBeds] = useState(24);
  const [icu, setIcu] = useState(5);
  const [erOpen, setErOpen] = useState(true);
  const [icuOpen, setIcuOpen] = useState(true);
  const [requests, setRequests] = useState<EmergencyRequest[]>([]);
  const [missions, setMissions] = useState<DroneMission[]>([]);
  const [deliveryLog, setDeliveryLog] = useState<DeliveryLogEntry[]>([]);
  const missionStatusRef = useRef<Record<string, string>>({});

  useEffect(() => {
    setRequests(getEmergencyRequests());

    return subscribeEmergencyUpdates(() => {
      setRequests(getEmergencyRequests());
    });
  }, []);

  useEffect(() => {
    const snapshot = getDroneMissions();
    setMissions(snapshot);
    missionStatusRef.current = snapshot.reduce<Record<string, string>>((acc, mission) => {
      acc[mission.id] = mission.status;
      return acc;
    }, {});

    const unsubscribe = subscribeDroneUpdates(() => {
      setMissions(getDroneMissions());
    });

    const timer = window.setInterval(() => {
      tickDroneMissions();
    }, 1500);

    return () => {
      unsubscribe();
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (missions.length === 0) return;

    const newlyDelivered: DeliveryLogEntry[] = [];
    for (const mission of missions) {
      const previousStatus = missionStatusRef.current[mission.id];
      if (previousStatus && previousStatus !== "delivered" && mission.status === "delivered") {
        newlyDelivered.push({
          id: `${mission.id}-${Date.now()}`,
          missionId: mission.id,
          text: `${mission.bloodGroup} blood received from ${mission.fromName} (Req: ${mission.requestId})`,
          createdAt: new Date().toISOString(),
        });
        toast.success(`Blood received at hospital: ${mission.bloodGroup} via ${mission.id}`);
      }
    }

    missionStatusRef.current = missions.reduce<Record<string, string>>((acc, mission) => {
      acc[mission.id] = mission.status;
      return acc;
    }, {});

    if (newlyDelivered.length > 0) {
      setDeliveryLog((current) => [...newlyDelivered, ...current].slice(0, 12));
    }
  }, [missions]);

  const mapMissions = useMemo(() => {
    const active = missions.filter((mission) => mission.status !== "delivered");
    return active.length > 0 ? active : missions;
  }, [missions]);

  const handleAcceptPatient = (request: EmergencyRequest) => {
    if (!erOpen) {
      toast.error("ER is closed. Open ER to accept patients.");
      return;
    }

    if (beds <= 0) {
      toast.error("No general beds available.");
      return;
    }

    if (request.severity === "critical") {
      if (!icuOpen) {
        toast.error("ICU is not accepting critical patients.");
        return;
      }
      if (icu <= 0) {
        toast.error("No ICU beds available for critical case.");
        return;
      }
      setIcu((current) => Math.max(0, current - 1));
    }

    setBeds((current) => Math.max(0, current - 1));
    removeEmergencyRequest(request.id);
    toast.success(`${request.id} accepted. Team notified.`);
  };

  const handleDeclinePatient = (request: EmergencyRequest) => {
    removeEmergencyRequest(request.id);
    toast.info(`${request.id} declined and rerouted.`);
  };

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Hospital Dashboard</h1>
          <p className="text-sm text-muted-foreground">Manage availability and incoming emergencies</p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Availability panel */}
          <div className="card-elevated space-y-6">
            <h2 className="font-semibold">Availability Controls</h2>
            <div className="space-y-4">
              <div>
                <Label className="text-stat-label">General Beds Available</Label>
                <div className="flex items-center gap-3 mt-2">
                  <Button size="sm" variant="outline" onClick={() => setBeds(Math.max(0, beds - 1))}>−</Button>
                  <span className="text-stat text-primary w-16 text-center">{beds}</span>
                  <Button size="sm" variant="outline" onClick={() => setBeds(beds + 1)}>+</Button>
                </div>
              </div>
              <div>
                <Label className="text-stat-label">ICU Beds Available</Label>
                <div className="flex items-center gap-3 mt-2">
                  <Button size="sm" variant="outline" onClick={() => setIcu(Math.max(0, icu - 1))}>−</Button>
                  <span className="text-stat text-emergency w-16 text-center">{icu}</span>
                  <Button size="sm" variant="outline" onClick={() => setIcu(icu + 1)}>+</Button>
                </div>
              </div>
              <div className="pt-4 border-t space-y-4">
                <div className="flex items-center justify-between">
                  <Label>ER Open</Label>
                  <Switch checked={erOpen} onCheckedChange={setErOpen} />
                </div>
                <div className="flex items-center justify-between">
                  <Label>ICU Accepting</Label>
                  <Switch checked={icuOpen} onCheckedChange={setIcuOpen} />
                </div>
              </div>
            </div>
          </div>

          {/* Incoming requests */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Incoming Emergency Requests</h2>
              <span className="text-xs text-muted-foreground">{requests.length} pending</span>
            </div>
            <AnimatePresence>
              {requests.map((req, i) => (
                <motion.div
                  key={req.id}
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className={`card-elevated ${req.severity === "critical" ? "border-emergency/30" : ""}`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-muted-foreground">{req.id}</span>
                        <SeverityBadge severity={req.severity} />
                      </div>
                      <p className="text-sm font-medium mt-1">{req.condition}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">{req.ambulance}</p>
                      <p className="font-mono-nums font-bold text-primary">{req.eta}m ETA</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground mb-3">
                    <span>Blood Required: <strong className="text-emergency">{req.blood}</strong></span>
                    <span>Location: <strong>{req.location}</strong></span>
                  </div>
                  <div className="mb-3">
                    <div className="flex justify-between text-xs text-muted-foreground mb-1">
                      <span>ETA Progress</span>
                      <span>{req.eta}m remaining</span>
                    </div>
                    <Progress value={Math.max(10, 100 - req.eta * 8)} className="h-2" />
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      className="flex-1 bg-success hover:bg-success/90 text-success-foreground"
                      onClick={() => handleAcceptPatient(req)}
                    >
                      <Check className="mr-1 h-4 w-4" /> Accept Patient
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      onClick={() => handleDeclinePatient(req)}
                    >
                      Decline
                    </Button>
                  </div>
                </motion.div>
              ))}
              {requests.length === 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="card-elevated text-center py-12 text-muted-foreground"
                >
                  All incoming requests have been handled.
                </motion.div>
              )}
            </AnimatePresence>

            <div className="card-elevated space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold flex items-center gap-2">
                  <Plane className="h-4 w-4 text-primary" />
                  Blood Drone Incoming Feed
                </h3>
                <span className="text-xs text-muted-foreground">Blood Bank notifications</span>
              </div>

              {mapMissions.length > 0 ? (
                <>
                  <DroneRouteMap missions={mapMissions} />
                  <div className="flex items-center justify-between text-sm">
                    <span>
                      {mapMissions.length} drone route(s) tracked · Hospital receives automatic blood notifications on delivery.
                    </span>
                    <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">
                      Live Route Feed
                    </Badge>
                  </div>
                </>
              ) : (
                <div className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground text-center">
                  No blood drone notifications yet.
                </div>
              )}

              <div className="rounded-xl border p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold">Blood Received Notification Log</p>
                  <span className="text-xs text-muted-foreground">Auto updates on delivery</span>
                </div>
                {deliveryLog.length > 0 ? (
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {deliveryLog.map((entry) => (
                      <div key={entry.id} className="rounded-md bg-muted/40 px-2 py-1 text-xs">
                        <p className="font-medium">{entry.text}</p>
                        <p className="text-muted-foreground">{entry.missionId} · {new Date(entry.createdAt).toLocaleTimeString()}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">No delivered blood notifications yet.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
