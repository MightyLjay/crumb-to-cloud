/** Makes an element. In a text, what stands between backticks becomes code. */
export function el(tag, more = {}, ...inside) {
  const e = Object.assign(document.createElement(tag), more);
  for (const piece of inside.flat()) {
    if (typeof piece !== 'string') e.append(piece);
    else e.append(...piece.split(/`([^`]+)`/).map((t, i) => (i % 2 ? Object.assign(document.createElement('code'), { textContent: t, translate: false }) : t)));
  }
  return e;
}
export const button = (className, onclick, ...inside) => el('button', { type: 'button', className, onclick }, ...inside);
