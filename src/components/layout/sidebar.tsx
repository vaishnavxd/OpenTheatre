"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ComponentType } from "react";
import {
  RxActivityLog,
  RxBarChart,
  RxCalendar,
  RxChatBubble,
  RxChevronLeft,
  RxChevronRight,
  RxClipboard,
  RxCross2,
  RxDashboard,
  RxDesktop,
  RxExit,
  RxGear,
  RxPerson,
  RxQuestionMarkCircled,
  RxReader,
} from "react-icons/rx";
import { cn } from "@/lib/utils";
import { Brand } from "@/components/shared/brand";
import { AppIcon, type AppIconColor } from "@/components/shared/app-icon";
import { Activity, BarChart3, CalendarDays, CircleHelp, ClipboardCheck, FileText, LayoutGrid, MessageCircle, MonitorDot, Settings, Users } from "lucide-react";
import { HOSPITAL_NAME, SESSION_USER } from "@/lib/mock-data";
import { useAppData } from "@/lib/store";
import { Dialog } from "@/components/ui/dialog";
import { Avatar } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

interface NavItem {
  label: string;
  href: string;
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  color: AppIconColor;
}

// The five things used every day. Everything else sits under "More" so the menu stays short.
const MAIN_NAV_ITEMS: NavItem[] = [
  { label: "Today", href: "/dashboard", icon: LayoutGrid, color: "blue" },
  { label: "Patients", href: "/patients", icon: Users, color: "green" },
  { label: "Cases", href: "/surgical-cases", icon: CalendarDays, color: "red" },
  { label: "Notes", href: "/documentation", icon: FileText, color: "teal" },
  { label: "Tara", href: "/assistant", icon: MessageCircle, color: "purple" },
];
const MORE_NAV_ITEMS: NavItem[] = [
  { label: "Pre-op lists", href: "/planning", icon: ClipboardCheck, color: "orange" },
  { label: "Operating rooms", href: "/operating-room", icon: MonitorDot, color: "indigo" },
  { label: "Event log", href: "/event-timeline", icon: Activity, color: "pink" },
  { label: "Quality and safety", href: "/reports", icon: BarChart3, color: "mint" },
];

function BrandMark({ compact }: { compact?: boolean }) {
  return <Brand compact={compact} subtitle="Theatre console" />;
}

