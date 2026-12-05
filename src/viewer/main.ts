import "./styles/index.css";
import "./styles/shell.css";
import "./styles/open.css";
import { graphFromFolder } from "../model/graph";
import { fetchPlanFolder } from "../sources/fetch-folder";
import { formatSrc } from "../sources/github";
import { createStore, initialState } from "../store/app-state";
import { installDropZone } from "./open/drop-zone";
import { showOpenDialog } from "./open/open-dialog";
import { mountShell } from "./shell/shell";

const root = document.querySelector<HTMLElement>("#viewer");

/** Chrome and Edge can open a folder for editing; other browsers open it read-only. */
const canEdit = typeof window !== "undefined" && "showDirectoryPicker" in window;

const start = async (element: HTMLElement): Promise<void> => {
  const params = new URLSearchParams(location.search);
  const example = params.get("example")?.replace(/[^a-z0-9-]/gi, "") ?? "";
  const store = createStore(initialState({ sync: { status: example ? "loading" : "idle", updatedAt: null } }));

  const openPlan = () =>
    showOpenDialog(
      { recent: [], canEdit },
      {
        chooseFolder: () => {},
        openRecent: () => {},
        loadGitHub: (ref) => location.assign(`?src=${formatSrc(ref)}`),
        openExample: (name) => location.assign(`?example=${name}`),
      },
    );

  mountShell(element, store, { openPlan });
  installDropZone(() => {});
  if (!example) {
    openPlan();
    return;
  }
  try {
    const files = await fetchPlanFolder(new URL(`../examples/${example}/.syncrel/`, location.href).href);
    store.set({
      graph: graphFromFolder(files),
      source: { kind: "example", readOnly: true, readOnlyReason: "This is an example plan." },
      sync: { status: "read-only", updatedAt: null },
    });
  } catch {
    store.set({ error: `There is no example plan called ${example}.`, sync: { status: "idle", updatedAt: null } });
  }
};

if (root) void start(root);
