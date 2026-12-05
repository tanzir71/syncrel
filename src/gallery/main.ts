import "../viewer/styles/index.css";
import "../viewer/placeholder.css";
import { renderBuildStamp } from "../viewer/ui/build-stamp";

const root = document.querySelector<HTMLElement>("#gallery");
if (root) {
  document.body.classList.add("placeholder-page");
  root.outerHTML = `
    <main>
      <h1 class="t-title-24">Syncrel component gallery</h1>
      <p>Every component and design token will be shown here.</p>
    </main>
    ${renderBuildStamp()}
  `;
}
