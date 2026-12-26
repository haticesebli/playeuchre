// Pure Euchre rules engine: no React, no randomness of its own (callers pass rng).

export type Suit = "S" | "H" | "D" | "C";
export interface Card {
  suit: Suit;
  rank: number; // 9..14 (11 J, 12 Q, 13 K, 14 A)
}
export type Team = 0 | 1;
export type Phase = "bid1" | "bid2" | "discard" | "play" | "trickEnd" | "handEnd" | "gameOver";

export const SUITS: Suit[] = ["S", "H", "D", "C"];
export const SUIT_SYMBOL: Record<Suit, string> = { S: "♠", H: "♥", D: "♦", C: "♣" };
export const SUIT_NAME: Record<Suit, string> = {
  S: "Spades",
  H: "Hearts",
  D: "Diamonds",
  C: "Clubs",
};
const PARTNER_SUIT: Record<Suit, Suit> = { S: "C", C: "S", H: "D", D: "H" };
// Seat 0 is the human (south); seats go clockwise. Partners sit across (0 & 2, 1 & 3).
export const PLAYER_NAMES = ["You", "Walt", "Nora", "Earl"];
export const WIN_SCORE = 10;

export const isRed = (suit: Suit) => suit === "H" || suit === "D";
export const cardId = (c: Card) => `${c.suit}${c.rank}`;
export const rankLabel = (rank: number) =>
  rank === 11 ? "J" : rank === 12 ? "Q" : rank === 13 ? "K" : rank === 14 ? "A" : String(rank);
const RANK_NAME: Record<number, string> = { 9: "Nine", 10: "Ten", 11: "Jack", 12: "Queen", 13: "King", 14: "Ace" };
export const cardName = (c: Card) => `${RANK_NAME[c.rank] ?? c.rank} of ${SUIT_NAME[c.suit]}`;
export const teamOf = (player: number): Team => (player % 2 === 0 ? 0 : 1);
export const playerName = (p: number) => PLAYER_NAMES[p] ?? "?";

export const isRightBower = (c: Card, trump: Suit | null) => c.rank === 11 && c.suit === trump;
export const isLeftBower = (c: Card, trump: Suit | null) =>
  trump !== null && c.rank === 11 && c.suit === PARTNER_SUIT[trump];

/** The suit a card belongs to once trump is known: the left bower counts as trump. */
export function effectiveSuit(c: Card, trump: Suit | null): Suit {
  return trump !== null && isLeftBower(c, trump) ? trump : c.suit;
}

/** Strength of a card within a trick. `led` null ranks cards without a led suit. */
export function cardPower(c: Card, trump: Suit | null, led: Suit | null): number {
  if (isRightBower(c, trump)) return 200;
  if (isLeftBower(c, trump)) return 199;
  const suit = effectiveSuit(c, trump);
  if (suit === trump) return 100 + c.rank;
  if (suit === led) return 50 + c.rank;
  return c.rank;
}

export interface Play {
  player: number;
  card: Card;
}

export function legalCards(hand: Card[], trick: Play[], trump: Suit | null): Card[] {
  const first = trick[0];
  if (!first) return hand;
  const led = effectiveSuit(first.card, trump);
  const follow = hand.filter((c) => effectiveSuit(c, trump) === led);
  return follow.length > 0 ? follow : hand;
}

export function trickWinner(trick: Play[], trump: Suit | null): number {
  const first = trick[0];
  if (!first) throw new Error("Empty trick");
  const led = effectiveSuit(first.card, trump);
  let best = first;
  for (const play of trick) {
    if (cardPower(play.card, trump, led) > cardPower(best.card, trump, led)) best = play;
  }
  return best.player;
}

export interface HandResult {
  makerTeam: Team;
  makerTricks: number;
  winnerTeam: Team;
  points: number;
  kind: "made" | "march" | "loner" | "euchre";
}

export function scoreHand(makerTeam: Team, makerTricks: number, alone: boolean): HandResult {
  const other: Team = makerTeam === 0 ? 1 : 0;
  if (makerTricks < 3)
    return { makerTeam, makerTricks, winnerTeam: other, points: 2, kind: "euchre" };
  if (makerTricks < 5) return { makerTeam, makerTricks, winnerTeam: makerTeam, points: 1, kind: "made" };
  return alone
    ? { makerTeam, makerTricks, winnerTeam: makerTeam, points: 4, kind: "loner" }
    : { makerTeam, makerTricks, winnerTeam: makerTeam, points: 2, kind: "march" };
}

export interface GameState {
  hands: Card[][];
  dealer: number;
  turn: number;
  upcard: Card;
  trump: Suit | null;
  maker: number | null;
  alone: boolean;
  trick: Play[];
  trickWinner: number | null;
  tricks: [number, number];
  score: [number, number];
  phase: Phase;
  says: (string | null)[];
  result: HandResult | null;
  notice: string | null;
  handNumber: number;
}

export type Action =
  | { type: "pass" }
  | { type: "order"; alone: boolean }
  | { type: "call"; suit: Suit; alone: boolean }
  | { type: "discard"; card: Card }
  | { type: "play"; card: Card }
  | { type: "collect" }
  | { type: "next" };

