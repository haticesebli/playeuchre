import { describe, expect, it } from "vitest";

import {
  type Card,
  type GameState,
  applyAction,
  cardId,
  chooseAction,
  effectiveSuit,
  legalCards,
  newGame,
  scoreHand,
  trickWinner,
} from "@/lib/euchre";

const c = (suit: Card["suit"], rank: number): Card => ({ suit, rank });

function seeded(seed: number) {
  let x = seed;
  return () => {
    x = (x * 1664525 + 1013904223) % 4294967296;
    return x / 4294967296;
  };
}

describe("Euchre rules", () => {
  it("treats the left bower as a trump card", () => {
    expect(effectiveSuit(c("D", 11), "H")).toBe("H");
    expect(effectiveSuit(c("D", 11), "S")).toBe("D");
  });

  it("ranks right bower over left bower over the ace of trump", () => {
    const trick = [
      { player: 0, card: c("H", 14) },
      { player: 1, card: c("D", 11) },
      { player: 2, card: c("H", 11) },
      { player: 3, card: c("S", 14) },
    ];
    expect(trickWinner(trick, "H")).toBe(2);
    expect(trickWinner(trick.slice(0, 2), "H")).toBe(1);
  });

  it("lets the highest card of the led suit win when no trump is played", () => {
    const trick = [
      { player: 0, card: c("C", 10) },
      { player: 1, card: c("D", 14) },
      { player: 2, card: c("C", 13) },
    ];
    expect(trickWinner(trick, "H")).toBe(2);
  });

  it("forces following suit, with the left bower following trump", () => {
    const hand = [c("D", 11), c("D", 14), c("S", 9)];
    const led = [{ player: 1, card: c("H", 9) }];
    expect(legalCards(hand, led, "H").map(cardId)).toEqual(["D11"]);
    expect(legalCards([c("S", 9), c("C", 9)], led, "H")).toHaveLength(2);
  });

  it("scores hands as 1, 2, 4 and 2 for a euchre", () => {
    expect(scoreHand(0, 3, false)).toMatchObject({ winnerTeam: 0, points: 1 });
    expect(scoreHand(0, 4, true)).toMatchObject({ winnerTeam: 0, points: 1 });
    expect(scoreHand(0, 5, false)).toMatchObject({ winnerTeam: 0, points: 2 });
    expect(scoreHand(0, 5, true)).toMatchObject({ winnerTeam: 0, points: 4 });
    expect(scoreHand(0, 2, false)).toMatchObject({ winnerTeam: 1, points: 2 });
  });

  it("plays complete games to 10 points with five-card hands", () => {
    for (const seed of [1, 7, 42, 99, 2026]) {
      const rng = seeded(seed);
      let s: GameState = newGame(rng);
      expect(s.hands.every((h) => h.length === 5)).toBe(true);
      let steps = 0;
      while (s.phase !== "gameOver") {
        const next = applyAction(s, chooseAction(s), rng);
        expect(next).not.toBe(s);
        if (next.phase === "handEnd") expect(next.tricks[0] + next.tricks[1]).toBe(5);
        s = next;
        expect(++steps).toBeLessThan(20000);
      }
      expect(Math.max(...s.score)).toBeGreaterThanOrEqual(10);
    }
  });
});
