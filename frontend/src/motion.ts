import { flushSync } from 'react-dom'

// Some people turn off animations in their system settings.
export function reducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// The kind of movement. index.css has the animation for each one.
type Motion =
  | 'page-next' | 'page-previous'
  | 'month-next' | 'month-previous'
  | 'move'
  | 'enter' | 'leave'

// The browser takes a picture before and after the change, then animates between them.
// afterDraw runs when the new content is on the page, but before the second picture.
// The returned promise ends when the animation ends.
export async function animateChange(motion: Motion, change: () => void, afterDraw?: () => void) {
  function update() {
    // flushSync makes React draw at once, so the second picture shows the new content.
    flushSync(change)
    afterDraw?.()
  }

  if (!document.startViewTransition || reducedMotion()) {
    update()
    return
  }
  document.documentElement.dataset.motion = motion
  const transition = document.startViewTransition(update)
  // A fast second click stops the first animation. That is fine, so we ignore it.
  transition.ready.catch(() => {})
  await transition.finished
}

// The zoom must go into the door, so index.css needs to know where the door is.
export function saveDoorPosition() {
  const door = document.querySelector('.door')?.getBoundingClientRect()
  if (!door) return
  const style = document.documentElement.style
  style.setProperty('--door-x', `${door.left + door.width / 2}px`)
  style.setProperty('--door-y', `${door.top + door.height / 2}px`)
}

export function scrollToTop() {
  window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' })
}
