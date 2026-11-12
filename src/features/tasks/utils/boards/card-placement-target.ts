import type { CardReorderDirection } from "../../interfaces/board-views";
/** The server places an item before a target; null means the bottom of its column. */
export function cardPlacementTarget(
  cards: { id: string }[],
  itemId: string,
  direction: CardReorderDirection,
): string | null {
  const index = cards.findIndex((card) => card.id === itemId);
  switch (direction) {
    case "up":
      return cards[index - 1]?.id ?? null;
    case "down":
      return cards[index + 2]?.id ?? null;
    case "top":
      return cards[0]?.id ?? null;
    case "bottom":
      return null;
  }
}
