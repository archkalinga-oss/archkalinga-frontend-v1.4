"use client";

import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type RefObject,
} from "react";

const interactive =
  'article,button,a,input,textarea,select,[role="button"],[role="menuitem"],[role="combobox"],[contenteditable="true"]';

/** Background panning is separate from card/column handles. Touch keeps native
 * two-axis scrolling; horizontal wheel gestures reach the board over cards. */
export function useBoardNavigation(
  board: RefObject<HTMLDivElement | null>,
  enabled = true,
) {
  const gesture = useRef<
    | {
        id: number;
        x: number;
        scroll: number;
        moved: boolean;
      }
    | undefined
  >(undefined);
  const [panning, setPanning] = useState(false);

  useEffect(() => {
    const element = board.current;
    if (!element || !enabled) return;
    function wheel(event: WheelEvent) {
      if (event.ctrlKey || event.defaultPrevented) return;
      const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
      if (!horizontal && !event.shiftKey) return;
      let delta = horizontal ? event.deltaX : event.deltaY;
      if (event.deltaMode === 1) delta *= 16;
      if (event.deltaMode === 2) delta *= element!.clientWidth;
      // Keep genuine inner horizontal scrollers (for example assignee avatars)
      // usable before handing the gesture to the board.
      for (
        let target = event.target instanceof Element ? event.target : null;
        target && target !== element;
        target = target.parentElement
      ) {
        if (
          !(target instanceof HTMLElement) ||
          target.scrollWidth <= target.clientWidth + 1
        )
          continue;
        const overflow = getComputedStyle(target).overflowX;
        if (overflow !== "auto" && overflow !== "scroll") continue;
        if (
          delta < 0
            ? target.scrollLeft > 0
            : target.scrollLeft + target.clientWidth < target.scrollWidth - 1
        )
          return;
      }
      const canScroll =
        delta < 0
          ? element!.scrollLeft > 0
          : element!.scrollLeft + element!.clientWidth <
            element!.scrollWidth - 1;
      if (!canScroll || !delta) return;
      event.preventDefault();
      element!.scrollLeft += delta;
    }
    element.addEventListener("wheel", wheel, { passive: false });
    return () => element.removeEventListener("wheel", wheel);
  }, [board, enabled]);

  function finish(event: PointerEvent<HTMLDivElement>) {
    if (gesture.current?.id !== event.pointerId) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
    gesture.current = undefined;
    setPanning(false);
  }

  return {
    panning,
    onPointerDown(event: PointerEvent<HTMLDivElement>) {
      const element = event.currentTarget;
      if (
        event.pointerType !== "mouse" ||
        event.button !== 0 ||
        !event.isPrimary ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey
      )
        return;
      if (
        !(event.target instanceof Element) ||
        event.target.closest(interactive) ||
        element.scrollWidth <= element.clientWidth
      )
        return;
      event.preventDefault();
      element.focus({ preventScroll: true });
      gesture.current = {
        id: event.pointerId,
        x: event.clientX,
        scroll: element.scrollLeft,
        moved: false,
      };
      element.setPointerCapture(event.pointerId);
    },
    onPointerMove(event: PointerEvent<HTMLDivElement>) {
      const start = gesture.current;
      if (!start || start.id !== event.pointerId) return;
      const delta = event.clientX - start.x;
      if (!start.moved && Math.abs(delta) < 5) return;
      if (!start.moved) {
        start.moved = true;
        setPanning(true);
      }
      event.currentTarget.scrollLeft = start.scroll - delta;
    },
    onPointerUp: finish,
    onPointerCancel: finish,
    onLostPointerCapture: finish,
  };
}
