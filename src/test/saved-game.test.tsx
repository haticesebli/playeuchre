import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { EuchreTable } from "@/components/EuchreTable";
import { newGame } from "@/lib/euchre";
import { SAVE_KEY, loadGame, saveGame } from "@/lib/saved-game";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: React.ReactNode }) => <a href="/">{children}</a>,
}));

const myCards = () =>
  [...screen.getByLabelText("Your hand").children].map((el) => el.getAttribute("aria-label"));

describe("Saved game", () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(cleanup);

  it("shows the start screen when nothing is saved", () => {
    render(<EuchreTable />);
    expect(screen.getByText("Deal the cards")).toBeInTheDocument();
  });

  it("keeps the same hand after leaving the table and coming back", () => {
    const { unmount } = render(<EuchreTable />);
    fireEvent.click(screen.getByText("Deal the cards"));
    const before = myCards();
    expect(before).toHaveLength(5);
    unmount();
    render(<EuchreTable />);
    expect(myCards()).toEqual(before);
  });

  it("keeps the score", () => {
    saveGame({ ...newGame(Math.random), score: [7, 4] });
    render(<EuchreTable />);
    expect(screen.getByTestId("score-0")).toHaveTextContent("7");
    expect(screen.getByTestId("score-1")).toHaveTextContent("4");
  });

  it("starting a new game replaces the saved one", () => {
    saveGame({ ...newGame(Math.random), score: [7, 4] });
    render(<EuchreTable />);
    fireEvent.click(screen.getByText("Start a new game"));
    expect(loadGame()?.score).toEqual([0, 0]);
  });

  it.each(["not json", "{}", "null", '{"phase":"play"}'])("ignores a broken save: %s", (raw) => {
    window.localStorage.setItem(SAVE_KEY, raw);
    render(<EuchreTable />);
    expect(screen.getByText("Deal the cards")).toBeInTheDocument();
  });
});
