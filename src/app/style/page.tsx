import type { Metadata } from "next";
import { Brand } from "@/components/shared/brand";
import { AllergyBar } from "@/components/shared/allergy-bar";
import { OrbStates } from "@/components/shared/orb-states";
import { AppIcon, type AppIconColor } from "@/components/shared/app-icon";
import { ScreenMenu } from "@/components/layout/screen-menu";
import { Badge, Button, Card, CardContent, CardHeader } from "@/components/ui";
import { Activity, CalendarDays, ClipboardCheck, FileText, LayoutGrid, MessageCircle, MonitorDot, Users } from "lucide-react";
import type { Allergy } from "@/types";

export const metadata: Metadata = { title: "Style guide" };

const severe: Allergy[] = [{ id: "a1", allergen: "Penicillin", severity: "severe", reaction: "Anaphylaxis", notedAt: "2011-03-01" }];
const mild: Allergy[] = [{ id: "a2", allergen: "Latex", severity: "moderate", reaction: "Contact dermatitis", notedAt: "2019-01-01" }];

const SWATCHES: [string, string, string][] = [
  ["canvas", "bg-canvas", "Page background, true black"],
  ["inset", "bg-inset", "Sunken sections"],
  ["surface", "bg-surface", "Cards"],
  ["elevated", "bg-elevated", "Hover, active, inputs"],
  ["line", "bg-line", "Borders"],
  ["ink", "bg-ink", "Primary text"],
  ["ink-2", "bg-ink-2", "Secondary text"],
  ["ink-3", "bg-ink-3", "Hints, disabled"],
  ["accent", "bg-accent", "Actions and links"],
  ["ok", "bg-ok", "Confirmed, ready"],
  ["warn", "bg-warn", "Needs attention"],
  ["critical", "bg-critical", "Allergy, blocked, danger"],
];

const ICONS: [AppIconColor, React.ReactNode, string][] = [
  ["blue", <LayoutGrid key="1" />, "Dashboard"], ["green", <Users key="2" />, "Patients"], ["red", <CalendarDays key="3" />, "Cases"],
  ["orange", <ClipboardCheck key="4" />, "Planning"], ["indigo", <MonitorDot key="5" />, "Rooms"], ["purple", <MessageCircle key="6" />, "Assistant"],
  ["pink", <Activity key="7" />, "Timeline"], ["teal", <FileText key="8" />, "Notes"],
];

const section = "border-t border-line pt-8";
const h2 = "font-display text-xl font-semibold";

export default function StyleGuide() {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <div className="mx-auto max-w-[960px] space-y-10 px-4 py-8">
        <header className="space-y-3">
          <Brand href="/" />
          <h1 className="font-display text-3xl font-semibold">Style guide</h1>
          <p className="max-w-[60ch] text-ink-2">
            True black, one blue accent, Geist type. Green, amber and red only ever mean clinical status. Every screen follows this page.
          </p>
        </header>

        <section className={section}>
          <h2 className={h2}>Colours</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {SWATCHES.map(([name, cls, use]) => (
              <div key={name} className="rounded-xl border border-line bg-surface p-3">
                <div className={`h-12 rounded-lg border border-line ${cls}`} />
                <p className="mt-2 font-mono text-xs">{name}</p>
                <p className="text-xs text-ink-3">{use}</p>
              </div>
            ))}
          </div>
        </section>

        <section className={section}>
          <h2 className={h2}>Tara&rsquo;s orb</h2>
          <OrbStates />
        </section>

        <section className={section}>
          <h2 className={h2}>Type</h2>
          <div className="mt-4 space-y-3">
            <p className="font-display text-5xl font-semibold">Wall display 48</p>
            <p className="font-display text-3xl font-semibold">Screen title 30</p>
            <p className="text-lg font-medium">Section heading 18</p>
            <p className="text-sm">Body 14. Lakshmi Narayanan, 67, right total knee replacement, OR-3.</p>
            <p className="text-xs text-ink-2">Caption 12 · secondary text</p>
            <p className="font-mono text-sm tabular-nums">09:12:45 · 250 mmHg · lot 2291-B</p>
          </div>
        </section>

        <section className={section}>
          <h2 className={h2}>Allergy bar</h2>
          <p className="mt-1 text-sm text-ink-2">On every case screen. Red for severe, amber for the rest, quiet when none.</p>
          <div className="mt-4 space-y-3">
            <AllergyBar allergies={severe} />
            <AllergyBar allergies={mild} />
            <AllergyBar allergies={[]} />
            <AllergyBar allergies={severe} size="wall" />
          </div>
        </section>

        <section className={section}>
          <h2 className={h2}>Buttons and badges</h2>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button>Confirm</Button>
            <Button variant="secondary">Edit</Button>
            <Button variant="danger">Reject</Button>
            <Button variant="ghost">Cancel</Button>
            <Button size="lg">Start case</Button>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Badge variant="success" dot>Ready</Badge>
            <Badge variant="danger" dot>Blocked</Badge>
            <Badge variant="warning" dot>Awaiting nurse</Badge>
            <Badge variant="navy" dot>In progress</Badge>
            <Badge variant="neutral">Scheduled</Badge>
          </div>
        </section>

        <section className={section}>
          <h2 className={h2}>Cards and alerts</h2>
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            <Card>
              <CardHeader title="Tourniquet" description="Started 09:12, 250 mmHg" />
              <CardContent className="font-mono text-3xl tabular-nums">63:08</CardContent>
            </Card>
            <div className="space-y-3">
              <div role="alert" className="rounded-xl border border-critical/50 bg-critical/10 p-4">
                <p className="font-medium text-[#ff8a80]">Incision without prophylactic antibiotic</p>
                <p className="mt-1 text-sm text-ink-2">Critical. Confirm with the anaesthetist before continuing.</p>
              </div>
              <div role="alert" className="rounded-xl border border-warn/50 bg-warn/10 p-4">
                <p className="font-medium text-warn-ink">Tourniquet on for 60 min</p>
                <p className="mt-1 text-sm text-ink-2">Warning. Check release time.</p>
              </div>
            </div>
          </div>
        </section>

        <section className={section}>
          <h2 className={h2}>Icons</h2>
          <p className="mt-1 text-sm text-ink-2">One colour per area of the app, used the same everywhere.</p>
          <div className="mt-4 flex flex-wrap gap-4">
            {ICONS.map(([color, icon, label]) => (
              <div key={label} className="flex flex-col items-center gap-2">
                <AppIcon color={color} size="lg">{icon}</AppIcon>
                <span className="text-xs text-ink-2">{label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className={section}>
          <h2 className={h2}>Screen menu</h2>
          <p className="mt-1 text-sm text-ink-2">Moves between the screens of one case. Scrolls sideways on a phone.</p>
          <div className="mt-4">
            <ScreenMenu caseId="CASE-2401" />
          </div>
          <p className="mt-3 text-xs text-ink-3">Shown for the demo case CASE-2401.</p>
        </section>
      </div>
    </div>
  );
}
