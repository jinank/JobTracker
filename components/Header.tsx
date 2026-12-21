"use client";

import { SyncButton } from "./SyncButton";
import { NotificationBell } from "./NotificationBell";
import { SiteNavApp } from "./SiteNav";
import { AppHeaderActions } from "./AppHeaderActions";
import type { Notification } from "@/hooks/useNotifications";

interface HeaderProps {
  email?: string | null;
  activeCount: number;
  syncing: boolean;
  progress: string;
  onSync: () => void;
  lastSyncAt: number | null;
  notifications: Notification[];
  unreadCount: number;
  onMarkAllRead: () => void;
  onClearNotifications: () => void;
}

export function Header({
  email,
  activeCount,
  syncing,
  progress,
  onSync,
  lastSyncAt,
  notifications,
  unreadCount,
  onMarkAllRead,
  onClearNotifications,
}: HeaderProps) {
  return (
    <SiteNavApp activeCount={activeCount}>
      <AppHeaderActions
        email={email}
        syncSlot={
          <SyncButton
            syncing={syncing}
            progress={progress}
            onSync={onSync}
            lastSyncAt={lastSyncAt}
          />
        }
        extra={
          <>
            <a
              href="/tracker/report"
              className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 sm:inline-flex"
            >
              Report
            </a>
            <NotificationBell
              notifications={notifications}
              unreadCount={unreadCount}
              onMarkAllRead={onMarkAllRead}
              onClear={onClearNotifications}
            />
            <a
              href="/pricing"
              className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 sm:inline-flex"
            >
              Auto Apply
            </a>
          </>
        }
      />
    </SiteNavApp>
  );
}
