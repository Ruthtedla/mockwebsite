import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { api } from "@/api/client";
import { Button } from "@/components/ui";

type Notification = {
  id: string;
  type: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
};

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notification[]>([]);
  const [count, setCount] = useState(0);

  const load = () => {
    api<Notification[]>("/notifications").then(setItems);
    api<{ count: number }>("/notifications/unread-count").then((r) => setCount(r.count));
  };

  useEffect(() => {
    load();
    const t = setInterval(load, 60000);
    return () => clearInterval(t);
  }, []);

  const markRead = async (id: string) => {
    await api(`/notifications/${id}/read`, { method: "PATCH" });
    load();
  };

  const markAllRead = async () => {
    await api("/notifications/read-all", { method: "PATCH" });
    load();
  };

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="relative rounded-lg border border-stone-200 bg-white p-2 text-stone-700 shadow-sm dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200"
        aria-label="Notifications"
      >
        <Bell className="h-5 w-5" />
        {count > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs font-bold text-white">
            {count > 9 ? "9+" : count}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-50 mt-2 w-80 rounded-xl border border-stone-200 bg-white shadow-lg dark:border-stone-700 dark:bg-stone-900">
            <div className="flex items-center justify-between border-b border-stone-200 p-3 dark:border-stone-700">
              <p className="font-semibold text-stone-900 dark:text-stone-100">Notifications</p>
              {count > 0 && <Button size="sm" variant="ghost" onClick={markAllRead}>Mark all read</Button>}
            </div>
            <div className="max-h-80 overflow-y-auto">
              {items.length === 0 ? (
                <p className="p-4 text-center text-sm text-stone-400">No notifications</p>
              ) : (
                items.map((n) => (
                  <button
                    key={n.id}
                    onClick={() => !n.is_read && markRead(n.id)}
                    className={`w-full border-b border-stone-100 p-3 text-left last:border-0 dark:border-stone-800 ${!n.is_read ? "bg-emerald-50 dark:bg-emerald-950/30" : ""}`}
                  >
                    <p className="text-sm font-medium text-stone-900 dark:text-stone-100">{n.title}</p>
                    <p className="text-xs text-stone-500 dark:text-stone-400">{n.message}</p>
                    <p className="mt-1 text-xs text-stone-400 dark:text-stone-500">{new Date(n.created_at).toLocaleString()}</p>
                  </button>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
