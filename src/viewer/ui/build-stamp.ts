export interface BuildInfo {
  sha: string;
  ref: string;
  milestone: string;
  time: string;
}

const LOCAL_BUILD: BuildInfo = { sha: "local", ref: "local", milestone: "local", time: "" };

/** The stamp Vite baked in, or "local" when the define is missing (unit tests). */
export const buildInfo = (): BuildInfo =>
  typeof __BUILD__ === "undefined" ? LOCAL_BUILD : __BUILD__;

/** "M4 · a1b2c3d", or "local" for a build without CI variables. */
export const buildStampText = (info: BuildInfo = buildInfo()): string => {
  const sha = info.sha === "local" ? "local" : info.sha.slice(0, 7);
  if (info.milestone === "local" && sha === "local") return "local";
  return `${info.milestone} · ${sha}`;
};

const escapeAttr = (value: string): string =>
  value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/** Footer stamp markup. The title carries the branch and build time. In a menu, which may hold
 *  only menu items, the stamp is presentational. */
export const renderBuildStamp = (info: BuildInfo = buildInfo(), options: { inMenu?: boolean } = {}): string => {
  const title = [`Branch ${info.ref}`, info.time ? `built ${info.time}` : ""].filter(Boolean).join(", ");
  const role = options.inMenu ? ' role="none"' : "";
  return `<footer class="build-stamp" data-build-stamp${role} title="${escapeAttr(title)}">${escapeAttr(
    buildStampText(info),
  )}</footer>`;
};
