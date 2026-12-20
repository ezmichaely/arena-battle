"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CHARS, CHAR_ORDER, randomName, skillCostRange } from "@/lib/game";
import type { Fighter, HitEvent, LogEntry } from "@/lib/game";
import { useGame } from "@/lib/useGame";


const pct = (v: number, max: number) => Math.max(0, Math.min(100, (v / max) * 100));

function Bar({ value, max, tone }: { value: number; max: number; tone: "hp" | "mp" | "ehp" | "emp" }) {
  return (
    <div className={`modern-bar bar-${tone}`}>
      <span style={{ width: `${pct(value, max)}%` }} />
    </div>
  );
}

function FighterPanel({
  f,
  variant,
  hit,
  emblem,
}: {
  f: Fighter;
  variant: "player" | "enemy";
  hit?: HitEvent | null;
  emblem?: string;
}) {
  const isPlayer = variant === "player";
  return (
    <div className={`modern-card modern-fighter ${isPlayer ? "is-player" : "is-enemy"}`}>
      {hit && hit.target === variant && (
        <span key={hit.id} className={`dmg-pop kind-${hit.kind}`}>
          {hit.kind === "miss" ? "MISS" : `-${hit.amount}`}
          <small>{hit.label}</small>
        </span>
      )}
      <div className="modern-fighter-head">
        <span className="modern-avatar">{emblem ?? f.emblem}</span>
        <div>
          <p className="modern-fighter-name">{f.name}</p>
          <p className="modern-fighter-role">{isPlayer ? `Challenger · ${f.title}` : "Arena Champion"}</p>
        </div>
      </div>

      <div className="modern-statline">
        <span className="modern-statlabel">HP</span>
        <Bar value={f.hp} max={f.maxHp} tone={isPlayer ? "hp" : "ehp"} />
        <b>
          {Math.max(0, f.hp)}/{f.maxHp}
        </b>
      </div>
      <div className="modern-statline">
        <span className="modern-statlabel">MP</span>
        <Bar value={f.mp} max={f.maxMp} tone={isPlayer ? "mp" : "emp"} />
        <b>
          {Math.max(0, f.mp)}/{f.maxMp}
        </b>
      </div>

      <div className="modern-chips">
        <span>STR {f.str}</span>
        <span>AGI {f.agi}</span>
        <span>INT {f.int}</span>
        <span>VIT {f.vit}</span>
      </div>
      <p className="modern-skill">◆ {f.skills.join(" · ")}</p>
    </div>
  );
}

const TONE_CLASS: Record<LogEntry["tone"], string> = {
  system: "tone-system",
  player: "tone-player",
  enemy: "tone-enemy",
  crit: "tone-crit",
  miss: "tone-miss",
  skill: "tone-skill",
  error: "tone-error",
};

