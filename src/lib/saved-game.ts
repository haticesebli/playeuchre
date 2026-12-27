import type { GameState } from "@/lib/euchre";

// Bump the version whenever GameState changes shape, so old saves are ignored.
export const SAVE_KEY = "euchre-game-v1";

function looksLikeGame(value: unknown): value is GameState {
  if (typeof value !== "object" || value === null) return false;
  const s = value as Partial<GameState>;
  return (
    typeof s.phase === "string" &&
    typeof s.turn === "number" &&
    typeof s.dealer === "number" &&
    typeof s.upcard === "object" &&
    s.upcard !== null &&
    Array.isArray(s.hands) &&
    s.hands.length === 4 &&
    s.hands.every(Array.isArray) &&
    Array.isArray(s.trick) &&
    Array.isArray(s.says) &&
    Array.isArray(s.score) &&
    Array.isArray(s.tricks)
  );
}

/** The game in progress on this device, or null if there is none that can be used. */
export function loadGame(): GameState | null {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(SAVE_KEY) ?? "null");
    return looksLikeGame(value) ? value : null;
  } catch {
    return null;
  }
}

export function saveGame(state: GameState): void {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // Storage is blocked or full: the game still plays, it just is not remembered.
  }
}
