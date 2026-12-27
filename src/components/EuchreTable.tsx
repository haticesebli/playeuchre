import { useEffect, useLayoutEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Crown, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { PlayingCard } from "@/components/PlayingCard";
import { loadGame, saveGame } from "@/lib/saved-game";
import { cn } from "@/lib/utils";
import {
  type Action,
  type GameState,
  SUITS,
  SUIT_NAME,
  SUIT_SYMBOL,
  WIN_SCORE,
  applyAction,
  cardId,
  cardName,
  chooseAction,
  handOf,
  isRed,
  legalCards,
  newGame,
  playerName,
  sittingOut,
  sortHand,
  teamOf,
} from "@/lib/euchre";

const TEAM_NAMES = ["You & Nora", "Walt & Earl"] as const;

function statusText(s: GameState): string {
  const who = playerName(s.turn);
  const mine = s.turn === 0;
  switch (s.phase) {
    case "bid1":
      if (!mine) return `${who} is deciding…`;
      return s.dealer === 0
        ? `Pick up the ${cardName(s.upcard)} and make ${SUIT_NAME[s.upcard.suit]} trump?`
        : `Order ${playerName(s.dealer)} to pick up the ${cardName(s.upcard)}?`;
    case "bid2":
      return mine ? "Name a trump suit, or pass." : `${who} is deciding…`;
    case "discard":
      return mine ? "Tap a card to discard it." : `${who} picks up the card…`;
    case "play":
      if (!mine) return `${who} to play…`;
      return s.trick.length === 0 ? "Your lead — play any card." : "Your turn — follow suit if you can.";
    case "trickEnd":
      return s.trickWinner === 0
        ? "You take the trick!"
        : `${playerName(s.trickWinner ?? 0)} takes the trick.`;
    default:
      return "";
  }
}

function resultText(s: GameState): { title: string; body: string } {
  const r = s.result;
  if (!r) return { title: "", body: "" };
  const winners = TEAM_NAMES[r.winnerTeam];
  const pts = `${r.points} point${r.points === 1 ? "" : "s"}`;
  const ours = r.winnerTeam === 0;
  switch (r.kind) {
    case "euchre":
      return {
        title: ours ? "Euchred them!" : "You got euchred",
        body: `${TEAM_NAMES[r.makerTeam]} called trump but took only ${r.makerTricks} trick${r.makerTricks === 1 ? "" : "s"}. ${winners} score ${pts}.`,
      };
    case "march":
      return { title: "A march!", body: `${winners} swept all five tricks for ${pts}.` };
    case "loner":
      return { title: "Loner march!", body: `All five tricks, alone. ${winners} score ${pts}.` };
    default:
      return {
        title: ours ? "Hand won" : "Hand lost",
        body: `${winners} made it with ${r.makerTricks} tricks and score ${pts}.`,
      };
  }
}

function Seat({ state, player, className }: { state: GameState; player: number; className?: string }) {
  const out = sittingOut(state) === player;
  const active =
    state.turn === player && ["bid1", "bid2", "discard", "play"].includes(state.phase);
  const say = state.says[player];
  const count = handOf(state, player).length;
  // Nora's seat lies flat along the top edge so the table stays short enough for one screen.
  const flat = player === 2;
  return (
    <div
      className={cn(
        "relative flex items-center text-center",
        flat ? "justify-center gap-3" : "flex-col gap-1.5",
        out && "opacity-50",
        className,
      )}
    >
      <div className="relative">
        <div
          className={cn(
            "grid size-11 place-items-center rounded-full bg-background/60 font-display text-xl font-bold ring-2 ring-border transition-shadow roomy:size-14",
            active && "ring-4 ring-primary",
          )}
        >
          {playerName(player).charAt(0)}
        </div>
        {state.dealer === player && (
          <span
            title="Dealer"
            className="absolute -right-2 -bottom-1 grid size-6 place-items-center rounded-full bg-paper text-xs font-bold text-ink shadow-card"
          >
            D
          </span>
        )}
        {state.maker === player && state.trump && (
          <span
            title="Called trump"
            className="absolute -top-1 -left-2 grid size-6 place-items-center rounded-full bg-primary text-primary-foreground shadow-card"
          >
            <Crown className="size-3.5" />
          </span>
        )}
      </div>
      <div className="text-sm leading-tight font-semibold">
        {playerName(player)}
        {player === 2 && <span className="block text-xs font-normal text-muted-foreground">your partner</span>}
      </div>
      {out ? (
        <span className="text-xs text-muted-foreground">sitting out</span>
      ) : (
        <div className="flex -space-x-5" aria-label={`${count} cards`}>
          {Array.from({ length: count }, (_, i) => (
            <PlayingCard key={i} faceDown size="sm" />
          ))}
        </div>
      )}
      <div className={cn(flat ? "absolute top-full z-10 mt-1 whitespace-nowrap" : "h-7")}>
        {say && (
          <span className="inline-block animate-in rounded-full bg-paper px-3 py-1 text-xs font-semibold text-ink shadow-card duration-200 zoom-in-90 fade-in">
            {say}
          </span>
        )}
      </div>
    </div>
  );
}

const TRICK_SLOT = [
  "bottom-0 left-1/2 -translate-x-1/2",
  "left-0 top-1/2 -translate-y-1/2 sm:left-4",
  "top-0 left-1/2 -translate-x-1/2",
  "right-0 top-1/2 -translate-y-1/2 sm:right-4",
];

function Center({ state }: { state: GameState }) {
  const bidding = state.phase === "bid1" || state.phase === "bid2";
  return (
    <div className="relative mx-auto h-44 w-full max-w-xs sm:h-48 roomy:h-60">
      {bidding && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
          <div className="flex items-center gap-3">
            <PlayingCard faceDown />
            {state.phase === "bid1" ? <PlayingCard card={state.upcard} /> : <PlayingCard faceDown className="rotate-6" />}
          </div>
          <p className="text-xs text-foreground/80">
            {state.phase === "bid1"
              ? "Turned up for trump"
              : `${SUIT_NAME[state.upcard.suit]} was turned down`}
          </p>
        </div>
      )}
      {state.phase === "discard" && (
        <div className="absolute inset-0 grid place-items-center">
          <PlayingCard faceDown />
        </div>
      )}
      {state.trick.map((play) => (
        <div
          key={cardId(play.card)}
          className={cn("absolute animate-in duration-200 zoom-in-75 fade-in", TRICK_SLOT[play.player])}
        >
          <PlayingCard
            card={play.card}
            highlight={state.phase === "trickEnd" && state.trickWinner === play.player}
          />
        </div>
      ))}
    </div>
  );
}