export function SidebarContent({
  collapsed = false,
  onToggleCollapse,
  onNavigate,
}: {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();
  const { rooms, notes, events } = useAppData();
  const [helpOpen, setHelpOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const activeRoomsCount = rooms.filter((r) => r.status === "in_use" || r.status === "preparation").length;
  const pendingNotesCount = notes.filter((n) => n.status !== "approved").length;
  const pendingEventsCount = events.filter((e) => e.status === "pending").length;

  const moreActive = MORE_NAV_ITEMS.some((i) => pathname === i.href || pathname.startsWith(`${i.href}/`));
  const [moreOpen, setMoreOpen] = useState(false);

  const renderItem = (item: NavItem) => {
    const active =
      pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
    const Icon = item.icon;
    return (
      <li key={item.href} className="relative group">
        <Link
          href={item.href}
          onClick={onNavigate}
          aria-current={active ? "page" : undefined}
          className={cn(
            "flex items-center rounded-lg text-[13px] transition-colors duration-150",
            collapsed ? "justify-center p-2.5" : "gap-3 px-3 py-2",
            active
              ? "bg-elevated text-ink font-medium"
              : "text-ink-2 hover:text-ink hover:bg-surface",
          )}
        >
          <AppIcon color={item.color} size="sm" className={cn(!active && "opacity-90 group-hover:opacity-100")}>
            <Icon aria-hidden={true} />
          </AppIcon>
          {!collapsed && <span className="truncate flex-1 text-left font-sans">{item.label}</span>}
          {!collapsed && item.href === "/operating-room" && activeRoomsCount > 0 && (
            <span className="flex items-center gap-1.5 rounded-full bg-ok/15 px-2 py-0.5 text-xs font-medium text-ok-ink tabular-nums">
              <span className="h-1.5 w-1.5 rounded-full bg-ok" />
              {activeRoomsCount} live
            </span>
          )}
          {!collapsed && item.href === "/documentation" && pendingNotesCount > 0 && (
            <span className="rounded-full bg-elevated border border-line px-2 py-0.5 font-mono text-[11px] font-medium text-ink-2 tabular-nums">
              {pendingNotesCount}
            </span>
          )}
          {!collapsed && item.href === "/event-timeline" && pendingEventsCount > 0 && (
            <span className="rounded-full bg-warn/15 text-warn-ink px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums">
              {pendingEventsCount}
            </span>
          )}
        </Link>

        {/* Tooltip when collapsed */}
        {collapsed && (
          <div className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-3 z-50 hidden rounded-xl border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink shadow-xl whitespace-nowrap group-hover:block font-sans">
            {item.label}
          </div>
        )}
      </li>
    );
  };

  const handleSignOut = () => {
    toast({
      title: "Signed out",
      description: "Demo session ended. Returning to sign in.",
      tone: "info",
    });
    setProfileOpen(false);
    router.push("/login");
  };

  return (
    <div className="flex h-full flex-col bg-inset border-r border-line text-ink select-none">
      {/* Brand Header */}
      <div
        className={cn(
          "flex h-16 shrink-0 items-center border-b border-line",
          collapsed ? "justify-center px-2" : "px-5",
        )}
      >
        <BrandMark compact={collapsed} />
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-5" aria-label="Primary">
        {!collapsed && (
          <p className="mb-2 px-3 text-xs font-medium text-ink-3">
            Menu
          </p>
        )}
        <ul className="space-y-1">
          {MAIN_NAV_ITEMS.map(renderItem)}
        </ul>
        {!collapsed && (
          <div className="mt-4">
            <button type="button" onClick={() => setMoreOpen((v) => !v)} aria-expanded={moreOpen || moreActive}
              className="mb-1 flex w-full items-center justify-between px-3 py-1 text-xs font-medium text-ink-3 hover:text-ink-2">
              More <span aria-hidden="true">{moreOpen || moreActive ? "−" : "+"}</span>
            </button>
            {(moreOpen || moreActive) && <ul className="space-y-1">{MORE_NAV_ITEMS.map(renderItem)}</ul>}
          </div>
        )}
      </nav>

      {/* Bottom Navigation */}
      <div className={cn("shrink-0 space-y-1 border-t border-line p-3 pb-8", collapsed && "px-1.5 pb-8")}>
        {!collapsed && (
          <p className="mb-2 px-3 text-xs font-medium text-ink-3">
            System
          </p>
        )}

        {/* Settings */}
        <div className="relative group">
          <Link
            href="/settings"
            onClick={onNavigate}
            className={cn(
              "flex items-center rounded-lg text-[13px] transition-colors duration-150",
              collapsed ? "justify-center p-2.5" : "gap-3 px-3 py-2",
              pathname.startsWith("/settings")
                ? "bg-elevated text-ink font-medium"
                : "text-ink-2 hover:text-ink hover:bg-surface",
            )}
          >
            <AppIcon color="gray" size="sm"><Settings /></AppIcon>
            {!collapsed && <span className="truncate font-sans">Settings</span>}
          </Link>
          {collapsed && (
            <div className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-3 z-50 hidden rounded-xl border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink shadow-xl whitespace-nowrap group-hover:block font-sans">
              Settings
            </div>
          )}
        </div>

        {/* Help & Support */}
        <div className="relative group">
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            className={cn(
              "flex w-full items-center rounded-xl text-[13px] transition-all duration-150 text-ink-2 hover:text-ink hover:bg-surface",
              collapsed ? "justify-center p-2.5" : "gap-3 px-3 py-2",
            )}
          >
            <AppIcon color="yellow" size="sm"><CircleHelp /></AppIcon>
            {!collapsed && <span className="truncate font-sans">Help & Guide</span>}
          </button>
          {collapsed && (
            <div className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-3 z-50 hidden rounded-xl border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink shadow-xl whitespace-nowrap group-hover:block font-sans">
              Help & Guide
            </div>
          )}
        </div>

        {/* User Profile */}
        <div className="relative group pt-1">
          <button
            type="button"
            onClick={() => setProfileOpen(true)}
            className={cn(
              "flex w-full items-center rounded-xl text-[13px] transition-all duration-150 text-ink-2 hover:bg-surface hover:text-ink",
              collapsed ? "justify-center p-2" : "gap-3 px-3 py-2",
            )}
          >
            <Avatar name={SESSION_USER.name} size="sm" />
            {!collapsed && (
              <div className="min-w-0 text-left">
                <p className="truncate text-xs font-semibold text-ink leading-tight font-sans">{SESSION_USER.name}</p>
                <p className="truncate text-xs text-ink-2 leading-tight mt-0.5">{SESSION_USER.role}</p>
              </div>
            )}
          </button>
          {collapsed && (
            <div className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-3 z-50 hidden rounded-xl border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink shadow-xl whitespace-nowrap group-hover:block font-sans">
              {SESSION_USER.name}
            </div>
          )}
        </div>

        {/* Collapse toggle */}
        {onToggleCollapse && (
          <div className="pt-2 border-t border-line">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="flex w-full items-center justify-center rounded-xl p-2 text-ink-2 transition-colors hover:bg-surface hover:text-ink"
            >
              {collapsed ? (
                <RxChevronRight className="h-4 w-4" />
              ) : (
                <div className="flex w-full items-center justify-between px-1 text-xs text-ink-2">
                  <span className="font-sans">Collapse sidebar</span>
                  <RxChevronLeft className="h-4 w-4" />
                </div>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Help Dialog Modal */}
      <Dialog
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="OpenTheatre Practitioner Guide"
        description="Keyboard shortcuts and clinical workflow overview."
      >
        <div className="space-y-4 text-xs text-ink-2">
          <div className="rounded-xl bg-inset p-5 border border-line space-y-3">
            <p className="font-semibold text-ink text-sm font-sans">Keyboard Shortcuts</p>
            <div className="flex items-center justify-between py-1.5 border-b border-line">
              <span className="font-sans">Search cases & patients</span>
              <kbd className="rounded-lg bg-elevated px-2.5 py-1 font-mono text-[11px] text-ink border border-line">⌘K or Ctrl+K</kbd>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-line">
              <span className="font-sans">Toggle sidebar</span>
              <kbd className="rounded-lg bg-elevated px-2.5 py-1 font-mono text-[11px] text-ink border border-line">⌘B or Ctrl+B</kbd>
            </div>
            <div className="flex items-center justify-between py-1.5">
              <span className="font-sans">Close modals / sheets</span>
              <kbd className="rounded-lg bg-elevated px-2.5 py-1 font-mono text-[11px] text-ink border border-line">Esc</kbd>
            </div>
          </div>
          <div className="flex justify-end pt-2">
            <Button variant="outline" size="sm" onClick={() => setHelpOpen(false)}>
              Close
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Profile Dialog */}
      <Dialog
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        title="Practitioner Session"
        description="Active authenticated clinician details."
      >
        <div className="space-y-4 text-xs">
          <div className="flex items-center gap-4 rounded-xl bg-inset p-5 border border-line">
            <Avatar name={SESSION_USER.name} size="md" />
            <div>
              <p className="text-base font-semibold text-ink font-sans">{SESSION_USER.name}</p>
              <p className="text-xs text-ink-2">{SESSION_USER.role}</p>
              <p className="text-xs text-accent mt-1 font-medium  ">{HOSPITAL_NAME}</p>
            </div>
          </div>
          <div className="flex justify-between pt-2">
            <Button variant="outline" size="sm" onClick={() => setProfileOpen(false)}>
              Dismiss
            </Button>
            <Button variant="danger" size="sm" onClick={handleSignOut}>
              <RxExit className="h-3.5 w-3.5 mr-1" />
              Sign out
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

export function Sidebar({ collapsed, onToggleCollapse }: { collapsed?: boolean; onToggleCollapse?: () => void }) {
  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-40 hidden transition-all duration-300 md:block",
        collapsed ? "w-16" : "w-64",
      )}
    >
      <SidebarContent collapsed={collapsed} onToggleCollapse={onToggleCollapse} />
    </aside>
  );
}

export function MobileNav({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex md:hidden" role="dialog" aria-modal="true">
      <div
        className="fixed inset-0 bg-canvas/85 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative flex w-full max-w-xs flex-1 flex-col">
        <SidebarContent onNavigate={onClose} />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation"
          className="absolute right-3 top-3.5 rounded-full p-2 text-ink-2 hover:text-ink hover:bg-elevated"
        >
          <RxCross2 className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}

export const MobileSidebar = MobileNav;
