"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  RxBell,
  RxCheck,
  RxChevronDown,
  RxChevronRight,
  RxCross2,
  RxExit,
  RxGear,
  RxHamburgerMenu,
  RxMagnifyingGlass,
  RxPerson,
  RxQuestionMarkCircled,
} from "react-icons/rx";
import { useAppData } from "@/lib/store";
import { cn, formatTime } from "@/lib/utils";
import { Avatar, Dropdown, DropdownItem, DropdownSeparator } from "@/components/ui";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { SESSION_USER, HOSPITAL_NAME } from "@/lib/mock-data";

const LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  patients: "Patients",
  "surgical-cases": "Surgical Cases",
  planning: "Planning",
  "operating-room": "Operating Room",
  assistant: "Clinical Assistant",
  "event-timeline": "Event Timeline",
  documentation: "Documentation",
  reports: "Reports",
  settings: "Settings",
  new: "New",
  login: "Sign In",
};

export function Topbar({ onOpenMobileNav }: { onOpenMobileNav: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();
  const {
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    patientById,
    caseById,
    patients,
    cases,
  } = useAppData();

  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const unread = notifications.filter((item) => !item.read).length;

  // Breadcrumbs
  const segments = pathname.split("/").filter(Boolean);
  const crumbs = segments.map((seg, idx) => {
    const href = "/" + segments.slice(0, idx + 1).join("/");
    let label = LABELS[seg] ?? seg;
    if (seg.startsWith("PT-")) {
      const patient = patientById(seg);
      if (patient) label = patient.name;
    } else if (seg.startsWith("CASE-")) {
      const c = caseById(seg);
      if (c) label = c.procedure;
    }
    return { href, label, last: idx === segments.length - 1 };
  });

  // Global search filtering
  const term = query.trim().toLowerCase();
  const matchedPatients = term
    ? patients
        .filter((p) => p.name.toLowerCase().includes(term) || p.id.toLowerCase().includes(term))
        .slice(0, 4)
    : [];
  const matchedCases = term
    ? cases
        .filter(
          (c) =>
            c.procedure.toLowerCase().includes(term) ||
            c.id.toLowerCase().includes(term) ||
            c.orRoom.toLowerCase().includes(term),
        )
        .slice(0, 4)
    : [];
  const hasResults = matchedPatients.length > 0 || matchedCases.length > 0;

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        setSearchOpen(true);
      }
      if (event.key === "Escape") {
        setSearchOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setSearchOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSignOut = () => {
    toast({
      title: "Signed Out",
      description: "Demo practitioner session terminated.",
      tone: "info",
    });
    setProfileOpen(false);
    router.push("/login");
  };

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-line bg-canvas/95 px-4 lg:px-8 backdrop-blur-md">
        {/* Mobile menu button */}
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open primary navigation"
          className="rounded-xl p-2 text-ink-2 hover:bg-surface hover:text-ink md:hidden"
        >
          <RxHamburgerMenu className="h-5 w-5" />
        </button>

        {/* Clinical Location Breadcrumbs */}
        <nav aria-label="Breadcrumb" className="flex flex-1 items-center gap-2 overflow-hidden">
          <ol className="flex items-center gap-2 text-[13px]">
            <li className="hidden shrink-0 sm:block">
              <Link href="/dashboard" className="text-ink-2 transition-colors hover:text-ink">
                Hospital
              </Link>
            </li>
            {crumbs.map((crumb) => (
              <li key={crumb.href} className="flex min-w-0 items-center gap-2">
                <RxChevronRight className="hidden h-3.5 w-3.5 shrink-0 text-ink-3 sm:block" aria-hidden="true" />
                {crumb.last ? (
                  <span className="truncate font-semibold text-ink" aria-current="page">
                    {crumb.label}
                  </span>
                ) : (
                  <Link
                    href={crumb.href}
                    className="hidden truncate text-ink-2 transition-colors hover:text-ink sm:block"
                  >
                    {crumb.label}
                  </Link>
                )}
              </li>
            ))}
          </ol>
        </nav>

        {/* Hospital Telemetry Status Tag */}
        <div className="hidden xl:flex items-center gap-2 rounded-full bg-surface border border-line px-3.5 py-1 text-xs font-medium text-ink-2">
          <span className="h-1.5 w-1.5 rounded-full bg-ok" />
          <span>5 rooms online</span>
        </div>

        {/* Global Search Bar */}
        <div ref={searchRef} className="relative hidden md:block">
          <RxMagnifyingGlass
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-2"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setSearchOpen(true);
            }}
            onFocus={() => setSearchOpen(true)}
            placeholder="Search cases, patients, or rooms"
            aria-label="Search patients or cases"
            className="h-9 w-60 rounded-xl bg-inset border border-line pl-9 pr-12 text-[13px] text-ink transition-colors placeholder:text-ink-3 focus:border-accent focus:outline-none lg:w-72"
          />
          <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md bg-elevated border border-line px-1.5 py-0.5 font-mono text-[11px] font-semibold text-ink-2">
            ⌘K
          </kbd>
          {searchOpen && term.length > 0 && (
            <div className="absolute right-0 top-full z-40 mt-2 w-84 overflow-hidden rounded-xl bg-surface border border-line p-2 shadow-2xl">
              {hasResults ? (
                <>
                  {matchedPatients.length > 0 && (
                    <div className="mb-2">
                      <p className="px-3 py-1 text-xs font-medium text-ink-2">
                        Patients
                      </p>
                      {matchedPatients.map((patient) => (
                        <Link
                          key={patient.id}
                          href={`/patients/${patient.id}`}
                          onClick={() => {
                            setSearchOpen(false);
                            setQuery("");
                          }}
                          className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs text-ink hover:bg-elevated transition-colors"
                        >
                          <span className="truncate font-medium">{patient.name}</span>
                          <span className="shrink-0 font-mono text-[11px] text-ink-2">{patient.id}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                  {matchedCases.length > 0 && (
                    <div>
                      <p className="px-3 py-1 text-xs font-medium text-ink-2">
                        Surgical Cases
                      </p>
                      {matchedCases.map((surgicalCase) => (
                        <Link
                          key={surgicalCase.id}
                          href={`/surgical-cases/${surgicalCase.id}`}
                          onClick={() => {
                            setSearchOpen(false);
                            setQuery("");
                          }}
                          className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs text-ink hover:bg-elevated transition-colors"
                        >
                          <span className="truncate font-medium">{surgicalCase.procedure}</span>
                          <span className="shrink-0 font-mono text-[11px] text-accent font-semibold">{surgicalCase.orRoom}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <p className="px-4 py-6 text-center text-xs text-ink-2">
                  No matching patients or cases found.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Help Button */}
        <button
          type="button"
          onClick={() => setHelpOpen(true)}
          aria-label="Operational help"
          className="rounded-xl p-2 text-ink-2 transition-colors hover:bg-surface hover:text-ink"
          title="Operational guide and hotkeys"
        >
          <RxQuestionMarkCircled className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* Notifications Dropdown */}
        <Dropdown
          trigger={
            <button
              type="button"
              aria-label={`Notifications${unread > 0 ? `, ${unread} unread` : ""}`}
              className="relative rounded-xl p-2 text-ink-2 transition-colors hover:bg-surface hover:text-ink"
            >
              <RxBell className="h-4 w-4" aria-hidden="true" />
              {unread > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-semibold text-white leading-none">
                  {unread}
                </span>
              )}
            </button>
          }
          panelClassName="w-80 sm:w-96"
        >
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="text-xs font-medium text-ink-2">Alerts & Telemetry</p>
            {unread > 0 && (
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="flex items-center gap-1 text-xs font-medium text-accent hover:underline"
              >
                <RxCheck className="h-3 w-3" aria-hidden="true" />
                Mark all read
              </button>
            )}
          </div>
          <div className="max-h-80 overflow-y-auto divide-y divide-line">
            {notifications.length === 0 ? (
              <p className="p-6 text-center text-xs text-ink-2">No active notifications</p>
            ) : (
              notifications.map((item) => (
                <div
                  key={item.id}
                  className={cn(
                    "flex items-start gap-3 p-3.5 transition-colors",
                    item.read ? "bg-transparent opacity-60" : "bg-transparent",
                  )}
                >
                  <span
                    className={cn(
                      "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                      item.read ? "bg-ink-3" : "bg-accent",
                    )}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-ink leading-snug">{item.title}</p>
                    <p className="mt-0.5 text-xs text-ink-2 leading-relaxed font-sans">{item.body}</p>
                    <div className="mt-1.5 flex items-center gap-2.5">
                      <span className="font-mono text-[11px] text-ink-3 tabular-nums">{formatTime(item.createdAt || item.at || new Date().toISOString())}</span>
                      {item.href && (
                        <Link
                          href={item.href}
                          onClick={() => markNotificationRead(item.id)}
                          className="text-xs font-medium text-accent hover:underline"
                        >
                          View case
                        </Link>
                      )}
                    </div>
                  </div>
                  {!item.read && (
                    <button
                      type="button"
                      aria-label="Mark read"
                      onClick={() => markNotificationRead(item.id)}
                      className="rounded-lg p-1 text-ink-3 hover:text-ink hover:bg-elevated"
                    >
                      <RxCheck className="h-3 w-3" aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </Dropdown>

        {/* User Profile Dropdown */}
        <Dropdown
          trigger={
            <button
              type="button"
              aria-label="User menu"
              className="flex items-center gap-2 rounded-xl p-1 transition-colors hover:bg-surface"
            >
              <Avatar name={SESSION_USER.name} size="sm" />
              <RxChevronDown className="hidden h-3 w-3 text-ink-2 sm:block" aria-hidden="true" />
            </button>
          }
          panelClassName="w-64"
        >
          <div className="border-b border-line px-4 py-3">
            <p className="truncate text-xs font-semibold text-ink">{SESSION_USER.name}</p>
            <p className="truncate text-xs text-accent font-medium mt-0.5">{SESSION_USER.role}</p>
            <p className="truncate text-xs text-ink-2 mt-0.5">{HOSPITAL_NAME}</p>
          </div>
          <div className="p-1 space-y-0.5">
            <DropdownItem onClick={() => setProfileOpen(true)}>
              <RxPerson className="h-3.5 w-3.5 text-ink-2 mr-1.5" />
              View Profile
            </DropdownItem>
            <DropdownItem onClick={() => router.push("/settings")}>
              <RxGear className="h-3.5 w-3.5 text-ink-2 mr-1.5" />
              Settings
            </DropdownItem>
            <DropdownSeparator />
            <DropdownItem destructive onClick={handleSignOut}>
              <RxExit className="h-3.5 w-3.5 mr-1.5" />
              Sign Out
            </DropdownItem>
          </div>
        </Dropdown>
      </header>

      {/* Global Quick Search Modal */}
      <Dialog
        open={helpOpen}
        onOpenChange={setHelpOpen}
        title="Clinical Operations & System Guide"
        description="Reference guide for the OT Copilot surgical workspace and ambient intelligence."
        size="md"
        footer={
          <Button variant="primary" size="sm" onClick={() => setHelpOpen(false)}>
            Close
          </Button>
        }
      >
        <div className="space-y-4 text-xs text-ink-2">
          <div className="rounded-xl bg-inset border border-line p-5">
            <h4 className="font-semibold text-ink flex items-center gap-1.5 mb-1.5 font-sans">
              Safety Verification Protocol
            </h4>
            <p className="leading-relaxed font-sans text-xs text-ink-2">
              OT Copilot ambient audio and computer vision signals are strictly classified as unverified drafts until explicitly confirmed by the circulating nurse or lead surgeon. Never use unverified events for clinical discharge.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-medium text-ink-2 mb-3">Keyboard shortcuts</h4>
            <div className="grid grid-cols-2 gap-3 text-[11px]">
              <div className="flex items-center justify-between p-3 rounded-xl bg-inset border border-line">
                <span className="font-sans">Search</span>
                <kbd className="px-2 py-0.5 rounded-lg bg-elevated text-ink font-mono border border-line">Ctrl+K</kbd>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-inset border border-line">
                <span className="font-sans">Close dialog</span>
                <kbd className="px-2 py-0.5 rounded-lg bg-elevated text-ink font-mono border border-line">Esc</kbd>
              </div>
            </div>
          </div>
        </div>
      </Dialog>

      <Dialog
        open={profileOpen}
        onOpenChange={setProfileOpen}
        title="Clinician Profile"
        description="Active demo practitioner session credentials."
        size="sm"
        footer={
          <div className="flex w-full items-center justify-between">
            <Button variant="danger" size="sm" onClick={handleSignOut}>
              <RxExit className="mr-1.5" /> Sign Out
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setProfileOpen(false)}>
              Done
            </Button>
          </div>
        }
      >
        <div className="space-y-4 py-1">
          <div className="flex items-center gap-4 p-4 rounded-xl bg-inset border border-line">
            <Avatar name={SESSION_USER.name} size="lg" />
            <div>
              <p className="text-base font-semibold text-ink font-sans">{SESSION_USER.name}</p>
              <p className="text-xs text-accent font-medium  ">{SESSION_USER.role}</p>
              <p className="text-xs text-ink-2 font-sans mt-0.5">{SESSION_USER.department}</p>
            </div>
          </div>
          <div className="space-y-2.5 text-xs text-ink-2">
            <div className="flex justify-between py-1.5 border-b border-line">
              <span className="font-sans">Practitioner ID</span>
              <span className="font-mono text-ink">{SESSION_USER.id}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-line">
              <span className="font-sans">Hospital</span>
              <span className="text-ink font-medium font-sans">{HOSPITAL_NAME}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-line">
              <span className="font-sans">Email</span>
              <span className="text-ink font-mono">{SESSION_USER.email}</span>
            </div>
          </div>
        </div>
      </Dialog>
    </>
  );
}
