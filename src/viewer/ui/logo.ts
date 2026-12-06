/** The Syncrel mark: an ink square with a white corner triangle, as in the favicon. Styled by .logo-mark in components.css. */
export const logoMark = (size = 22): string =>
  `<svg class="logo-mark" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><rect width="64" height="64"/><path d="M8 9H56L8 57Z"/></svg>`;