function Pips({ won }: { won: number }) {
  return (
    <div className="flex gap-1" aria-label={`${won} tricks this hand`}>
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} className={cn("size-2.5 rounded-full", i < won ? "bg-primary" : "bg-foreground/20")} />
      ))}
    </div>
  );
}

function Scoreboard({ state }: { state: GameState }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 rounded-2xl border border-border bg-card px-4 py-1.5 sm:px-6 roomy:py-3">
      {([0, 1] as const).map((team) => (
        <div key={team} className={cn("min-w-0", team === 1 ? "order-3 text-right" : "order-1")}>
          <p className="truncate text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            {TEAM_NAMES[team]}
          </p>
          <div className={cn("flex items-center gap-3", team === 1 && "flex-row-reverse")}>
            <span className="font-display text-3xl leading-none font-black roomy:text-4xl" data-testid={`score-${team}`}>
              {state.score[team]}
            </span>
            <Pips won={state.tricks[team]} />
          </div>
        </div>
      ))}
      <div className="order-2 flex items-center gap-2 roomy:flex-col roomy:gap-0.5">
        <span className="text-[0.65rem] font-semibold tracking-widest text-muted-foreground uppercase">
          Trump
        </span>
        <span
          className={cn(
            "grid size-10 place-items-center rounded-xl bg-paper font-display text-2xl shadow-card roomy:size-12 roomy:text-3xl",
            state.trump ? (isRed(state.trump) ? "text-suit-red" : "text-ink") : "text-ink/30",
          )}
          aria-label={state.trump ? `Trump is ${SUIT_NAME[state.trump]}` : "No trump yet"}
        >
          {state.trump ? SUIT_SYMBOL[state.trump] : "?"}
        </span>
        <span className="hidden text-[0.65rem] text-muted-foreground roomy:block">First to {WIN_SCORE}</span>
      </div>
    </div>
  );
}

