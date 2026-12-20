// Arena Battle game engine.
// Ported from ARENA BATTLE (YUCOR).cpp, then rebalanced for the web: every
// fighter is playable, and each stat does one job (see "stats" below).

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

export type CharId = "vanguard" | "fist" | "mirage" | "duel";

export type Fighter = {
  id: CharId;
  /** Display name: the typed name for the player, the class title for enemies. */
  name: string;
  /** Class title, e.g. "FIST MASTER". */
  title: string;
  emblem: string;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  str: number;
  agi: number;
  int: number;
  vit: number;
  /** Skill names, for display. */
  skills: string[];
};

export type Player = Fighter;
export type Enemy = Fighter;
export type EnemyId = CharId;

export type Screen =
  | "title"
  | "credits"
  | "start"
  | "naming"
  | "select"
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
  pendingName: string | null;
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
  | { type: "SELECT_CHAR"; id: CharId }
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
//
// STR  -> physical damage
// AGI  -> accuracy (fewer misses) and crit chance
// INT  -> max MP together with AGI; skills that scale on INT hit hardest
// VIT  -> max HP
// Skills have a flat MP cost, so casting is a real trade-off per skill.

type StatKey = "str" | "agi" | "int" | "vit";
type Stats = Record<StatKey, number>;

type SkillDef = {
  name: string;
  stat: StatKey;
  /** Multiplier on the scaling stat. */
  power: number;
  /** Random bonus, 0..spread. */
  spread: number;
  /** Flat MP cost. */
  cost: number;
};

type CharDef = {
  title: string;
  emblem: string;
  tagline: string;
  stats: Stats;
  skills: SkillDef[];
};

export const CHAR_ORDER: CharId[] = ["vanguard", "fist", "mirage", "duel"];

export const CHARS: Record<CharId, CharDef> = {
  vanguard: {
    title: "VANGUARD",
    emblem: "🛡️",
    tagline: "Balanced. The original challenger.",
    stats: { str: 27, agi: 26, int: 23, vit: 25 },
    skills: [
      { name: "CLEAVING STRIKE", stat: "str", power: 1.3, spread: 10, cost: 55 },
      { name: "ASSASSINATE", stat: "agi", power: 1.1, spread: 18, cost: 45 },
      { name: "ENFLAME", stat: "int", power: 1.4, spread: 8, cost: 60 },
    ],
  },
  fist: {
    title: "FIST MASTER",
    emblem: "🥊",
    tagline: "Fists only. No mercy.",
    stats: { str: 31, agi: 24, int: 20, vit: 22 },
    skills: [
      { name: "CHAIN DRIVE", stat: "str", power: 1.2, spread: 12, cost: 50 },
      { name: "SHATTER", stat: "str", power: 1.6, spread: 6, cost: 70 },
      { name: "KNUCKLE BARRAGE", stat: "agi", power: 1.0, spread: 20, cost: 40 },
    ],
  },
  mirage: {
    title: "MIRAGE LANCER",
    emblem: "🗡️",
    tagline: "You can't hit what you can't see.",
    stats: { str: 23, agi: 33, int: 24, vit: 24 },
    skills: [
      { name: "HARSH STRIKE", stat: "agi", power: 1.2, spread: 12, cost: 50 },
      { name: "PHANTOM THRUST", stat: "agi", power: 1.0, spread: 22, cost: 40 },
      { name: "MIRAGE VEIL", stat: "int", power: 1.5, spread: 6, cost: 60 },
    ],
  },
  duel: {
    title: "DUEL MASTER",
    emblem: "⚔️",
    tagline: "One blade. One winner.",
    stats: { str: 23, agi: 25, int: 33, vit: 23 },
    skills: [
      { name: "POWER SLASH", stat: "str", power: 1.4, spread: 10, cost: 45 },
      { name: "ARCANE RIPOSTE", stat: "int", power: 1.3, spread: 12, cost: 35 },
      { name: "FINAL DUEL", stat: "int", power: 1.9, spread: 8, cost: 65 },
    ],
  },
};

