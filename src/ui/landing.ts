import { createWorkspaceRoomId } from "../domain/share";
import { workspaceTemplates, workspaceTemplateUrl } from "../domain/workspace-templates";
import { renderBrandMark } from "./brand";

type LandingAccess = "edit" | "view";

const STARTER_ROOM = "syncrel-start";
const SNAPSHOT_ROOM = "syncrel-snapshot";

const frameworkNames = [
  "RICE",
  "Story Map",
  "Revenue",
  "Kano",
  "OKRs",
  "JTBD",
  "North Star",
  "MoSCoW",
  "OST",
  "WSJF",
  "ICE",
  "Now Next Later",
];

const compareRows = [
  {
    title: "Syncrel vs Miro and FigJam",
    body: "Whiteboards are blank canvas. Syncrel keeps the canvas, then ties each card to fields, specs, polls, and exportable data.",
  },
  {
    title: "Syncrel vs Eraser",
    body: "Eraser is great for diagrams and docs. Syncrel starts earlier: prioritizing product bets before handoff.",
  },
  {
    title: "Syncrel vs Fibery and Notion",
    body: "Fibery and Notion can model anything. Syncrel skips setup and starts with product frameworks.",
  },
  {
    title: "Syncrel vs spreadsheets and forms",
    body: "Tables capture fields. Syncrel keeps messy thinking connected to structured rows.",
  },
];

const brandMark = renderBrandMark("landing-brand__mark");
const appVersion = __APP_VERSION__;

export const landingWorkspaceUrl = (room = STARTER_ROOM, access: LandingAccess = "edit"): string => {
  const encodedRoom = encodeURIComponent(room);
  return access === "view"
    ? `?room=${encodedRoom}&access=view`
    : `?room=${encodedRoom}`;
};

export const landingSnapshotUrl = (room = SNAPSHOT_ROOM): string =>
  `?room=${encodeURIComponent(room)}&access=view&p2p=0`;

