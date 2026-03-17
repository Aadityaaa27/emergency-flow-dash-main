import { motion } from "framer-motion";
import { MapPin, Truck, Building2, Droplets } from "lucide-react";

const markers = [
  { id: 1, x: 25, y: 35, type: "ambulance" as const, label: "AMB-01" },
  { id: 2, x: 60, y: 25, type: "ambulance" as const, label: "AMB-03" },
  { id: 3, x: 45, y: 55, type: "hospital" as const, label: "City General" },
  { id: 4, x: 72, y: 60, type: "hospital" as const, label: "St. Mary's" },
  { id: 5, x: 35, y: 70, type: "bloodbank" as const, label: "Central Blood" },
  { id: 6, x: 80, y: 40, type: "ambulance" as const, label: "AMB-07" },
  { id: 7, x: 15, y: 55, type: "hospital" as const, label: "Metro Hospital" },
];

const typeConfig = {
  ambulance: { icon: Truck, color: "bg-primary", pulse: "animate-pulse-blue" },
  hospital: { icon: Building2, color: "bg-success", pulse: "" },
  bloodbank: { icon: Droplets, color: "bg-emergency", pulse: "animate-pulse-teal" },
};

export function MapPlaceholder() {
  return (
    <div className="relative w-full h-full min-h-[400px] rounded-2xl overflow-hidden bg-[#1a1a2e] border">
      {/* Grid overlay */}
      <div className="absolute inset-0 opacity-10"
        style={{
          backgroundImage: `
            linear-gradient(rgba(59,130,246,0.3) 1px, transparent 1px),
            linear-gradient(90deg, rgba(59,130,246,0.3) 1px, transparent 1px)
          `,
          backgroundSize: '40px 40px',
        }}
      />
      {/* Road lines */}
      <svg className="absolute inset-0 w-full h-full opacity-20">
        <line x1="0" y1="50%" x2="100%" y2="50%" stroke="hsl(217,91%,56%)" strokeWidth="2" strokeDasharray="8,4" />
        <line x1="50%" y1="0" x2="50%" y2="100%" stroke="hsl(217,91%,56%)" strokeWidth="2" strokeDasharray="8,4" />
        <line x1="20%" y1="0" x2="80%" y2="100%" stroke="hsl(217,91%,56%)" strokeWidth="1" strokeDasharray="4,4" />
      </svg>
      {/* Route line */}
      <svg className="absolute inset-0 w-full h-full">
        <motion.line
          x1="25%" y1="35%" x2="45%" y2="55%"
          stroke="hsl(217,91%,56%)" strokeWidth="2" strokeDasharray="6,3"
          initial={{ pathLength: 0 }} animate={{ pathLength: 1 }}
          transition={{ duration: 1.5, delay: 0.5 }}
        />
        <motion.line
          x1="60%" y1="25%" x2="72%" y2="60%"
          stroke="hsl(173,80%,40%)" strokeWidth="2" strokeDasharray="6,3"
          initial={{ pathLength: 0 }} animate={{ pathLength: 1 }}
          transition={{ duration: 1.5, delay: 0.8 }}
        />
      </svg>
      {/* Markers */}
      {markers.map((marker, i) => {
        const config = typeConfig[marker.type];
        const Icon = config.icon;
        return (
          <motion.div
            key={marker.id}
            className="absolute flex flex-col items-center"
            style={{ left: `${marker.x}%`, top: `${marker.y}%`, transform: 'translate(-50%,-50%)' }}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2 + i * 0.1, type: "spring", stiffness: 200 }}
          >
            <div className={`p-2 rounded-full ${config.color} ${config.pulse}`}>
              <Icon className="h-4 w-4 text-card" />
            </div>
            <span className="text-[10px] text-card/70 mt-1 whitespace-nowrap font-medium">{marker.label}</span>
          </motion.div>
        );
      })}
      {/* Legend */}
      <div className="absolute bottom-4 left-4 flex gap-3 text-[10px]">
        {[
          { label: "Ambulance", color: "bg-primary" },
          { label: "Hospital", color: "bg-success" },
          { label: "Blood Bank", color: "bg-emergency" },
        ].map(l => (
          <div key={l.label} className="flex items-center gap-1.5 text-card/60">
            <div className={`h-2.5 w-2.5 rounded-full ${l.color}`} />
            {l.label}
          </div>
        ))}
      </div>
    </div>
  );
}
