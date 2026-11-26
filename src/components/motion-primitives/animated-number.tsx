"use client";

// Adapted from Motion Primitives (motion-primitives.com, MIT) — AnimatedNumber.
import { motion, useSpring, useTransform } from "motion/react";
import { useEffect } from "react";

export function AnimatedNumber({
  value,
  className,
  format = (n: number) => Math.round(n).toLocaleString("en-GB"),
}: {
  value: number;
  className?: string;
  format?: (n: number) => string;
}) {
  const spring = useSpring(value, { stiffness: 120, damping: 24, mass: 0.6 });
  const display = useTransform(spring, (n) => format(n));

  useEffect(() => {
    spring.set(value);
  }, [spring, value]);

  return <motion.span className={className}>{display}</motion.span>;
}
