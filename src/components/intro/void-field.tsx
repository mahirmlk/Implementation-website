"use client";

import { useEffect, useRef } from "react";
import type { MotionValue } from "framer-motion";
import { smooth } from "./timeline";

/** Deterministic, bounded Canvas 2D effects; no external art or WebGL required. */
export default function VoidField({ progress }: { progress: MotionValue<number> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const element = canvas;
    const context = ctx;
    const count = window.matchMedia("(max-width: 700px)").matches ? 52 : 105;
    const nodes = Array.from({ length: count }, (_, i) => {
      const phase = i * 2.399963229728653;
      return { phase, radius: 0.12 + ((i * 47) % 101) / 145, index: i };
    });
    let width = 1, height = 1;
    let frame = 0;
    const draw = () => {
      const p = progress.get();
      const reveal = smooth(p, 0.01, 0.28);
      const expansion = smooth(p, 0.57, 0.82);
      const network = smooth(p, 0.81, 0.98);
      const unit = Math.min(width, height);
      const centerX = width * 0.5, centerY = height * 0.49;
      context.clearRect(0, 0, width, height);
      const points = nodes.map(node => {
        const angle = node.phase + p * 1.4;
        const radius = node.radius * unit * (0.86 - reveal * 0.30 + expansion * 1.45);
        const x = centerX + Math.cos(angle) * radius;
        const y = centerY + Math.sin(angle) * radius * 0.66;
        const column = node.index % 5;
        const row = Math.floor(node.index / 5) % 9;
        const nx = width * (0.18 + column * 0.16);
        const ny = height * (0.20 + row * 0.075);
        return { x: x + (nx - x) * network, y: y + (ny - y) * network, column, row };
      });
      if (network > 0) {
        context.strokeStyle = "rgba(205,216,236," + (network * 0.11) + ")";
        context.lineWidth = 0.7;
        for (let i = 0; i < points.length; i += 2) {
          const a = points[i], b = points[(i + 6) % points.length];
          if (Math.abs(a.column - b.column) === 1 && Math.abs(a.row - b.row) <= 2) {
            context.beginPath(); context.moveTo(a.x, a.y); context.lineTo(b.x, b.y); context.stroke();
          }
        }
      }
      points.forEach((point, i) => {
        context.fillStyle = i % 7 === 0 ? "rgba(130,174,255," + (0.15 + expansion * 0.55) + ")" : "rgba(232,236,249," + (0.10 + reveal * 0.24) + ")";
        context.beginPath(); context.arc(point.x, point.y, i % 7 === 0 ? 1.7 : 0.8, 0, Math.PI * 2); context.fill();
      });
    };
    const queue = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    };
    const resize = () => {
      const rect = element.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = Math.max(1, rect.width); height = Math.max(1, rect.height);
      element.width = Math.round(width * dpr); element.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      queue();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    const stop = progress.on("change", queue);
    resize();
    return () => { stop(); observer.disconnect(); cancelAnimationFrame(frame); };
  }, [progress]);
  return <canvas ref={ref} aria-hidden="true" />;
}
