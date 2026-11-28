"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";
import styles from "./opening.module.css";

const GojoScene = dynamic(() => import("./gojo-scene"), { ssr: false });
const SEEN_KEY = "gojo-opening-v1";

class SceneBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export default function OpeningExperience({ children }: { children: ReactNode }) {
  const [active, setActive] = useState(false);
  const [ready, setReady] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [run, setRun] = useState(0);
  const [reduced, setReduced] = useState(false);
  const content = useRef<HTMLDivElement>(null);
  const skip = useRef<HTMLButtonElement>(null);
  const replay = useRef<HTMLButtonElement>(null);
  const returnToReplay = useRef(false);
  const finish = useCallback(() => setLeaving(true), []);
  const sceneReady = useCallback(() => setReady(true), []);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => { setReduced(preference.matches); if (preference.matches) setActive(false); };
    const frame = requestAnimationFrame(() => {
      sync();
      let seen = false;
      try { seen = sessionStorage.getItem(SEEN_KEY) === "1"; } catch { /* Storage can be disabled. */ }
      if (!seen && !preference.matches && !window.location.hash) setActive(true);
    });
    preference.addEventListener("change", sync);
    return () => { cancelAnimationFrame(frame); preference.removeEventListener("change", sync); };
  }, []);

  useEffect(() => {
    if (!active) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    skip.current?.focus({ preventScroll: true });
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") finish(); };
    window.addEventListener("keydown", escape);
    // An absolute ceiling covers failed imports, slow assets, and missing WebGL.
    const watchdog = window.setTimeout(finish, 12000);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", escape);
      window.clearTimeout(watchdog);
    };
  }, [active, finish]);

  useEffect(() => {
    if (!active || !leaving) return;
    const timer = window.setTimeout(() => {
      setActive(false);
      try { sessionStorage.setItem(SEEN_KEY, "1"); } catch { /* Intro still completes without storage. */ }
      requestAnimationFrame(() => {
        if (returnToReplay.current) replay.current?.focus({ preventScroll: true });
        else content.current?.focus({ preventScroll: true });
      });
    }, 650);
    return () => window.clearTimeout(timer);
  }, [active, leaving]);

  return <>
    <div ref={content} tabIndex={-1} inert={active} className={styles.content}>
      {children}
      {!reduced && <button ref={replay} className={styles.replay} onClick={() => {
        returnToReplay.current = true;
        setReady(false); setLeaving(false); setRun(value => value + 1); setActive(true);
      }}><RotateCcw size={13} aria-hidden="true" /> Replay opening</button>}
    </div>
    {active && <section role="dialog" aria-modal="true" aria-label="Satoru Gojo animated opening" className={`${styles.opening} ${ready ? styles.ready : ""} ${leaving ? styles.leaving : ""}`}>
      <div className={styles.manga} aria-hidden="true" />
      <header className={styles.header}>
        <span className={styles.brand}>MAHIR MALIK<span>RESEARCH & IMPLEMENTATIONS</span></span>
        <button ref={skip} className={styles.skip} onClick={finish} onKeyDown={event => {
          // The sole interactive control keeps keyboard focus within the dialog.
          if (event.key === "Tab") { event.preventDefault(); skip.current?.focus(); }
        }}>Skip intro <ArrowRight size={16} aria-hidden="true" /></button>
      </header>
      <div className={styles.name} aria-hidden="true">SATORU<br />GOJO<span>五条 悟</span></div>
      <div className={styles.scene} aria-hidden="true">
        <SceneBoundary key={run} onError={finish}><GojoScene onReady={sceneReady} onComplete={finish} /></SceneBoundary>
      </div>
      <div className={styles.caption}>
        <p className={styles.japanese} lang="ja">領域展開</p>
        <h1>Unlimited Void.</h1>
        <p className={styles.translation}>DOMAIN EXPANSION</p>
      </div>
      <footer className={styles.footer}>
        <span role="status">{leaving ? "Entering the research lab" : ready ? "Beyond the limits. Into the work." : "Preparing the opening…"}</span>
        <span className={styles.duration}>GOJO / INFINITY</span>
      </footer>
      <div className={styles.progress} aria-hidden="true"><span /></div>
    </section>}
  </>;
}
