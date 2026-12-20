"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BATTLE_START_ART,
  FIGHT_ART,
  GAME_OVER_ART,
  LOSE_ART,
  NUM_1,
  NUM_2,
  NUM_3,
  TITLE_ART,
  WIN_ART,
} from "@/lib/ascii";
import { randomName } from "@/lib/game";
import { CHARS, CHAR_ORDER } from "@/lib/game";
import type { Action, Fighter, LogEntry } from "@/lib/game";
import { useGame } from "@/lib/useGame";

function Art({ lines }: { lines: string[] }) {
  // The original centered every line individually at 80 columns. Reproduce it
  // by centering each line against the widest one.
  const width = Math.max(...lines.map((l) => l.length));
  const centered = lines.map((l) => " ".repeat(Math.floor((width - l.length) / 2)) + l);
  return <pre className="retro-art">{centered.join("\n")}</pre>;
}

type MenuItem = { key: string; label: string; onSelect: () => void; red?: boolean };

function Menu({ items }: { items: MenuItem[] }) {
  return (
    <div className="retro-menu">
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          className={`retro-btn${item.red ? " retro-red" : ""}`}
          onClick={item.onSelect}
        >
          [ {item.key} ] {item.label} [ {item.key} ]
        </button>
      ))}
    </div>
  );
}

function Prompt() {
  return (
    <div className="retro-prompt retro-center">
      <span> &gt;&gt; </span>
      <span className="retro-cursor" aria-hidden="true" />
    </div>
  );
}

function Row({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="retro-row">
      <span>{label}</span>
      <span className="retro-red">||</span>
      <span>{value}</span>
    </div>
  );
}

function StatTable({ title, fighter }: { title: string; fighter: Fighter }) {
  return (
    <div className="retro-box">
      <p className="retro-center retro-red">[ {title} ]</p>
      <Row label="NAME:" value={fighter.name} />
      <Row label="CLASS:" value={fighter.title} />
      <Row label="HEALTH:" value={fighter.maxHp} />
      <Row label="MANA:" value={fighter.maxMp} />
      <Row label="STRENGHT:" value={fighter.str} />
      <Row label="AGILITY:" value={fighter.agi} />
      <Row label="INTELLIGENCE:" value={fighter.int} />
      <Row label="VITALITY:" value={fighter.vit} />
      {fighter.skills.map((s, i) => (
        <Row key={s} label={i === 0 ? "SKILLS:" : ""} value={`[${i + 1}] ${s}`} />
      ))}
    </div>
  );
}

const TONE_CLASS: Record<LogEntry["tone"], string> = {
  system: "",
  player: "retro-tone-player",
  enemy: "retro-tone-enemy",
  crit: "retro-tone-crit",
  miss: "retro-tone-miss",
  skill: "retro-tone-skill",
  error: "retro-tone-enemy",
};

function Log({ entries }: { entries: LogEntry[] }) {
  return (
    <div className="retro-log">
      {entries.map((e) => (
        <p key={e.id} className={TONE_CLASS[e.tone]}>
          &gt; {e.text}
        </p>
      ))}
    </div>
  );
}

