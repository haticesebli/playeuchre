import { cn } from "@/lib/utils";
import { type Card, SUIT_SYMBOL, cardName, isRed, rankLabel } from "@/lib/euchre";

const SIZES = {
  sm: "h-12 w-8 rounded-md text-[0.6rem]",
  md: "h-24 w-16 rounded-lg text-sm",
  lg: "h-[5.5rem] w-[3.75rem] rounded-lg text-sm roomy:h-32 roomy:w-[5.5rem] roomy:rounded-xl roomy:text-lg",
} as const;

interface Props {
  card?: Card;
  faceDown?: boolean;
  size?: keyof typeof SIZES;
  onClick?: () => void;
  disabled?: boolean;
  dimmed?: boolean;
  highlight?: boolean;
  className?: string;
}

export function PlayingCard({
  card,
  faceDown,
  size = "md",
  onClick,
  disabled,
  dimmed,
  highlight,
  className,
}: Props) {
  if (faceDown || !card) {
    return <div aria-hidden className={cn("card-back shrink-0", SIZES[size], className)} />;
  }
  const symbol = SUIT_SYMBOL[card.suit];
  const face = (
    <>
      <span className="absolute top-1 left-1.5 flex flex-col items-center leading-none font-bold">
        <span>{rankLabel(card.rank)}</span>
        <span>{symbol}</span>
      </span>
      {size !== "sm" && (
        <>
          <span className="text-[2.2em] leading-none">{symbol}</span>
          <span className="absolute right-1.5 bottom-1 flex rotate-180 flex-col items-center leading-none font-bold">
            <span>{rankLabel(card.rank)}</span>
            <span>{symbol}</span>
          </span>
        </>
      )}
    </>
  );
  const classes = cn(
    "relative grid shrink-0 place-items-center bg-paper font-display shadow-card select-none",
    isRed(card.suit) ? "text-suit-red" : "text-ink",
    SIZES[size],
    highlight && "ring-4 ring-primary",
    dimmed && "opacity-45",
    className,
  );
  if (!onClick) {
    return (
      <div role="img" aria-label={cardName(card)} className={classes}>
        {face}
      </div>
    );
  }
  return (
    <button
      type="button"
      aria-label={cardName(card)}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        classes,
        "transition-transform duration-150 focus-visible:ring-4 focus-visible:ring-ring focus-visible:outline-hidden",
        !disabled && "cursor-pointer hover:-translate-y-3",
        disabled && "cursor-not-allowed",
      )}
    >
      {face}
    </button>
  );
}
