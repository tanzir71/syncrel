// A free alternative to Eraser, built for plans (landing image 08). M11.4 adds the table and the
// plain-text tools with their dated footnote.

import { sectionHead } from "./flows";

export const compare = (): string => `
<section class="lp-section" id="compare" aria-labelledby="compare-title">
  <div class="lp-wrap">
    ${sectionHead("compare", "A free alternative to Eraser, built for plans", "Eraser is excellent at architecture diagrams grounded in live systems. Syncrel does a narrower job: the plan your agent writes and works from. If that is the job you need done, it should not cost a seat.")}
  </div>
</section>`;
