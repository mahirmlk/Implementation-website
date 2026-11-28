/** One normalized scroll timeline shared by the UI, particles and character. */
export const STAGES = [
  { start: 0, number: "01", name: "The arrival", label: "Scroll to enter" },
  { start: 0.15, number: "02", name: "The reveal", label: "Satoru Gojo" },
  { start: 0.35, number: "03", name: "Six Eyes", label: "Perception beyond limits" },
  { start: 0.55, number: "04", name: "Domain expansion", label: "Unlimited Void" },
  { start: 0.80, number: "05", name: "Beyond infinity", label: "Enter the research lab" },
] as const;

export function clamp01(value: number) { return Math.max(0, Math.min(1, value)); }
export function ramp(value: number, start: number, end: number) {
  return clamp01((value - start) / (end - start));
}
export function smooth(value: number, start: number, end: number) {
  const t = ramp(value, start, end);
  return t * t * (3 - 2 * t);
}
export function stageAt(value: number) {
  return [...STAGES].reverse().find(stage => value >= stage.start) ?? STAGES[0];
}
export function characterPose(value: number) {
  return {
    rise: smooth(value, 0.08, 0.37),
    closeup: smooth(value, 0.35, 0.65),
    gesture: smooth(value, 0.50, 0.75),
    domain: smooth(value, 0.61, 0.82),
    exit: smooth(value, 0.84, 0.99),
  };
}
