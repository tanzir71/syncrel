import { createWorkspaceRoomId } from "../domain/share";
import { escapeHtml } from "./render-utils";
import { renderBrandMark } from "./brand";

const bootMark = renderBrandMark("boot-screen__mark");

export const bootRoomNameFromHref = (href = window.location.href): string => {
  const room = new URL(href).searchParams.get("room");
  return room ? room : "workspace";
};

export const freshWorkspaceHref = (room = createWorkspaceRoomId()): string =>
  `?room=${encodeURIComponent(room)}`;

const technicalDetail = (error: unknown): string => {
  if (error instanceof Error) {
    return [error.name, error.message, error.stack].filter(Boolean).join("\n\n");
  }
  return String(error ?? "Unknown startup error");
};

export const renderBootScreen = (roomName = "workspace"): string => `
  <main class="boot-screen" aria-live="polite">
    <section class="boot-screen__card" aria-label="Opening Syncrel workspace">
      ${bootMark}
      <div>
        <h1>Syncrel</h1>
        <p>Opening ${escapeHtml(roomName)}</p>
      </div>
      <span class="boot-screen__progress" aria-hidden="true"></span>
    </section>
  </main>
`;

export const renderBootError = (error: unknown, freshRoom = createWorkspaceRoomId()): string => `
  <main class="boot-screen boot-screen--error" aria-live="assertive">
    <section class="boot-screen__card" aria-labelledby="boot-error-title">
      ${bootMark}
      <div>
        <h1 id="boot-error-title">Couldn't open this workspace</h1>
        <p>Try again, or start a fresh local workspace.</p>
      </div>
      <details>
        <summary>Technical detail</summary>
        <pre>${escapeHtml(technicalDetail(error))}</pre>
      </details>
      <div class="boot-screen__actions">
        <button type="button" data-boot-retry>Retry</button>
        <a href="${freshWorkspaceHref(freshRoom)}">Start a fresh workspace</a>
      </div>
    </section>
  </main>
`;

export const bindBootErrorActions = (
  root: ParentNode,
  retry: () => void,
): void => {
  root.querySelector<HTMLButtonElement>("[data-boot-retry]")?.addEventListener("click", retry);
};
