import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { PlayingCard } from "@/components/PlayingCard";
import type { Card } from "@/lib/euchre";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "How to Play Euchre — Rules" },
      { name: "description", content: "Clear, illustrated Euchre rules: the deck, bowers, making trump, going alone, playing tricks and scoring." },
      { property: "og:title", content: "How to Play Euchre — Rules" },
      { property: "og:description", content: "Clear, illustrated Euchre rules: the deck, bowers, making trump, going alone, playing tricks and scoring." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RulesPage,
});

const FAN: { card: Card; className: string }[] = [
  { card: { suit: "C", rank: 11 }, className: "-rotate-[24deg] translate-y-6" },
  { card: { suit: "S", rank: 11 }, className: "-rotate-12 translate-y-1.5" },
  { card: { suit: "S", rank: 14 }, className: "" },
  { card: { suit: "S", rank: 13 }, className: "rotate-12 translate-y-1.5" },
  { card: { suit: "H", rank: 14 }, className: "rotate-[24deg] translate-y-6" },
];

const RANKING: { card: Card; label: string }[] = [
  { card: { suit: "H", rank: 11 }, label: "Right bower" },
  { card: { suit: "D", rank: 11 }, label: "Left bower" },
  { card: { suit: "H", rank: 14 }, label: "Ace" },
  { card: { suit: "H", rank: 13 }, label: "King" },
  { card: { suit: "H", rank: 12 }, label: "Queen" },
  { card: { suit: "H", rank: 10 }, label: "Ten" },
  { card: { suit: "H", rank: 9 }, label: "Nine" },
];

const SCORING = [
  { what: "Makers take 3 or 4 tricks", who: "Makers", points: 1 },
  { what: "Makers take all 5 tricks (a march)", who: "Makers", points: 2 },
  { what: "A loner takes 3 or 4 tricks", who: "Makers", points: 1 },
  { what: "A loner takes all 5 tricks", who: "Makers", points: 4 },
  { what: "Makers take fewer than 3 (euchred)", who: "Defenders", points: 2 },
];

function Section({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="rounded-3xl bg-paper p-6 text-ink shadow-table sm:p-9">
      <div className="flex items-baseline gap-4">
        <span className="font-display text-5xl leading-none font-black text-suit-red">{n}</span>
        <h2 className="text-2xl font-bold sm:text-3xl">{title}</h2>
      </div>
      <div className="mt-4 space-y-3 text-base leading-relaxed text-ink/80 sm:text-lg">{children}</div>
    </section>
  );
}

const Term = ({ children }: { children: ReactNode }) => (
  <strong className="font-semibold text-ink">{children}</strong>
);

function RulesPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 pb-20">
      <div className="flex flex-col items-center py-12 text-center sm:py-16">
        <div className="mb-10 flex -space-x-8">
          {FAN.map(({ card, className }) => (
            <PlayingCard key={`${card.suit}${card.rank}`} card={card} className={className} />
          ))}
        </div>
        <p className="text-sm font-semibold tracking-[0.3em] text-primary uppercase">The rules of</p>
        <h1 className="mt-2 text-6xl font-black tracking-tight sm:text-8xl">Euchre</h1>
        <p className="mt-4 max-w-xl text-lg text-muted-foreground">
          A fast trick-taking game for four players in two partnerships. Five cards, five tricks, and
          two jacks that outrank everything.
        </p>
        <Link
          to="/play"
          className="mt-8 inline-flex h-14 items-center rounded-full bg-primary px-10 text-lg font-semibold text-primary-foreground shadow-card transition-transform hover:-translate-y-0.5"
        >
          Deal me in
        </Link>
      </div>

      <div className="space-y-6">
        <Section n={1} title="The basics">
          <p>
            Four players sit in two teams, <Term>partners facing each other</Term>. The deck has just
            24 cards: the 9, 10, Jack, Queen, King and Ace of each suit.
          </p>
          <p>
            Each hand has five tricks. The team that chose trump must win at least three of them. The
            first team to reach <Term>10 points</Term> wins the game.
          </p>
        </Section>

        <Section n={2} title="How the cards rank">
          <p>
            One suit is <Term>trump</Term> each hand and beats every other suit. Inside trump, the two
            jacks of the same colour jump to the top. With hearts as trump, the order is:
          </p>
          <div className="flex flex-wrap gap-x-3 gap-y-4 pt-2">
            {RANKING.map(({ card, label }, i) => (
              <div key={label} className="flex w-16 flex-col items-center gap-1.5">
                <PlayingCard card={card} />
                <span className="text-center text-xs leading-tight font-semibold text-ink">
                  {i + 1}. {label}
                </span>
              </div>
            ))}
          </div>
          <p>
            The <Term>right bower</Term> is the jack of trump. The <Term>left bower</Term> is the
            other jack of the same colour, and for this hand it counts as a trump card in every way,
            not as a card of its printed suit.
          </p>
          <p>In the other three suits the order is the usual Ace, King, Queen, Jack, 10, 9.</p>
        </Section>

        <Section n={3} title="The deal">
          <p>
            The dealer gives everyone <Term>five cards</Term>. Four cards are left over; the top one
            is turned face up. That card proposes the trump suit. The deal passes to the left after
            every hand.
          </p>
        </Section>

        <Section n={4} title="Making trump">
          <p>
            <Term>First round.</Term> Starting to the dealer's left, each player may pass or{" "}
            <Term>order it up</Term>. If anyone orders it up, the turned-up suit becomes trump, the
            dealer takes that card into their hand and discards one card face down.
          </p>
          <p>
            <Term>Second round.</Term> If all four pass, the card is turned down. Each player in turn
            may now name any <em>other</em> suit as trump, or pass again.
          </p>
          <p>
            If everyone passes a second time, the hand is thrown in and the next player deals. The
            team that chooses trump are the <Term>makers</Term>; the other team are the{" "}
            <Term>defenders</Term>.
          </p>
        </Section>

        <Section n={5} title="Going alone">
          <p>
            When you choose trump with a very strong hand, you may <Term>go alone</Term>. Your partner
            lays their cards down and sits the hand out, and you play against both opponents. It is
            riskier, but taking all five tricks alone is worth four points.
          </p>
        </Section>

        <Section n={6} title="Playing the tricks">
          <p>
            The player to the dealer's left leads the first card. Going clockwise, everyone plays one
            card. You <Term>must follow the suit that was led</Term> if you can; if you cannot, you
            may play anything, including trump.
          </p>
          <p>
            The highest trump wins the trick. If no trump was played, the highest card of the suit
            led wins. The winner of a trick leads the next one.
          </p>
          <p>
            Remember the left bower: if hearts are trump and a heart is led, the Jack of Diamonds
            must follow as a heart.
          </p>
        </Section>

        <Section n={7} title="Scoring">
          <div className="overflow-hidden rounded-2xl border border-ink/15">
            <table className="w-full text-left text-base">
              <thead className="bg-ink/5 text-sm tracking-wide uppercase">
                <tr>
                  <th className="px-4 py-3 font-semibold">Result</th>
                  <th className="px-4 py-3 font-semibold">Scored by</th>
                  <th className="px-4 py-3 text-right font-semibold">Points</th>
                </tr>
              </thead>
              <tbody>
                {SCORING.map((row) => (
                  <tr key={row.what} className="border-t border-ink/10">
                    <td className="px-4 py-3">{row.what}</td>
                    <td className="px-4 py-3">{row.who}</td>
                    <td className="px-4 py-3 text-right font-display text-2xl font-black text-suit-red">
                      {row.points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>The first team to 10 points wins.</p>
        </Section>
      </div>

      <div className="mt-10 flex flex-col items-center gap-3 text-center">
        <p className="font-display text-2xl font-bold">Ready to try a hand?</p>
        <Link
          to="/play"
          className="inline-flex h-14 items-center rounded-full bg-primary px-10 text-lg font-semibold text-primary-foreground shadow-card transition-transform hover:-translate-y-0.5"
        >
          Go to the table
        </Link>
      </div>
    </div>
  );
}
