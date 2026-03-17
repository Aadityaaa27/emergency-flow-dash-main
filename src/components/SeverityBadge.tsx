import { Badge } from "@/components/ui/badge";

type Severity = "critical" | "moderate" | "stable";

const styles: Record<Severity, string> = {
  critical: "bg-emergency/10 text-emergency border-emergency/20 hover:bg-emergency/20",
  moderate: "bg-warning/10 text-warning border-warning/20 hover:bg-warning/20",
  stable: "bg-success/10 text-success border-success/20 hover:bg-success/20",
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <Badge variant="outline" className={`text-xs font-semibold uppercase tracking-wider ${styles[severity]}`}>
      {severity}
    </Badge>
  );
}
