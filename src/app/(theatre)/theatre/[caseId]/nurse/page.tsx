"use client";

// Nurse phone screen: confirm, edit or reject what the assistant heard, and add entries by hand.
import { Elapsed } from "@/components/shared/elapsed";
import { useParams } from "next/navigation";
import { useRef, useState } from "react";
import { Camera, Plus } from "lucide-react";
import { AllergyBar } from "@/components/shared/allergy-bar";
import { AlertBanner } from "@/components/shared/alert-banner";
import { Button, Dialog, Input, Select, useToast } from "@/components/ui";
import { useOverride } from "@/components/shared/use-override";
import { api } from "@/lib/api";
import { shrinkImage } from "@/lib/image";
import { useAppData } from "@/lib/store";
import { formatTime } from "@/lib/utils";
import type { TimerKind } from "@/types";
import { EVENT_CATEGORY_LABELS, type EventCategory, type SurgicalEvent } from "@/types";

type Scan = { needsManual: boolean; extracted: { component: string | null; size: string | null; lot: string | null; expiry: string | null }; comparison?: { plannedSize?: string; readSize?: string; match: boolean } };
const SOURCE: Record<string, string> = { audio: "Heard", visual: "Seen", video: "Seen", manual: "Typed", telemetry: "Device", label: "Label", system: "System" };
const QUICK: { label: string; category: EventCategory; hint: string }[] = [
  { label: "Medicine", category: "medication", hint: "e.g. Vancomycin 1 g IV" },
  { label: "Implant", category: "implant", hint: "e.g. Femoral component size 5" },
  { label: "Instrument", category: "instrument_usage", hint: "e.g. Oscillating saw returned" },
  { label: "Milestone", category: "milestone", hint: "e.g. Time out completed" },
];
const TIMERS: { kind: TimerKind; label: string }[] = [
  { kind: "anaesthesia", label: "Anaesthesia" }, { kind: "tourniquet", label: "Tourniquet" }, { kind: "incision", label: "Incision" },
];
const CATEGORY_CHOICES = Object.keys(EVENT_CATEGORY_LABELS).filter((k) => !k.includes("_administered") && !k.includes("_placed") && k !== "surgical_milestone" && k !== "protocol_deviation") as EventCategory[];

