// Arena Battle game engine.
// Faithful port of ARENA BATTLE (YUCOR).cpp: same stats, same formulas,
// same flow. Original quirks that were clearly bugs are fixed and marked.

export type Tone = "system" | "player" | "enemy" | "crit" | "miss" | "skill" | "error";

export type LogEntry = { id: number; text: string; tone: Tone };

export type HitKind = "normal" | "double" | "crit" | "miss" | "skill";

export type HitEvent = {
  id: number;
  target: "player" | "enemy";
  amount: number;
  kind: HitKind;
  label: string;
};

export type Fighter = {
  name: string;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  str: number;
  agi: number;
  int: number;
  vit: number;
  dmg1: number;
  dmg2: number;
  dmg3: number;
  skillName: string;
};

export type Player = Fighter & { skills: string[] };

export type EnemyId = "fist" | "mirage" | "duel";

export type Enemy = Fighter & { id: EnemyId; emblem: string };

export type Screen =
  | "title"
  | "credits"
  | "start"
  | "naming"
  | "battlemenu"
  | "arena"
  | "intro"
  | "battle"
  | "win"
  | "lose"
  | "playagain"
  | "gameover";

export type IntroStage = "vs" | "start" | "3" | "2" | "1" | "fight";

export type GameState = {
  screen: Screen;
  player: Player | null;
  enemy: Enemy | null;
  log: LogEntry[];
  seq: number;
  introStage: IntroStage;
  turn: "player" | "enemy";
  hit: HitEvent | null;
  notice: string | null;
};

export type Action =
  | { type: "NAV"; screen: Screen }
  | { type: "EXIT" }
  | { type: "BACK_TO_TITLE" }
  | { type: "SUBMIT_NAME"; name: string }
  | { type: "ROLL_ENEMY" }
  | { type: "DECLINE_FIGHT" }
  | { type: "ACCEPT_FIGHT" }
  | { type: "ADVANCE_INTRO" }
  | { type: "PLAYER_PHYSICAL" }
  | { type: "PLAYER_SKILL" }
  | { type: "SURRENDER" }
  | { type: "ENEMY_TURN" }
  | { type: "CONTINUE" }
  | { type: "PLAY_AGAIN"; yes: boolean };

// ---------------------------------------------------------------- random

const rnd = (n: number) => Math.floor(Math.random() * n); // C++ rand() % n
const roll100 = () => 1 + rnd(100);

// ---------------------------------------------------------------- stats

export const PLAYER_STATS = { str: 27, agi: 26, int: 23, vit: 25 };

export const PLAYER_SKILLS = ["CLEAVING STRIKE", "ASSASSINATE", "ENFLAME"] as const;

// MP cost of a skill: int MP -= 2.5 * inte (C++ truncates toward zero)
export const skillCost = (f: Fighter) => Math.trunc(2.5 * f.int);

const derive = (str: number, agi: number, int: number, vit: number) => ({
  maxHp: 5 * (str + vit),
  maxMp: 5 * (agi + int),
  dmg1: Math.trunc((str + int + agi + vit) / 4),
  dmg3: Math.trunc((str + int + agi) / 3),
});

export function makePlayer(name: string): Player {
  const { str, agi, int, vit } = PLAYER_STATS;
  const d = derive(str, agi, int, vit);
  const dmg2 = Math.trunc((str + int + agi + vit) / 4);
  return {
    name,
    hp: d.maxHp,
    maxHp: d.maxHp,
    mp: d.maxMp,
    maxMp: d.maxMp,
    str, agi, int, vit,
    dmg1: d.dmg1,
    dmg2,
    dmg3: d.dmg3,
    skillName: PLAYER_SKILLS[0],
    skills: [...PLAYER_SKILLS],
  };
}

type EnemyDef = {
  name: string;
  emblem: string;
  str: number;
  agi: number;
  int: number;
  vit: number;
  skill: string;
  // The original used a different dmg2 formula per enemy; preserved exactly.
  dmg2: (s: { str: number; agi: number; int: number; vit: number }) => number;
};

const ENEMY_DEFS: Record<EnemyId, EnemyDef> = {
  fist: {
    name: "FIST MASTER",
    emblem: "🥊",
    str: 32, agi: 27, int: 25, vit: 20,
    skill: "CHAIN DRIVE",
    dmg2: ({ str, int, vit }) => Math.trunc((str + int + vit) / 3),
  },
  mirage: {
    name: "MIRAGE LANCER",
    emblem: "🗡️",
    str: 30, agi: 30, int: 25, vit: 24,
    skill: "HARSH STRIKE",
    dmg2: ({ str, agi, vit }) => Math.trunc((str + agi + vit) / 3),
  },
  duel: {
    name: "DUEL MASTER",
    emblem: "⚔️",
    str: 26, agi: 26, int: 26, vit: 16,
    skill: "POWER SLASH",
    dmg2: ({ int, agi, vit }) => Math.trunc((int + agi + vit) / 3),
  },
};

