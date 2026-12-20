"use client";

import { useEffect, useReducer } from "react";
import { initialState, reducer, type IntroStage } from "./game";

const INTRO_DELAYS: Record<IntroStage, number> = {
  vs: 1600,
  start: 1300,
  "3": 750,
  "2": 750,
  "1": 750,
  fight: 900,
};

const ENEMY_TURN_DELAY = 950;

export function useGame() {
  const [state, dispatch] = useReducer(reducer, initialState);

  useEffect(() => {
    if (state.screen === "intro") {
      const t = setTimeout(() => dispatch({ type: "ADVANCE_INTRO" }), INTRO_DELAYS[state.introStage]);
      return () => clearTimeout(t);
    }
    if (state.screen === "battle" && state.turn === "enemy") {
      const t = setTimeout(() => dispatch({ type: "ENEMY_TURN" }), ENEMY_TURN_DELAY);
      return () => clearTimeout(t);
    }
  }, [state.screen, state.turn, state.introStage]);

  return { state, dispatch };
}