export type Rng = () => number;

export const handOf = (s: GameState, p: number): Card[] => s.hands[p] ?? [];
export const sittingOut = (s: GameState): number | null =>
  s.alone && s.maker !== null ? (s.maker + 2) % 4 : null;

function nextActive(s: GameState, p: number): number {
  const next = (p + 1) % 4;
  return next === sittingOut(s) ? (next + 1) % 4 : next;
}

export function buildDeck(): Card[] {
  return SUITS.flatMap((suit) => [9, 10, 11, 12, 13, 14].map((rank) => ({ suit, rank })));
}

function deal(
  dealer: number,
  score: [number, number],
  handNumber: number,
  rng: Rng,
  notice: string | null,
): GameState {
  const deck = buildDeck()
    .map((card) => ({ card, key: rng() }))
    .sort((a, b) => a.key - b.key)
    .map((x) => x.card);
  const upcard = deck[20];
  if (!upcard) throw new Error("Deck too short");
  return {
    hands: [0, 1, 2, 3].map((p) => deck.slice(p * 5, p * 5 + 5)),
    dealer,
    turn: (dealer + 1) % 4,
    upcard,
    trump: null,
    maker: null,
    alone: false,
    trick: [],
    trickWinner: null,
    tricks: [0, 0],
    score,
    phase: "bid1",
    says: [null, null, null, null],
    result: null,
    notice,
    handNumber,
  };
}

export function newGame(rng: Rng): GameState {
  return deal(Math.floor(rng() * 4) % 4, [0, 0], 1, rng, null);
}

function withSay(s: GameState, player: number, text: string): (string | null)[] {
  return s.says.map((v, i) => (i === player ? text : v));
}

function startPlay(s: GameState): GameState {
  return { ...s, phase: "play", turn: nextActive(s, s.dealer), trick: [], trickWinner: null };
}

/** Applies an action. Illegal actions return the state unchanged. */
export function applyAction(s: GameState, action: Action, rng: Rng): GameState {
  const p = s.turn;
  switch (action.type) {
    case "pass": {
      if (s.phase === "bid1") {
        const says = withSay(s, p, "Pass");
        return p === s.dealer
          ? { ...s, says, phase: "bid2", turn: (s.dealer + 1) % 4, notice: null }
          : { ...s, says, turn: (p + 1) % 4, notice: null };
      }
      if (s.phase === "bid2") {
        if (p === s.dealer)
          return deal(
            (s.dealer + 1) % 4,
            s.score,
            s.handNumber + 1,
            rng,
            "Everyone passed — the deal moves on.",
          );
        return { ...s, says: withSay(s, p, "Pass"), turn: (p + 1) % 4 };
      }
      return s;
    }
    case "order": {
      if (s.phase !== "bid1") return s;
      const text = (p === s.dealer ? "I'll pick it up" : "Order it up") + (action.alone ? " — alone!" : "");
      const called: GameState = {
        ...s,
        trump: s.upcard.suit,
        maker: p,
        alone: action.alone,
        says: withSay(s, p, text),
        notice: null,
      };
      // A dealer whose partner goes alone sits the hand out and never picks up.
      if (sittingOut(called) === s.dealer) return startPlay(called);
      return {
        ...called,
        hands: called.hands.map((h, i) => (i === s.dealer ? [...h, s.upcard] : h)),
        phase: "discard",
        turn: s.dealer,
      };
    }
    case "call": {
      if (s.phase !== "bid2" || action.suit === s.upcard.suit) return s;
      const text = SUIT_NAME[action.suit] + (action.alone ? " — alone!" : "");
      return startPlay({
        ...s,
        trump: action.suit,
        maker: p,
        alone: action.alone,
        says: withSay(s, p, text),
      });
    }
    case "discard": {
      if (s.phase !== "discard") return s;
      const id = cardId(action.card);
      if (!handOf(s, p).some((c) => cardId(c) === id)) return s;
      return startPlay({
        ...s,
        hands: s.hands.map((h, i) => (i === p ? h.filter((c) => cardId(c) !== id) : h)),
      });
    }
    case "play": {
      if (s.phase !== "play") return s;
      const id = cardId(action.card);
      if (!legalCards(handOf(s, p), s.trick, s.trump).some((c) => cardId(c) === id)) return s;
      const trick = [...s.trick, { player: p, card: action.card }];
      const hands = s.hands.map((h, i) => (i === p ? h.filter((c) => cardId(c) !== id) : h));
      const players = sittingOut(s) === null ? 4 : 3;
      if (trick.length < players)
        return { ...s, hands, trick, turn: nextActive(s, p), says: [null, null, null, null] };
      return {
        ...s,
        hands,
        trick,
        phase: "trickEnd",
        trickWinner: trickWinner(trick, s.trump),
        says: [null, null, null, null],
      };
    }
    case "collect": {
      if (s.phase !== "trickEnd" || s.trickWinner === null || s.maker === null) return s;
      const winTeam = teamOf(s.trickWinner);
      const tricks: [number, number] = [
        s.tricks[0] + (winTeam === 0 ? 1 : 0),
        s.tricks[1] + (winTeam === 1 ? 1 : 0),
      ];
      if (tricks[0] + tricks[1] < 5)
        return { ...s, tricks, trick: [], trickWinner: null, phase: "play", turn: s.trickWinner };
      const makerTeam = teamOf(s.maker);
      const result = scoreHand(makerTeam, tricks[makerTeam], s.alone);
      const score: [number, number] = [
        s.score[0] + (result.winnerTeam === 0 ? result.points : 0),
        s.score[1] + (result.winnerTeam === 1 ? result.points : 0),
      ];
      const over = score[0] >= WIN_SCORE || score[1] >= WIN_SCORE;
      return {
        ...s,
        tricks,
        score,
        result,
        trick: [],
        trickWinner: null,
        phase: over ? "gameOver" : "handEnd",
      };
    }
    case "next": {
      if (s.phase === "gameOver") return newGame(rng);
      if (s.phase !== "handEnd") return s;
      return deal((s.dealer + 1) % 4, s.score, s.handNumber + 1, rng, null);
    }
  }
}

