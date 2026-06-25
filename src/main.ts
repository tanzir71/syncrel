import "./styles.css";
import { SyncrelStore } from "./data/syncrel-store";
import { accessModeFromUrl, mountApp } from "./ui/app";

const root = document.querySelector<HTMLDivElement>("#app");

if (!root) {
  throw new Error("Missing #app root.");
}

root.innerHTML = `<main class="boot-screen"><div>Syncrel</div><span>initializing workspace</span></main>`;

SyncrelStore.create(undefined, { readOnly: accessModeFromUrl() === "view" })
  .then((store) => mountApp(root, store))
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.message : "Unknown startup error";
    root.innerHTML = `<main class="boot-screen boot-screen--error"><div>Syncrel</div><span>${message}</span></main>`;
  });
