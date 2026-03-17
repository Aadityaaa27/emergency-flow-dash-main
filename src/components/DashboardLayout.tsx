import { useEffect, useMemo, useState } from "react";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import { Bell } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getEmergencyRequests, subscribeEmergencyUpdates, type EmergencyRequest } from "@/lib/emergency-store";
import { SeverityBadge } from "@/components/SeverityBadge";

const NOTIFICATION_SEEN_KEY = "lifelink:notifications-seen-at";
type SystemStatus = "online" | "degraded" | "offline";

function formatTimeAgo(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const diffMinutes = Math.max(0, Math.floor(diffMs / 60_000));
  return diffMinutes <= 0 ? "just now" : `${diffMinutes}m ago`;
}

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [requests, setRequests] = useState<EmergencyRequest[]>([]);
  const [seenAt, setSeenAt] = useState<string | null>(null);
  const [isNetworkOnline, setIsNetworkOnline] = useState<boolean>(() => navigator.onLine);

  useEffect(() => {
    setRequests(getEmergencyRequests());

    const savedSeenAt = localStorage.getItem(NOTIFICATION_SEEN_KEY);
    setSeenAt(savedSeenAt);

    return subscribeEmergencyUpdates(() => {
      setRequests(getEmergencyRequests());
    });
  }, []);

  useEffect(() => {
    const handleOnline = () => setIsNetworkOnline(true);
    const handleOffline = () => setIsNetworkOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const unreadCount = useMemo(() => {
    if (!seenAt) return requests.length;
    const seenTime = new Date(seenAt).getTime();
    return requests.filter((request) => new Date(request.createdAt).getTime() > seenTime).length;
  }, [requests, seenAt]);

  const handleOpenChange = (open: boolean) => {
    if (!open) return;

    const now = new Date().toISOString();
    localStorage.setItem(NOTIFICATION_SEEN_KEY, now);
    setSeenAt(now);
  };

  const criticalCount = useMemo(
    () => requests.filter((request) => request.severity === "critical").length,
    [requests],
  );

  const systemStatus: SystemStatus = useMemo(() => {
    if (!isNetworkOnline) return "offline";
    if (criticalCount >= 3) return "degraded";
    return "online";
  }, [criticalCount, isNetworkOnline]);

  const statusConfig = useMemo(() => {
    if (systemStatus === "offline") {
      return {
        label: "System Offline",
        className: "text-xs border-emergency text-emergency",
      };
    }

    if (systemStatus === "degraded") {
      return {
        label: "System Degraded",
        className: "text-xs border-warning text-warning",
      };
    }

    return {
      label: "System Online",
      className: "text-xs border-success text-success",
    };
  }, [systemStatus]);

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-14 flex items-center justify-between border-b bg-card px-4 flex-shrink-0">
            <div className="flex items-center gap-2">
              <SidebarTrigger />
              <span className="text-sm font-medium text-muted-foreground">Emergency Coordination</span>
            </div>
            <div className="flex items-center gap-3">
              <DropdownMenu onOpenChange={handleOpenChange}>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="relative rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
                    aria-label="Open notifications"
                  >
                    <Bell className="h-5 w-5" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-emergency animate-pulse-red" />
                    )}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-80">
                  <DropdownMenuLabel className="flex items-center justify-between">
                    <span>Notifications</span>
                    <span className="text-xs text-muted-foreground">{unreadCount} unread</span>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <div className="max-h-80 overflow-y-auto">
                    {requests.length > 0 ? (
                      requests.slice(0, 6).map((request) => (
                        <div key={request.id} className="px-2 py-2 border-b last:border-b-0">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-xs font-mono text-muted-foreground">{request.id}</p>
                              <p className="text-sm font-medium leading-tight">{request.condition}</p>
                              <p className="text-xs text-muted-foreground mt-0.5">{request.location} · {formatTimeAgo(request.createdAt)}</p>
                            </div>
                            <SeverityBadge severity={request.severity} />
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="px-2 py-6 text-center text-sm text-muted-foreground">
                        No active notifications.
                      </div>
                    )}
                  </div>
                </DropdownMenuContent>
              </DropdownMenu>
              <Badge variant="outline" className={statusConfig.className}>{statusConfig.label}</Badge>
            </div>
          </header>
          <main className="flex-1 overflow-auto p-6">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
