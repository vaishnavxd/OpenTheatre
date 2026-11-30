"use client";

import { useParams } from "next/navigation";
import { CameraPanel } from "@/components/shared/camera-panel";
import { InstrumentTray } from "@/components/shared/instrument-tray";
import { TrayCamera } from "@/components/shared/tray-camera";

export default function CameraScreen() {
  const { caseId } = useParams<{ caseId: string }>();
  return (
    <div className="space-y-6 py-4">
      <h1 className="font-display text-3xl font-semibold">Cameras</h1>
      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-label="Camera 1"><h2 className="mb-2 text-lg font-medium">Camera 1 · Surgical field</h2><CameraPanel cam="field" large /></section>
        <section aria-label="Camera 2"><h2 className="mb-2 text-lg font-medium">Camera 2 · Instrument tray</h2><TrayCamera caseId={caseId} /></section>
      </div>
      <section aria-label="Instruments"><h2 className="mb-2 text-lg font-medium">Instruments</h2><InstrumentTray caseId={caseId} /></section>
    </div>
  );
}