export default function NurseScreen() {
  const { caseId } = useParams<{ caseId: string }>();
  const { caseById, patientById, eventsForCase, alertsForCase, ackAlert, addEvent, setEventStatus, updateEvent, timersForCase, timerAction } = useAppData();
  const { toast } = useToast();
  const { guard, dialog } = useOverride();
  const [tab, setTab] = useState<"pending" | "record">("pending");
  const [editing, setEditing] = useState<SurgicalEvent | null>(null);
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState("");
  const [category, setCategory] = useState<EventCategory>("medication");
  const fileRef = useRef<HTMLInputElement>(null);
  const [scanning, setScanning] = useState(false);
  const [scan, setScan] = useState<Scan | null>(null);

  const c = caseById(caseId);
  const patient = c && patientById(c.patientId);
  if (!c || !patient) return <p className="py-10 text-ink-2">No case with id {caseId}.</p>;

  const events = eventsForCase(caseId);
  const pending = events.filter((e) => e.status === "pending");
  const record = events.filter((e) => e.status === "confirmed").reverse();

  async function scanLabel(file: File | undefined) {
    if (!file) return;
    setScanning(true); setScan(null);
    try {
      const form = new FormData();
      form.append("caseId", caseId);
      form.append("image", await shrinkImage(file), "label.jpg");
      const r = await api<Scan>("/api/ai/label", { form });
      if (r.needsManual) toast({ title: "Couldn't read the label", description: "Use Add entry, then Implant, and type the size.", tone: "error" });
      else { setScan(r); setTab("pending"); }
    } catch (e) {
      toast({ title: "Label not read", description: e instanceof Error ? e.message : "Try again, or use Add entry.", tone: "error" });
    } finally {
      setScanning(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }
  const openAdd = (q?: (typeof QUICK)[number]) => { setText(""); setCategory(q?.category ?? "medication"); setAdding(true); };
  const openEdit = (e: SurgicalEvent) => { setText(e.description); setCategory(e.category); setEditing(e); };

  async function saveAdd() {
    if (text.trim().length < 3) return;
    const r = await addEvent({ caseId, description: text.trim(), category, source: "manual", confidence: 1 });
    if (!r) return;
    setAdding(false);
    const held = r.event.status === "pending";
    setTab(held ? "pending" : "record");
    toast({ title: held ? "Entry needs a confirmation" : "Added to the record", description: held ? "A safety rule flagged it. Confirm it with a reason." : text.trim() });
  }
  async function saveEdit() {
    if (!editing || text.trim().length < 3) return;
    await updateEvent(editing.id, { description: text.trim(), category });
    setEditing(null);
  }

  return (
    <div className="mx-auto max-w-md space-y-4 pb-28 pt-2">
      {dialog}
      <div>
        <h1 className="font-display text-2xl font-semibold">{patient.name}</h1>
        <p className="mt-1 text-sm text-ink-2">{c.procedure} · {c.orRoom}</p>
      </div>
      <AllergyBar allergies={patient.allergies} />
      <AlertBanner alerts={alertsForCase(caseId)} onAck={(a, reason) => ackAlert(a.id, reason)} />

      {c.status === "in_progress" && (
        <section aria-label="Timers" className="grid grid-cols-3 gap-2">
          {TIMERS.map(({ kind, label }) => {
            const t = [...timersForCase(caseId)].reverse().find((x) => x.kind === kind);
            const running = !!t && !t.stoppedAt;
            return (
              <button key={kind} type="button" aria-pressed={running} onClick={() => timerAction(caseId, kind, running ? "stop" : "start")}
                className={`rounded-xl border p-3 text-left transition-colors ${running ? "border-accent bg-accent/15" : "border-line bg-surface"}`}>
                <span className="block text-xs text-ink-2">{label}</span>
                <span className="block font-mono text-xl font-semibold tabular-nums">{t ? <Elapsed start={t.startedAt} end={t.stoppedAt} /> : "–"}</span>
                <span className={`mt-1 block text-xs font-medium ${running ? "text-accent-ink" : "text-ink-3"}`}>{running ? (kind === "incision" ? "Tap at closure" : "Tap to stop") : "Tap to start"}</span>
              </button>
            );
          })}
        </section>
      )}

      <div role="tablist" className="grid grid-cols-2 gap-1 rounded-xl border border-line bg-surface p-1">
        {([["pending", `To confirm (${pending.length})`], ["record", `Record (${record.length})`]] as const).map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={`h-11 rounded-lg text-sm font-medium transition-colors ${tab === k ? "bg-elevated text-ink" : "text-ink-2"}`}>{label}</button>
        ))}
      </div>

      {scan && (
        <div role="status" className={`rounded-xl border p-4 text-sm ${scan.comparison?.match ? "border-ok/40 bg-ok/10" : "border-warn/50 bg-warn/10"}`}>
          <p className="font-semibold">Label read: {scan.extracted.component} · size {scan.extracted.size ?? "?"}{scan.extracted.lot ? ` · lot ${scan.extracted.lot}` : ""}</p>
          <p className="mt-1 text-ink-2">
            Plan: size {scan.comparison?.plannedSize ?? "none"}. {scan.comparison?.match ? "Matches the plan." : "Differs from the plan: confirm only with a reason."} Check it below.
          </p>
          <button className="mt-2 text-xs text-ink-3 underline" onClick={() => setScan(null)}>Dismiss</button>
        </div>
      )}

      {tab === "pending" && (
        <ul className="space-y-3" aria-label="Suggested entries">
          {pending.length === 0 && <li className="rounded-xl border border-line bg-surface p-6 text-center text-ink-2">Nothing waiting. New suggestions appear here.</li>}
          {pending.map((e) => (
            <li key={e.id} className="rounded-xl border border-warn/40 bg-surface p-4">
              <div className="flex items-center justify-between text-xs text-ink-2">
                <span className="font-mono tabular-nums">{formatTime(e.timestamp)}</span>
                <span>{SOURCE[e.source] ?? e.source} · {EVENT_CATEGORY_LABELS[e.category]}</span>
              </div>
              <p className="mt-2 text-lg font-semibold leading-snug">{e.description}</p>
              {e.transcript && <p className="mt-1 text-sm italic text-ink-2">“{e.transcript}”</p>}
              <div className="mt-4 grid grid-cols-[2fr_1fr_1fr] gap-2">
                <Button className="h-12" onClick={() => guard((reason) => setEventStatus(e.id, "confirmed", { reason }), "This entry raised a safety alert", "Confirm with this reason")}>Confirm</Button>
                <Button className="h-12" variant="secondary" onClick={() => openEdit(e)}>Edit</Button>
                <Button className="h-12" variant="danger" onClick={() => setEventStatus(e.id, "rejected")}>Reject</Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {tab === "record" && (
        <ul className="divide-y divide-line rounded-xl border border-line bg-surface" aria-label="Confirmed record">
          {record.length === 0 && <li className="p-6 text-center text-ink-2">No confirmed entries yet.</li>}
          {record.map((e) => (
            <li key={e.id}>
              <button onClick={() => openEdit(e)} className="flex w-full items-baseline gap-3 px-4 py-3 text-left">
                <span className="w-12 shrink-0 font-mono text-sm tabular-nums text-ink-2">{formatTime(e.timestamp)}</span>
                <span className="text-[15px]">{e.description}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-canvas/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto grid max-w-md grid-cols-2 gap-2">
          <Button className="h-12" onClick={() => openAdd()}><Plus className="h-5 w-5" aria-hidden="true" /> Add entry</Button>
          <Button className="h-12" variant="secondary" disabled={scanning} onClick={() => fileRef.current?.click()}><Camera className="h-5 w-5" aria-hidden="true" /> {scanning ? "Reading…" : "Scan label"}</Button>
          <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden aria-label="Label photo"
            onChange={(e) => scanLabel(e.target.files?.[0])} />
        </div>
      </div>

      <Dialog open={adding} onClose={() => setAdding(false)} title="Add entry" size="sm"
        footer={<><Button variant="ghost" onClick={() => setAdding(false)}>Cancel</Button><Button onClick={saveAdd} disabled={text.trim().length < 3}>Save to record</Button></>}>
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {QUICK.map((q) => (
              <button key={q.label} type="button" onClick={() => { setCategory(q.category); setText(""); }}
                className={`h-10 rounded-lg border px-3 text-sm ${category === q.category && q.label !== "Device" ? "border-accent bg-accent/15 text-accent-ink" : "border-line text-ink-2"}`}>{q.label}</button>
            ))}
          </div>
          <Input autoFocus aria-label="What happened" value={text} onChange={(e) => setText(e.target.value)} placeholder={QUICK.find((q) => q.category === category)?.hint ?? "What happened"} className="h-12" />
        </div>
      </Dialog>

      <Dialog open={!!editing} onClose={() => setEditing(null)} title="Edit entry" size="sm"
        footer={<><Button variant="ghost" onClick={() => setEditing(null)}>Cancel</Button><Button onClick={saveEdit} disabled={text.trim().length < 3}>Save change</Button></>}>
        <div className="space-y-3">
          <Input aria-label="Description" value={text} onChange={(e) => setText(e.target.value)} className="h-12" />
          <Select aria-label="Type" value={category} onChange={(e) => setCategory(e.target.value as EventCategory)} className="h-12">
            {CATEGORY_CHOICES.map((k) => <option key={k} value={k}>{EVENT_CATEGORY_LABELS[k]}</option>)}
          </Select>
        </div>
      </Dialog>
    </div>
  );
}
