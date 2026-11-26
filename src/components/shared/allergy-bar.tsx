import { ShieldAlert, ShieldCheck } from "lucide-react";
import type { Allergy } from "@/types";
import { cn } from "@/lib/utils";

/**
 * The allergy bar. Always visible on case screens.
 * Red when any allergy is severe, amber for moderate or mild, quiet green when none are on record.
 * `size="wall"` is for the theatre display (readable from 3 metres).
 */
export function AllergyBar({
  allergies,
  size = "md",
  className,
}: {
  allergies: Allergy[];
  size?: "md" | "wall";
  className?: string;
}) {
  const severe = allergies.some((a) => a.severity === "severe");
  const tone = allergies.length === 0 ? "none" : severe ? "severe" : "mild";
  const Icon = tone === "none" ? ShieldCheck : ShieldAlert;
  const wall = size === "wall";

  return (
    <div
      role={tone === "none" ? "status" : "alert"}
      className={cn(
        "flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border font-semibold",
        wall ? "px-6 py-4 text-3xl" : "px-4 py-3 text-sm",
        tone === "severe" && "border-critical bg-critical text-white",
        tone === "mild" && "border-warn/50 bg-warn/15 text-warn-ink",
        tone === "none" && "border-line bg-surface text-ink-2 font-medium",
        className,
      )}
    >
      <span className="flex items-center gap-2">
        <Icon className={wall ? "h-9 w-9" : "h-5 w-5"} aria-hidden="true" />
        {tone === "none" ? "No known allergies" : "Allergy"}
      </span>
      {allergies.map((a) => (
        <span key={a.id} className={cn("font-medium", tone === "severe" && "text-white")}>
          {a.allergen}
          <span className={cn("font-normal", tone === "severe" ? "text-white/85" : "text-ink-2")}>
            {" "}· {a.severity}, {a.reaction.toLowerCase()}
          </span>
        </span>
      ))}
    </div>
  );
}
