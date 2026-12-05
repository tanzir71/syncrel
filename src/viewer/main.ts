import "./styles/index.css";
import "./styles/shell.css";
import { graphFromFolder } from "../model/graph";
import { fetchPlanFolder } from "../sources/fetch-folder";
import { createStore, initialState } from "../store/app-state";
import { mountShell } from "./shell/shell";

const DEFAULT_EXAMPLE = "q3-product-strategy";

const root = document.querySelector<HTMLElement>("#viewer");

const start = async (element: HTMLElement): Promise<void> => {
  const params = new URLSearchParams(location.search);
  const name = (params.get("example") ?? DEFAULT_EXAMPLE).replace(/[^a-z0-9-]/gi, "");
  const store = createStore(initialState());
  mountShell(element, store);
  const base = new URL(`../examples/${name}/.syncrel/`, location.href).href;
  const files = await fetchPlanFolder(base);
  store.set({
    graph: graphFromFolder(files),
    source: { kind: "example", readOnly: true, readOnlyReason: "This is an example plan." },
    sync: { status: "read-only", updatedAt: null },
  });
};

if (root) void start(root);