export default function ModernGame() {
  const { state, dispatch } = useGame();
  const router = useRouter();
  const [name, setName] = useState("");
  useEffect(() => {
    if (state.screen === "naming") setName((n) => n || randomName());
  }, [state.screen]);
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [state.log.length]);

  const { player, enemy } = state;

  const screen = (() => {
    switch (state.screen) {
      case "title":
        return (
          <section className="modern-hero">
            <p className="modern-eyebrow">A COLLEGE CLASSIC, REBORN</p>
            <h1 className="modern-hero-title">
              ARENA
              <span>BATTLE</span>
            </h1>
            <p className="modern-hero-sub">Text-based arena combat. Now with a face.</p>
            <div className="modern-actions">
              <button type="button" className="modern-btn modern-btn-primary" onClick={() => dispatch({ type: "NAV", screen: "start" })}>
                Enter the Arena
              </button>
              <button type="button" className="modern-btn" onClick={() => dispatch({ type: "NAV", screen: "credits" })}>
                Credits
              </button>
              <button type="button" className="modern-btn modern-btn-ghost" onClick={() => router.push("/")}>
                Exit
              </button>
            </div>
            <div className="modern-enemy-strip">
              <span>🥊 FIST MASTER</span>
              <span>🗡️ MIRAGE LANCER</span>
              <span>⚔️ DUEL MASTER</span>
            </div>
          </section>
        );

      case "credits":
        return (
          <section className="modern-panel">
            <p className="modern-eyebrow">CREDITS</p>
            <h2>Arena Battle</h2>
            <ul className="modern-credit-list">
              <li><span>Original game</span><b>Ez Michael T. Yucor</b></li>
              <li><span>Course</span><b>ITS 144 - Programming 2</b></li>
              <li><span>School</span><b>Negros Oriental State University</b></li>
              <li><span>Instructor</span><b>Mr. Neil Ian Uy</b></li>
              <li><span>Originally built</span><b>2018 · C++</b></li>
              <li><span>This version</span><b>Next.js · TypeScript</b></li>
            </ul>
            <button type="button" className="modern-btn" onClick={() => dispatch({ type: "NAV", screen: "title" })}>
              Back
            </button>
          </section>
        );

      case "start":
        return (
          <section className="modern-panel modern-center">
            <p className="modern-eyebrow">START MENU</p>
            <h2>Ready to bleed?</h2>
            <p className="modern-muted">Name your fighter, choose a class, then face a challenger.</p>
            <div className="modern-actions">
              <button type="button" className="modern-btn modern-btn-primary" onClick={() => dispatch({ type: "NAV", screen: "naming" })}>
                Start
              </button>
              <button type="button" className="modern-btn" onClick={() => dispatch({ type: "NAV", screen: "title" })}>
                Back
              </button>
            </div>
          </section>
        );

      case "naming":
        return (
          <section className="modern-panel modern-center modern-naming">
            <p className="modern-eyebrow">CHARACTER CREATION</p>
            <h2>What do they chant when you enter?</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                dispatch({ type: "SUBMIT_NAME", name });
              }}
            >
              <input
                className="modern-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={9}
                placeholder="Your name"
                autoFocus
                onFocus={(e) => e.currentTarget.select()}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                enterKeyHint="go"
                aria-label="Character name"
              />
              <p className={`modern-hint${state.notice ? " is-error" : ""}`}>
                {state.notice ?? "Random name picked. Type to change it (4-9 characters)"}
              </p>
              <button type="submit" className="modern-btn modern-btn-primary" disabled={!name.trim()}>
                Continue
              </button>
            </form>
          </section>
        );

      case "select":
        return (
          <section className="modern-panel modern-center">
            <p className="modern-eyebrow">CHOOSE YOUR FIGHTER</p>
            <h2>Who steps into the arena?</h2>
            <div className="modern-select-grid">
              {CHAR_ORDER.map((id) => {
                const c = CHARS[id];
                const { str, agi, int, vit } = c.stats;
                return (
                  <button
                    key={id}
                    type="button"
                    className="modern-card modern-select-card"
                    onClick={() => dispatch({ type: "SELECT_CHAR", id })}
                  >
                    <span className="modern-avatar">{c.emblem}</span>
                    <b>{c.title}</b>
                    <small>{c.tagline}</small>
                    <span className="modern-chips">
                      <span>STR {str}</span>
                      <span>AGI {agi}</span>
                      <span>INT {int}</span>
                      <span>VIT {vit}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="modern-actions">
              <button type="button" className="modern-btn modern-btn-ghost" onClick={() => dispatch({ type: "NAV", screen: "naming" })}>
                Back
              </button>
            </div>
          </section>
        );

      case "battlemenu":
        return player ? (
          <section className="modern-panel">
            <p className="modern-eyebrow">BATTLE MENU</p>
            <h2>Your fighter is ready</h2>
            <div className="modern-split">
              <FighterPanel f={player} variant="player" />
              <div className="modern-side">
                <h3>Skills</h3>
                <ul className="modern-skill-list">
                  {player.skills.map((s, i) => (
                    <li key={s}>
                      <span>{i + 1}</span> {s}
                    </li>
                  ))}
                </ul>
                <div className="modern-actions modern-actions-col">
                  <button type="button" className="modern-btn modern-btn-primary" onClick={() => dispatch({ type: "ROLL_ENEMY" })}>
                    Enter the Arena
                  </button>
                  <button type="button" className="modern-btn" onClick={() => dispatch({ type: "NAV", screen: "start" })}>
                    Back
                  </button>
                </div>
              </div>
            </div>
          </section>
        ) : null;

      case "arena":
        return enemy ? (
          <section className="modern-panel modern-center">
            <p className="modern-eyebrow">A CHALLENGER APPROACHES</p>
            <div className="modern-emblem">{enemy.emblem}</div>
            <h2 className="modern-challenger-name">{enemy.name}</h2>
            <p className="modern-muted">{CHARS[enemy.id].tagline}</p>
            <div className="modern-arena-card">
              <FighterPanel f={enemy} variant="enemy" emblem={enemy.emblem} />
            </div>
            <div className="modern-actions">
              <button type="button" className="modern-btn modern-btn-primary" onClick={() => dispatch({ type: "ACCEPT_FIGHT" })}>
                Accept Fight
              </button>
              <button type="button" className="modern-btn" onClick={() => dispatch({ type: "DECLINE_FIGHT" })}>
                Another Challenger
              </button>
              <button type="button" className="modern-btn modern-btn-ghost" onClick={() => dispatch({ type: "NAV", screen: "battlemenu" })}>
                Back
              </button>
            </div>
          </section>
        ) : null;

      case "intro":
        return (
          <section className="modern-intro">
            {state.introStage === "vs" && player && enemy && (
              <div className="modern-vs" key="vs">
                <div className="modern-vs-side">
                  <span className="modern-vs-label">CHALLENGER</span>
                  <span className="modern-vs-name">{player.name}</span>
                </div>
                <div className="modern-vs-mid">VS</div>
                <div className="modern-vs-side is-right">
                  <span className="modern-vs-label">CHAMPION</span>
                  <span className="modern-vs-name">{enemy.name}</span>
                </div>
              </div>
            )}
            {state.introStage === "start" && <div className="modern-bigtext" key="start">BATTLE START</div>}
            {(state.introStage === "3" || state.introStage === "2" || state.introStage === "1") && (
              <div className="modern-countdown" key={state.introStage}>
                {state.introStage}
              </div>
            )}
            {state.introStage === "fight" && (
              <div className="modern-bigtext is-fight" key="fight">
                FIGHT!
              </div>
            )}
          </section>
        );

      case "battle":
        return player && enemy ? (
          <section className="modern-battle">
            <div className="modern-duel">
              <FighterPanel f={player} variant="player" hit={state.hit} />
              <div className={`modern-turn ${state.turn === "enemy" ? "is-enemy" : ""}`}>
                {state.turn === "player" ? "YOUR TURN" : "ENEMY'S TURN…"}
              </div>
              <FighterPanel f={enemy} variant="enemy" hit={state.hit} emblem={enemy.emblem} />
            </div>

            <div className="modern-card modern-log" ref={logRef} aria-live="polite">
              {state.log.map((e) => (
                <p key={e.id} className={TONE_CLASS[e.tone]}>
                  {e.text}
                </p>
              ))}
            </div>

            <div className="modern-actionbar">
              <button
                type="button"
                className="modern-btn modern-action"
                disabled={state.turn !== "player"}
                onClick={() => dispatch({ type: "PLAYER_PHYSICAL" })}
              >
                <b>Physical Attack</b>
                <small>random hit · free</small>
              </button>
              <button
                type="button"
                className="modern-btn modern-action"
                disabled={state.turn !== "player"}
                onClick={() => dispatch({ type: "PLAYER_SKILL" })}
              >
                <b>Skill Attack</b>
                <small>random skill · {skillCostRange(player)} MP</small>
              </button>
              <button
                type="button"
                className="modern-btn modern-action is-danger"
                disabled={state.turn !== "player"}
                onClick={() => dispatch({ type: "SURRENDER" })}
              >
                <b>Surrender</b>
                <small>live to fight another day</small>
              </button>
            </div>
          </section>
        ) : null;

      case "win":
      case "lose": {
        const won = state.screen === "win";
        return (
          <section className={`modern-result ${won ? "is-win" : "is-lose"}`}>
            <p className="modern-eyebrow">{won ? "ARENA CLEARED" : "YOU HAVE FALLEN"}</p>
            <h2>{won ? "VICTORY" : "DEFEAT"}</h2>
            <p className="modern-muted">
              {won ? `You defeated ${enemy?.name ?? "the champion"}.` : `${enemy?.name ?? "The champion"} bested you this time.`}
            </p>
            <button type="button" className="modern-btn modern-btn-primary" onClick={() => dispatch({ type: "CONTINUE" })}>
              Continue
            </button>
          </section>
        );
      }

      case "playagain":
        return (
          <section className="modern-panel modern-center">
            <p className="modern-eyebrow">THE CROWD GOES QUIET</p>
            <h2>Run it back?</h2>
            <div className="modern-actions">
              <button type="button" className="modern-btn modern-btn-primary" onClick={() => dispatch({ type: "PLAY_AGAIN", yes: true })}>
                Yes, fight again
              </button>
              <button type="button" className="modern-btn" onClick={() => dispatch({ type: "PLAY_AGAIN", yes: false })}>
                No, I'm done
              </button>
            </div>
          </section>
        );

      case "gameover":
        return (
          <section className="modern-panel modern-center">
            <p className="modern-eyebrow">THE END</p>
            <h2 className="modern-gameover">GAME OVER</h2>
            <p className="modern-muted">Thanks for playing. The arena never sleeps.</p>
            <button type="button" className="modern-btn modern-btn-primary" onClick={() => dispatch({ type: "BACK_TO_TITLE" })}>
              Return to Title
            </button>
          </section>
        );
    }
  })();

  return (
    <main className="modern">
      <div className="modern-inner">
        <header className="modern-header">
          <button type="button" className="modern-wordmark" onClick={() => dispatch({ type: "BACK_TO_TITLE" })}>
            ARENA BATTLE
          </button>
          <div className="modern-header-right">
            <span className="modern-version">v2 · modern</span>
            <Link href="/" className="modern-home">
              ← all versions
            </Link>
          </div>
        </header>
        {screen}
      </div>
    </main>
  );
}
