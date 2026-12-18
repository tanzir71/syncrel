// The landing page at / (DESIGN.md §8): what Syncrel is, in ten sections, built from the same
// components as the viewer. Mockups are real DOM and inline SVG, so they stay sharp.

import "../viewer/styles/index.css";
import "./landing.css";
import { renderBuildStamp } from "../viewer/ui/build-stamp";
import { CLIPS } from "./clips";
import { compare } from "./compare";
import { free, howItWorks } from "./flows";
import { hero, nav } from "./hero";
import { startMotion } from "./motion";
import { agents, closing, footer, lenses, mermaid, whyNotMarkdown } from "./sections";

export const landingHtml = (stamp = renderBuildStamp()): string =>
  `${nav()}<main id="main">${hero()}${howItWorks()}${whyNotMarkdown()}${mermaid()}${lenses()}${agents()}${compare()}${free()}${closing()}</main>${footer(stamp)}`;

const root = document.getElementById("landing");
if (root) {
  root.innerHTML = landingHtml();
  startMotion(root, CLIPS);
}
