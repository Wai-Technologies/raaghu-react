export function findVerticalScrollContainer(from: HTMLElement | null): HTMLElement | null {
  for (let el = from; el; el = el.parentElement) {
    if (
      el.scrollHeight > el.clientHeight + 1 &&
      /(auto|scroll|overlay)/.test(getComputedStyle(el).overflowY)
    ) {
      return el;
    }
  }
  return typeof document !== 'undefined' ? (document.scrollingElement as HTMLElement | null) : null;
}
