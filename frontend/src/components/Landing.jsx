import { useEffect, useRef, useState } from "react";
import {
  Activity,
  ArrowRight,
  BrainCircuit,
  Droplets,
  Radar,
  ShieldCheck,
  Waves,
} from "lucide-react";

import { RIVER_PATH, STATIONS, VIEW } from "../lib/riverPath";

const FEATURES = [
  {
    icon: Activity,
    title: "Live telemetry from five stations",
    body: "pH, dissolved oxygen, turbidity, conductivity and temperature, streamed from the headwaters to the estuary.",
  },
  {
    icon: BrainCircuit,
    title: "Anomalies caught before they spread",
    body: "An isolation-forest model scores every reading, and a random-forest model points to the most likely pollution source.",
  },
  {
    icon: Radar,
    title: "See where the plume goes next",
    body: "Pick a source and watch the estimated arrival time and concentration at every downstream town.",
  },
  {
    icon: ShieldCheck,
    title: "A response trail your team can audit",
    body: "Acknowledge, dispatch and resolve alerts, with the operator, the team and the time kept on record.",
  },
];

const STEPS = [
  { name: "Sense", body: "Station readings arrive every minute." },
  { name: "Detect", body: "The model flags readings that break the river's normal pattern." },
  { name: "Predict", body: "The plume is routed downstream, hour by hour." },
  { name: "Respond", body: "Alerts move from open to resolved with a named owner." },
];

function useInView(options = { threshold: 0.35 }) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(() => typeof IntersectionObserver === "undefined");
  useEffect(() => {
    const node = ref.current;
    if (!node || seen) return undefined;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setSeen(true);
        io.disconnect();
      }
    }, options);
    io.observe(node);
    return () => io.disconnect();
  }, [seen, options]);
  return [ref, seen];
}

