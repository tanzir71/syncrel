import "./styles.css";
import { SyncrelStore } from "./data/syncrel-store";
import { accessModeFromUrl, mountApp, shouldStartReadOnlyFromUrl } from "./ui/app";
import { bindBootErrorActions, bootRoomNameFromHref, renderBootError, renderBootScreen } from "./ui/boot";
import { renderLandingPage } from "./ui/landing";
import { renderVoteLandingPage, shouldRenderVoteLanding } from "./ui/vote-landing";

const root = document.querySelector<HTMLDivElement>("#app");

if (!root) {
  throw new Error("Missing #app root.");
}

const shouldRenderLandingPage = (): boolean => {
  const url = new URL(window.location.href);
  return !url.searchParams.has("room");
};

if (shouldRenderVoteLanding()) {
  document.body.dataset.route = "vote";
  root.innerHTML = renderVoteLandingPage();
} else if (shouldRenderLandingPage()) {
  document.body.dataset.route = "landing";
  root.innerHTML = renderLandingPage();
} else {
  const startWorkspace = (): void => {
    document.body.dataset.route = "app";
    root.innerHTML = renderBootScreen(bootRoomNameFromHref());

    SyncrelStore.create(undefined, { readOnly: shouldStartReadOnlyFromUrl() })
      .then((store) => {
        store.setReadOnly(accessModeFromUrl(window.location.href, store.getState()) === "view");
        mountApp(root, store);
      })
      .catch((error: unknown) => {
        root.innerHTML = renderBootError(error);
        bindBootErrorActions(root, startWorkspace);
      });
  };

  startWorkspace();
}