export const ENEMY_ORDER: EnemyId[] = ["fist", "mirage", "duel"];

export function makeEnemy(id: EnemyId): Enemy {
  const def = ENEMY_DEFS[id];
  const { str, agi, int, vit } = def;
  const d = derive(str, agi, int, vit);
  const dmg2 = def.dmg2({ str, agi, int, vit });
  return {
    id,
    name: def.name,
    emblem: def.emblem,
    hp: d.maxHp,
    maxHp: d.maxHp,
    mp: d.maxMp,
    maxMp: d.maxMp,
    str, agi, int, vit,
    dmg1: d.dmg1,
    dmg2,
    dmg3: d.dmg3,
    skillName: def.skill,
  };
}

// ---------------------------------------------------------------- damage

const physicalBase = (f: Fighter) => Math.trunc((f.dmg2 + f.dmg3) / 2);

export function playerPhysical(p: Player): { dmg: number; kind: HitKind; label: string } {
  const roll = roll100();
  const base = physicalBase(p);
  if (roll <= 40) return { dmg: base, kind: "normal", label: "NORMAL HIT" };
  if (roll <= 60) return { dmg: 2 * base, kind: "double", label: "DOUBLE HIT" };
  if (roll <= 80) return { dmg: Math.trunc(2.2 * base), kind: "crit", label: "CRITICAL STRIKE" };
  return { dmg: 0, kind: "miss", label: "MISS" };
}

export function playerSkill(p: Player): { dmg: number; name: string } {
  const idx = rnd(3);
  const name = PLAYER_SKILLS[idx];
  const stat = idx === 0 ? p.str : idx === 1 ? p.agi : p.int;
  return { dmg: stat + rnd(p.dmg3), name };
}

function enemyMove(e: Enemy): { dmg: number; kind: HitKind; label: string } {
  for (let guard = 0; guard < 50; guard++) {
    const roll = roll100();
    if (roll <= 40) {
      // Original: OUT of MANA -> retry the whole enemy turn.
      if (e.mp < e.int) continue;
      return { dmg: e.dmg1 + rnd(e.dmg2), kind: "skill", label: e.skillName };
    }
    const base = physicalBase(e);
    if (roll <= 55) return { dmg: 0, kind: "miss", label: "MISS" };
    if (roll <= 70) return { dmg: Math.trunc(2.4 * base), kind: "crit", label: "CRITICAL STRIKE" };
    if (roll <= 85) return { dmg: 2 * base, kind: "double", label: "DOUBLE HIT" };
    return { dmg: base, kind: "normal", label: "NORMAL HIT" };
  }
  return { dmg: physicalBase(e), kind: "normal", label: "NORMAL HIT" };
}

// ---------------------------------------------------------------- state

export const initialState: GameState = {
  screen: "title",
  player: null,
  enemy: null,
  log: [],
  seq: 1,
  introStage: "vs",
  turn: "player",
  hit: null,
  notice: null,
};

const MAX_LOG = 60;

function pushLog(state: GameState, entries: { text: string; tone: Tone }[]) {
  const log = [...state.log];
  let seq = state.seq;
  for (const e of entries) log.push({ id: seq++, ...e });
  state.log = log.slice(-MAX_LOG);
  state.seq = seq;
}

function pushHit(state: GameState, hit: Omit<HitEvent, "id">) {
  state.hit = { id: state.seq++, ...hit };
}

const clone = (s: GameState): GameState => ({
  ...s,
  log: [...s.log],
  player: s.player ? { ...s.player } : null,
  enemy: s.enemy ? { ...s.enemy } : null,
});

const clampHp = (hp: number) => Math.max(0, hp);

