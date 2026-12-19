import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { profile, roles, showcase } from "./content";
import { createParticleField } from "./particleField";

gsap.registerPlugin(ScrollTrigger);

const sections = [
  { id: "#hero", label: "Intro" },
  { id: "#stack", label: "Stack" },
  { id: "#system", label: "Live system" },
  { id: "#work", label: "Work" },
  { id: "#about", label: "About" },
  { id: "#contact", label: "Contact" },
];

const examSteps = [
  ["Import the PDF", "Paper"],
  ["Start the timer", "CBT"],
  ["Mark for review", "Palette"],
  ["See the score", "Result"],
];

const pathSteps = [
  ["Easy path", "Start today"],
  ["Medium path", "A few weeks"],
  ["Advanced path", "Longer build"],
];

function splitName(name: string) {
  return name.split("").map((ch, i) => (
    <span className="ch" aria-hidden="true" key={`${ch}-${i}`}>
      {ch}
    </span>
  ));
}

export default function App() {
  const reduce = useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  const coarse = useMemo(() => window.matchMedia("(pointer: coarse)").matches, []);
  const [step, setStep] = useState(0);
  const [activeDot, setActiveDot] = useState(0);
  const [load, setLoad] = useState(reduce ? 100 : 0);
  const [bootLines, setBootLines] = useState(reduce ? 4 : 0);
  const [ready, setReady] = useState(reduce);
  const [toast, setToast] = useState("");
  const [clock, setClock] = useState("--:--");
  const [palette, setPalette] = useState(false);
  const [query, setQuery] = useState("");
  const [sel, setSel] = useState(0);
  const [idea, setIdea] = useState("");
  const [projects, setProjects] = useState([{ name: "CBT Studio", status: "live" }]);
  const [logs, setLogs] = useState([{ method: "GET", path: "/api/projects", code: 200, ms: 11, msg: "1 item" }]);
  const [cloud, setCloud] = useState("idle");
  const [cloudMeta, setCloudMeta] = useState("No deploys yet");
  const [pipe, setPipe] = useState([0, 0, 0, 0]);
  const [pipeDone, setPipeDone] = useState([false, false, false, false]);
  const [examStep, setExamStep] = useState(0);
  const [pathStep, setPathStep] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const lenisRef = useRef<Lenis | null>(null);
  const fieldRef = useRef<ReturnType<typeof createParticleField>>(null);
  const busyRef = useRef(false);
  const nextId = useRef(2);
  const toastTimer = useRef(0);

  function showToast(message: string) {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 3000);
  }

  async function copyMail() {
    try {
      await navigator.clipboard.writeText(profile.email);
      showToast("Email copied.");
    } catch {
      showToast("Copy is blocked here. The email is shown on the page.");
    }
  }

  function goTo(selId: string) {
    const el = document.querySelector(selId);
    if (!(el instanceof HTMLElement)) return;
    if (lenisRef.current) lenisRef.current.scrollTo(el, { duration: 1.6 });
    else el.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  }

  useEffect(() => {
    const tick = () => {
      const d = new Date();
      setClock(`${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`);
    };
    tick();
    const id = window.setInterval(tick, 30000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (reduce) return;
    const id = window.setInterval(() => {
      setExamStep((step) => (step + 1) % examSteps.length);
      setPathStep((step) => (step + 1) % pathSteps.length);
    }, 2200);
    return () => window.clearInterval(id);
  }, [reduce]);

  useEffect(() => {
    document.body.classList.toggle("loading", !ready);
    document.body.classList.toggle("calm", reduce);
    if (!coarse) document.body.classList.add("has-cursor");
    return () => {
      document.body.classList.remove("loading", "calm", "has-cursor");
    };
  }, [ready, reduce, coarse]);

  useEffect(() => {
    if (reduce) {
      setReady(true);
      return;
    }
    const started = performance.now();
    let frame = 0;
    const run = (now: number) => {
      const t = Math.min(1, (now - started) / 2100);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const value = Math.round(eased * 100);
      setLoad(value);
      setBootLines(Math.min(4, Math.floor(value / 26) + (value > 0 ? 1 : 0)));
      if (t < 1) frame = requestAnimationFrame(run);
      else window.setTimeout(() => setReady(true), 250);
    };
    frame = requestAnimationFrame(run);
    const failsafe = window.setTimeout(() => setReady(true), 6000);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(failsafe);
    };
  }, [reduce]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const labels = labelRefs.current.filter((el): el is HTMLDivElement => !!el);
    const field = createParticleField(canvas, labels, { reduce, coarse });
    if (!field) document.documentElement.classList.add("no-gl");
    fieldRef.current = field;

    let lenis: Lenis | null = null;
    if (!reduce) {
      lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
      lenisRef.current = lenis;
      lenis.on("scroll", ScrollTrigger.update);
      const raf = (time: number) => lenis?.raf(time * 1000);
      gsap.ticker.add(raf);
      gsap.ticker.lagSmoothing(0);
      if (!ready) lenis.stop();

      const triggers: ScrollTrigger[] = [];
      const hero = ScrollTrigger.create({ trigger: "#hero", start: "top top", end: "bottom top" });
      const stack = ScrollTrigger.create({
        trigger: "#stack",
        start: "top top",
        end: "+=300%",
        pin: true,
        onUpdate: (self) => {
          field?.setStack(self.progress);
          const p = self.progress;
          setStep(p < 0.34 ? 0 : p < 0.67 ? 1 : 2);
          document.querySelectorAll<HTMLElement>(".pbars u").forEach((bar, i) => {
            bar.style.width = `${Math.min(1, Math.max(0, p * 3 - i)) * 100}%`;
          });
        },
      });
      const system = ScrollTrigger.create({ trigger: "#system", start: "top bottom", end: "top 15%" });
      const workIn = ScrollTrigger.create({ trigger: "#work", start: "top bottom", end: "top top" });
      const aboutIn = ScrollTrigger.create({ trigger: "#about", start: "top bottom", end: "top 25%" });
      triggers.push(hero, stack, system, workIn, aboutIn);

      const mm = gsap.matchMedia();
      mm.add("(min-width: 820px)", () => {
        const track = document.querySelector<HTMLElement>("#track");
        if (!track) return;
        const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
        const tween = gsap.to(track, {
          x: () => -dist(),
          ease: "none",
          scrollTrigger: {
            trigger: "#work",
            start: "top top",
            end: () => `+=${dist()}`,
            pin: true,
            scrub: 0.7,
            invalidateOnRefresh: true,
            anticipatePin: 1,
          },
        });
        return () => tween.kill();
      });

      const words = document.querySelectorAll<HTMLElement>("#abig span");
      gsap.to(words, {
        opacity: 1,
        stagger: 0.12,
        ease: "none",
        scrollTrigger: { trigger: "#abig", start: "top 80%", end: "bottom 45%", scrub: true },
      });

      sections.forEach((section, i) => {
        triggers.push(
          ScrollTrigger.create({
            trigger: section.id,
            start: "top 55%",
            end: "bottom 55%",
            onToggle: (self) => {
              if (self.isActive) setActiveDot(i);
            },
          }),
        );
      });

      const prog = document.querySelector<HTMLElement>("#prog");
      const marquee = document.querySelector<HTMLElement>(".mqs");
      let skew = 0;
      lenis.on("scroll", (e) => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        if (prog) prog.style.transform = `scaleX(${Math.min(1, Math.max(0, window.scrollY / max))})`;
        skew += (Math.min(9, Math.max(-9, (e.velocity || 0) * -0.35)) - skew) * 0.2;
        field?.setMorphTarget(
          Math.min(4, hero.progress + system.progress + workIn.progress + aboutIn.progress),
        );
      });
      const skewTick = () => {
        skew *= 0.92;
        if (marquee) marquee.style.transform = `skewX(${skew}deg)`;
      };
      gsap.ticker.add(skewTick);

      const intro = { v: 0 };
      if (ready) {
        lenis.start();
        gsap.set(".ch", { yPercent: 115 });
        gsap.set(".kicker,.sub,.meta,.cue,.top", { opacity: 0, y: 20 });
        const loader = document.querySelector("#loader");
        if (loader) {
          gsap.to(loader, {
            yPercent: -100,
            duration: 1.1,
            ease: "expo.inOut",
            onComplete: () => {
              (loader as HTMLElement).style.display = "none";
            },
          });
        }
        const tl = gsap.timeline({ delay: 0.55 });
        tl.to(".ch", { yPercent: 0, duration: 1.3, ease: "expo.out", stagger: 0.05 })
          .to(".kicker,.sub,.meta,.cue", { opacity: 1, y: 0, duration: 1, stagger: 0.12, ease: "power3.out" }, "-=0.9")
          .to(".top", { opacity: 1, y: 0, duration: 0.9, ease: "power3.out" }, "-=1");
        gsap.to(intro, {
          v: 1,
          duration: 2.8,
          ease: "none",
          delay: 0.4,
          onUpdate: () => field?.setIntro(intro.v),
        });
      }

      document.fonts?.ready.then(() => ScrollTrigger.refresh());

      return () => {
        gsap.ticker.remove(raf);
        gsap.ticker.remove(skewTick);
        mm.revert();
        triggers.forEach((t) => t.kill());
        ScrollTrigger.getAll().forEach((t) => t.kill());
        lenis?.destroy();
        lenisRef.current = null;
        field?.dispose();
        fieldRef.current = null;
        document.documentElement.classList.remove("no-gl");
      };
    }

    field?.setIntro(1);
    document.querySelectorAll<HTMLElement>("#abig span").forEach((word) => {
      word.style.opacity = "1";
    });
    return () => {
      field?.dispose();
      fieldRef.current = null;
    };
  }, [ready, reduce, coarse]);

  useEffect(() => {
    if (coarse) return;
    const dot = document.querySelector<HTMLElement>("#cd");
    const ring = document.querySelector<HTMLElement>("#cr");
    const label = ring?.querySelector("span");
    if (!dot || !ring || !label) return;
    let mx = window.innerWidth / 2;
    let my = window.innerHeight / 2;
    let rx = mx;
    let ry = my;
    const move = (e: PointerEvent) => {
      mx = e.clientX;
      my = e.clientY;
      dot.style.transform = `translate(${mx}px,${my}px)`;
    };
    const over = (e: PointerEvent) => {
      const target = (e.target as HTMLElement).closest?.("a,button,input,[data-cursor]");
      ring.classList.toggle("big", !!target);
      const text = target?.getAttribute("data-cursor") || "";
      ring.classList.toggle("lab", !!text);
      label.textContent = text;
    };
    let frame = 0;
    const follow = () => {
      rx += (mx - rx) * 0.17;
      ry += (my - ry) * 0.17;
      ring.style.transform = `translate(${rx}px,${ry}px)`;
      frame = requestAnimationFrame(follow);
    };
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerover", over);
    frame = requestAnimationFrame(follow);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerover", over);
    };
  }, [coarse]);

  const commands = [
    ...sections.map((section) => ({
      label: `Go to ${section.label.toLowerCase()}`,
      hint: "Section",
      run: () => goTo(section.id),
    })),
    { label: "Copy email", hint: "Action", run: () => void copyMail() },
    { label: "Open LinkedIn", hint: "Link", run: () => window.open(profile.linkedin, "_blank", "noopener") },
    { label: "Open GitHub", hint: "Link", run: () => window.open(profile.github, "_blank", "noopener") },
    { label: "Open CBT Studio", hint: "Link", run: () => window.open(showcase[0].url, "_blank", "noopener") },
    { label: "Open WhatNext AI", hint: "Link", run: () => window.open(showcase[1].url, "_blank", "noopener") },
    { label: "Open the classic site", hint: "Link", run: () => { window.location.href = `${import.meta.env.BASE_URL}classic/`; } },
  ];
  const shown = commands.filter((cmd) => cmd.label.toLowerCase().includes(query.toLowerCase()));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((open) => !open);
        return;
      }
      if (!palette) return;
      if (e.key === "Escape") setPalette(false);
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSel((n) => (shown.length ? (n + 1) % shown.length : 0));
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setSel((n) => (shown.length ? (n - 1 + shown.length) % shown.length : 0));
      }
      if (e.key === "Enter" && shown[sel]) {
        e.preventDefault();
        setPalette(false);
        window.setTimeout(() => shown[sel].run(), 150);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [palette, shown, sel]);

  useEffect(() => {
    if (palette) {
      lenisRef.current?.stop();
      setQuery("");
      setSel(0);
    } else if (ready) {
      lenisRef.current?.start();
    }
  }, [palette, ready]);

  function ship(name: string) {
    const trimmed = name.trim();
    const stamp = (a: number, b: number) => Math.round(a + Math.random() * (b - a));
    const pushLog = (method: string, path: string, code: number, ms: number, msg: string) => {
      setLogs((prev) => [...prev, { method, path, code, ms, msg }].slice(-9));
    };
    if (!trimmed) {
      pushLog("POST", "/api/projects", 400, stamp(5, 11), "name is required");
      const form = document.querySelector("#frm");
      form?.classList.remove("shake");
      void (form as HTMLElement | null)?.offsetWidth;
      form?.classList.add("shake");
      return;
    }
    if (busyRef.current) {
      pushLog("POST", "/api/projects", 429, stamp(4, 9), "deploy in progress");
      return;
    }
    busyRef.current = true;
    const id = nextId.current++;
    setProjects((prev) => [{ name: trimmed, status: "queued" }, ...prev]);
    pushLog("POST", "/api/projects", 201, stamp(14, 58), `created #${id}`);
    setCloud("deploying");
    setCloudMeta(`Deploying ${trimmed} ...`);
    setPipe([0, 0, 0, 0]);
    setPipeDone([false, false, false, false]);
    const durations = [600, 800, 700, 450];
    const t0 = performance.now();
    const run = (i: number) => {
      if (i > 3) {
        const secs = ((performance.now() - t0) / 1000).toFixed(1);
        setProjects((prev) => prev.map((item, index) => (index === 0 ? { ...item, status: "live" } : item)));
        setCloud("live");
        setCloudMeta(`Live in ${secs} s`);
        pushLog("GET", `/api/projects/${id}`, 200, stamp(7, 20), "status: live");
        busyRef.current = false;
        return;
      }
      setPipe((prev) => prev.map((value, index) => (index === i ? 100 : value)));
      if (i === 1) setProjects((prev) => prev.map((item, index) => (index === 0 ? { ...item, status: "building" } : item)));
      if (i === 2) setProjects((prev) => prev.map((item, index) => (index === 0 ? { ...item, status: "deploying" } : item)));
      window.setTimeout(() => {
        setPipeDone((prev) => prev.map((value, index) => (index === i ? true : value)));
        run(i + 1);
      }, reduce ? 60 : durations[i]);
    };
    run(0);
  }

  const aboutWords = profile.summary.split(/\s+/);
  const boot = [
    <>
      &gt; resolving <b>interface</b> ... react, typescript
    </>,
    <>
      &gt; resolving <b>api</b> ... rest endpoints
    </>,
    <>
      &gt; provisioning <b>cloud</b> ... deploy target ready
    </>,
    <>
      &gt; <b>ok</b> starting portfolio
    </>,
  ];

  return (
    <>
      {!ready && (
        <div id="loader" aria-hidden="true">
          <div className="lines">
            {boot.map((line, i) => (
              <p key={i} className={i < bootLines ? "on" : ""}>
                {line}
              </p>
            ))}
          </div>
          <div className="count">
            <span>{load}</span>
            <small>LOADING</small>
          </div>
          <div className="bar">
            <i style={{ width: `${load}%` }} />
          </div>
        </div>
      )}

      <canvas id="gl" ref={canvasRef} aria-hidden="true" />
      <div id="cd" />
      <div id="cr">
        <span />
      </div>
      <div id="prog" />
      <div className="lbl" ref={(el) => { labelRefs.current[2] = el; }}>
        <i />
        Interface
      </div>
      <div className="lbl" ref={(el) => { labelRefs.current[1] = el; }}>
        <i />
        API
      </div>
      <div className="lbl" ref={(el) => { labelRefs.current[0] = el; }}>
        <i />
        Cloud
      </div>
      <nav id="idx" aria-label="Page sections">
        {sections.map((section, i) => (
          <button
            key={section.id}
            type="button"
            className={activeDot === i ? "on" : ""}
            aria-label={section.label}
            onClick={() => goTo(section.id)}
          />
        ))}
      </nav>

      <header className="top">
        <a
          className="logo"
          href="#hero"
          onClick={(e) => {
            e.preventDefault();
            goTo("#hero");
          }}
        >
          ROHAN MISAL<sup>RM</sup>
        </a>
        <nav aria-label="Main">
          {["stack", "system", "work", "contact"].map((id) => (
            <a
              key={id}
              href={`#${id}`}
              onClick={(e) => {
                e.preventDefault();
                goTo(`#${id}`);
              }}
            >
              {id}
            </a>
          ))}
          <a href={`${import.meta.env.BASE_URL}classic/`}>classic</a>
        </nav>
        <button className="kbtn" type="button" aria-label="Open command menu" onClick={() => setPalette(true)}>
          <span>Menu</span>
          <kbd>Ctrl K</kbd>
        </button>
      </header>

      <main>
        <section id="hero" aria-label="Introduction">
          <p className="kicker mono">
            <i /> {profile.role}
          </p>
          <h1 aria-label={profile.name}>
            <span className="ln">{splitName("Rohan")}</span>
            <span className="ln">{splitName("Misal")}</span>
          </h1>
          <p className="sub">
            I build scalable web applications <em>from the interface, through the API, to the cloud.</em>
          </p>
          <div className="meta">
            <p>
              <span className="mono">Interface</span>React, TypeScript
            </p>
            <p>
              <span className="mono">Back end</span>Node.js, REST APIs, Python
            </p>
            <p>
              <span className="mono">Side project</span>CBT Studio
            </p>
          </div>
          <div className="cue mono">
            <span>Scroll</span>
            <i />
          </div>
        </section>

        <div className="mqw" aria-hidden="true">
          <div className="mqs">
            <div className="mq">
              {["React", "TypeScript", "REST APIs", "Cloud deploys", "full stack", "React", "TypeScript", "REST APIs", "Cloud deploys", "full stack"].map(
                (word, i) => (
                  <span key={i}>{word === "full stack" ? <em>{word}</em> : word}</span>
                ),
              )}
            </div>
            <div className="mq rev">
              {["Interface", "to", "API", "to", "Cloud", "Interface", "to", "API", "to", "Cloud"].map((word, i) => (
                <span key={i}>{word === "to" ? <em>{word}</em> : word}</span>
              ))}
            </div>
          </div>
        </div>

        <section id="stack" aria-label="The stack">
          <div className="stk">
            <div className="stk-left">
              <div className="stk-top">
                <span className="mono">The stack · three layers</span>
                <span className="bignum">0{step + 1}</span>
              </div>
              <div className="steps">
                <article className={step === 0 ? "step on" : "step"}>
                  <h2>Interface</h2>
                  <p className="d">React and TypeScript. Components that stay readable as the product grows, and types that catch mistakes before users do.</p>
                  <pre className="code">
                    <code>
                      <span className="l" style={{ ["--d" as string]: ".15s" }}>
                        <span className="k">type</span> Project = {"{"} id: <span className="t">string</span>; name: <span className="t">string</span> {"}"};
                      </span>
                      <span className="l" style={{ ["--d" as string]: ".3s" }}>
                        <span className="k">export function</span> Projects({"{"} items {"}"}: {"{"} items: Project[] {"}"}) {"{"}
                      </span>
                      <span className="l" style={{ ["--d" as string]: ".4s" }}>
                        {"  "}
                        <span className="k">return</span> &lt;ul&gt;{"{"}items.map(p =&gt; &lt;li key={"{"}p.id{"}"}&gt;{"{"}p.name{"}"}&lt;/li&gt;){"}"}&lt;/ul&gt;;
                      </span>
                      <span className="l" style={{ ["--d" as string]: ".5s" }}>{"}"}</span>
                    </code>
                  </pre>
                </article>
                <article className={step === 1 ? "step on" : "step"}>
                  <h2>API</h2>
                  <p className="d">REST APIs with predictable routes, validation, and errors a front end can use without guessing.</p>
                  <pre className="code">
                    <code>
                      <span className="l" style={{ ["--d" as string]: ".15s" }}>
                        app.<span className="t">get</span>(<span className="s">"/api/projects"</span>, <span className="k">async</span> (req, res) =&gt; {"{"}
                      </span>
                      <span className="l" style={{ ["--d" as string]: ".25s" }}>
                        {"  "}
                        <span className="k">const</span> items = <span className="k">await</span> db.projects.findMany();
                      </span>
                      <span className="l" style={{ ["--d" as string]: ".35s" }}>
                        {"  "}res.<span className="t">status</span>(<span className="s">200</span>).<span className="t">json</span>({"{"} items {"}"});
                      </span>
                      <span className="l" style={{ ["--d" as string]: ".45s" }}>{"}"});</span>
                      <span className="l" style={{ ["--d" as string]: ".55s" }}>
                        <span className="c">// 400 with a clear message on bad input</span>
                      </span>
                    </code>
                  </pre>
                </article>
                <article className={step === 2 ? "step on" : "step"}>
                  <h2>Cloud</h2>
                  <p className="d">Deploys that run the same way every time, so shipping a release is a non-event.</p>
                  <pre className="code">
                    <code>
                      <span className="l" style={{ ["--d" as string]: ".15s" }}>
                        <span className="k">on</span>: push
                      </span>
                      <span className="l" style={{ ["--d" as string]: ".25s" }}>
                        <span className="k">jobs</span>:
                      </span>
                      <span className="l" style={{ ["--d" as string]: ".35s" }}>  ship:</span>
                      <span className="l" style={{ ["--d" as string]: ".45s" }}>
                        {"    "}steps: [<span className="s">test</span>, <span className="s">build</span>, <span className="s">deploy</span>]
                      </span>
                      <span className="l" style={{ ["--d" as string]: ".55s" }}>
                        <span className="c"># green means live</span>
                      </span>
                    </code>
                  </pre>
                </article>
              </div>
              <div className="pbars" aria-hidden="true">
                <i>
                  <u />
                </i>
                <i>
                  <u />
                </i>
                <i>
                  <u />
                </i>
              </div>
            </div>
          </div>
        </section>

        <section id="system" aria-label="Live system demo">
          <span className="mono">Live system · try it</span>
          <h2>
            Ship something. <em>Watch every layer.</em>
          </h2>
          <p className="lead">
            A tiny working version of the stack: the interface sends a request, the API answers, the cloud pipeline deploys it. Leave the name empty to see an error handled properly.
          </p>
          <div className="console">
            <div className="pane">
              <header>
                <b>Interface</b>
                <span className="chip">React + TS</span>
              </header>
              <form
                id="frm"
                noValidate
                onSubmit={(e) => {
                  e.preventDefault();
                  ship(idea);
                  if (idea.trim()) setIdea("");
                }}
              >
                <label className="sr" htmlFor="idea">
                  Project name
                </label>
                <input id="idea" value={idea} onChange={(e) => setIdea(e.target.value)} placeholder="Name a project" autoComplete="off" maxLength={40} />
                <button className="btn" type="submit">
                  Ship it
                </button>
              </form>
              <div className="sugg">
                {["Habit tracker", "Invoice tool", "Recipe app"].map((name) => (
                  <button key={name} type="button" onClick={() => setIdea(name)}>
                    {name}
                  </button>
                ))}
              </div>
              <ul id="list" aria-label="Projects">
                {projects.map((item) => (
                  <li key={`${item.name}-${item.status}`}>
                    <span>{item.name}</span>
                    <span className={`st ${item.status === "live" ? "live" : item.status === "queued" ? "" : "run"}`}>{item.status}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="pane">
              <header>
                <b>API</b>
                <span className="chip">REST</span>
              </header>
              <div className="log" role="log" aria-live="polite">
                {logs.map((line, i) => (
                  <p key={i}>
                    <span className="m">{line.method}</span>
                    <span>{line.path}</span>
                    <span className={line.code < 300 ? "c2" : "c4"}>{line.code}</span>
                    <span className="ms">{line.ms}ms</span>
                    <span className="msg">{line.msg}</span>
                  </p>
                ))}
              </div>
              <p className="hint mono">Sample requests · made-up timings</p>
            </div>
            <div className="pane">
              <header>
                <b>Cloud</b>
                <span className={cloud === "live" ? "chip live" : "chip"}>{cloud}</span>
              </header>
              <ol id="pipe">
                {["Test", "Build", "Deploy", "Live"].map((name, i) => (
                  <li key={name} className={`${pipe[i] ? "on" : ""} ${pipeDone[i] ? "done" : ""}`}>
                    <span>{name}</span>
                    <i>
                      <u style={{ width: `${pipe[i]}%`, ["--t" as string]: "0.6s" }} />
                    </i>
                  </li>
                ))}
              </ol>
              <p className="hint mono">{cloudMeta}</p>
            </div>
          </div>
        </section>

        <section id="work" aria-label="Selected work">
          <div className="wpin">
            <div className="track" id="track" tabIndex={0}>
              <div className="wp intro">
                <span className="mono">Selected work · 03</span>
                <h2>
                  Things I <em>have shipped.</em>
                </h2>
                <p>Scroll sideways, or open a card. CBT Studio and WhatNext AI are live. Vesta is the product I work on.</p>
              </div>
              {showcase.map((project, index) => {
                const body = (
                  <>
                    {project.viz === "exam" && (
                      <div className="viz exam" aria-hidden="true">
                        <div className="timer">
                          <span>Timed test</span>
                          <b>42:10</b>
                        </div>
                        <div className="palette">
                          {Array.from({ length: 12 }, (_, i) => (
                            <i key={i} className={i === examStep + 2 ? "on" : i < examStep + 2 ? "done" : ""}>
                              {i + 1}
                            </i>
                          ))}
                        </div>
                        <div className="exam-step">
                          <span>{examSteps[examStep][0]}</span>
                          <small>{examSteps[examStep][1]}</small>
                        </div>
                      </div>
                    )}
                    {project.viz === "paths" && (
                      <div className="viz paths" aria-hidden="true">
                        <div className="ask">
                          <span>What next</span>
                          <b>3 paths</b>
                        </div>
                        {pathSteps.map((item, i) => (
                          <div key={item[0]} className={i === pathStep ? "path on" : "path"}>
                            <span>{item[0]}</span>
                            <small>{item[1]}</small>
                          </div>
                        ))}
                      </div>
                    )}
                    {project.viz === "network" && (
                      <div className="viz v3" aria-hidden="true">
                        <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">
                          <g>
                            <line className="dash" x1="70" y1="80" x2="200" y2="150" />
                            <line className="dash" x1="200" y1="150" x2="330" y2="70" />
                            <line className="dash" x1="200" y1="150" x2="120" y2="240" />
                            <line className="dash" x1="200" y1="150" x2="310" y2="230" />
                            <line x1="70" y1="80" x2="120" y2="240" />
                            <line x1="330" y1="70" x2="310" y2="230" />
                          </g>
                          <circle cx="70" cy="80" r="6" />
                          <circle cx="330" cy="70" r="6" />
                          <circle cx="120" cy="240" r="6" />
                          <circle cx="310" cy="230" r="6" />
                          <circle className="hot" cx="200" cy="150" r="7" />
                        </svg>
                      </div>
                    )}
                    <div className="pt">
                      <div>
                        <span className="pn">0{index + 1}</span>
                        <h3>{project.name}</h3>
                        <p>{project.summary}</p>
                        <div className="tags">
                          {project.tags.map((tag) => (
                            <span key={tag}>{tag}</span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </>
                );
                return project.url ? (
                  <a className="wp proj" key={project.name} href={project.url} target="_blank" rel="noreferrer" data-cursor="View">
                    {body}
                  </a>
                ) : (
                  <article className="wp proj" key={project.name}>
                    {body}
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section id="about" aria-label="About">
          <p className="mono" style={{ marginBottom: "2rem" }}>
            About
          </p>
          <p className="big" id="abig">
            {aboutWords.map((word, i) => {
              const emphasis = word.startsWith("2+") || word === "years" || word.startsWith("ships.");
              return emphasis ? (
                <em key={`${word}-${i}`}>
                  <span>{word}</span>
                </em>
              ) : (
                <span key={`${word}-${i}`}>{word}</span>
              );
            })}
          </p>
          <div className="tools">
            <div>
              <span className="mono">Front end</span>
              <b>React</b>
            </div>
            <div>
              <span className="mono">Language</span>
              <b>TypeScript</b>
            </div>
            <div>
              <span className="mono">Services</span>
              <b>REST APIs</b>
            </div>
            <div>
              <span className="mono">Delivery</span>
              <b>Azure, Railway</b>
            </div>
            <div>
              <span className="mono">Now</span>
              <b>{roles[0].title} · Vesta</b>
            </div>
            <div>
              <span className="mono">Based in</span>
              <b>{profile.location}</b>
            </div>
            <div>
              <span className="mono">Education</span>
              <b>B.E. · SPPU</b>
            </div>
            <div>
              <span className="mono">Languages</span>
              <b>EN, HI, MR</b>
            </div>
          </div>
        </section>

        <section id="contact" aria-label="Contact">
          <span className="mono" style={{ marginBottom: "1.4rem" }}>
            Contact
          </span>
          <h2>
            Let&apos;s build <em>something</em> that ships.
          </h2>
          <div className="row">
            <button className="btn" type="button" onClick={() => void copyMail()}>
              Copy email
            </button>
            <span className="mail">{profile.email}</span>
            <a className="btn ghost" href={profile.linkedin} target="_blank" rel="noreferrer">
              LinkedIn
            </a>
            <a className="btn ghost" href={profile.github} target="_blank" rel="noreferrer">
              GitHub
            </a>
            <a className="btn ghost" href={`${import.meta.env.BASE_URL}classic/`}>
              Classic site
            </a>
          </div>
          <div className="foot">
            <span>
              Your local time <b>{clock}</b>
            </span>
            <span>
              {profile.location} · {profile.availability}
            </span>
            <button className="btn ghost" type="button" style={{ padding: ".5rem 1rem" }} onClick={() => goTo("#hero")}>
              Back to top
            </button>
          </div>
        </section>
      </main>

      <div className={toast ? "toast on" : "toast"} role="status">
        {toast}
      </div>

      <div
        id="pal"
        className={palette ? "on" : ""}
        role="dialog"
        aria-modal="true"
        aria-label="Command menu"
        onClick={(e) => {
          if (e.target === e.currentTarget) setPalette(false);
        }}
      >
        <div className="pbox">
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSel(0);
            }}
            placeholder="Jump to a section or run a command"
            autoComplete="off"
            aria-label="Search commands"
            autoFocus={palette}
          />
          <ul role="listbox">
            {shown.map((cmd, i) => (
              <li
                key={cmd.label}
                role="option"
                className={i === sel ? "on" : ""}
                onClick={() => {
                  setPalette(false);
                  window.setTimeout(() => cmd.run(), 150);
                }}
                onPointerMove={() => setSel(i)}
              >
                <span>{cmd.label}</span>
                <small>{cmd.hint}</small>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}
