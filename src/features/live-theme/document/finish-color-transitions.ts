/** The color properties YouTube's CSS transitions animate, `transitionProperty` naming a longhand */
const COLOR_PROPERTY_PATTERN = /color|^fill$|^stroke$|^box-shadow$/;

/** Whether an animation is a CSS transition of a color property */
function isColorTransition(animation: Animation) {
  return animation instanceof CSSTransition && COLOR_PROPERTY_PATTERN.test(animation.transitionProperty);
}

/**
 * YouTube's stylesheets ease some colors in (a card's hover tint, a tab's slider), so a switch would land on them over
 * a few hundred milliseconds. Notes the animations running before `applySwitch`, runs it, then finishes every color
 * transition it started, so the new colors paint with the rest of the switch. `getAnimations` brings the styles up to
 * date first, which is what starts the transitions
 */
export async function withColorTransitionsFinished(applySwitch: () => Promise<void>) {
  const runningAnimations = new Set(document.getAnimations());
  await applySwitch();
  for (const animation of document.getAnimations()) {
    const isStartedBySwitch = !runningAnimations.has(animation) && isColorTransition(animation);
    if (isStartedBySwitch) {
      animation.finish();
    }
  }
}
