import { describe, expect, it } from "vitest";
import {
  ARROW_RELATIONS,
  CARD_TYPES,
  CLASSIC_BRACKETS,
  MARK_STATES,
  RELATION_ARROWS,
  SHAPE_TYPES,
  TASK_MARKS,
  TYPE_SHAPES,
  isCardStatus,
  isCardType,
  isHorizon,
} from "../../src/format/vocab";

describe("format vocabulary", () => {
  it("maps every card type to a shape that reads back as the same type", () => {
    for (const type of CARD_TYPES) expect(SHAPE_TYPES[TYPE_SHAPES[type]]).toBe(type);
    expect(Object.keys(SHAPE_TYPES)).toHaveLength(CARD_TYPES.length);
  });

  it("maps every relation to an arrow and back", () => {
    for (const [relation, arrow] of Object.entries(RELATION_ARROWS)) expect(ARROW_RELATIONS[arrow]).toBe(relation);
    expect(ARROW_RELATIONS["--x"]).toBe("blocks");
    expect(ARROW_RELATIONS["-.->"]).toBe("signal");
  });

  it("maps every task state to a mark and back", () => {
    for (const [state, mark] of Object.entries(TASK_MARKS)) expect(MARK_STATES[mark]).toBe(state);
    expect(MARK_STATES.X).toBe("done");
  });

  it("checks double brackets before single ones", () => {
    const opens = CLASSIC_BRACKETS.map((bracket) => bracket.open);
    expect(opens.indexOf("((")).toBeLessThan(opens.indexOf("["));
    expect(opens.indexOf("([")).toBeLessThan(opens.indexOf("["));
    expect(CLASSIC_BRACKETS.find((bracket) => bracket.open === "((")?.type).toBe("goal");
  });

  it("recognises statuses, horizons and types", () => {
    expect(isCardStatus("active")).toBe(true);
    expect(isCardStatus("doing")).toBe(false);
    expect(isHorizon("later")).toBe(true);
    expect(isHorizon("soon")).toBe(false);
    expect(isCardType("deliverable")).toBe(true);
    expect(isCardType("epic")).toBe(false);
  });
});