export const renderLandingPage = (startRoom = createWorkspaceRoomId()): string => `
  <main class="landing-shell">
    <header class="landing-header">
      <a class="landing-brand" href="/" aria-label="Syncrel home">
${brandMark}
        <strong>Syncrel</strong>
      </a>
      <nav class="landing-nav" aria-label="Landing navigation">
        <a href="#workflow">Workflow</a>
        <a href="#system">Product</a>
        <a href="#frameworks">Frameworks</a>
        <a href="#compare">Compare</a>
        <a href="#start">Start</a>
      </nav>
      <a class="landing-header__cta" href="${landingWorkspaceUrl(startRoom)}" data-landing-app-link>Try it now</a>
    </header>

    <section class="landing-hero" aria-labelledby="landing-title">
      <div class="landing-hero__copy">
        <h1 id="landing-title">Product strategy that stays connected.</h1>
        <p class="landing-hero__lede">One graph keeps your map, prioritization fields, specs, and polls in sync.</p>
        <p class="landing-hero__trust">Local-first &middot; No account &middot; Free &middot; Your data stays in your browser.</p>
        <p class="landing-hero__support">
          Open a browser-based workspace for maps, fields, specs, and feedback.
        </p>
        <div class="landing-actions" aria-label="Primary actions">
          <a class="landing-button landing-button--primary" href="${landingWorkspaceUrl(startRoom)}" data-landing-app-link>Try it now &mdash; no signup</a>
          <a class="landing-button landing-button--secondary" href="${landingSnapshotUrl()}">Open clean snapshot</a>
        </div>
        <dl class="landing-signal-strip" aria-label="Product signals">
          <div>
            <dt>Canvas</dt>
            <dd>Ideate freely</dd>
          </div>
          <div>
            <dt>Fields</dt>
            <dd>Structure fast</dd>
          </div>
          <div>
            <dt>Specs</dt>
            <dd>Write in context</dd>
          </div>
        </dl>
      </div>

      <section class="landing-product-preview" aria-label="Syncrel product preview">
        <picture class="landing-product-preview__media">
          <source srcset="/screenshots/workspace.webp" type="image/webp" />
          <img
            src="/screenshots/workspace.png"
            width="1440"
            height="960"
            alt="Actual Syncrel workspace showing the Map, Fields table, Spec document, Inline polls, and Starter notes"
          />
        </picture>
        <p class="landing-product-preview__caption">
          Actual Syncrel workspace: Map, Fields, Spec, Polls.
        </p>
      </section>
    </section>

    <section class="landing-section landing-workflow" id="workflow">
      <div class="landing-section__head">
        <span>Workflow</span>
        <h2>Choose a framework, shape the graph, write the spec, share the room.</h2>
        <p>teammates can read, vote, and respond in context.</p>
      </div>
      <div class="landing-workflow__steps" aria-label="Syncrel workflow">
        <article>
          <span>01</span>
          <h3>Select framework</h3>
          <p>Pick RICE, Story Map, Revenue, or another focused model.</p>
        </article>
        <article>
          <span>02</span>
          <h3>Customise nodes</h3>
          <p>Edit cards, fields, and relations in one graph.</p>
        </article>
        <article>
          <span>03</span>
          <h3>Add spec docs + polls</h3>
          <p>Write the decision narrative beside the map.</p>
        </article>
        <article>
          <span>04</span>
          <h3>Share edit and view links</h3>
          <p>Invite collaborators or read-only reviewers.</p>
        </article>
      </div>
      <div class="landing-workflow__share" aria-label="Share loop">
        <strong>Share loop</strong>
        <span>Edit link for builders</span>
        <span>View link for readers</span>
        <span>Unique poll votes</span>
      </div>
    </section>

    <section class="landing-section" id="system">
      <div class="landing-section__head">
        <span>System</span>
        <h2>One graph, four working surfaces.</h2>
        <p>Map, grid, spec, and polls render from the same local-first state.</p>
      </div>
      <div class="landing-system-grid">
        <article>
          <span>01</span>
          <h3>Map the idea</h3>
          <p>Cards and relations stay spatial.</p>
        </article>
        <article>
          <span>02</span>
          <h3>Apply structure</h3>
          <p>Framework fields stay editable.</p>
        </article>
        <article>
          <span>03</span>
          <h3>Write the spec</h3>
          <p>Docs stay beside decisions.</p>
        </article>
        <article>
          <span>04</span>
          <h3>Validate with polls</h3>
          <p>Readers vote inside context.</p>
        </article>
      </div>
    </section>

    <section class="landing-section landing-framework-band" id="frameworks">
      <div class="landing-section__head">
        <span>Frameworks</span>
        <h2>Opt-in modules, editable fields.</h2>
        <p>Start with structure, then make it yours.</p>
      </div>
      <div class="landing-framework-list" aria-label="Framework Library">
        ${frameworkNames.map((name) => `<span>${name}</span>`).join("")}
      </div>
    </section>

    <section class="landing-section" id="compare">
      <div class="landing-section__head">
        <span>Compare</span>
        <h2>Focused where incumbents sprawl.</h2>
        <p>Syncrel is not another generic whiteboard; it is technical product thinking with structure attached.</p>
      </div>
      <div class="landing-comparison">
        ${compareRows.map((row) => `
          <article>
            <h3>${row.title}</h3>
            <p>${row.body}</p>
          </article>
        `).join("")}
      </div>
    </section>

    <section class="landing-section landing-negative">
      <div>
        <span>Boundaries</span>
        <h2>What Syncrel is not</h2>
      </div>
      <ul>
        <li><strong>It is not a survey product.</strong> Feedback lives in specs, tied to the decision.</li>
        <li><strong>It is not a generic project tracker.</strong> The flow is ideation, frameworks, fields, specs, and handoff.</li>
        <li><strong>It is not a diagram export toy.</strong> The canvas is the working surface, not just an artifact.</li>
      </ul>
    </section>

    <section class="landing-start" id="start">
      <div>
        <span>GET STARTED</span>
        <h2>Open a room and start.</h2>
        <p>Starter notes already connect to fields and specs.</p>
      </div>
      <div class="landing-start__actions">
        <a class="landing-button landing-button--primary" href="${landingWorkspaceUrl(startRoom)}" data-landing-app-link>Try it now &mdash; no signup</a>
        <a class="landing-button landing-button--secondary" href="#compare">Compare first</a>
      </div>
      <div class="landing-template-list" aria-label="Workspace templates">
        ${workspaceTemplates.map((template) => `
          <a href="${workspaceTemplateUrl(template.id)}" data-landing-template="${template.id}" title="${template.description}">
            <strong>${template.label}</strong>
          </a>
        `).join("")}
      </div>
    </section>

    <footer class="landing-footer" id="changelog">
      <span>Syncrel <small>v${appVersion}</small></span>
      <p>
        built by <a href="https://tanziro.com/" target="_blank" rel="noreferrer">tanziro.com</a>
        &middot; <a href="#changelog">changelog</a>
        &middot; <a href="https://buymeacoffee.com/tanzir" target="_blank" rel="noreferrer">buy me a coffee</a>
      </p>
    </footer>
  </main>
`;
