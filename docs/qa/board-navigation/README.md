# Kanban navigation and card clarity — 7 November 2026

Removed the separate instructions/scroll arrows/Add column row and the standalone Columns selector. Filters, My work, search, count and one Board options overflow menu share a compact toolbar. The menu contains Add column, Go to column and concise navigation help, with viewport-constrained scrolling for long menus.

Background mouse dragging pans the board with pointer capture and a movement threshold. Card bodies and interactive controls do not start panning; touch retains native scrolling. Horizontal wheel/trackpad gestures and Shift + wheel route to the board over vertically scrolling columns. Inner horizontal scrollers, such as overflowing assignee avatars, retain priority while they can consume the gesture. Vertical columns now contain only the vertical axis instead of blocking horizontal scroll chaining too.

Each parent link displays **Task: [task name]**, truncates the name while retaining the prefix, and exposes the full Task: label on hover. A shadcn tooltip on each checklist title shows **Checklist: [checklist name]** on hover or keyboard focus.

## Browser checks

Used the existing Frontend 1.4 verification project and existing QA cards.

- [x] Desktop background drag below column headers changed board scrollLeft from 0 to 250; pointer capture/panning state cleared on release.
- [x] Horizontal scroll over a card changed board scrollLeft from 250 to 694.
- [x] Board options exposes Add column and every visible column; Add column opens its form and cancellation creates no column.
- [x] Go to column navigates the board on desktop and mobile.
- [x] Card click still opens checklist details.
- [x] Card grip still reorders across tasks without starting board panning; used Move down afterward to restore the original QA card order.
- [x] At 390×844, toolbar fits in two compact rows; no extra navigation/action row remains.
- [x] At 390×640, downward scroll over a card moved its vertical list from 0 to 11 while board scrollLeft stayed 1264.
- [x] A subsequent sideways scroll over the same area moved board scrollLeft from 1264 to 1030.
- [x] Mobile document clientWidth/scrollWidth both remained 390px.
- [x] Checklist tooltip text verified with keyboard focus: Checklist: Check view synchronization.
- [x] Clicking Task: opens the correct parent task; clicking the title opens the correct checklist.
- [x] Temporary viewport override restored.

Mouse/pointer and wheel interactions were browser-tested; physical touch hardware and Shift + wheel specifically were not tested. Overflowing multi-assignee strips were preserved in the wheel routing logic but were not exercised with a many-person live fixture.

Validation: typecheck, ESLint, all 27 existing tests and production build pass.
