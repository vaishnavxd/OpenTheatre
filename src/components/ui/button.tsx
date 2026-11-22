import Link from "next/link";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "accent" | "outline" | "ghost" | "danger" | "subtle";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-[#0059bb] text-white hover:bg-[#0070ea] shadow-md shadow-[#0059bb]/20 font-bold active:scale-[0.98]",
  secondary:
    "bg-[#18191d] text-[#e8e3da] hover:bg-[#202127] border border-[#28292e] font-semibold active:scale-[0.98]",
  accent:
    "bg-[#006670] text-white hover:bg-[#007c89] font-bold shadow-md shadow-[#006670]/20 active:scale-[0.98]",
  outline:
    "border border-[#28292e] bg-transparent text-[#e8e3da] hover:bg-[#18191d] font-semibold active:scale-[0.98]",
  ghost:
    "text-[#8e8a83] hover:text-[#e8e3da] hover:bg-[#18191d] active:scale-[0.98]",
  danger:
    "bg-[#f26a4b] text-white hover:bg-[#d95336] font-bold shadow-md shadow-[#f26a4b]/20 active:scale-[0.98]",
  subtle:
    "bg-[#18191d] text-[#8e8a83] hover:text-[#e8e3da] hover:bg-[#1f2026] border border-[#28292e] font-medium active:scale-[0.98]",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-xs rounded-xl",
  md: "h-9 px-4 text-xs rounded-xl",
  lg: "h-11 px-6 text-sm rounded-xl font-bold",
  icon: "h-8 w-8 rounded-xl",
};

export function buttonClasses(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
  className?: string,
): string {
  return cn(
    "inline-flex items-center justify-center gap-2 font-medium whitespace-nowrap transition-all duration-150 ease-out",
    "disabled:pointer-events-none disabled:opacity-40",
    variants[variant],
    sizes[size],
    className,
  );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({
  className,
  variant = "primary",
  size = "md",
  type = "button",
  ...props
}: ButtonProps) {
  return <button type={type} className={buttonClasses(variant, size, className)} {...props} />;
}

export interface ButtonLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function ButtonLink({
  href,
  className,
  variant = "primary",
  size = "md",
  children,
  ...props
}: ButtonLinkProps) {
  return (
    <Link href={href} className={buttonClasses(variant, size, className)} {...props}>
      {children}
    </Link>
  );
}
