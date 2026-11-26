"use client";

import { CameraPanel } from "@/components/shared/camera-panel";

export default function CameraScreen() {
  return (
    <div className="mx-auto max-w-3xl space-y-4 py-4">
      <h1 className="font-display text-3xl font-semibold">Camera</h1>
      <CameraPanel large />
    </div>
  );
}
