import { Fragment } from "react";
import { Seal } from "./art";
import { WELCOME_STORAGE_KEY } from "./boot-script";
import type { Timing } from "./delivery-choreography";
import styles from "./welcome.module.css";

export const WELCOME_KEY = WELCOME_STORAGE_KEY;
/** A short breath after each line is written before the next one starts. */
export const LINE_GAP_MS = 350;
/** A short breath after the text before Enter appears. */
export const ENTER_DELAY_MS = 450;
/** How far apart each letter starts, so the line writes itself left to right. */
export const INK_STAGGER_MS = 17;
const INK_MS = 320;
/** Idle wait for Enter. Enter, Skip or a click anywhere releases it early. */
const ENTER_IDLE_MS = 60_000;

const RISE: Keyframe[] = [{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }];
const SHOW: Keyframe[] = [{ opacity: 0 }, { opacity: 1 }];
const DRAW: Keyframe[] = [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }];
// Individual `translate`/`scale` leave `transform` free for the button's hover lift.
const ENTER_IN: Keyframe[] = [
  { opacity: 0, translate: "0 12px", scale: "0.94", letterSpacing: "0.45em" },
  { opacity: 1, translate: "0 0", scale: "1", letterSpacing: "0.2em" },
];
const FADE_OUT: Keyframe[] = [{ opacity: 1 }, { opacity: 0 }];

/** One letter landing like a quick pen stroke: tilted and blotted, then settling flat. */
export function inkFrames(index: number): Keyframe[] {
  const tilt = (((index * 37) % 11) - 5) * 2; // a varied, repeatable wobble from -10 to 10 degrees
  return [
    { opacity: 0, transform: `translate(-0.08em, 0.1em) rotate(${tilt}deg) scale(1.4)`, filter: "blur(3px)" },
    { opacity: 1, offset: 0.55, filter: "blur(0.6px)" },
    { opacity: 1, transform: "none", filter: "blur(0)" },
  ];
}

/** Writes one line: glyph by glyph where it is split into ink, then draws any pen strokes. */
async function writeLine(line: HTMLElement, timing: Timing): Promise<void> {
  const glyphs = Array.from(line.querySelectorAll<HTMLElement>("[data-ink]"));
  if (glyphs.length === 0) return timing.animate(line, RISE, 520, "ease-out");
  await timing.animate(line, SHOW, 80);
  await Promise.all(glyphs.map((glyph, index) => timing.animate(glyph, inkFrames(index), INK_MS, "cubic-bezier(.2,.7,.3,1)", index * INK_STAGGER_MS)));
  const strokes = Array.from(line.querySelectorAll<SVGElement>("[data-ink-stroke]"));
  await Promise.all(strokes.map(stroke => timing.animate(stroke, DRAW, 650, "ease-in-out")));
}

/** Each line is written with a short pause after it. Returns false once Skip is pressed. */
async function revealLines(lines: HTMLElement[], timing: Timing, skipping: () => boolean): Promise<boolean> {
  for (const line of lines) {
    if (skipping()) return false;
    await writeLine(line, timing);
    await timing.wait(LINE_GAP_MS);
  }
  return !skipping();
}

/** Brings Enter in after the text, then holds until Enter (or Skip) is pressed. */
async function awaitEnter(enter: HTMLButtonElement, timing: Timing, entered: () => boolean, skipping: () => boolean): Promise<void> {
  await timing.wait(ENTER_DELAY_MS);
  if (skipping()) return;
  enter.hidden = false;
  enter.focus({ preventScroll: true });
  await timing.animate(enter, ENTER_IN, 640, "cubic-bezier(.2,.9,.3,1.15)");
  while (!entered() && !skipping()) await timing.wait(ENTER_IDLE_MS);
}