const CRIT_MULT = 2.2;

export function makeFighter(id: CharId, name?: string): Fighter {
  const def = CHARS[id];
  const { str, agi, int, vit } = def.stats;
  const maxHp = 9 * vit + 40;
  const maxMp = 5 * (agi + int);
  return {
    id,
    name: name ?? def.title,
    title: def.title,
    emblem: def.emblem,
    hp: maxHp,
    maxHp,
    mp: maxMp,
    maxMp,
    str, agi, int, vit,
    skills: def.skills.map((s) => s.name),
  };
}

const skillDefs = (f: Fighter) => CHARS[f.id].skills;

// ---------------------------------------------------------------- damage

const physicalBase = (f: Fighter) => Math.trunc(0.9 * f.str);

type Move = { dmg: number; kind: HitKind; label: string };

export function physicalAttack(f: Fighter): Move {
  const missPct = Math.max(5, 40 - f.agi);
  const critPct = Math.max(5, f.agi - 6);
  const roll = roll100();
  const base = physicalBase(f);
  if (roll <= missPct) return { dmg: 0, kind: "miss", label: "MISS" };
  if (roll <= missPct + critPct) return { dmg: Math.trunc(CRIT_MULT * base), kind: "crit", label: "CRITICAL STRIKE" };
  if (roll <= missPct + critPct + 20) return { dmg: 2 * base, kind: "double", label: "DOUBLE HIT" };
  return { dmg: base, kind: "normal", label: "NORMAL HIT" };
}

const affordable = (f: Fighter) => skillDefs(f).filter((s) => s.cost <= f.mp);

function castSkill(f: Fighter, def: SkillDef): Move {
  return { dmg: Math.trunc(def.power * f[def.stat]) + rnd(def.spread + 1), kind: "skill", label: def.name };
}

/** Enemy AI: 40% of turns try a skill it can afford, otherwise swing. */
function enemyMove(e: Fighter): Move & { cost: number } {
  if (roll100() <= 40) {
    const pool = affordable(e);
    if (pool.length) {
      const def = pool[rnd(pool.length)];
      return { ...castSkill(e, def), cost: def.cost };
    }
  }
  return { ...physicalAttack(e), cost: 0 };
}

// ---------------------------------------------------------------- state

export const initialState: GameState = {
  screen: "title",
  pendingName: null,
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

function rollEnemy(s: GameState) {
  const pool = CHAR_ORDER.filter((id) => id !== s.player?.id);
  s.enemy = makeFighter(pool[rnd(pool.length)]);
  s.screen = "arena";
}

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
      s.pendingName = name;
      s.screen = "select";
      return s;
    }

    case "SELECT_CHAR":
      s.player = makeFighter(action.id, s.pendingName ?? CHARS[action.id].title);
      s.screen = "battlemenu";
      return s;

    case "ROLL_ENEMY":
    case "DECLINE_FIGHT":
      rollEnemy(s);
      return s;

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
      const r = physicalAttack(s.player);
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
      // The skill button picks at random, but only among skills you can pay for.
      const pool = affordable(s.player);
      if (!pool.length) {
        pushLog(s, [{ text: "OUT OF MANA!", tone: "error" }]);
        return s;
      }
      const def = pool[rnd(pool.length)];
      const r = castSkill(s.player, def);
      s.player.mp -= def.cost;
      s.enemy.hp = clampHp(s.enemy.hp - r.dmg);
      pushHit(s, { target: "enemy", amount: r.dmg, kind: "skill", label: def.name });
      pushLog(s, [{ text: `${def.name} executed! ${s.enemy.name} took ${r.dmg} damage.`, tone: "skill" }]);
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
      s.enemy.mp -= r.cost;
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

/** "35-65" style MP cost range for a fighter's skills, for the UI. */
export function skillCostRange(f: Fighter): string {
  const costs = skillDefs(f).map((s) => s.cost);
  const lo = Math.min(...costs), hi = Math.max(...costs);
  return lo === hi ? `${lo}` : `${lo}-${hi}`;
}
