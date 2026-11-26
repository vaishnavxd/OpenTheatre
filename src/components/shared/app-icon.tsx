import type { ReactNode } from "react";

// iOS system palette (dark appearance). Each tile is a squircle with a same-hue top-to-bottom shade, like Settings.
const TINTS = {
  blue: ["#3a9bff", "#0a6cff"],
  indigo: ["#7d7aff", "#4f4ae6"],
  purple: ["#c77dff", "#9b4de0"],
  pink: ["#ff5c8a", "#e62e66"],
  red: ["#ff6a60", "#e6332a"],
  orange: ["#ffb340", "#ff8a00"],
  yellow: ["#ffdb4d", "#f5b800"],
  green: ["#4fe07a", "#22b14c"],
  mint: ["#66e5d6", "#1fbfae"],
  teal: ["#5ed0ff", "#1aa3e0"],
  gray: ["#9a9aa0", "#6b6b70"],
} as const;

export type AppIconColor = keyof typeof TINTS;

const SIZES = {
  sm: "h-6 w-6 rounded-[7px] [&_svg]:h-3.5 [&_svg]:w-3.5",
  md: "h-8 w-8 rounded-[9px] [&_svg]:h-[18px] [&_svg]:w-[18px]",
  lg: "h-11 w-11 rounded-[12px] [&_svg]:h-6 [&_svg]:w-6",
} as const;

export function AppIcon({
  color,
  size = "md",
  children,
  className = "",
}: {
  color: AppIconColor;
  size?: keyof typeof SIZES;
  children: ReactNode;
  className?: string;
}) {
  const [top, bottom] = TINTS[color];
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] ${SIZES[size]} ${className}`}
      style={{ backgroundImage: `linear-gradient(180deg, ${top}, ${bottom})` }}
    >
      {children}
    </span>
  );
}