// ---------- Computer players ----------

function trumpValue(c: Card, trump: Suit): number {
  if (isRightBower(c, trump)) return 3;
  if (isLeftBower(c, trump)) return 2.6;
  if (c.suit !== trump) return c.rank === 14 ? 1 : c.rank === 13 ? 0.3 : 0;
  return c.rank === 14 ? 2.2 : c.rank === 13 ? 1.8 : c.rank === 12 ? 1.6 : c.rank === 10 ? 1.3 : 1.2;
}

const handStrength = (hand: Card[], trump: Suit) =>
  hand.reduce((sum, c) => sum + trumpValue(c, trump), 0);

function lowest(cards: Card[], trump: Suit | null): Card {
  const sorted = [...cards].sort((a, b) => cardPower(a, trump, null) - cardPower(b, trump, null));
  const card = sorted[0];
  if (!card) throw new Error("No cards to choose from");
  return card;
}

export function chooseAction(s: GameState): Action {
  const p = s.turn;
  const hand = handOf(s, p);
  if (s.phase === "bid1") {
    const suit = s.upcard.suit;
    const up = trumpValue(s.upcard, suit);
    const bonus = p === s.dealer ? up * 0.8 : teamOf(p) === teamOf(s.dealer) ? up * 0.4 : -up * 0.5;
    const value = handStrength(hand, suit) + bonus;
    return value >= 6.3 ? { type: "order", alone: value >= 9.8 } : { type: "pass" };
  }
  if (s.phase === "bid2") {
    let best: { suit: Suit; value: number } | null = null;
    for (const suit of SUITS) {
      if (suit === s.upcard.suit) continue;
      const value = handStrength(hand, suit);
      if (!best || value > best.value) best = { suit, value };
    }
    return best && best.value >= 5.8
      ? { type: "call", suit: best.suit, alone: best.value >= 9.8 }
      : { type: "pass" };
  }
  if (s.phase === "discard") {
    const offSuit = hand.filter((c) => effectiveSuit(c, s.trump) !== s.trump);
    const pool = offSuit.length > 0 ? offSuit : hand;
    const count = (c: Card) => pool.filter((o) => o.suit === c.suit).length;
    const sorted = [...pool].sort(
      (a, b) => a.rank - (count(a) === 1 ? 2.5 : 0) - (b.rank - (count(b) === 1 ? 2.5 : 0)),
    );
    return { type: "discard", card: sorted[0] ?? lowest(hand, s.trump) };
  }
  if (s.phase === "play") {
    const legal = legalCards(hand, s.trick, s.trump);
    if (s.trick.length === 0) {
      const onMakerTeam = s.maker !== null && teamOf(s.maker) === teamOf(p);
      const right = legal.find((c) => isRightBower(c, s.trump));
      if (onMakerTeam && right) return { type: "play", card: right };
      const offSuit = legal.filter((c) => effectiveSuit(c, s.trump) !== s.trump);
      const top = [...offSuit].sort((a, b) => b.rank - a.rank)[0];
      return { type: "play", card: top ?? lowest(legal, s.trump) };
    }
    const partnerWinning = teamOf(trickWinner(s.trick, s.trump)) === teamOf(p);
    if (partnerWinning) return { type: "play", card: lowest(legal, s.trump) };
    const winners = legal.filter(
      (card) => trickWinner([...s.trick, { player: p, card }], s.trump) === p,
    );
    return { type: "play", card: lowest(winners.length > 0 ? winners : legal, s.trump) };
  }
  return s.phase === "trickEnd" ? { type: "collect" } : { type: "next" };
}

/** Sorts a hand for display: trump first, then by suit, strongest first. */
export function sortHand(hand: Card[], trump: Suit | null): Card[] {
  const order = (c: Card) => {
    const suit = effectiveSuit(c, trump);
    return suit === trump ? -1 : SUITS.indexOf(suit);
  };
  return [...hand].sort(
    (a, b) => order(a) - order(b) || cardPower(b, trump, null) - cardPower(a, trump, null),
  );
}
