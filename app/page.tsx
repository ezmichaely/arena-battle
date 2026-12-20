import Link from "next/link";

export default function Home() {
  return (
    <main className="landing">
      <p className="landing-eyebrow">NEGROS ORIENTAL STATE UNIVERSITY · ITS 144</p>
      <h1 className="landing-title">ARENA BATTLE</h1>
      <p className="landing-sub">One 2018 C++ console game. Two ways to play it now.</p>

      <div className="landing-grid">
        <Link href="/retro" className="landing-card is-retro">
          <span className="landing-tag">v1</span>
          <h2>Retro Terminal</h2>
          <p>Faithful to the original: green phosphor, ASCII art, scanlines and all.</p>
          <pre className="landing-preview-retro" aria-hidden="true">
            {`> [1] MENU   [2] CREDITS
> ARENA BATTLE
> HP: [ 260 ] || HP: [ 260 ]
> MP: [ 245 ] || MP: [ 260 ]
> >> _`}
          </pre>
          <span className="landing-cta">Play v1 →</span>
        </Link>

        <Link href="/modern" className="landing-card is-modern">
          <span className="landing-tag">v2</span>
          <h2>Modern Arena</h2>
          <p>The same fight, dressed for 2026: cards, bars, damage popups and drama.</p>
          <div className="landing-preview-modern" aria-hidden="true">
            <div>
              <span>HP</span>
              <i style={{ width: "72%" }} />
            </div>
            <div>
              <span>MP</span>
              <i style={{ width: "48%" }} />
            </div>
            <b>VS</b>
          </div>
          <span className="landing-cta">Play v2 →</span>
        </Link>
      </div>

      <footer className="landing-footer">
        Originally created by Ez Michael T. Yucor · Instructor: Mr. Neil Ian Uy
      </footer>
    </main>
  );
}
