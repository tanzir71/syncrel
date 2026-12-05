import "./styles/index.css";
import "./placeholder.css";
import { renderBuildStamp } from "./ui/build-stamp";

const root = document.querySelector<HTMLElement>("#viewer");
if (root) {
  document.body.classList.add("placeholder-page");
  root.outerHTML = `
    <main>
      <h1 class="t-title-24">Syncrel</h1>
      <p>The new Syncrel viewer is being built here.</p>
    </main>
    ${renderBuildStamp()}
  `;
}
