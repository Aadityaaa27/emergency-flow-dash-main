import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SeverityBadge } from "@/components/SeverityBadge";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Navigation, BedDouble, Building2, Clock } from "lucide-react";
import { toast } from "sonner";
import { createEmergencyRequest, EmergencySeverity } from "@/lib/emergency-store";
import { createDroneMission } from "@/lib/drone-store";
import {
  fetchNearbyHospitals,
  getGeolocationPermissionState,
  geocodeAddress,
  getCurrentPosition,
  reverseGeocode,
  type Coordinates,
  type GeoPermissionState,
  type NearbyHospital,
} from "@/lib/location-services";

export default function Ambulance() {
  const [showResults, setShowResults] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [severity, setSeverity] = useState("");
  const [patientCondition, setPatientCondition] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");
  const [location, setLocation] = useState("");
  const [currentCoords, setCurrentCoords] = useState<Coordinates | null>(null);
  const [hospitals, setHospitals] = useState<NearbyHospital[]>([]);
  const [permissionState, setPermissionState] = useState<GeoPermissionState>("prompt");

  useEffect(() => {
    const loadPermissionState = async () => {
      const state = await getGeolocationPermissionState();
      setPermissionState(state);
    };

    void loadPermissionState();
  }, []);

  const handleGrantPermissions = async () => {
    try {
      const coords = await getCurrentPosition();
      setCurrentCoords(coords);

      const readableLocation = await reverseGeocode(coords);
      setLocation(readableLocation);
      setPermissionState("granted");
      toast.success("Required location permission granted");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Permission request failed.";
      const latestPermission = await getGeolocationPermissionState();
      setPermissionState(latestPermission);
      toast.error(message);
    }
  };

  const handleUseLiveLocation = async () => {
    try {
      const coords = await getCurrentPosition();
      setCurrentCoords(coords);
      setPermissionState("granted");

      const readableLocation = await reverseGeocode(coords);
      setLocation(readableLocation);
      toast.success("Live location captured");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to capture live location.";
      toast.error(message);
    }
  };

  const handleFindHospital = async () => {
    if (!patientCondition.trim() || !bloodGroup || !severity) {
      toast.error("Please complete all emergency details before searching");
      return;
    }

    setIsSearching(true);

    try {
      let coords = currentCoords;
      let resolvedLocation = location.trim();

      if (!coords && resolvedLocation) {
        const geocoded = await geocodeAddress(resolvedLocation);
        coords = geocoded.coords;
        resolvedLocation = geocoded.label;
      }

      if (!coords) {
        coords = await getCurrentPosition();
        resolvedLocation = await reverseGeocode(coords);
      }

      setCurrentCoords(coords);
      if (!resolvedLocation) {
        resolvedLocation = `${coords.lat.toFixed(5)}, ${coords.lon.toFixed(5)}`;
      }

      const nearbyHospitals = await fetchNearbyHospitals(coords);
      if (nearbyHospitals.length === 0) {
        toast.error("No nearby hospitals found. Try expanding location details.");
        return;
      }

      const request = createEmergencyRequest({
        severity: severity as EmergencySeverity,
        blood: bloodGroup,
        condition: patientCondition.trim(),
        location: resolvedLocation,
      });

      const bestHospital = nearbyHospitals[0];
      createDroneMission({
        requestId: request.id,
        bloodGroup: bloodGroup,
        toName: bestHospital.name,
        toLat: bestHospital.lat,
        toLon: bestHospital.lon,
      });

      setLocation(resolvedLocation);
      setHospitals(nearbyHospitals);
      setShowResults(true);
      toast.success(`${request.id} created. Blood drone dispatched to ${bestHospital.name}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to find nearby hospitals.";
      toast.error(message);
    } finally {
      setIsSearching(false);
    }
  };

  const handleNavigate = async (hospital: NearbyHospital) => {
    const destination = `${hospital.lat},${hospital.lon}`;
    const hasOrigin = Boolean(currentCoords);
    const origin = hasOrigin ? `${currentCoords!.lat},${currentCoords!.lon}` : "";
    const mapsUrl = hasOrigin
      ? `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}&travelmode=driving`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${hospital.name} ${hospital.address}`)}`;

    if (hasOrigin && navigator.share) {
      try {
        await navigator.share({
          title: "Emergency route",
          text: `Live ambulance location: ${currentCoords!.lat.toFixed(5)}, ${currentCoords!.lon.toFixed(5)} | Destination: ${hospital.name}`,
          url: mapsUrl,
        });
      } catch {
        // Ignore cancellation from share sheet.
      }
    }

    window.open(mapsUrl, "_blank", "noopener,noreferrer");
    toast.success(`Navigation started to ${hospital.name}`);
  };

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Status bar */}
        {severity === "critical" && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-emergency text-emergency-foreground py-3 px-4 rounded-xl text-center font-bold text-sm tracking-wider animate-pulse-red"
          >
            ⚠ PATIENT CRITICAL — PRIORITY DISPATCH ACTIVE
          </motion.div>
        )}

        <div>
          <h1 className="text-2xl font-bold tracking-tight">Ambulance Interface</h1>
          <p className="text-sm text-muted-foreground">Report emergency and find the best hospital</p>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Form */}
          <div className="card-elevated space-y-5">
            <h2 className="font-semibold">Emergency Request Form</h2>
            <div className="space-y-4">
              <div>
                <Label>Patient Condition</Label>
                <Input
                  placeholder="e.g., Multiple fractures, unconscious"
                  className="mt-1.5"
                  value={patientCondition}
                  onChange={(event) => setPatientCondition(event.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Blood Group</Label>
                  <Select onValueChange={setBloodGroup}>
                    <SelectTrigger className="mt-1.5"><SelectValue placeholder="Select" /></SelectTrigger>
                    <SelectContent>
                      {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map(bg => (
                        <SelectItem key={bg} value={bg}>{bg}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Injury Severity</Label>
                  <Select onValueChange={setSeverity}>
                    <SelectTrigger className="mt-1.5"><SelectValue placeholder="Select" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="critical">Critical</SelectItem>
                      <SelectItem value="moderate">Moderate</SelectItem>
                      <SelectItem value="stable">Stable</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label>Current Location</Label>
                <Input
                  placeholder="Live GPS or typed address"
                  className="mt-1.5"
                  value={location}
                  onChange={(event) => setLocation(event.target.value)}
                />
                <Button
                  variant="secondary"
                  className="mt-2 w-full"
                  onClick={handleGrantPermissions}
                >
                  Grant Required Permissions
                </Button>
                <Button
                  variant="outline"
                  className="mt-2 w-full"
                  onClick={handleUseLiveLocation}
                >
                  Use Live Location
                </Button>
                <p className="text-xs text-muted-foreground mt-2">
                  Location Permission: <strong className="font-semibold">{permissionState}</strong>
                </p>
              </div>
              <Button
                className="w-full py-6 text-base font-bold rounded-xl bg-success hover:bg-success/90 text-success-foreground"
                onClick={handleFindHospital}
                disabled={isSearching}
              >
                <Search className="mr-2 h-5 w-5" />
                {isSearching ? "Finding Nearby Hospitals..." : "Find Best Hospital"}
              </Button>
            </div>
          </div>

          {/* Results */}
          <div className="space-y-4">
            <h2 className="font-semibold">Recommended Hospitals</h2>
            <AnimatePresence>
              {showResults ? (
                hospitals.map((h, i) => (
                  <motion.div
                    key={`${h.name}-${h.lat}-${h.lon}`}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.08 }}
                    className="card-elevated"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h3 className="font-semibold">{h.name}</h3>
                        <p className="text-xs text-muted-foreground">{h.distanceKm.toFixed(1)} km away</p>
                        <p className="text-xs text-muted-foreground mt-1">{h.address}</p>
                      </div>
                      <span className="text-primary font-mono-nums font-bold text-lg">{Math.max(2, Math.round(h.distanceKm * 2))}m</span>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground mb-3">
                      <span className="flex items-center gap-1"><BedDouble className="h-4 w-4" /> Real nearby result</span>
                      <span className="flex items-center gap-1"><Building2 className="h-4 w-4" /> Hospital</span>
                      <span className="flex items-center gap-1"><Clock className="h-4 w-4" /> ETA {Math.max(2, Math.round(h.distanceKm * 2))}m</span>
                    </div>
                    <Button
                      className="w-full rounded-xl bg-success hover:bg-success/90 text-success-foreground font-bold"
                      onClick={() => handleNavigate(h)}
                    >
                      <Navigation className="mr-2 h-4 w-4" />
                      Navigate
                    </Button>
                  </motion.div>
                ))
              ) : (
                <div className="card-elevated text-center py-12 text-muted-foreground">
                  <Search className="h-10 w-10 mx-auto mb-3 opacity-40" />
                  <p className="text-sm">Submit the form to find nearby hospitals</p>
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
