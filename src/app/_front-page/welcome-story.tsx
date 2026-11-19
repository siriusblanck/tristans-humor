import { Seal } from "./art";
import { WELCOME_STORAGE_KEY } from "./boot-script";
import type { Timing } from "./delivery-choreography";
import styles from "./welcome.module.css";

export const WELCOME_KEY = WELCOME_STORAGE_KEY;
/** Reading time after each line before the next one rises in. */
export const LINE_GAP_MS = 650;
/** A short breath after the text before Enter appears. */
export const ENTER_DELAY_MS = 450;
/** Idle wait for Enter. Enter, Skip or a click anywhere releases it early. */
const ENTER_IDLE_MS = 60_000;

const RISE: Keyframe[] = [{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }];
// Individual `translate`/`scale` leave `transform` free for the button's hover lift.
const ENTER_IN: Keyframe[] = [
  { opacity: 0, translate: "0 12px", scale: "0.94", letterSpacing: "0.45em" },
  { opacity: 1, translate: "0 0", scale: "1", letterSpacing: "0.2em" },
];
const FADE_OUT: Keyframe[] = [{ opacity: 1 }, { opacity: 0 }];

/** Each line rises in with a reading pause. Returns false once Skip is pressed. */
async function revealLines(lines: HTMLElement[], timing: Timing, skipping: () => boolean): Promise<boolean> {
  for (const line of lines) {
    if (skipping()) return false;
    await timing.animate(line, RISE, 520, "ease-out");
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

/** The welcome reads in line by line, then waits for Enter before the owl brings the prompt. */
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

interface WelcomeStoryProps {
  rootRef: React.RefObject<HTMLDivElement | null>;
  onEnter: () => void;
}

export default function WelcomeStory({ rootRef, onEnter }: WelcomeStoryProps) {
  return <div ref={rootRef} className={styles.welcome} hidden tabIndex={-1}>
    <div className={styles.backdrop} aria-hidden="true" />
    <div className={styles.panel}>
      <span data-welcome-line className={styles.seal} aria-hidden="true"><Seal size={48}/></span>
      <h2 data-welcome-line className={styles.title}>Welcome to <em>Hog Wumbia</em>,</h2>
      <p data-welcome-line className={styles.lede}>where you may find Voldemort sipping on Joe’s and Hagrid doing PE basketball.</p>
      <p data-welcome-line className={styles.cta}>Reveal this week’s prompt and create a funny Owl Post.</p>
      <button type="button" data-welcome-enter hidden className={styles.enter} onClick={event => { event.stopPropagation(); onEnter(); }}>Enter</button>
    </div>
  </div>;
}
