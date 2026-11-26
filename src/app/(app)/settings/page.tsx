"use client";

import { api } from "@/lib/api";
import { useEffect, useState } from "react";
import {
  RxActivityLog,
  RxArchive,
  RxBell,
  RxCheck,
  RxExclamationTriangle,
  RxHome,
  RxLightningBolt,
  RxLockClosed,
  RxMixerHorizontal,
  RxPerson,
  RxReload,
} from "react-icons/rx";
import { PageHeader } from "@/components/layout/page-header";
import { useAppData } from "@/lib/store";
import { HOSPITAL_NAME, SESSION_USER } from "@/lib/mock-data";
import {
  Avatar,
  Badge,
  Button,
  Dialog,
  Field,
  Input,
  Select,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  useToast,
} from "@/components/ui";

const SETTINGS_STORAGE_KEY = "ot_copilot_settings_v2";

interface SystemPreferences {
  emailAlerts: boolean;
  inAppAlerts: boolean;
  eventAlerts: boolean;
  docReminders: boolean;

  aiAssistantActive: boolean;
  audioCaptureActive: boolean;
  videoVisionActive: boolean;
  eventDetectionActive: boolean;
  confidenceThreshold: number;

  enforceMfa: boolean;
  sessionTimeoutMinutes: number;
}

const defaultPreferences: SystemPreferences = {
  emailAlerts: true,
  inAppAlerts: true,
  eventAlerts: true,
  docReminders: true,

  aiAssistantActive: true,
  audioCaptureActive: true,
  videoVisionActive: true,
  eventDetectionActive: true,
  confidenceThreshold: 0.85,

  enforceMfa: true,
  sessionTimeoutMinutes: 60,
};