function RiverScene() {
  return (
    <svg
      className="absolute inset-0 h-full w-full"
      viewBox={`0 0 ${VIEW.w} ${VIEW.h}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <image
        href="/photos/basin-aerial.jpg"
        width={VIEW.w}
        height={VIEW.h}
        preserveAspectRatio="xMidYMid slice"
        className="lp-kenburns" style={{ filter: "brightness(1.55) saturate(1.25) contrast(1.05)" }}
      />
      <defs>
        <filter id="lp-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
        <radialGradient id="lp-plume" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fb7185" stopOpacity="0.75" />
          <stop offset="60%" stopColor="#fbbf24" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Pollution plume released near the industrial station and carried downstream */}
      <g className="lp-plume">
        <circle cx={STATIONS[1].x} cy={STATIONS[1].y} r="70" fill="url(#lp-plume)" />
      </g>
      <path
        d={RIVER_PATH}
        pathLength="1"
        fill="none"
        stroke="#fb7185"
        strokeWidth="22"
        strokeLinecap="round"
        filter="url(#lp-glow)"
        className="lp-plume-flow"
      />

      {/* Flowing highlights on the water */}
      <path
        d={RIVER_PATH}
        pathLength="1"
        fill="none"
        stroke="#a5eeff"
        strokeOpacity="0.55"
        strokeWidth="2"
        strokeLinecap="round"
        className="lp-flow lp-flow-a"
      />
      <path
        d={RIVER_PATH}
        pathLength="1"
        fill="none"
        stroke="#d6f8ff"
        strokeOpacity="0.4"
        strokeWidth="1.5"
        strokeLinecap="round"
        className="lp-flow lp-flow-b"
      />

      {STATIONS.map((s, i) => (
        <g key={s.name} transform={`translate(${s.x} ${s.y})`}>
          <circle r="14" fill="none" stroke={i === 1 ? "#fb7185" : "#35d5f2"} strokeWidth="2" className="lp-ping" style={{ animationDelay: `${i * 0.6}s` }} />
          <circle r="10" fill="#04080f" stroke="#a5eeff" strokeWidth="3" />
          <circle r="4" fill={i === 1 ? "#fb7185" : "#3ee0a8"} />
        </g>
      ))}
    </svg>
  );
}

function Counter({ to, suffix = "", active }) {
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!active || reduce) return undefined;
    let frame;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / 1400);
      setValue(Math.round(to * (1 - (1 - p) ** 3)));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [to, active, reduce]);
  return (
    <span>
      {reduce ? to : value}
      {suffix}
    </span>
  );
}

export default function Landing({ onEnter }) {
  const [statsRef, statsSeen] = useInView();
  const [stepsRef, stepsSeen] = useInView({ threshold: 0.4 });
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

  return (
    <div className="lp min-h-screen bg-abyss-950 text-slate-100">
      <header
        className={`fixed inset-x-0 top-0 z-30 transition-all duration-300 ${
          scrolled ? "border-b border-white/[0.07] bg-abyss-950/80 backdrop-blur-md" : ""
        }`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <a href="#top" className="flex items-center gap-2.5" aria-label="RiverGuard AI home">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-aqua-400/15 text-aqua-300 ring-1 ring-aqua-300/30">
              <Waves size={16} />
            </span>
            <span className="text-[15px] font-semibold tracking-tight">RiverGuard AI</span>
          </a>
          <nav className="flex items-center gap-1 sm:gap-2">
            <button type="button" onClick={() => scrollTo("capabilities")} className="hidden rounded-lg px-3 py-2 text-[13px] text-slate-300 transition-colors hover:text-white sm:block">
              What it does
            </button>
            <button type="button" onClick={() => scrollTo("how")} className="hidden rounded-lg px-3 py-2 text-[13px] text-slate-300 transition-colors hover:text-white sm:block">
              How it works
            </button>
            <button type="button" onClick={onEnter} className="rounded-lg border border-white/15 bg-white/[0.06] px-4 py-2 text-[13px] font-medium transition-colors hover:bg-white/[0.12]">
              Sign in
            </button>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section id="top" className="relative isolate flex min-h-[100svh] items-end overflow-hidden">
        <RiverScene />
        <div className="absolute inset-0 bg-gradient-to-t from-abyss-950 via-abyss-950/25 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-abyss-950/80 via-abyss-950/15 to-transparent" />

        <div className="relative mx-auto w-full max-w-6xl px-5 pb-16 pt-32 sm:pb-24">
          <h1 className="lp-rise max-w-3xl font-display text-[clamp(2.6rem,7vw,5.4rem)] leading-[1.02] tracking-tight">
            Know what is in the river before it reaches the town.
          </h1>
          <p className="lp-rise mt-6 max-w-xl text-[17px] leading-relaxed text-slate-300" style={{ animationDelay: ".12s" }}>
            RiverGuard AI watches water quality along an 82 km river corridor, flags pollution the moment it appears, and shows how far it will travel.
          </p>
          <div className="lp-rise mt-9 flex flex-wrap items-center gap-3" style={{ animationDelay: ".24s" }}>
            <button
              type="button"
              onClick={onEnter}
              className="group inline-flex items-center gap-2 rounded-xl bg-aqua-400 px-6 py-3.5 text-[14px] font-semibold text-abyss-950 shadow-glow transition-all hover:bg-aqua-300"
            >
              Open the console
              <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
            </button>
            <button
              type="button"
              onClick={() => scrollTo("capabilities")}
              className="rounded-xl border border-white/20 px-6 py-3.5 text-[14px] font-medium text-slate-100 transition-colors hover:bg-white/[0.08]"
            >
              See what it does
            </button>
          </div>

          <ul className="lp-rise mt-12 flex flex-wrap gap-x-6 gap-y-2 text-[12.5px] text-slate-400" style={{ animationDelay: ".36s" }}>
            {STATIONS.map((s, i) => (
              <li key={s.name} className="flex items-center gap-2">
                <span className={`h-1.5 w-1.5 rounded-full ${i === 1 ? "bg-rose-400" : "bg-mint-400"}`} />
                {s.name}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Numbers */}
      <section ref={statsRef} className="border-y border-white/[0.07] bg-abyss-900/60">
        <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-y-8 px-5 py-12 md:grid-cols-4">
          {[
            { n: 82, s: " km", l: "of river monitored" },
            { n: 5, s: "", l: "telemetry stations" },
            { n: 60, s: " s", l: "between readings" },
            { n: 24, s: " h", l: "of forecast ahead" },
          ].map((item) => (
            <div key={item.l} className="md:border-l md:border-white/[0.08] md:pl-6 first:md:border-l-0 first:md:pl-0">
              <dt className="order-2 mt-1 text-[13px] text-slate-400">{item.l}</dt>
              <dd className="metric text-4xl font-semibold text-white">
                <Counter to={item.n} suffix={item.s} active={statsSeen} />
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Capabilities */}
      <section id="capabilities" className="mx-auto grid max-w-6xl gap-12 px-5 py-24 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <h2 className="font-display text-4xl leading-tight tracking-tight sm:text-5xl">
            One screen for the whole river.
          </h2>
          <p className="mt-5 max-w-md text-[16px] leading-relaxed text-slate-400">
            Operators see what the sensors read, what the model suspects, and what to do about it, without switching tools.
          </p>
        </div>
        <ul className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <li key={title} className="lp-row flex gap-5 py-7">
              <span className="mt-1 grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-aqua-400/10 text-aqua-300 ring-1 ring-aqua-300/20">
                <Icon size={18} />
              </span>
              <div>
                <h3 className="text-[18px] font-semibold tracking-tight">{title}</h3>
                <p className="mt-1.5 max-w-lg text-[15px] leading-relaxed text-slate-400">{body}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* How it works — a real sequence */}
      <section id="how" className="bg-abyss-900/60 py-24">
        <div ref={stepsRef} className="mx-auto max-w-6xl px-5">
          <h2 className="max-w-2xl font-display text-4xl leading-tight tracking-tight sm:text-5xl">
            From a sensor reading to a dispatched crew.
          </h2>
          <ol className="relative mt-16 grid gap-10 md:grid-cols-4 md:gap-6">
            <span
              aria-hidden="true"
              className={`lp-steps-line absolute left-0 right-0 top-[15px] hidden h-px bg-gradient-to-r from-aqua-400 via-aqua-400/60 to-rose-400 md:block ${stepsSeen ? "is-on" : ""}`}
            />
            {STEPS.map((step, i) => (
              <li key={step.name} className="relative">
                <span className="relative z-10 grid h-[31px] w-[31px] place-items-center rounded-full border border-aqua-300/50 bg-abyss-900 font-mono text-[12px] text-aqua-200">
                  {i + 1}
                </span>
                <h3 className="mt-5 text-[20px] font-semibold">{step.name}</h3>
                <p className="mt-1.5 max-w-[16rem] text-[14.5px] leading-relaxed text-slate-400">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Closing band with second photo */}
      <section className="relative isolate overflow-hidden">
        <img
          src="/photos/estuary-aerial.jpg"
          alt=""
          loading="lazy"
          className="absolute inset-0 -z-10 h-full w-full object-cover"
          style={{ filter: "brightness(1.6) saturate(1.2)" }}
        />
        <div className="absolute inset-0 -z-10 bg-abyss-950/50" />
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-8 px-5 py-28 md:flex-row md:items-end md:justify-between">
          <div>
            <Droplets className="text-aqua-300" size={28} />
            <h2 className="mt-5 max-w-xl font-display text-4xl leading-tight tracking-tight sm:text-5xl">
              Try it on a simulated pollution event.
            </h2>
            <p className="mt-4 max-w-md text-[16px] text-slate-300">
              Switch between normal flow, an industrial spill and a sewage overflow, then follow the plume downstream.
            </p>
          </div>
          <button
            type="button"
            onClick={onEnter}
            className="group inline-flex shrink-0 items-center gap-2 rounded-xl bg-aqua-400 px-7 py-4 text-[15px] font-semibold text-abyss-950 shadow-glow transition-all hover:bg-aqua-300"
          >
            Open the console
            <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
          </button>
        </div>
      </section>

      <footer className="border-t border-white/[0.07] py-8">
        <p className="mx-auto max-w-6xl px-5 text-[12.5px] text-slate-500">
          RiverGuard AI uses simulated telemetry and is intended for decision support only.
        </p>
      </footer>
    </div>
  );
}
