import { motion } from "framer-motion";
import { LucideIcon } from "lucide-react";

interface StatCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  trend?: string;
  color?: "primary" | "secondary" | "emergency" | "warning";
  index?: number;
}

const colorMap = {
  primary: "text-primary bg-primary/10",
  secondary: "text-success bg-success/10",
  emergency: "text-emergency bg-emergency/10",
  warning: "text-warning bg-warning/10",
};

export function StatCard({ label, value, icon: Icon, trend, color = "primary", index = 0 }: StatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="card-elevated group transition-all duration-200"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-stat-label">{label}</p>
          <p className="text-stat mt-2">{value}</p>
          {trend && <p className="text-xs text-success mt-1 font-medium">{trend}</p>}
        </div>
        <div className={`p-3 rounded-xl ${colorMap[color]}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </motion.div>
  );
}
