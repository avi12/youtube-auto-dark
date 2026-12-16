/** Hover colors (a video card's tint and the text colors on it) are computed when the pointer enters, for that theme */
const LEAVE_EVENTS = ["pointerout", "mouseout", "pointerleave", "mouseleave"];
const ENTER_EVENTS = ["pointerover", "mouseover", "pointerenter", "mouseenter"];
/**
 * YouTube's own mark on a card it shows as hovered, inside the element that computes the hover colors. A card stays
 * marked after the pointer left without a leave event reaching it, as when a ctrl+shift+click moves to the new tab, so
 * nothing on the page is `:hover`
 */
const HOVER_MARK_SELECTOR = ".ytSpecTouchFeedbackShapeHovered";

function fire({ elTarget, type }: { elTarget: Element; type: string }) {
  // Enter and leave events don't bubble, as the real ones don't
  const isBubbling = !type.endsWith("enter") && !type.endsWith("leave");
  elTarget.dispatchEvent(
    new MouseEvent(type, {
      bubbles: isBubbling,
      composed: true,
      relatedTarget: document.documentElement
    })
  );
}

/** Leaves the elements innermost first and enters them again outermost first */
function replay(hoveredElements: Element[]) {
  for (const elTarget of hoveredElements) {
    for (const type of LEAVE_EVENTS) {
      fire({
        elTarget,
        type
      });
    }
  }

  for (const elTarget of hoveredElements.toReversed()) {
    for (const type of ENTER_EVENTS) {
      fire({
        elTarget,
        type
      });
    }
  }
}

/**
 * The pointer rests where it was when the theme flips, so whatever it hovers keeps the colors YouTube computed for the
 * old theme until it leaves. The hovered chain leaves and enters again, which has YouTube compute them anew. A card
 * still shown hovered with the pointer gone has only the element that computes its colors replayed, so it keeps its
 * hover look in the new theme's colors
 */
export function replayHover() {
  const hoveredElements = [...document.querySelectorAll(":hover")].reverse();
  replay(hoveredElements);
  const pointerChain = new Set(hoveredElements);
  for (const elMark of document.querySelectorAll(HOVER_MARK_SELECTOR)) {
    const elColorSource = elMark.parentElement;
    if (elColorSource && !pointerChain.has(elColorSource)) {
      replay([elColorSource]);
    }
  }
}
