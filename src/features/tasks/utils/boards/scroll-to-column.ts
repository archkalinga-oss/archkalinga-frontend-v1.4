export function scrollToColumn(
  board: HTMLDivElement,
  column: HTMLElement,
  behavior: ScrollBehavior = "instant",
) {
  const first = board.firstElementChild as HTMLElement | null;
  board.scrollTo({
    left: column.offsetLeft - (first?.offsetLeft ?? 0),
    behavior,
  });
}