export default function RetroGame() {
  const { state, dispatch } = useGame();
  const router = useRouter();
  const [name, setName] = useState("");
  useEffect(() => {
    if (state.screen === "naming") setName((n) => n || randomName());
  }, [state.screen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      const act = (a: Action) => {
        e.preventDefault();
        dispatch(a);
      };
      const k = e.key;
      switch (state.screen) {
        case "title":
          if (k === "1") act({ type: "NAV", screen: "start" });
          if (k === "2") act({ type: "NAV", screen: "credits" });
          if (k === "3") { e.preventDefault(); router.push("/"); }
          break;
        case "credits":
          if (k === "1" || k === "Escape" || k === "Enter") act({ type: "NAV", screen: "title" });
          break;
        case "start":
          if (k === "1") act({ type: "NAV", screen: "naming" });
          if (k === "2") act({ type: "NAV", screen: "title" });
          break;
        case "select":
          if (k >= "1" && k <= String(CHAR_ORDER.length)) act({ type: "SELECT_CHAR", id: CHAR_ORDER[Number(k) - 1] });
          if (k === String(CHAR_ORDER.length + 1)) act({ type: "NAV", screen: "naming" });
          break;
        case "battlemenu":
          if (k === "1") act({ type: "ROLL_ENEMY" });
          if (k === "2") act({ type: "NAV", screen: "start" });
          break;
        case "arena":
          if (k === "1") act({ type: "ACCEPT_FIGHT" });
          if (k === "2") act({ type: "DECLINE_FIGHT" });
          if (k === "3") act({ type: "NAV", screen: "battlemenu" });
          break;
        case "battle":
          if (state.turn === "player") {
            if (k === "1") act({ type: "PLAYER_PHYSICAL" });
            if (k === "2") act({ type: "PLAYER_SKILL" });
            if (k === "3") act({ type: "SURRENDER" });
          }
          break;
        case "win":
        case "lose":
          act({ type: "CONTINUE" });
          break;
        case "playagain":
          if (k === "1") act({ type: "PLAY_AGAIN", yes: true });
          if (k === "2") act({ type: "PLAY_AGAIN", yes: false });
          break;
        case "gameover":
          if (k === "1" || k === "Escape") act({ type: "BACK_TO_TITLE" });
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state.screen, state.turn, dispatch, router]);

  const { player, enemy } = state;

  const screen = (() => {
    switch (state.screen) {
      case "title":
        return (
          <>
            <Art lines={TITLE_ART} />
            <p className="retro-center retro-red">===============[ COPYRIGHTS ]===============</p>
            <div className="retro-center">
              <p>CREATED BY: EZ MICHAEL T. YUCOR</p>
              <p>ITS 144 - PROGRAMMING 2</p>
              <p>NEGROS ORIENTAL STATE UNIVERSITY</p>
              <p>INSTRUCTOR: MR. NEIL IAN UY</p>
            </div>
            <p className="retro-center retro-red">===============[ MAIN MENU ]===============</p>
            <Menu
              items={[
                { key: "1", label: "MENU", onSelect: () => dispatch({ type: "NAV", screen: "start" }) },
                { key: "2", label: "CREDITS", onSelect: () => dispatch({ type: "NAV", screen: "credits" }) },
                { key: "3", label: "EXIT_GAME", red: true, onSelect: () => router.push("/") },
              ]}
            />
            <Prompt />
          </>
        );

      case "credits":
        return (
          <div className="retro-center">
            <p className="retro-red">===============[ CREDITS ]===============</p>
            <p>&nbsp;</p>
            <p>PROJECT in PROGRAMMING 2</p>
            <p>&nbsp;</p>
            <p>EZ MICHAEL YUCOR</p>
            <p>&nbsp;</p>
            <p>ITS 114 A / MWF 7-8AM</p>
            <p>&nbsp;</p>
            <p className="retro-red">=====[ COPYRIGHTS ]=====</p>
            <p>&nbsp;</p>
            <p>Copyright (c) 2018</p>
            <p>All Rights Reserved</p>
            <p>&nbsp;</p>
            <Menu items={[{ key: "1", label: "BACK", onSelect: () => dispatch({ type: "NAV", screen: "title" }) }]} />
            <Prompt />
          </div>
        );

      case "start":
        return (
          <>
            <Art lines={TITLE_ART} />
            <p className="retro-center retro-red">===============[ START MENU ]===============</p>
            <Menu
              items={[
                { key: "1", label: "START", onSelect: () => dispatch({ type: "NAV", screen: "naming" }) },
                { key: "2", label: "BACK", onSelect: () => dispatch({ type: "NAV", screen: "title" }) },
              ]}
            />
            <Prompt />
          </>
        );

      case "naming":
        return (
          <>
            <Art lines={TITLE_ART} />
            <p className="retro-center retro-red">===============[ ENTER NAME ]===============</p>
            <form
              className="retro-center"
              onSubmit={(e) => {
                e.preventDefault();
                dispatch({ type: "SUBMIT_NAME", name });
              }}
            >
              <label>
                <span> &gt;&gt; </span>
                <input
                  className="retro-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={9}
                  autoFocus
                  onFocus={(e) => e.currentTarget.select()}
                  aria-label="Character name"
                />
              </label>
              {state.notice && <p className="retro-red">{state.notice}</p>}
              <p className="retro-dim">(random name picked - type to change, then press ENTER)</p>
            </form>
          </>
        );

      case "select": {
        return (
          <>
            <p className="retro-center retro-red">===============[ CHOOSE FIGHTER ]===============</p>
            {CHAR_ORDER.map((id, i) => {
              const c = CHARS[id];
              const { str, agi, int, vit } = c.stats;
              return (
                <div key={id} className="retro-box">
                  <p className="retro-red">
                    [{i + 1}] {c.title}
                  </p>
                  <p className="retro-dim">{c.tagline}</p>
                  <p>
                    STR {str} AGI {agi} INT {int} VIT {vit}
                  </p>
                </div>
              );
            })}
            <Menu
              items={[
                ...CHAR_ORDER.map((id, i) => ({
                  key: String(i + 1),
                  label: CHARS[id].title,
                  onSelect: () => dispatch({ type: "SELECT_CHAR", id }),
                })),
                { key: String(CHAR_ORDER.length + 1), label: "BACK", onSelect: () => dispatch({ type: "NAV", screen: "naming" }) },
              ]}
            />
            <Prompt />
          </>
        );
      }

      case "battlemenu":
        return player ? (
          <>
            <p className="retro-center retro-red">===============[ BATTLE MENU ]===============</p>
            <StatTable title="PLAYER STATS" fighter={player} />
            <Menu
              items={[
                { key: "1", label: "ARENA", onSelect: () => dispatch({ type: "ROLL_ENEMY" }) },
                { key: "2", label: "BACK", onSelect: () => dispatch({ type: "NAV", screen: "start" }) },
              ]}
            />
            <Prompt />
          </>
        ) : null;

      case "arena":
        return enemy ? (
          <>
            <p className="retro-center retro-red">===============[ CHALLENGER ]===============</p>
            <p className="retro-center">{enemy.name}</p>
            <p className="retro-center">wants to challenge you!</p>
            <StatTable title="ENEMY STATS" fighter={enemy} />
            <p className="retro-center retro-red">==========[ FIGHT ]==========</p>
            <Menu
              items={[
                { key: "1", label: "ACCEPT", onSelect: () => dispatch({ type: "ACCEPT_FIGHT" }) },
                { key: "2", label: "NO", onSelect: () => dispatch({ type: "DECLINE_FIGHT" }) },
                { key: "3", label: "BACK", onSelect: () => dispatch({ type: "NAV", screen: "battlemenu" }) },
              ]}
            />
            <Prompt />
          </>
        ) : null;

      case "intro":
        return (
          <div className="retro-intro">
            {state.introStage === "vs" && player && enemy && (
              <div className="retro-center">
                <p className="retro-red">==========[ ]==========</p>
                <p className="retro-vs">{player.name}</p>
                <p className="retro-red">===== VS =====</p>
                <p className="retro-vs">{enemy.name}</p>
                <p className="retro-red">==========[ ]==========</p>
              </div>
            )}
            {state.introStage === "start" && <Art lines={BATTLE_START_ART} />}
            {state.introStage === "3" && <Art lines={NUM_3} />}
            {state.introStage === "2" && <Art lines={NUM_2} />}
            {state.introStage === "1" && <Art lines={NUM_1} />}
            {state.introStage === "fight" && <Art lines={FIGHT_ART} />}
          </div>
        );

      case "battle":
        return player && enemy ? (
          <>
            <div className="retro-box">
              <p className="retro-center retro-red">[ DUEL STATUS ]</p>
              <div className="retro-row">
                <span>[ {player.name} ]</span>
                <span>||</span>
                <span>[ {enemy.name} ]</span>
              </div>
              <div className="retro-row">
                <span>HP: [ {player.hp} ]</span>
                <span>||</span>
                <span>HP: [ {enemy.hp} ]</span>
              </div>
              <div className="retro-row">
                <span>MP: [ {player.mp} ]</span>
                <span>||</span>
                <span>MP: [ {enemy.mp} ]</span>
              </div>
            </div>
            {state.turn === "player" ? (
              <>
                <p className="retro-center">==========[ YOUR TURN ]==========</p>
                <Menu
                  items={[
                    { key: "1", label: "PHYSICAL ATTACK", onSelect: () => dispatch({ type: "PLAYER_PHYSICAL" }) },
                    { key: "2", label: "SKILL ATTACK", onSelect: () => dispatch({ type: "PLAYER_SKILL" }) },
                    { key: "3", label: "SURRENDER", red: true, onSelect: () => dispatch({ type: "SURRENDER" }) },
                  ]}
                />
              </>
            ) : (
              <p className="retro-center retro-blink">==========[ ENEMY'S TURN ]==========</p>
            )}
            <Log entries={state.log.slice(-8)} />
          </>
        ) : null;

      case "win":
        return (
          <>
            <Art lines={WIN_ART} />
            <p className="retro-center retro-blink">Press any key to continue...</p>
          </>
        );

      case "lose":
        return (
          <>
            <Art lines={LOSE_ART} />
            <p className="retro-center retro-blink">Press any key to continue...</p>
          </>
        );

      case "playagain":
        return (
          <>
            <p className="retro-center retro-red">==========[ PLAY AGAIN? ]==========</p>
            <Menu
              items={[
                { key: "1", label: "YES", onSelect: () => dispatch({ type: "PLAY_AGAIN", yes: true }) },
                { key: "2", label: "NO", onSelect: () => dispatch({ type: "PLAY_AGAIN", yes: false }) },
              ]}
            />
            <Log entries={state.log.slice(-3)} />
            <Prompt />
          </>
        );

      case "gameover":
        return (
          <>
            <Art lines={GAME_OVER_ART} />
            <Menu items={[{ key: "1", label: "RETURN TO TITLE", onSelect: () => dispatch({ type: "BACK_TO_TITLE" }) }]} />
            <Prompt />
          </>
        );
    }
  })();

  return (
    <main className="retro">
      <div className="retro-inner">
        <div className="retro-topbar">
          <Link href="/" className="retro-home">
            [ HOME ]
          </Link>
        </div>
        {screen}
      </div>
    </main>
  );
}
