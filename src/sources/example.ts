// ExampleSource: `?example=<name>` loads `examples/<name>/.syncrel/` from this site. Examples
// can be edited to try Syncrel out; the changes stay in the tab.

import { type Fetcher, MissingPlanError, fetchPlanFolder } from "./fetch-folder";
import { type PlanSource, PlanSourceError } from "./types";

/** Example names are plain slugs. */
export const exampleName = (value: string | null | undefined): string | null =>
  value && /^[a-z0-9][a-z0-9-]{0,63}$/i.test(value) ? value.toLowerCase() : null;

export const exampleSource = (name: string, page: string = location.href, fetcher?: Fetcher): PlanSource => ({
  info: { kind: "example", readOnly: false },
  async read() {
    try {
      return await fetchPlanFolder(new URL(`../examples/${name}/.syncrel/`, page).href, fetcher);
    } catch (error) {
      if (error instanceof MissingPlanError) throw new PlanSourceError(`There is no example plan called ${name}.`);
      throw error;
    }
  },
});
