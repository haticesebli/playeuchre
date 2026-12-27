import { createFileRoute } from "@tanstack/react-router";

import { EuchreTable } from "@/components/EuchreTable";

export const Route = createFileRoute("/play")({
  head: () => ({
    meta: [
      { title: "Play Euchre — Card Table" },
      { name: "description", content: "Play a full game of Euchre to 10 points with a computer partner and two opponents." },
      { property: "og:title", content: "Play Euchre — Card Table" },
      { property: "og:description", content: "Play a full game of Euchre to 10 points with a computer partner and two opponents." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PlayPage,
});

function PlayPage() {
  return (
    <div className="px-2 py-2 sm:px-6 sm:py-3 roomy:py-8">
      <EuchreTable />
    </div>
  );
}
