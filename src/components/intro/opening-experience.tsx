"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useMotionValueEvent, useScroll, useSpring, useTransform } from "framer-motion";
import { ArrowDown, ArrowRight, RotateCcw } from "lucide-react";
import { CHARACTER_ASSET } from "./character-asset";
import { stageAt, smooth } from "./timeline";
import VoidField from "./void-field";
import styles from "./opening.module.css";

const VoidShader = dynamic(() => import("./void-shader"), { ssr: false });
const GojoScene = dynamic(() => import("./gojo-scene"), { ssr: false });
const SEEN_KEY = "cinematic-opening-v2";

function remember() {
  try { sessionStorage.setItem(SEEN_KEY, "1"); } catch { /* Storage is optional. */ }
}

class SceneBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

type Sound = { context: AudioContext; tone: OscillatorNode; gain: GainNode };
function stopSound(sound: Sound | null) {
  if (!sound) return;
  try { sound.tone.stop(); } catch { /* Already stopped. */ }
  void sound.context.close().catch(() => {});
}

function Intro({ onSkip }: { onSkip: () => void }) {
  const section = useRef<HTMLElement>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });
  // Native wheel/touch/keyboard scrolling remains intact; only the scene is eased.
  const progress = useSpring(scrollYProgress, { stiffness: 110, damping: 28, mass: 0.42, restDelta: 0.0005 });
  const [stage, setStage] = useState(() => stageAt(0));
  const [quality, setQuality] = useState(false);
  const [visible, setVisible] = useState(true);
  const [modelReady, setModelReady] = useState(false);
  const [modelFailed, setModelFailed] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);
  const [audioOn, setAudioOn] = useState(false);
  const sound = useRef<Sound | null>(null);
  const soundRequested = useRef(false);
  const soundGeneration = useRef(0);

  const onReady = useCallback(() => setModelReady(true), []);
  const onError = useCallback(() => setModelFailed(true), []);
  useEffect(() => {
    const media = window.matchMedia("(min-width: 701px) and (prefers-reduced-motion: no-preference)");
    const sync = () => setQuality(media.matches);
    const frame = requestAnimationFrame(sync);
    media.addEventListener("change", sync);
    return () => { cancelAnimationFrame(frame); media.removeEventListener("change", sync); };
  }, []);
  useEffect(() => {
    const element = section.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
      if (!entry.isIntersecting) {
        soundGeneration.current++;
        soundRequested.current = false;
        stopSound(sound.current); sound.current = null; setAudioOn(false);
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const renderModel = CHARACTER_ASSET.enabled && quality && !modelFailed && visible;
  const renderPoster = CHARACTER_ASSET.enabled && Boolean(CHARACTER_ASSET.poster) && !posterFailed && (!renderModel || !modelReady);
  useEffect(() => {
    if (!renderModel || modelReady) return;
    const timeout = window.setTimeout(onError, 10000);
    return () => clearTimeout(timeout);
  }, [renderModel, modelReady, onError]);
  useEffect(() => {
    const escape = (event: KeyboardEvent) => {
      const rect = section.current?.getBoundingClientRect();
      if (event.key === "Escape" && rect && rect.top <= 0 && rect.bottom > window.innerHeight / 2) onSkip();
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [onSkip]);
  useEffect(() => () => { soundGeneration.current++; soundRequested.current = false; stopSound(sound.current); sound.current = null; }, []);
  useMotionValueEvent(scrollYProgress, "change", value => {
    if (value >= 0.98) remember();
  });
  useMotionValueEvent(progress, "change", value => {
    setStage(previous => { const next = stageAt(value); return previous === next ? previous : next; });
    const active = sound.current;
    if (active) {
      active.gain.gain.setTargetAtTime((0.012 + smooth(value, 0.5, 0.82) * 0.028) * (1 - smooth(value, 0.84, 0.99)), active.context.currentTime, 0.08);
      active.tone.frequency.setTargetAtTime(48 + smooth(value, 0.45, 0.81) * 37, active.context.currentTime, 0.12);
    }
  });
  const toggleSound = async () => {
    if (soundRequested.current) {
      soundGeneration.current++; soundRequested.current = false; stopSound(sound.current); sound.current = null; setAudioOn(false); return;
    }
    soundRequested.current = true;
    const generation = ++soundGeneration.current;
    let context: AudioContext | undefined;
    try {
      context = new AudioContext();
      const tone = context.createOscillator(), gain = context.createGain(), filter = context.createBiquadFilter();
      tone.type = "sine"; tone.frequency.value = 48;
      filter.type = "lowpass"; filter.frequency.value = 150;
      gain.gain.value = 0.012;
      tone.connect(filter); filter.connect(gain); gain.connect(context.destination);
      await context.resume();
      if (!soundRequested.current || generation !== soundGeneration.current) { await context.close(); return; }
      tone.start();
      sound.current = { context, tone, gain };
      setAudioOn(true);
    } catch {
      if (context && context.state !== "closed") void context.close().catch(() => {});
      if (generation === soundGeneration.current) { soundRequested.current = false; setAudioOn(false); }
    }
  };

  const arrival = useTransform(progress, [0, 0.10, 0.22], [1, 1, 0]);
  const titleOpacity = useTransform(progress, [0.12, 0.29, 0.51, 0.64], [0, 1, 1, 0]);
  const titleY = useTransform(progress, [0.12, 0.32, 0.64], [38, 0, -24]);
  const domainOpacity = useTransform(progress, [0.52, 0.67, 0.81, 0.90], [0, 1, 1, 0]);
  const domainY = useTransform(progress, [0.52, 0.67, 0.90], [22, 0, -15]);
  const finalOpacity = useTransform(progress, [0.80, 0.91, 1], [0, 1, 1]);
  const haloScale = useTransform(progress, [0, 0.35, 0.55, 0.80, 1], [0.58, 0.92, 0.70, 2.4, 1.35]);
  const haloOpacity = useTransform(progress, [0, 0.27, 0.60, 0.82, 1], [0.10, 0.32, 0.55, 0.85, 0.12]);
  const blue = useTransform(progress, [0, 0.40, 0.75, 1], [0.03, 0.35, 0.9, 0.10]);
  const sceneOpacity = useTransform(progress, [0, 0.13, 0.25, 0.81, 0.97], [0, 0.2, 1, 1, 0]);
  const sigilY = useTransform(progress, [0, 0.10, 0.37, 0.83, 1], ["110%", "110%", "0%", "-5%", "-20%"]);
  const sigilScale = useTransform(progress, [0.35, 0.68, 0.96], [1, 1.35, 2.6]);
  const posterScale = useTransform(progress, [0.28, 0.69, 0.96], [1, 1.22, 1.35]);
  const posterY = useTransform(progress, [0, 0.10, 0.37, 0.83, 1], ["100%", "100%", "0%", "-3%", "-14%"]);
  const handoff = useTransform(progress, [0.91, 1], [0, 0.72]);

  return (
    <section ref={section} className={styles.track} aria-label="Beyond Infinity opening experience">
      <div className={styles.stage}
        onPointerMove={event => {
          if (event.pointerType !== "mouse") return;
          const rect = event.currentTarget.getBoundingClientRect();
          pointer.current = { x: (event.clientX - rect.left) / rect.width * 2 - 1, y: 1 - (event.clientY - rect.top) / rect.height * 2 };
        }}
        onPointerLeave={() => { pointer.current = { x: 0, y: 0 }; }}>
        <motion.div className={styles.atmosphere} style={{ opacity: blue }} aria-hidden="true" />
        {quality && visible && <div className={styles.shader}><VoidShader progress={progress} /></div>}
        <div className={styles.grain} aria-hidden="true" />
        <div className={styles.field}><VoidField progress={progress} /></div>
        <motion.div className={styles.halo} style={{ scale: haloScale, opacity: haloOpacity }} aria-hidden="true">
          <div /><div /><div />
        </motion.div>
        <motion.div className={styles.scene} style={{ opacity: sceneOpacity }} aria-hidden="true">
          {renderPoster && (
            <motion.div className={styles.poster} style={{ y: posterY, scale: posterScale }}>
              {/* Local artist-provided WebP, no external request or decorative placeholder. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={CHARACTER_ASSET.poster} alt="" onError={() => setPosterFailed(true)} />
            </motion.div>
          )}
          {(!renderModel || !modelReady) && !renderPoster && (
            <motion.div className={styles.sigil} style={{ y: sigilY, scale: sigilScale }}>
              <svg viewBox="0 0 400 400" fill="none">
                <circle cx="200" cy="200" r="142" stroke="currentColor" strokeOpacity=".16" />
                <circle cx="200" cy="200" r="104" stroke="currentColor" strokeOpacity=".3" strokeDasharray="1 10" />
                <path d="M200 40V360M40 200H360" stroke="currentColor" strokeOpacity=".1" />
                <path d="M75 200C115 116 165 115 200 200C235 285 285 284 325 200C285 116 235 115 200 200C165 285 115 284 75 200Z" stroke="currentColor" strokeWidth="2" />
                <circle cx="200" cy="200" r="5" fill="#b8d4ff" />
              </svg>
            </motion.div>
          )}
          {renderModel && <SceneBoundary onError={onError}><GojoScene progress={progress} pointer={pointer} onReady={onReady} onError={onError} /></SceneBoundary>}
        </motion.div>
        <header className={styles.header}>
          <div className={styles.brand}>MAHIR MALIK<span>RESEARCH / IMPLEMENTATIONS</span></div>
          <div className={styles.controls}>
            <button type="button" className={styles.sound} onClick={toggleSound} aria-pressed={audioOn}>{audioOn ? "Sound on" : "Sound off"}</button>
            <button type="button" className={styles.skip} id="intro-skip" onClick={onSkip}>Skip intro <ArrowRight size={15} aria-hidden="true" /></button>
          </div>
        </header>
        <motion.div className={styles.arrival} style={{ opacity: arrival }} aria-hidden="true">
          <span>00 / THE OPENING</span><p>Beyond the limits.</p><span className={styles.scrollHint}><ArrowDown size={15} /> Scroll to enter</span>
        </motion.div>
        <motion.div className={styles.characterTitle} style={{ opacity: titleOpacity, y: titleY }} aria-hidden="true">
          <span>01 / THE STRONGEST</span><p>SATORU<br />GOJO</p><span lang="ja">五条 悟</span>
        </motion.div>
        <motion.div className={styles.domain} style={{ opacity: domainOpacity, y: domainY }} aria-hidden="true">
          <span lang="ja">領域展開 — 無量空処</span><p>Unlimited<br />Void.</p><span>02 / DOMAIN EXPANSION</span>
        </motion.div>
        <motion.div className={styles.final} style={{ opacity: finalOpacity }} aria-hidden="true">
          <span>03 / BEYOND INFINITY</span><p>Ideas without<br />limits.</p><span>EXPLORE INTELLIGENCE. ENGINEER POSSIBILITIES.</span>
        </motion.div>
        <motion.div className={styles.handoff} style={{ opacity: handoff }} aria-hidden="true" />
        <footer className={styles.footer}>
          <span aria-live="off">{stage.number} / {stage.name}<span className={styles.stageLabel}>{stage.label}</span></span>
          {((renderModel && modelReady) || renderPoster) && CHARACTER_ASSET.credit && <a className={styles.credit} href={CHARACTER_ASSET.source} target="_blank" rel="noreferrer">{CHARACTER_ASSET.credit}</a>}
          <span className={styles.footerMark}>INFINITY / RESEARCH</span>
        </footer>
        <div className={styles.progress} aria-hidden="true"><motion.div style={{ scaleX: progress }} /></div>
      </div>
    </section>
  );
}

export default function OpeningExperience({ children }: { children: ReactNode }) {
  const [show, setShow] = useState(true);
  const [reduced, setReduced] = useState(false);
  const content = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const skip = useCallback(() => {
    remember(); setShow(false);
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      content.current?.scrollIntoView({ behavior: "instant", block: "start" });
      content.current?.focus({ preventScroll: true });
    });
  }, []);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const initial = requestAnimationFrame(() => {
      setReduced(media.matches);
      let seen = false;
      try { seen = sessionStorage.getItem(SEEN_KEY) === "1"; } catch { /* Optional. */ }
      if (seen || media.matches || window.location.hash) setShow(false);
    });
    const sync = () => { setReduced(media.matches); if (media.matches) setShow(false); };
    media.addEventListener("change", sync);
    return () => { cancelAnimationFrame(initial); cancelAnimationFrame(frame.current); media.removeEventListener("change", sync); };
  }, []);
  const replay = () => {
    setShow(true);
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: "instant" });
      document.getElementById("intro-skip")?.focus({ preventScroll: true });
    });
  };
  return <>
    {show && !reduced && <Intro onSkip={skip} />}
    <div ref={content} tabIndex={-1} className={styles.content} id="research">
      {children}
      {!reduced && <button type="button" className={styles.replay} onClick={replay}><RotateCcw size={13} aria-hidden="true" /> Replay opening</button>}
    </div>
  </>;
}
