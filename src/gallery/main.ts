import "../viewer/styles/index.css";
import "../viewer/placeholder.css";
import "./gallery.css";
import { renderBuildStamp } from "../viewer/ui/build-stamp";
import { ICON_NAMES, icon } from "../viewer/ui/icons";

const root = document.querySelector<HTMLElement>("#gallery");
if (root) {
  document.body.classList.add("placeholder-page");
  root.outerHTML = `
    <main>
      <h1 class="t-title-24">Syncrel component gallery</h1>
      <p>Every component and design token will be shown here.</p>
      <section class="gallery-icons" aria-label="Icons">
        ${ICON_NAMES.map((name) => `<figure>${icon(name)}<figcaption class="t-mono-12">${name}</figcaption></figure>`).join("")}
      </section>
    </main>
    ${renderBuildStamp()}
  `;
}
