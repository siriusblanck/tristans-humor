import Link from "next/link";

/** Our own 404, so Next's built-in page (and its Arial font stack) never shows. */
export default function NotFound() {
  return (
    <main className="error-screen">
      <p className="eyebrow">Hog Wumbia</p>
      <h1>No owl here.</h1>
      <p>This page doesn&apos;t exist. An owl may have flown off with it.</p>
      <div><Link href="/">Back to start</Link></div>
    </main>
  );
}
