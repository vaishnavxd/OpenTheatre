"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  RxArrowRight,
  RxCheck,
  RxEyeNone,
  RxEyeOpen,
  RxLockClosed,
} from "react-icons/rx";
import { Brand } from "@/components/shared/brand";
import { Button, Checkbox, Field, Input, Select, useToast } from "@/components/ui";
import { HOSPITAL_NAME } from "@/lib/mock-data";

const DEMO_EMAIL = "a.haddad@stmartins-demo.hospital";
const DEMO_PASSWORD = "demo1234";

const highlights = [
  "Ambient surgical transcription of instruments, medications & milestones",
  "Strict clinician-in-the-loop verification on all AI event detection",
  "Operative notes pre-drafted automatically from verified clinical record",
];

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [email, setEmail] = useState(DEMO_EMAIL);
  const [password, setPassword] = useState(DEMO_PASSWORD);
  const [role, setRole] = useState("surgeon");
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const signIn = (event: React.FormEvent) => {
    event.preventDefault();
    if (!email.trim() || !password) {
      setError("Enter your email address and password to continue.");
      return;
    }
    setError("");
    toast({ title: "Authenticated", description: "Demo session initiated as Dr. Amina Haddad." });
    router.push("/dashboard");
  };

  return (
    <div className="grid min-h-screen bg-[#101114] text-[#e8e3da] lg:grid-cols-[1.1fr_1fr]">
      {/* Left Clinical Brand Showcase - Ninix Medical Editorial */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-[#131418] border-r border-[#28292e] px-14 py-14 lg:flex">
        <Brand onDark href="/dashboard" subtitle="Clinical Operations AI" />

        <div className="max-w-lg my-auto">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#006670]/15 border border-[#006670]/30 px-3.5 py-1 mb-6">
            <span className="size-1.5 rounded-full bg-[#2dd4bf]" />
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#2dd4bf]">
              Operating Theatre Intelligence
            </span>
          </div>
          <h1 className="text-4xl md:text-5xl font-newsreader italic text-[#e8e3da] font-normal leading-[1.15] tracking-tight">
            Autonomous theatre capture, verifiable clinical precision.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-[#8e8a83] font-sans">
            OT Copilot structures the live operative record while scrubbed surgical teams maintain complete tactile focus on the patient.
          </p>
          <ul className="mt-8 space-y-3.5">
            {highlights.map((item) => (
              <li key={item} className="flex items-start gap-3 text-xs leading-relaxed text-[#8e8a83] font-sans">
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#10b981]/20 text-[#10b981]">
                  <RxCheck className="h-3 w-3" aria-hidden="true" />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="max-w-md border-t border-[#28292e] pt-6">
          <p className="text-xs leading-relaxed text-[#65625c]">
            Synthetic demonstration environment. No protected health information (PHI) is processed or stored.
          </p>
          <p className="mt-2 font-mono text-[10px] font-bold uppercase tracking-wider text-[#006670]">{HOSPITAL_NAME} · 5 Operating Suites</p>
        </div>
      </div>

      {/* Right Login Form */}
      <div className="flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-16 bg-[#101114]">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Brand onDark href="/dashboard" />
          </div>

          <h2 className="text-3xl font-newsreader italic text-[#e8e3da] font-normal tracking-tight">Staff Authentication</h2>
          <p className="mt-1.5 text-xs text-[#8e8a83] font-sans">
            Sign in to access the clinical operations console for {HOSPITAL_NAME}.
          </p>

          {/* Demo account autofill card */}
          <div className="mt-6 rounded-2xl bg-[#18191d] border border-[#28292e] p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#0059bb]">
                  Demonstration Credentials
                </p>
                <p className="mt-1.5 text-xs text-[#e8e3da] font-mono">{DEMO_EMAIL}</p>
                <p className="text-xs text-[#8e8a83] font-mono mt-0.5">Password: {DEMO_PASSWORD}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEmail(DEMO_EMAIL);
                  setPassword(DEMO_PASSWORD);
                  setError("");
                }}
                className="shrink-0 rounded-xl bg-[#1f2026] border border-[#28292e] px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#60a5fa] transition-colors hover:bg-[#28292e]"
              >
                Autofill
              </button>
            </div>
          </div>

          <form onSubmit={signIn} className="mt-6 space-y-4" noValidate>
            <Field label="Clinical Email Address" htmlFor="email" required>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                aria-invalid={Boolean(error && !email.trim())}
                placeholder="clinician@hospital.org"
              />
            </Field>

            <Field label="Password" htmlFor="password" required>
              <div className="relative">
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  aria-invalid={Boolean(error && !password)}
                  className="pr-10"
                  placeholder="Enter practitioner credentials"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-[#65625c] transition-colors hover:text-[#e8e3da]"
                >
                  {showPassword ? (
                    <RxEyeNone className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <RxEyeOpen className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </Field>

            <Field label="Clinical Role" htmlFor="role" hint="Simulation role defines theatre command permissions.">
              <Select id="role" value={role} onChange={(event) => setRole(event.target.value)}>
                <option value="surgeon">Consultant Surgeon</option>
                <option value="anaesthetist">Consultant Anaesthetist</option>
                <option value="nurse">Scrub / Circulating Nurse</option>
                <option value="administrator">Theatre Operations Lead</option>
              </Select>
            </Field>

            {error && (
              <p className="rounded-xl bg-[#f26a4b]/15 border border-[#f26a4b]/35 px-3 py-2 text-xs font-medium text-[#f26a4b]" role="alert">
                {error}
              </p>
            )}

            <div className="flex items-center justify-between gap-3 text-xs pt-1">
              <Checkbox
                checked={remember}
                onCheckedChange={(checked) => setRemember(checked)}
                label="Remember workstation"
              />
              <button
                type="button"
                className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#0059bb] hover:underline"
                onClick={() =>
                  toast({
                    title: "Demo Environment",
                    description: "Password reset is not required. Use the provided demo credentials.",
                    tone: "info",
                  })
                }
              >
                Forgot password?
              </button>
            </div>

            <Button type="submit" size="lg" className="w-full h-11 text-sm font-bold shadow-lg shadow-[#0059bb]/20">
              Enter Clinical Workspace
              <RxArrowRight className="h-4 w-4 ml-1.5" aria-hidden="true" />
            </Button>
          </form>

          <div className="my-6 flex items-center gap-3">
            <span className="h-px flex-1 bg-[#28292e]" aria-hidden="true" />
            <span className="font-mono text-[10px] uppercase text-[#65625c]">or</span>
            <span className="h-px flex-1 bg-[#28292e]" aria-hidden="true" />
          </div>

          <Link
            href="/dashboard"
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#18191d] hover:bg-[#202127] text-xs font-semibold text-[#e8e3da] transition-colors border border-[#28292e]"
          >
            Direct Demo Bypass (Skip sign-in)
          </Link>

          <p className="mt-8 flex items-start justify-center gap-2 text-center text-xs text-[#65625c]">
            <RxLockClosed className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Simulated access only. Operating Theatre data encrypted locally in browser.
          </p>
        </div>
      </div>
    </div>
  );
}
