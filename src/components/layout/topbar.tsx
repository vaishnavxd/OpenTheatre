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
      <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-[#28292e] bg-[#101114]/95 px-4 lg:px-8 backdrop-blur-md">
        {/* Mobile menu button */}
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open primary navigation"
          className="rounded-xl p-2 text-[#8e8a83] hover:bg-[#18191d] hover:text-[#e8e3da] md:hidden"
        >
          <RxHamburgerMenu className="h-5 w-5" />
        </button>

        {/* Clinical Location Breadcrumbs */}
        <nav aria-label="Breadcrumb" className="flex flex-1 items-center gap-2 overflow-hidden">
          <ol className="flex items-center gap-2 text-[13px]">
            <li className="hidden shrink-0 sm:block">
              <Link href="/dashboard" className="text-[#8e8a83] transition-colors hover:text-[#e8e3da]">
                Hospital
              </Link>
            </li>
            {crumbs.map((crumb) => (
              <li key={crumb.href} className="flex min-w-0 items-center gap-2">
                <RxChevronRight className="hidden h-3.5 w-3.5 shrink-0 text-[#65625c] sm:block" aria-hidden="true" />
                {crumb.last ? (
                  <span className="truncate font-semibold text-[#e8e3da]" aria-current="page">
                    {crumb.label}
                  </span>
                ) : (
                  <Link
                    href={crumb.href}
                    className="hidden truncate text-[#8e8a83] transition-colors hover:text-[#e8e3da] sm:block"
                  >
                    {crumb.label}
                  </Link>
                )}
              </li>
            ))}
          </ol>
        </nav>

        {/* Hospital Telemetry Status Tag */}
        <div className="hidden xl:flex items-center gap-2 rounded-full bg-[#18191d] border border-[#28292e] px-3.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#8e8a83]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#10b981]" />
          <span>5 Operating Suites Online</span>
        </div>

        {/* Global Search Bar */}
        <div ref={searchRef} className="relative hidden md:block">
          <RxMagnifyingGlass
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8e8a83]"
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
            className="h-9 w-60 rounded-xl bg-[#141519] border border-[#28292e] pl-9 pr-12 text-[13px] text-[#e8e3da] transition-colors placeholder:text-[#65625c] focus:border-[#0059bb] focus:outline-none lg:w-72"
          />
          <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md bg-[#1f2026] border border-[#28292e] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#8e8a83]">
            ⌘K
          </kbd>
          {searchOpen && term.length > 0 && (
            <div className="absolute right-0 top-full z-40 mt-2 w-84 overflow-hidden rounded-2xl bg-[#18191d] border border-[#28292e] p-2 shadow-2xl">
              {hasResults ? (
                <>
                  {matchedPatients.length > 0 && (
                    <div className="mb-2">
                      <p className="px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#8e8a83]">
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
                          className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs text-[#e8e3da] hover:bg-[#202127] transition-colors"
                        >
                          <span className="truncate font-medium">{patient.name}</span>
                          <span className="shrink-0 font-mono text-[10px] text-[#8e8a83]">{patient.id}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                  {matchedCases.length > 0 && (
                    <div>
                      <p className="px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#8e8a83]">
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
                          className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs text-[#e8e3da] hover:bg-[#202127] transition-colors"
                        >
                          <span className="truncate font-medium">{surgicalCase.procedure}</span>
                          <span className="shrink-0 font-mono text-[10px] text-[#006670] font-bold">{surgicalCase.orRoom}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <p className="px-4 py-6 text-center text-xs text-[#8e8a83]">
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
          className="rounded-xl p-2 text-[#8e8a83] transition-colors hover:bg-[#18191d] hover:text-[#e8e3da]"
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
              className="relative rounded-xl p-2 text-[#8e8a83] transition-colors hover:bg-[#18191d] hover:text-[#e8e3da]"
            >
              <RxBell className="h-4 w-4" aria-hidden="true" />
              {unread > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#0059bb] px-1 text-[10px] font-bold text-white leading-none">
                  {unread}
                </span>
              )}
            </button>
          }
          panelClassName="w-80 sm:w-96"
        >
          <div className="flex items-center justify-between border-b border-[#28292e] px-4 py-3">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#8e8a83]">Alerts & Telemetry</p>
            {unread > 0 && (
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#0059bb] hover:underline"
              >
                <RxCheck className="h-3 w-3" aria-hidden="true" />
                Mark all read
              </button>
            )}
          </div>
          <div className="max-h-80 overflow-y-auto divide-y divide-[#28292e]">
            {notifications.length === 0 ? (
              <p className="p-6 text-center text-xs text-[#8e8a83]">No active notifications</p>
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
                      item.read ? "bg-[#65625c]" : "bg-[#0059bb]",
                    )}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#e8e3da] leading-snug">{item.title}</p>
                    <p className="mt-0.5 text-xs text-[#8e8a83] leading-relaxed font-sans">{item.body}</p>
                    <div className="mt-1.5 flex items-center gap-2.5">
                      <span className="font-mono text-[10px] text-[#65625c] tabular-nums">{formatTime(item.createdAt || item.at || new Date().toISOString())}</span>
                      {item.href && (
                        <Link
                          href={item.href}
                          onClick={() => markNotificationRead(item.id)}
                          className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#0059bb] hover:underline"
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
                      className="rounded-lg p-1 text-[#65625c] hover:text-[#e8e3da] hover:bg-[#202127]"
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
              className="flex items-center gap-2 rounded-xl p-1 transition-colors hover:bg-[#18191d]"
            >
              <Avatar name={SESSION_USER.name} size="sm" />
              <RxChevronDown className="hidden h-3 w-3 text-[#8e8a83] sm:block" aria-hidden="true" />
            </button>
          }
          panelClassName="w-64"
        >
          <div className="border-b border-[#28292e] px-4 py-3">
            <p className="truncate text-xs font-semibold text-[#e8e3da]">{SESSION_USER.name}</p>
            <p className="truncate font-mono text-[10px] text-[#006670] font-bold uppercase tracking-wider mt-0.5">{SESSION_USER.role}</p>
            <p className="truncate font-mono text-[9px] text-[#8e8a83] uppercase tracking-wider mt-0.5">{HOSPITAL_NAME}</p>
          </div>
          <div className="p-1 space-y-0.5">
            <DropdownItem onClick={() => setProfileOpen(true)}>
              <RxPerson className="h-3.5 w-3.5 text-[#8e8a83] mr-1.5" />
              View Profile
            </DropdownItem>
            <DropdownItem onClick={() => router.push("/settings")}>
              <RxGear className="h-3.5 w-3.5 text-[#8e8a83] mr-1.5" />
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
        <div className="space-y-4 text-xs text-[#8e8a83]">
          <div className="rounded-2xl bg-[#141519] border border-[#28292e] p-5">
            <h4 className="font-semibold text-[#e8e3da] flex items-center gap-1.5 mb-1.5 font-sans">
              Safety Verification Protocol
            </h4>
            <p className="leading-relaxed font-sans text-xs text-[#8e8a83]">
              OT Copilot ambient audio and computer vision signals are strictly classified as unverified drafts until explicitly confirmed by the circulating nurse or lead surgeon. Never use unverified events for clinical discharge.
            </p>
          </div>

          <div>
            <h4 className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#8e8a83] mb-3">Keyboard Shortcuts</h4>
            <div className="grid grid-cols-2 gap-3 text-[11px]">
              <div className="flex items-center justify-between p-3 rounded-xl bg-[#141519] border border-[#28292e]">
                <span className="font-sans">Global Search</span>
                <kbd className="px-2 py-0.5 rounded-lg bg-[#1f2026] text-[#e8e3da] font-mono border border-[#28292e]">Ctrl+K</kbd>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-[#141519] border border-[#28292e]">
                <span className="font-sans">Close Dialog</span>
                <kbd className="px-2 py-0.5 rounded-lg bg-[#1f2026] text-[#e8e3da] font-mono border border-[#28292e]">Esc</kbd>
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
          <div className="flex items-center gap-4 p-4 rounded-2xl bg-[#141519] border border-[#28292e]">
            <Avatar name={SESSION_USER.name} size="lg" />
            <div>
              <p className="text-base font-semibold text-[#e8e3da] font-sans">{SESSION_USER.name}</p>
              <p className="font-mono text-[10px] text-[#006670] font-bold uppercase tracking-wider">{SESSION_USER.role}</p>
              <p className="text-xs text-[#8e8a83] font-sans mt-0.5">{SESSION_USER.department}</p>
            </div>
          </div>
          <div className="space-y-2.5 text-xs text-[#8e8a83]">
            <div className="flex justify-between py-1.5 border-b border-[#28292e]">
              <span className="font-sans">Practitioner ID</span>
              <span className="font-mono text-[#e8e3da]">{SESSION_USER.id}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-[#28292e]">
              <span className="font-sans">Hospital</span>
              <span className="text-[#e8e3da] font-medium font-sans">{HOSPITAL_NAME}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-[#28292e]">
              <span className="font-sans">Email</span>
              <span className="text-[#e8e3da] font-mono">{SESSION_USER.email}</span>
            </div>
          </div>
        </div>
      </Dialog>
    </>
  );
}
