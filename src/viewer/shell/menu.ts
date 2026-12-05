// Menus that open from a button: Escape and a click outside close them, arrow keys move
// between items, and focus goes back to the button.

const items = (menu: HTMLElement): HTMLElement[] =>
  [...menu.querySelectorAll<HTMLElement>('[role^="menuitem"]')].filter(
    (item) => !item.hasAttribute("disabled") && item.getAttribute("aria-disabled") !== "true",
  );

let openMenu: { button: HTMLElement; menu: HTMLElement } | null = null;

export const closeMenu = (returnFocus = true): void => {
  if (!openMenu) return;
  const { button, menu } = openMenu;
  openMenu = null;
  menu.hidden = true;
  button.setAttribute("aria-expanded", "false");
  if (returnFocus) button.focus();
};

export const openMenuFor = (button: HTMLElement, focusFirst = false): void => {
  const menu = document.getElementById(button.getAttribute("aria-controls") ?? "");
  if (!menu) return;
  closeMenu(false);
  menu.hidden = false;
  button.setAttribute("aria-expanded", "true");
  openMenu = { button, menu };
  if (focusFirst) items(menu)[0]?.focus();
};

export const toggleMenu = (button: HTMLElement, focusFirst = false): void => {
  if (openMenu?.button === button) closeMenu();
  else openMenuFor(button, focusFirst);
};

export const isMenuOpen = (): boolean => openMenu !== null;

/** Closes the open menu if it lives in `region`, which is about to be re-rendered. */
export const closeMenuWithin = (region: HTMLElement): void => {
  if (openMenu && region.contains(openMenu.button)) closeMenu(region.contains(document.activeElement));
};

/** Wires the document-wide keys and clicks once. */
export const installMenus = (): void => {
  document.addEventListener("pointerdown", (event) => {
    if (!openMenu) return;
    const target = event.target as Node;
    if (!openMenu.menu.contains(target) && !openMenu.button.contains(target)) closeMenu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (!openMenu) return;
    const list = items(openMenu.menu);
    const index = list.indexOf(document.activeElement as HTMLElement);
    if (event.key === "Escape") {
      event.preventDefault();
      closeMenu();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      list[(index + step + list.length) % list.length]?.focus();
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      list[event.key === "Home" ? 0 : list.length - 1]?.focus();
    } else if (event.key === "Tab") {
      closeMenu(false);
    }
  });
};