export function reducer(state: GameState, action: Action): GameState {
  const s = clone(state);
  s.notice = null;

  switch (action.type) {
    case "NAV":
      s.screen = action.screen;
      return s;

    case "EXIT":
      s.screen = "gameover";
      return s;

    case "BACK_TO_TITLE":
      return { ...initialState, seq: s.seq };

    case "SUBMIT_NAME": {
      const name = action.name.trim();
      if (name.length < 4 || name.length > 9) {
        s.notice = "Name must contains 4-9 characters!";
        return s;
      }
      s.player = makePlayer(name);
      s.screen = "battlemenu";
      return s;
    }

    case "ROLL_ENEMY":
    case "DECLINE_FIGHT": {
      const id = ENEMY_ORDER[rnd(ENEMY_ORDER.length)];
      s.enemy = makeEnemy(id);
      s.screen = "arena";
      return s;
    }

    case "ACCEPT_FIGHT":
      s.screen = "intro";
      s.introStage = "vs";
      return s;

    case "ADVANCE_INTRO": {
      const order: IntroStage[] = ["vs", "start", "3", "2", "1", "fight"];
      const idx = order.indexOf(s.introStage);
      if (idx === order.length - 1) {
        s.screen = "battle";
        s.turn = "player";
      } else {
        s.introStage = order[idx + 1];
      }
      return s;
    }

    case "PLAYER_PHYSICAL": {
      if (!s.player || !s.enemy) return s;
      const r = playerPhysical(s.player);
      s.enemy.hp = clampHp(s.enemy.hp - r.dmg);
      pushHit(s, { target: "enemy", amount: r.dmg, kind: r.kind, label: r.label });
      pushLog(s, [
        {
          text:
            r.kind === "miss"
              ? `You MISSED!`
              : `${r.label} executed! ${s.enemy.name} took ${r.dmg} damage.`,
          tone: r.kind === "miss" ? "miss" : r.kind === "crit" ? "crit" : "player",
        },
      ]);
      if (s.enemy.hp < 1) {
        s.screen = "win";
      } else {
        s.turn = "enemy";
      }
      return s;
    }

    case "PLAYER_SKILL": {
      if (!s.player || !s.enemy) return s;
      const cost = skillCost(s.player);
      if (s.player.mp < s.player.int) {
        pushLog(s, [{ text: "OUT OF MANA!", tone: "error" }]);
        return s;
      }
      const r = playerSkill(s.player);
      s.player.mp -= cost;
      s.enemy.hp = clampHp(s.enemy.hp - r.dmg);
      pushHit(s, { target: "enemy", amount: r.dmg, kind: "skill", label: r.name });
      pushLog(s, [{ text: `${r.name} executed! ${s.enemy.name} took ${r.dmg} damage.`, tone: "skill" }]);
      if (s.enemy.hp < 1) {
        s.screen = "win";
      } else {
        s.turn = "enemy";
      }
      return s;
    }

    case "ENEMY_TURN": {
      if (!s.player || !s.enemy) return s;
      const r = enemyMove(s.enemy);
      if (r.kind === "skill") s.enemy.mp -= skillCost(s.enemy);
      s.player.hp = clampHp(s.player.hp - r.dmg);
      pushHit(s, { target: "player", amount: r.dmg, kind: r.kind, label: r.label });
      pushLog(s, [
        {
          text:
            r.kind === "miss"
              ? `${s.enemy.name} MISSED!`
              : `${s.enemy.name} used ${r.label}! You took ${r.dmg} damage.`,
          tone: r.kind === "miss" ? "miss" : r.kind === "crit" ? "crit" : "enemy",
        },
      ]);
      if (s.player.hp < 1) {
        s.screen = "lose";
      } else {
        s.turn = "player";
      }
      return s;
    }

    case "SURRENDER": {
      pushLog(s, [{ text: "YOU SURRENDER!", tone: "system" }]);
      s.screen = "playagain";
      return s;
    }

    case "CONTINUE":
      if (s.screen === "win" || s.screen === "lose") s.screen = "playagain";
      return s;

    case "PLAY_AGAIN": {
      if (action.yes) {
        if (s.player) {
          s.player.hp = s.player.maxHp;
          s.player.mp = s.player.maxMp;
        }
        if (s.enemy) {
          s.enemy.hp = s.enemy.maxHp;
          s.enemy.mp = s.enemy.maxMp;
        }
        s.screen = "battlemenu";
        s.turn = "player";
      } else {
        s.screen = "gameover";
      }
      return s;
    }

    default:
      return s;
  }
}

// ---------------------------------------------------------------- names

const NAME_POOL = [
  "BLAZE", "VIPER", "RAVEN", "TITAN", "GHOST", "STORM", "NOVA", "FALCON",
  "RONIN", "COBRA", "ZENITH", "HAVOC", "ORION", "REAPER", "SPARTAN", "KRAKEN",
];

/** Random default fighter name, always 4-9 characters. */
export function randomName(): string {
  return NAME_POOL[rnd(NAME_POOL.length)];
}
