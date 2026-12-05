import "./styles/index.css";
import "./styles/shell.css";
import "./styles/open.css";
import "./styles/map.css";
import "./styles/outline.css";
import "./styles/inspector.css";
import "./styles/fields.css";
import "./styles/roadmap.css";
import "./styles/spec.css";
import "./styles/progress.css";
import "./styles/review.css";
import "./styles/history.css";
import "./styles/transfer.css";
import "./styles/edit.css";
import { startViewer } from "./app";

const root = document.querySelector<HTMLElement>("#viewer");
if (root) startViewer(root);
