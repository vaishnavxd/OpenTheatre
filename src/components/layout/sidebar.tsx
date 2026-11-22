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
}

const MAIN_NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: RxDashboard },
  { label: "Patients", href: "/patients", icon: RxPerson },
  { label: "Surgical Cases", href: "/surgical-cases", icon: RxCalendar },
  { label: "Surgical Planning", href: "/planning", icon: RxClipboard },
  { label: "Operating Rooms", href: "/operating-room", icon: RxDesktop },
  { label: "Clinical Assistant", href: "/assistant", icon: RxChatBubble },
  { label: "Event Timeline", href: "/event-timeline", icon: RxActivityLog },
  { label: "Documentation", href: "/documentation", icon: RxReader },
  { label: "Reports & Audits", href: "/reports", icon: RxBarChart },
];

function BrandMark({ compact }: { compact?: boolean }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0059bb] text-white shadow-md shadow-[#0059bb]/20">
        <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" aria-hidden="true">
          <path
            d="M12 4v16M4 12h16"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M5.5 12h3l1.8-3.4 2.6 7 1.7-3.6h3.9"
            stroke="#93C5FD"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </svg>
      </span>
      {!compact && (
        <div className="min-w-0">
          <p className="truncate font-newsreader text-[17px] font-bold leading-tight tracking-tight text-[#e8e3da]">
            <span className="italic font-light text-[#006670] mr-1">OT</span>Copilot
          </p>
          <p className="truncate font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-[#8e8a83] mt-0.5">
            Operating Suite Console
          </p>
        </div>
      )}
    </div>
  );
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
    <div className="flex h-full flex-col bg-[#131418] border-r border-[#28292e] text-[#e8e3da] select-none">
      {/* Brand Header */}
      <div
        className={cn(
          "flex h-16 shrink-0 items-center border-b border-[#28292e]",
          collapsed ? "justify-center px-2" : "px-5",
        )}
      >
        <BrandMark compact={collapsed} />
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-5" aria-label="Primary">
        {!collapsed && (
          <p className="mb-2.5 px-3 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#8e8a83]">
            Navigation
          </p>
        )}
        <ul className="space-y-1">
          {MAIN_NAV_ITEMS.map((item) => {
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
                    "flex items-center rounded-xl text-[13px] transition-all duration-150",
                    collapsed ? "justify-center p-2.5" : "gap-3 px-3.5 py-2.5",
                    active
                      ? "bg-[#0059bb] text-white font-bold shadow-md shadow-[#0059bb]/20"
                      : "text-[#8e8a83] hover:text-[#e8e3da] hover:bg-[#18191d]",
                  )}
                >
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0 transition-colors",
                      active ? "text-white" : "text-[#8e8a83] group-hover:text-[#e8e3da]",
                    )}
                    aria-hidden={true}
                  />
                  {!collapsed && <span className="truncate flex-1 text-left font-sans">{item.label}</span>}
                  {!collapsed && item.href === "/operating-room" && activeRoomsCount > 0 && (
                    <span className="flex items-center gap-1.5 rounded-full bg-[#10b981]/15 px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-[#34d399] tabular-nums">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#10b981]" />
                      {activeRoomsCount} live
                    </span>
                  )}
                  {!collapsed && item.href === "/documentation" && pendingNotesCount > 0 && (
                    <span className="rounded-full bg-[#1f2026] border border-[#28292e] px-2 py-0.5 font-mono text-[9px] font-bold text-[#8e8a83] tabular-nums">
                      {pendingNotesCount}
                    </span>
                  )}
                  {!collapsed && item.href === "/event-timeline" && pendingEventsCount > 0 && (
                    <span className="rounded-full bg-[#f26a4b]/15 text-[#f26a4b] px-2 py-0.5 font-mono text-[9px] font-bold tabular-nums">
                      {pendingEventsCount}
                    </span>
                  )}
                </Link>

                {/* Tooltip when collapsed */}
                {collapsed && (
                  <div className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-3 z-50 hidden rounded-xl border border-[#28292e] bg-[#18191d] px-3 py-1.5 text-xs font-medium text-[#e8e3da] shadow-xl whitespace-nowrap group-hover:block font-sans">
                    {item.label}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Bottom Navigation */}
      <div className={cn("shrink-0 space-y-1 border-t border-[#28292e] p-3 pb-8", collapsed && "px-1.5 pb-8")}>
        {!collapsed && (
          <p className="mb-2 px-3 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#8e8a83]">
            System
          </p>
        )}

        {/* Settings */}
        <div className="relative group">
          <Link
            href="/settings"
            onClick={onNavigate}
            className={cn(
              "flex items-center rounded-xl text-[13px] transition-all duration-150",
              collapsed ? "justify-center p-2.5" : "gap-3 px-3.5 py-2.5",
              pathname.startsWith("/settings")
                ? "bg-[#0059bb] text-white font-bold"
                : "text-[#8e8a83] hover:text-[#e8e3da] hover:bg-[#18191d]",
            )}
          >
            <RxGear className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!collapsed && <span className="truncate font-sans">Settings</span>}
          </Link>
          {collapsed && (
            <div className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-3 z-50 hidden rounded-xl border border-[#28292e] bg-[#18191d] px-3 py-1.5 text-xs font-medium text-[#e8e3da] shadow-xl whitespace-nowrap group-hover:block font-sans">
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
              "flex w-full items-center rounded-xl text-[13px] transition-all duration-150 text-[#8e8a83] hover:text-[#e8e3da] hover:bg-[#18191d]",
              collapsed ? "justify-center p-2.5" : "gap-3 px-3.5 py-2.5",
            )}
          >
            <RxQuestionMarkCircled className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!collapsed && <span className="truncate font-sans">Help & Guide</span>}
          </button>
          {collapsed && (
            <div className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-3 z-50 hidden rounded-xl border border-[#28292e] bg-[#18191d] px-3 py-1.5 text-xs font-medium text-[#e8e3da] shadow-xl whitespace-nowrap group-hover:block font-sans">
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
              "flex w-full items-center rounded-xl text-[13px] transition-all duration-150 text-[#8e8a83] hover:bg-[#18191d] hover:text-[#e8e3da]",
              collapsed ? "justify-center p-2" : "gap-3 px-3 py-2",
            )}
          >
            <Avatar name={SESSION_USER.name} size="sm" />
            {!collapsed && (
              <div className="min-w-0 text-left">
                <p className="truncate text-xs font-semibold text-[#e8e3da] leading-tight font-sans">{SESSION_USER.name}</p>
                <p className="truncate font-mono text-[9px] uppercase tracking-wider text-[#8e8a83] leading-tight mt-0.5">{SESSION_USER.role}</p>
              </div>
            )}
          </button>
          {collapsed && (
            <div className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-3 z-50 hidden rounded-xl border border-[#28292e] bg-[#18191d] px-3 py-1.5 text-xs font-medium text-[#e8e3da] shadow-xl whitespace-nowrap group-hover:block font-sans">
              {SESSION_USER.name}
            </div>
          )}
        </div>

        {/* Collapse toggle */}
        {onToggleCollapse && (
          <div className="pt-2 border-t border-[#28292e]">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="flex w-full items-center justify-center rounded-xl p-2 text-[#8e8a83] transition-colors hover:bg-[#18191d] hover:text-[#e8e3da]"
            >
              {collapsed ? (
                <RxChevronRight className="h-4 w-4" />
              ) : (
                <div className="flex w-full items-center justify-between px-1 text-xs text-[#8e8a83]">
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
        title="OT Copilot Practitioner Guide"
        description="Keyboard shortcuts and clinical workflow overview."
      >
        <div className="space-y-4 text-xs text-[#8e8a83]">
          <div className="rounded-2xl bg-[#141519] p-5 border border-[#28292e] space-y-3">
            <p className="font-semibold text-[#e8e3da] text-sm font-sans">Keyboard Shortcuts</p>
            <div className="flex items-center justify-between py-1.5 border-b border-[#28292e]">
              <span className="font-sans">Search cases & patients</span>
              <kbd className="rounded-lg bg-[#1f2026] px-2.5 py-1 font-mono text-[10px] text-[#e8e3da] border border-[#28292e]">⌘K or Ctrl+K</kbd>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-[#28292e]">
              <span className="font-sans">Toggle sidebar</span>
              <kbd className="rounded-lg bg-[#1f2026] px-2.5 py-1 font-mono text-[10px] text-[#e8e3da] border border-[#28292e]">⌘B or Ctrl+B</kbd>
            </div>
            <div className="flex items-center justify-between py-1.5">
              <span className="font-sans">Close modals / sheets</span>
              <kbd className="rounded-lg bg-[#1f2026] px-2.5 py-1 font-mono text-[10px] text-[#e8e3da] border border-[#28292e]">Esc</kbd>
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
          <div className="flex items-center gap-4 rounded-2xl bg-[#141519] p-5 border border-[#28292e]">
            <Avatar name={SESSION_USER.name} size="md" />
            <div>
              <p className="text-base font-semibold text-[#e8e3da] font-sans">{SESSION_USER.name}</p>
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#8e8a83]">{SESSION_USER.role}</p>
              <p className="font-mono text-[10px] text-[#006670] mt-1 font-bold uppercase tracking-wider">{HOSPITAL_NAME}</p>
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
        className="fixed inset-0 bg-[#101114]/85 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative flex w-full max-w-xs flex-1 flex-col">
        <SidebarContent onNavigate={onClose} />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation"
          className="absolute right-3 top-3.5 rounded-full p-2 text-[#8e8a83] hover:text-[#e8e3da] hover:bg-[#1f2026]"
        >
          <RxCross2 className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}

export const MobileSidebar = MobileNav;