export default function SettingsPage() {
  const { user, resetDemoData, patients, cases, events, notes, rooms, clock, setClock, aiMode, aiError, now } = useAppData();
  const { toast } = useToast();

  const [userName, setUserName] = useState(user.name);
  const [userEmail, setUserEmail] = useState(user.email);
  const [userRole, setUserRole] = useState(user.role);
  const [userDept, setUserDept] = useState(user.department);

  const [hospitalName, setHospitalName] = useState(HOSPITAL_NAME);
  const [hospitalAddress, setHospitalAddress] = useState("142 University Medical Way, London, UK");

  const [prefs, setPrefs] = useState<SystemPreferences>(defaultPreferences);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (stored) {
        setPrefs((prev) => ({ ...prev, ...JSON.parse(stored) }));
      }
    } catch {}
  }, []);

  const handleSavePreferences = () => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(prefs));
      toast({
        title: "Settings Persisted",
        description: "Preferences saved to local browser storage.",
        tone: "success",
      });
    } catch {
      toast({ title: "Unable to save settings", tone: "error" });
    }
  };

  const handleResetDemoData = async () => {
    await resetDemoData();
    setResetDialogOpen(false);
    toast({
      title: "Demo Records Reset",
      description: "The database was restored to the starting demo data.",
      tone: "info",
    });
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <PageHeader
          eyebrow="Workspace"
          title="Settings"
          description="Your profile, theatre configuration, capture settings and audit options."
          className="mb-0"
        />
        <Button variant="primary" size="sm" onClick={handleSavePreferences} className="px-5 self-start sm:self-auto">
          <RxCheck className="mr-1.5" /> Save Preferences
        </Button>
      </div>

      <Tabs defaultValue="profile">
        <TabsList className="w-full justify-start overflow-x-auto">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="hospital">Hospital & Suites</TabsTrigger>
          <TabsTrigger value="team">Team & Staff</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="ai">AI Sensing</TabsTrigger>
          <TabsTrigger value="security">Security & Data</TabsTrigger>
        </TabsList>

        {/* TAB 1: PROFILE */}
        <TabsContent value="profile">
          <div className="rounded-xl bg-surface border border-line p-6 space-y-6">
            <div className="flex items-center gap-4 p-4 rounded-xl bg-inset border border-line">
              <Avatar name={userName} size="lg" />
              <div>
                <h3 className="font-display text-xl text-ink">{userName}</h3>
                <p className="text-xs text-accent font-mono font-semibold mt-0.5">{userRole}</p>
                <p className="font-mono text-[11px] text-ink-2 mt-0.5">{user.id} · General Medical Council</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="Full Name">
                <Input value={userName} onChange={(e) => setUserName(e.target.value)} className="bg-inset border-line text-ink" />
              </Field>
              <Field label="Clinical Email Address">
                <Input type="email" value={userEmail} onChange={(e) => setUserEmail(e.target.value)} className="bg-inset border-line text-ink" />
              </Field>
              <Field label="Assigned Role">
                <Select value={userRole} onChange={(e) => setUserRole(e.target.value)} className="bg-inset border-line text-ink">
                  <option value="Consultant Surgeon">Consultant Surgeon</option>
                  <option value="Consultant Anaesthetist">Consultant Anaesthetist</option>
                  <option value="Theatre Nurse Specialist">Theatre Nurse Specialist</option>
                  <option value="Clinical Director">Clinical Director</option>
                </Select>
              </Field>
              <Field label="Hospital Department">
                <Input value={userDept} onChange={(e) => setUserDept(e.target.value)} className="bg-inset border-line text-ink" />
              </Field>
            </div>
          </div>
        </TabsContent>

        {/* TAB 2: HOSPITAL */}
        <TabsContent value="hospital">
          <div className="rounded-xl bg-surface border border-line p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="Hospital Name">
                <Input value={hospitalName} onChange={(e) => setHospitalName(e.target.value)} className="bg-inset border-line text-ink" />
              </Field>
              <Field label="Physical Address">
                <Input value={hospitalAddress} onChange={(e) => setHospitalAddress(e.target.value)} className="bg-inset border-line text-ink" />
              </Field>
            </div>

            <div>
              <p className="text-xs font-medium text-accent mb-3">Operating Suites ({rooms.length})</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {rooms.map((r) => (
                  <div key={r.id} className="p-3.5 rounded-xl bg-inset border border-line flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-ink">{r.id} — {r.label}</span>
                    <span className="text-xs font-medium text-ok">Laminar Flow Active</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </TabsContent>

        {/* TAB 3: TEAM & ROLES */}
        <TabsContent value="team">
          <div className="rounded-xl bg-surface border border-line p-6 space-y-4">
            <div>
              <p className="text-xs font-medium text-accent">Staff Roster</p>
              <h3 className="font-semibold text-xs text-ink mt-0.5">Clinical Permissions & Roles</h3>
            </div>

            <div className="divide-y divide-line">
              {[
                { name: "Dr. Amina Haddad", role: "Consultant Orthopaedic Surgeon", perms: "Full Surgical & Documentation Sign-off", active: true },
                { name: "Dr. Elena Rodriguez", role: "Consultant Anesthesiologist", perms: "Anesthesia Protocol & Drug Authorization", active: true },
                { name: "Mr. Ronald Miller", role: "Consultant General Surgeon", perms: "Case Scheduling & Operative Note Sign", active: true },
                { name: "Claire Evans, RN", role: "Theatre Scrub Lead", perms: "Checklist & Instrument Counts", active: true },
                { name: "Mark Gallagher", role: "Circulating Nurse", perms: "Ambient Event Verification & Room Logging", active: true },
              ].map((staff, idx) => (
                <div key={idx} className="py-3.5 flex items-center justify-between gap-4 text-xs">
                  <div className="flex items-center gap-3">
                    <Avatar name={staff.name} size="sm" />
                    <div>
                      <p className="font-semibold text-sm text-ink">{staff.name}</p>
                      <p className="font-mono text-[11px] text-accent">{staff.role}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-ink-2 block">{staff.perms}</span>
                    <span className="text-xs font-medium text-ok">Active Session</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </TabsContent>

        {/* TAB 4: NOTIFICATIONS */}
        <TabsContent value="notifications">
          <div className="rounded-xl bg-surface border border-line p-6 space-y-4">
            <div>
              <p className="text-xs font-medium text-accent">Alert Routing</p>
              <h3 className="font-semibold text-xs text-ink mt-0.5">Notification Channels</h3>
            </div>

            <div className="divide-y divide-line text-xs">
              <div className="py-3.5 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-sm text-ink">Email Notifications</p>
                  <p className="text-xs text-ink-2 mt-0.5">Send critical operative summaries to registered clinical email.</p>
                </div>
                <Switch
                  checked={prefs.emailAlerts}
                  onCheckedChange={(val) => setPrefs((prev) => ({ ...prev, emailAlerts: val }))}
                />
              </div>

              <div className="py-3.5 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-sm text-ink">In-App Live Alerts</p>
                  <p className="text-xs text-ink-2 mt-0.5">Display real-time toast popups when intraoperative events trigger.</p>
                </div>
                <Switch
                  checked={prefs.inAppAlerts}
                  onCheckedChange={(val) => setPrefs((prev) => ({ ...prev, inAppAlerts: val }))}
                />
              </div>

              <div className="py-3.5 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-sm text-ink">Event Verification Alerts</p>
                  <p className="text-xs text-ink-2 mt-0.5">Notify circulating nurse when unverified AI events reach queue.</p>
                </div>
                <Switch
                  checked={prefs.eventAlerts}
                  onCheckedChange={(val) => setPrefs((prev) => ({ ...prev, eventAlerts: val }))}
                />
              </div>

              <div className="py-3.5 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-sm text-ink">Documentation Sign-Off Reminders</p>
                  <p className="text-xs text-ink-2 mt-0.5">Remind consultant to authorize operative notes prior to discharge.</p>
                </div>
                <Switch
                  checked={prefs.docReminders}
                  onCheckedChange={(val) => setPrefs((prev) => ({ ...prev, docReminders: val }))}
                />
              </div>
            </div>
          </div>
        </TabsContent>

        {/* TAB 5: AI & MONITORING */}
        <TabsContent value="ai">
          <div className="rounded-xl bg-surface border border-line p-6 space-y-6">
            <div>
              <p className="text-xs font-medium text-accent">Simulation Parameters</p>
              <h3 className="font-semibold text-xs text-ink mt-0.5">AI Sensing & Confidence Thresholds</h3>
            </div>

            {/* Confidence Threshold Slider */}
            <div className="p-5 rounded-xl bg-inset border border-line space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-sm text-ink">Event Detection Confidence Threshold</span>
                <span className="font-mono font-semibold text-accent text-base tabular-nums">
                  {Math.round(prefs.confidenceThreshold * 100)}%
                </span>
              </div>
              <input
                type="range"
                min="0.50"
                max="0.99"
                step="0.01"
                value={prefs.confidenceThreshold}
                onChange={(e) =>
                  setPrefs((prev) => ({ ...prev, confidenceThreshold: parseFloat(e.target.value) }))
                }
                className="w-full accent-accent cursor-pointer"
              />
              <p className="text-xs text-ink-2">
                Events detected below this threshold are automatically flagged as unverified and require mandatory manual confirmation.
              </p>
            </div>

            <div className="divide-y divide-line text-xs">
              <div className="py-3.5 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-sm text-ink">AI Assistant Engine</p>
                  <p className="text-xs text-ink-2 mt-0.5">Enable natural language queries against operative records.</p>
                </div>
                <Switch
                  checked={prefs.aiAssistantActive}
                  onCheckedChange={(val) => setPrefs((prev) => ({ ...prev, aiAssistantActive: val }))}
                />
              </div>

              <div className="py-3.5 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-sm text-ink">Ambient Audio Transcription</p>
                  <p className="text-xs text-ink-2 mt-0.5">Simulate continuous multi-speaker speech capture in operating suite.</p>
                </div>
                <Switch
                  checked={prefs.audioCaptureActive}
                  onCheckedChange={(val) => setPrefs((prev) => ({ ...prev, audioCaptureActive: val }))}
                />
              </div>

              <div className="py-3.5 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-sm text-ink">Computer Vision Instrument Tracking</p>
                  <p className="text-xs text-ink-2 mt-0.5">Render bounding boxes and sponge count optical overlays.</p>
                </div>
                <Switch
                  checked={prefs.videoVisionActive}
                  onCheckedChange={(val) => setPrefs((prev) => ({ ...prev, videoVisionActive: val }))}
                />
              </div>
            </div>
          </div>
        </TabsContent>

        {/* TAB 6: SECURITY & AUDIT */}
        <TabsContent value="security">
          <div className="rounded-xl bg-surface border border-line p-6 space-y-6">
            <div>
              <p className="text-xs font-medium text-accent">Security</p>
              <h3 className="font-semibold text-xs text-ink mt-0.5">Workstation Session & Data Management</h3>
            </div>

            <div className="p-4 rounded-xl bg-inset border border-line space-y-3 text-sm" aria-label="Demo controls">
              <h4 className="font-semibold text-ink">Demo controls</h4>
              <p className="text-ink-2">
                Demo time <span className="font-mono tabular-nums text-ink">{now.toLocaleTimeString("en-GB")}</span> · running at <span className="font-mono text-ink">{clock.speed}×</span> · assistant mode <span className="font-mono text-ink">{aiMode}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {[1, 10, 60].map((sp) => (
                  <Button key={sp} size="sm" variant={clock.speed === sp ? "primary" : "secondary"} onClick={() => setClock({ speed: sp })}>{sp}×</Button>
                ))}
                <Button size="sm" variant="secondary" onClick={() => setClock({ jumpMinutes: 10 })}>+10 min</Button>
                <Button size="sm" variant="secondary" onClick={() => setClock({ reset: true })}>Reset clock</Button>
              </div>
              <p className="text-xs text-ink-3">Speeding the clock up shows the 60-minute tourniquet alert in about a minute at 60×.</p>
              {aiError && <p role="alert" className="text-sm text-critical">Last assistant error ({aiError.kind}): {aiError.error}. If the AI login expired, sign in again in a terminal, or switch to demo mode.</p>}
              <div className="flex flex-wrap gap-2 border-t border-line pt-3">
                <Button size="sm" variant="secondary" onClick={async () => { await api("/api/demo/simulate", { body: { action: "start", speed: 20 } }); toast({ title: "Simulation started", description: "A whole knee replacement runs in about 8 minutes. Open the wall display.", tone: "success" }); }}>Reset and run simulation (20×)</Button>
                <Button size="sm" variant="ghost" onClick={async () => { await api("/api/demo/simulate", { body: { action: "stop" } }); await setClock({ speed: 1 }); toast({ title: "Simulation stopped" }); }}>Stop simulation</Button>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-inset border border-line space-y-2 text-xs">
              <h4 className="font-semibold text-sm text-ink flex items-center gap-2">
                <RxLockClosed className="text-accent" /> Active Workstation Session
              </h4>
              <div className="grid grid-cols-2 gap-3 text-xs text-ink-2 font-mono">
                <div>Client: Chrome on Windows</div>
                <div>IP: 192.168.10.44 (Internal VLAN)</div>
                <div>Encryption: AES-256 local storage</div>
                <div>Session State: Authenticated</div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-inset border border-line text-xs space-y-1">
              <span className="font-semibold text-ink block">Local Demonstration Cache</span>
              <p className="font-mono text-xs text-ink-2">
                {patients.length} patients · {cases.length} surgical cases · {events.length} detected events · {notes.length} operative notes
              </p>
            </div>

            {/* Reset Demo Data Button */}
            <div className="pt-4 border-t border-line flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-ink">Reset Demonstration Data</p>
                <p className="text-xs text-ink-2 mt-0.5">Purges local edits and restores original synthetic NHS data.</p>
              </div>
              <Button variant="danger" size="sm" onClick={() => setResetDialogOpen(true)}>
                <RxReload className="mr-1.5" /> Reset Data
              </Button>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Reset Confirmation Dialog */}
      <Dialog
        open={resetDialogOpen}
        onOpenChange={setResetDialogOpen}
        title="Reset All Demonstration Records?"
        description="This clears every patient, case, entry and note added since the start and restores the demo data on the server."
        size="sm"
        footer={
          <div className="flex gap-2.5">
            <Button variant="secondary" size="sm" onClick={() => setResetDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" onClick={handleResetDemoData}>
              Yes, Reset Everything
            </Button>
          </div>
        }
      >
        <p className="text-xs text-ink-2">
          The application will reload factory demonstration records for St. Martin&apos;s Teaching Hospital.
        </p>
      </Dialog>
    </div>
  );
}