export function EuchreTable() {
  const [state, setState] = useState<GameState | null>(null);
  const [alone, setAlone] = useState(false);

  // Pick up a saved game after mounting (the server cannot know about it), then save every change.
  useLayoutEffect(() => {
    const saved = loadGame();
    if (saved) setState(saved);
  }, []);
  useEffect(() => {
    if (state) saveGame(state);
  }, [state]);

  // Computer players act after a short pause; finished tricks clear by themselves.
  useEffect(() => {
    if (!state) return;
    const auto =
      state.phase === "trickEnd" ||
      (state.turn !== 0 && ["bid1", "bid2", "discard", "play"].includes(state.phase));
    if (!auto) return;
    const timer = setTimeout(
      () => setState(applyAction(state, chooseAction(state), Math.random)),
      state.phase === "trickEnd" ? 1500 : 900,
    );
    return () => clearTimeout(timer);
  }, [state]);

  if (!state) {
    return (
      <div className="felt-table mx-auto flex max-w-3xl flex-col items-center gap-6 rounded-[2.5rem] border-8 border-wood px-6 py-16 text-center shadow-table">
        <div className="flex -space-x-6">
          <PlayingCard card={{ suit: "C", rank: 11 }} className="-rotate-12" />
          <PlayingCard card={{ suit: "S", rank: 11 }} className="-translate-y-2" />
          <PlayingCard card={{ suit: "S", rank: 14 }} className="rotate-12" />
        </div>
        <h1 className="text-4xl font-black sm:text-5xl">Pull up a chair</h1>
        <p className="max-w-md text-foreground/85">
          You and your partner Nora take on Walt and Earl. First team to {WIN_SCORE} points wins.
        </p>
        <Button size="lg" className="h-14 rounded-full px-10 text-lg" onClick={() => setState(newGame(Math.random))}>
          Deal the cards
        </Button>
        <Link to="/" className="text-sm underline underline-offset-4 hover:text-primary">
          New to Euchre? Read the rules first
        </Link>
      </div>
    );
  }

  const act = (action: Action) => {
    setState(applyAction(state, action, Math.random));
    setAlone(false);
  };
  const myTurn = state.turn === 0;
  const hand = sortHand(handOf(state, 0), state.trump);
  const legal = new Set(
    myTurn && state.phase === "play"
      ? legalCards(hand, state.trick, state.trump).map(cardId)
      : myTurn && state.phase === "discard"
        ? hand.map(cardId)
        : [],
  );
  const ended = state.phase === "handEnd" || state.phase === "gameOver";
  const result = resultText(state);
  const weWon = state.score[0] >= WIN_SCORE;
  const meOut = sittingOut(state) === 0;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-2 roomy:gap-4">
      <Scoreboard state={state} />

      <div className="felt-table relative rounded-[2.5rem] border-[6px] border-wood px-2 pt-3 pb-2 shadow-table sm:border-8 sm:px-8 roomy:pt-5 roomy:pb-6">
        <Seat state={state} player={2} />
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
          <Seat state={state} player={1} className="w-16 sm:w-24" />
          <Center state={state} />
          <Seat state={state} player={3} className="w-16 sm:w-24" />
        </div>

        <div className="flex min-h-34 flex-col items-center justify-center gap-2 text-center roomy:mt-2 roomy:gap-3">
          {state.notice && <p className="text-sm text-primary">{state.notice}</p>}
          <p
            className="font-display text-base leading-tight font-semibold sm:text-xl"
            role="status"
          >
            {meOut && !ended ? "Nora is going alone — you sit this hand out." : statusText(state)}
          </p>
          {myTurn && (state.phase === "bid1" || state.phase === "bid2") && (
            <div className="flex flex-col items-center gap-2 roomy:gap-3">
              <div className="flex flex-wrap items-center justify-center gap-2">
                {state.phase === "bid1" ? (
                  <Button size="lg" onClick={() => act({ type: "order", alone })}>
                    {state.dealer === 0 ? "Pick it up" : "Order it up"}
                  </Button>
                ) : (
                  SUITS.filter((suit) => suit !== state.upcard.suit).map((suit) => (
                    <Button
                      key={suit}
                      size="lg"
                      className="px-4 sm:px-6"
                      onClick={() => act({ type: "call", suit, alone })}
                    >
                      <span className="text-xl leading-none">{SUIT_SYMBOL[suit]}</span>
                      <span className="sr-only sm:not-sr-only">{SUIT_NAME[suit]}</span>
                    </Button>
                  ))
                )}
                <Button size="lg" variant="secondary" onClick={() => act({ type: "pass" })}>
                  Pass
                </Button>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={alone} onCheckedChange={setAlone} />
                Go alone, without Nora, to try for 4 points
              </label>
            </div>
          )}
        </div>

        <div
          className="mt-1 flex min-h-[5.5rem] justify-center gap-1 sm:gap-2 roomy:mt-3 roomy:min-h-32"
          aria-label="Your hand"
        >
          {hand.map((card) => {
            const playable = legal.has(cardId(card));
            return (
              <PlayingCard
                key={cardId(card)}
                card={card}
                size="lg"
                // Six cards after picking up the turned-up card: narrow them to fit a phone.
                className="min-w-0 shrink"
                disabled={!playable}
                dimmed={myTurn && (state.phase === "play" || state.phase === "discard") && !playable}
                onClick={() =>
                  act(state.phase === "discard" ? { type: "discard", card } : { type: "play", card })
                }
              />
            );
          })}
        </div>
        <p className="mt-1 text-center text-xs roomy:mt-2 text-foreground/70">
          Your hand{state.dealer === 0 ? " · you dealt" : ""}
        </p>

        {ended && (
          <div className="absolute inset-0 z-10 grid place-items-center rounded-[2rem] bg-background/70 p-6 backdrop-blur-sm">
            <div className="w-full max-w-sm animate-in rounded-3xl bg-paper p-7 text-center text-ink shadow-table duration-300 zoom-in-90 fade-in">
              {state.phase === "gameOver" ? (
                <>
                  <h2 className="text-3xl font-black">{weWon ? "You win the game!" : "Walt & Earl win"}</h2>
                  <p className="mt-2 text-ink/75">
                    Final score {state.score[0]} – {state.score[1]}. {result.body}
                  </p>
                </>
              ) : (
                <>
                  <h2 className="text-3xl font-black">{result.title}</h2>
                  <p className="mt-2 text-ink/75">{result.body}</p>
                  <p className="mt-3 font-display text-xl font-bold">
                    {state.score[0]} – {state.score[1]}
                  </p>
                </>
              )}
              <Button
                size="lg"
                className="mt-5 h-12 rounded-full bg-felt-deep px-8 text-base text-paper hover:bg-felt"
                onClick={() => act({ type: "next" })}
              >
                {state.phase === "gameOver" ? "Play again" : "Next hand"}
              </Button>
            </div>
          </div>
        )}
      </div>

      <div className="flex justify-center">
        <Button variant="ghost" size="sm" onClick={() => setState(newGame(Math.random))}>
          <RotateCcw className="size-4" />
          Start a new game
        </Button>
      </div>
    </div>
  );
}
