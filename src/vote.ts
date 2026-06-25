import "./styles.css";
import { decodeSurveyToken } from "./domain/survey";
import { escapeHtml } from "./ui/render-utils";

const root = document.querySelector<HTMLDivElement>("#vote-app");
if (!root) throw new Error("Missing #vote-app root.");

const params = new URL(window.location.href).searchParams;
const token = params.get("q") ?? "";

try {
  const payload = decodeSurveyToken(token);
  root.innerHTML = `
    <main class="vote-page">
      <section class="vote-panel">
        <header>
          <strong>Syncrel</strong>
          <h1>${escapeHtml(payload.workspaceName)}</h1>
          <span>${escapeHtml(payload.audience)}</span>
        </header>
        <form data-vote-form>
          <label>
            <span>Respondent</span>
            <input name="respondent" value="Aramco PMO" />
          </label>
          ${payload.features.map((feature) => `
            <article class="vote-feature">
              <h2>${escapeHtml(feature.name)}</h2>
              <p>${escapeHtml(feature.summary)}</p>
              <label>
                <span>Priority</span>
                <input name="score:${escapeHtml(feature.id)}" type="range" min="0" max="5" value="3" />
              </label>
              <textarea name="note:${escapeHtml(feature.id)}" placeholder="Note"></textarea>
            </article>
          `).join("")}
          <button type="submit">Generate response</button>
          <label>
            <span>Copy response</span>
            <textarea data-response-output readonly></textarea>
          </label>
        </form>
      </section>
    </main>
  `;

  root.querySelector<HTMLFormElement>("[data-vote-form]")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget as HTMLFormElement);
    const respondent = String(form.get("respondent") ?? "Anonymous");
    const response = {
      respondent,
      receivedAt: Date.now(),
      votes: payload.features.map((feature) => ({
        entityId: feature.id,
        score: Number(form.get(`score:${feature.id}`) ?? 0),
        note: String(form.get(`note:${feature.id}`) ?? ""),
      })),
    };
    const output = root.querySelector<HTMLTextAreaElement>("[data-response-output]");
    if (output) {
      output.value = JSON.stringify(response, null, 2);
      output.focus();
      output.select();
    }
  });
} catch (error) {
  const message = error instanceof Error ? error.message : "Invalid voting packet.";
  root.innerHTML = `
    <main class="vote-page">
      <section class="vote-panel">
        <header>
          <strong>Syncrel</strong>
          <h1>Voting packet unavailable</h1>
          <span>${escapeHtml(message)}</span>
        </header>
      </section>
    </main>
  `;
}
