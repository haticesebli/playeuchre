import { Link } from "@tanstack/react-router";
import { BookOpen, Spade } from "lucide-react";

const tabClass =
  "flex flex-1 items-center justify-center gap-2 rounded-full px-3 py-2 text-base font-semibold text-muted-foreground transition-colors hover:text-foreground sm:px-8";
const activeTabClass = "bg-primary text-primary-foreground shadow-card hover:text-primary-foreground";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-3 py-2 sm:px-4">
        <Link to="/" className="flex items-center gap-2">
          <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
            <Spade className="size-5" fill="currentColor" />
          </span>
          <span className="font-display text-xl font-black tracking-tight sm:text-2xl">Euchre</span>
        </Link>
        <nav aria-label="Main" className="flex gap-1 rounded-full border border-border bg-card p-1">
          <Link
            to="/"
            className={tabClass}
            activeOptions={{ exact: true }}
            activeProps={{ className: activeTabClass }}
          >
            <BookOpen className="hidden size-5 sm:block" />
            Rules
          </Link>
          <Link to="/play" className={tabClass} activeProps={{ className: activeTabClass }}>
            <Spade className="hidden size-5 sm:block" />
            Play
          </Link>
        </nav>
      </div>
    </header>
  );
}
