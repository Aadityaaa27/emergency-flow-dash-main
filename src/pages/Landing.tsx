import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Map, Building2, Truck, Droplets, Bell, ArrowRight, Activity } from "lucide-react";

const features = [
  { icon: Building2, title: "Hospital Bed Tracking", desc: "Real-time bed and ICU availability across all connected hospitals." },
  { icon: Truck, title: "Ambulance GPS Tracking", desc: "Live location tracking with optimal route calculation." },
  { icon: Droplets, title: "Blood Bank Availability", desc: "Instant blood group inventory across regional blood banks." },
  { icon: Bell, title: "Emergency Alerts", desc: "Instant notifications for critical emergencies and coordination." },
];

export default function Landing() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="border-b bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-lg bg-primary flex items-center justify-center">
              <Map className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-bold text-xl tracking-tight">RescueNet</span>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => navigate("/dashboard")}>Dashboard</Button>
            <Button size="sm" onClick={() => navigate("/ambulance")} className="glow-primary">
              Report Emergency
            </Button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 pt-24 pb-20">
        <div className="text-center max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="inline-flex items-center gap-2 bg-primary/10 text-primary rounded-full px-4 py-1.5 text-sm font-medium mb-6">
              <Activity className="h-4 w-4" />
              Real-time Emergency Coordination
            </div>
            <h1 className="text-5xl md:text-6xl font-bold tracking-tighter leading-[1.1] mb-6">
              The Golden Hour,{" "}
              <span className="text-primary">Optimized.</span>
            </h1>
            <p className="text-lg text-muted-foreground max-w-xl mx-auto mb-10 leading-relaxed">
              Connecting ambulances, hospitals, and blood banks in real time. Every second counts in an emergency — LifeLink ensures none are wasted.
            </p>
            <div className="flex items-center justify-center gap-4">
              <Button size="lg" onClick={() => navigate("/dashboard")} className="px-8 glow-primary">
                View Dashboard
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
              <Button size="lg" variant="outline" onClick={() => navigate("/ambulance")} className="px-8 border-emergency text-emergency hover:bg-emergency/5">
                Report Emergency
              </Button>
            </div>
          </motion.div>
        </div>

        {/* Stats strip */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.6 }}
          className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-20"
        >
          {[
            { value: "142", label: "Hospitals Connected" },
            { value: "89", label: "Active Ambulances" },
            { value: "24", label: "Blood Banks" },
            { value: "<4m", label: "Avg Response Time" },
          ].map((stat, i) => (
            <div key={i} className="card-elevated text-center">
              <p className="text-stat text-primary">{stat.value}</p>
              <p className="text-stat-label mt-1">{stat.label}</p>
            </div>
          ))}
        </motion.div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-6 pb-24">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold tracking-tight">Mission-Critical Features</h2>
          <p className="text-muted-foreground mt-2">Everything emergency services need, in one platform.</p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 + i * 0.1 }}
              className="card-elevated group hover:border-primary/30 transition-all duration-200"
            >
              <div className="p-3 rounded-xl bg-primary/10 text-primary w-fit mb-4 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                <feature.icon className="h-6 w-6" />
              </div>
              <h3 className="font-semibold mb-2">{feature.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{feature.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t py-8 text-center text-sm text-muted-foreground">
        <p>© 2026 LifeLink — Smart Emergency Coordination System</p>
      </footer>
    </div>
  );
}
