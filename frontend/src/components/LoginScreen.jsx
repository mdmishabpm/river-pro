import { useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  Cpu,
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Waves,
} from "lucide-react";

import { DEMO_ACCOUNT, signIn } from "../lib/auth";
import { cx } from "../lib/format";
import { StatusDot } from "./ui";
import PhotoBackdrop from "./PhotoBackdrop";

const HIGHLIGHTS = [
  {
    icon: BrainCircuit,
    title: "Hybrid detection engine",
    detail: "IsolationForest anomaly consensus + random-forest source attribution.",
  },
  {
    icon: Waves,
    title: "82 km basin corridor",
    detail: "Five telemetry nodes with diurnal history and threshold screening.",
  },
  {
    icon: ShieldCheck,
    title: "Response workflow",
    detail: "Acknowledge, dispatch and resolve alerts with an auditable trail.",
  },
];

function Field({ id, label, icon: Icon, error, children }) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-slate-400"
      >
        <Icon size={12} className="text-slate-500" />
        {label}
      </label>
      {children}
      {error ? (
        <p className="mt-1.5 text-[10.5px] text-rose-300">{error}</p>
      ) : null}
    </div>
  );
}

export default function LoginScreen({ onAuthenticated, backendOnline }) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [remember, setRemember] = useState(false);
  const [reveal, setReveal] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (pending) return;

    setError("");
    setFieldErrors({});
    setPending(true);

    try {
      const session = await signIn({ email, code, remember });
      onAuthenticated(session);
    } catch (authError) {
      setError(authError.message);
      setFieldErrors(authError.fieldErrors || {});
    } finally {
      setPending(false);
    }
  };

  const fillDemo = () => {
    setEmail(DEMO_ACCOUNT.email);
    setCode(DEMO_ACCOUNT.code);
    setError("");
    setFieldErrors({});
  };

  const inputClass = (invalid) =>
    cx(
      "w-full rounded-xl border bg-abyss-950/70 py-2.5 pl-10 pr-3 text-[13px] text-slate-100 placeholder:text-slate-600 transition-colors focus:outline-none",
      invalid
        ? "border-rose-400/50 focus:border-rose-400/70"
        : "border-white/[0.09] focus:border-aqua-400/60"
    );

  return (
    <div className="relative isolate min-h-screen overflow-hidden bg-abyss-950">
      <PhotoBackdrop />
      {/* Ambient background */}
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.4]" />
      <div className="pointer-events-none absolute -left-40 top-[-12%] h-[520px] w-[520px] rounded-full bg-aqua-500/12 blur-[120px] animate-aurora" />
      <div className="pointer-events-none absolute -right-32 bottom-[-18%] h-[460px] w-[460px] rounded-full bg-mint-500/10 blur-[120px] animate-aurora" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-aqua-400/40 to-transparent" />

      <div className="relative grid min-h-screen lg:grid-cols-[1.1fr_0.9fr]">
        {/* Brand panel -------------------------------------------------- */}
        <section className="hidden flex-col justify-between p-10 xl:p-14 lg:flex">
          <div>
            <div className="flex items-center gap-3">
              <div className="relative grid h-11 w-11 place-items-center rounded-xl border border-aqua-400/25 bg-gradient-to-br from-aqua-500/25 to-abyss-800">
                <Waves size={20} className="text-aqua-200" />
              </div>
              <div>
                <p className="text-base font-semibold tracking-tight text-white">
                  RiverGuard<span className="text-aqua-300"> AI</span>
                </p>
                <p className="font-mono text-[9.5px] uppercase tracking-[0.24em] text-slate-500">
                  Basin Intelligence Platform
                </p>
              </div>
            </div>

            <div className="mt-14 max-w-lg">
              <div className="eyebrow">
                <Activity size={12} />
                Monitor · Predict · Protect
              </div>
              <h1 className="mt-3 text-[2.1rem] font-semibold leading-[1.15] tracking-tight text-white">
                Machine intelligence for
                <span className="block bg-gradient-to-r from-aqua-200 via-aqua-400 to-mint-300 bg-clip-text text-transparent">
                  every kilometre of the river.
                </span>
              </h1>
              <p className="mt-4 text-[13px] leading-relaxed text-slate-400">
                Regulatory screening, unsupervised anomaly detection, source
                attribution and downstream plume forecasting — unified in one
                operational console.
              </p>
            </div>

            <div className="mt-10 space-y-3.5">
              {HIGHLIGHTS.map((item, index) => (
                <div
                  key={item.title}
                  className="flex items-start gap-3"
                  style={{
                    animation: `fade-up .7s cubic-bezier(.22,1,.36,1) ${index * 110 + 180}ms both`,
                  }}
                >
                  <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-aqua-300">
                    <item.icon size={15} />
                  </span>
                  <div>
                    <p className="text-[12.5px] font-medium text-slate-200">{item.title}</p>
                    <p className="mt-0.5 max-w-sm text-[11px] leading-relaxed text-slate-500">
                      {item.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-10 grid max-w-md grid-cols-3 gap-2">
            {[
              ["Nodes", "05"],
              ["Corridor", "82 km"],
              ["Models", "03"],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2.5"
              >
                <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-slate-600">
                  {label}
                </p>
                <p className="metric mt-1 text-[15px] font-semibold text-slate-200">{value}</p>
              </div>
            ))}
          </div>

          <p className="mt-6 font-mono text-[9.5px] uppercase tracking-[0.18em] text-slate-600">
            Simulated telemetry · v2.0 · not for regulatory use
          </p>
        </section>

        {/* Auth panel -------------------------------------------------- */}
        <section className="flex items-center justify-center border-l border-white/[0.05] bg-abyss-900/40 px-4 py-10 backdrop-blur-sm sm:px-8">
          <div
            className="w-full max-w-[400px]"
            style={{ animation: "fade-up .65s cubic-bezier(.22,1,.36,1) both" }}
          >
            {/* Mobile brand */}
            <div className="mb-7 flex items-center gap-3 lg:hidden">
              <div className="grid h-10 w-10 place-items-center rounded-xl border border-aqua-400/25 bg-gradient-to-br from-aqua-500/25 to-abyss-800">
                <Waves size={18} className="text-aqua-200" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">
                  RiverGuard<span className="text-aqua-300"> AI</span>
                </p>
                <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-slate-500">
                  Basin Intelligence
                </p>
              </div>
            </div>

            <div className="panel edge-light p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold tracking-tight text-white">
                    Secure console access
                  </h2>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-slate-400">
                    Sign in with your operations credentials to open the basin
                    control room.
                  </p>
                </div>
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-aqua-400/25 bg-aqua-400/10 text-aqua-300">
                  <Lock size={16} />
                </span>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="chip">
                  <StatusDot tone={backendOnline === false ? "down" : "live"} />
                  {backendOnline === false ? "Telemetry offline" : "Telemetry link"}
                </span>
                <span className="chip">
                  <Fingerprint size={11} />
                  Session 8 h
                </span>
              </div>

              <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
                <Field
                  id="login-email"
                  label="Operations email"
                  icon={Mail}
                  error={fieldErrors.email}
                >
                  <div className="relative">
                    <Mail
                      size={14}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-600"
                    />
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="username"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      aria-invalid={Boolean(fieldErrors.email)}
                      placeholder="operator@riverguard.ai"
                      className={inputClass(fieldErrors.email)}
                    />
                  </div>
                </Field>

                <Field
                  id="login-code"
                  label="Access code"
                  icon={KeyRound}
                  error={fieldErrors.code}
                >
                  <div className="relative">
                    <KeyRound
                      size={14}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-600"
                    />
                    <input
                      id="login-code"
                      type={reveal ? "text" : "password"}
                      autoComplete="current-password"
                      value={code}
                      onChange={(event) => setCode(event.target.value)}
                      aria-invalid={Boolean(fieldErrors.code)}
                      placeholder="••••••••"
                      className={cx(inputClass(fieldErrors.code), "pr-10")}
                    />
                    <button
                      type="button"
                      onClick={() => setReveal((value) => !value)}
                      aria-label={reveal ? "Hide access code" : "Show access code"}
                      className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-md text-slate-500 transition-colors hover:bg-white/5 hover:text-slate-200"
                    >
                      {reveal ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </Field>

                <div className="flex items-center justify-between">
                  <label className="flex cursor-pointer items-center gap-2 text-[11px] text-slate-400">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(event) => setRemember(event.target.checked)}
                      className="h-3.5 w-3.5 rounded border-white/20 bg-abyss-950 accent-aqua-400"
                    />
                    Trust this workstation
                  </label>
                  <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-slate-600">
                    Tier 2 access
                  </span>
                </div>

                {error ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-rose-400/25 bg-rose-500/10 px-3 py-2.5"
                  >
                    <AlertTriangle size={14} className="mt-0.5 shrink-0 text-rose-300" />
                    <p className="text-[11px] leading-relaxed text-rose-200">{error}</p>
                  </div>
                ) : null}

                <button
                  type="submit"
                  disabled={pending}
                  className="btn btn-primary w-full py-2.5"
                >
                  {pending ? (
                    <>
                      <Loader2 size={15} className="animate-spin" />
                      Verifying credentials…
                    </>
                  ) : (
                    <>
                      Sign in to console
                      <ArrowRight size={15} />
                    </>
                  )}
                </button>
              </form>

              <div className="mt-5 border-t border-white/[0.07] pt-4">
                <div className="flex items-center justify-between">
                  <p className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-slate-600">
                    Demonstration account
                  </p>
                  <button
                    type="button"
                    onClick={fillDemo}
                    className="font-mono text-[10px] text-aqua-300 transition-colors hover:text-aqua-200"
                  >
                    Autofill
                  </button>
                </div>
                <div className="mt-2 grid gap-1.5 rounded-xl border border-white/[0.07] bg-abyss-950/60 px-3 py-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[10.5px] text-slate-500">Email</span>
                    <span className="metric text-[11px] text-slate-200">
                      {DEMO_ACCOUNT.email}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[10.5px] text-slate-500">Access code</span>
                    <span className="metric text-[11px] text-slate-200">
                      {DEMO_ACCOUNT.code}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-400/20 bg-amber-400/[0.06] px-3 py-2.5">
              <Cpu size={13} className="mt-0.5 shrink-0 text-amber-300" />
              <p className="text-[10px] leading-relaxed text-amber-100/80">
                Prototype build: this gate runs in the browser. A production
                deployment must authenticate against the FastAPI service and
                enforce authorisation server-side.
              </p>
            </div>

            <p className="mt-4 flex items-center justify-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.16em] text-slate-600">
              <CheckCircle2 size={11} />
              Encrypted session · audit logging enabled
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