/** The welcome writes itself in line by line, then waits for Enter before the owl brings the prompt. */
export async function playWelcome(root: HTMLElement | null, timing: Timing, entered: () => boolean, skipping: () => boolean): Promise<void> {
  if (!root || skipping()) return;
  const lines = Array.from(root.querySelectorAll<HTMLElement>("[data-welcome-line]"));
  const enter = root.querySelector<HTMLButtonElement>("[data-welcome-enter]");
  root.hidden = false;
  root.focus({ preventScroll: true });
  try {
    if (await revealLines(lines, timing, skipping) && enter) await awaitEnter(enter, timing, entered, skipping);
    if (!skipping()) await Promise.all([...lines, enter].map(element => timing.animate(element, FADE_OUT, 220)));
  } finally {
    if (enter) enter.hidden = true;
    root.hidden = true;
  }
}

interface InkSegment {
  text: string;
  emphasis?: boolean;
}

// Capitals that lean over the next letter lose their kerning in separate boxes, so they
// travel with it: "Wu" in Wumbia, "Vo" in Voldemort.
const INK_UNIT = /[WVTYPF][a-z]|./gu;

/** The pieces of a word that ink in one at a time. */
export function inkUnits(word: string): string[] {
  return word.match(INK_UNIT) ?? [];
}

/** Each word stays whole so lines wrap normally; each piece can then be inked on its own. */
function inkWords(text: string) {
  return text.split(/(\s+)/).map((token, index) => /^\s+$/.test(token) || token === ""
    ? token
    : <span key={index} className={styles.word}>{inkUnits(token).map((glyph, at) => <span key={at} data-ink>{glyph}</span>)}</span>);
}

/** Screen readers get the plain sentence; the split letters are only for the eye. */
function InkText({ segments, swash = false }: { segments: readonly InkSegment[]; swash?: boolean }) {
  return <>
    <span className={styles.srOnly}>{segments.map(segment => segment.text).join("")}</span>
    <span aria-hidden="true">{segments.map((segment, index) => segment.emphasis
      ? <em key={index} className={styles.emphasis}>{inkWords(segment.text)}{swash && <Swash />}</em>
      : <Fragment key={index}>{inkWords(segment.text)}</Fragment>)}</span>
  </>;
}

/** A pen flourish drawn under the name once it has been written. */
function Swash() {
  return <svg className={styles.swash} viewBox="0 0 300 24" preserveAspectRatio="none" aria-hidden="true">
    <path data-ink-stroke pathLength={1} d="M6 15 C 58 6, 112 20, 166 11 S 250 5, 294 13" />
  </svg>;
}

const TITLE: readonly InkSegment[] = [{ text: "Welcome to " }, { text: "Hog Wumbia,", emphasis: true }];
const LEDE: readonly InkSegment[] = [{ text: "where you may find Voldemort sipping on Joe’s and Hagrid doing PE basketball." }];
const CALL: readonly InkSegment[] = [{ text: "Reveal this week’s prompt and create a funny Owl Post." }];

interface WelcomeStoryProps {
  rootRef: React.RefObject<HTMLDivElement | null>;
  onEnter: () => void;
}

export default function WelcomeStory({ rootRef, onEnter }: WelcomeStoryProps) {
  return <div ref={rootRef} className={styles.welcome} hidden tabIndex={-1}>
    <div className={styles.backdrop} aria-hidden="true" />
    <div className={styles.panel}>
      <span data-welcome-line className={styles.seal} aria-hidden="true"><Seal size={48}/></span>
      <h2 data-welcome-line className={styles.title}><InkText segments={TITLE} swash /></h2>
      {/* Starts under the title's comma and runs to the right edge. */}
      <div className={styles.body}>
        <p data-welcome-line className={styles.lede}><InkText segments={LEDE} /></p>
      </div>
      {/* The call to action and Enter travel together, centred below the body. */}
      <div className={styles.action}>
        <p data-welcome-line className={styles.cta}><InkText segments={CALL} /></p>
        <button type="button" data-welcome-enter hidden className={styles.enter} onClick={event => { event.stopPropagation(); onEnter(); }}>Enter</button>
      </div>
    </div>
  </div>;
}
