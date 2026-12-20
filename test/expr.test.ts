import { describe, expect, it } from "vitest";
import { evaluate, identifiers } from "../src/expr";

describe("evaluate", () => {
  const vars = { a: 10, b: 4 };
  it("does arithmetic with precedence", () => {
    expect(evaluate("a + b * 2", vars)).toBe(18);
    expect(evaluate("(a + b) * 2", vars)).toBe(28);
    expect(evaluate("a / b - 1", vars)).toBe(1.5);
    expect(evaluate("-a + 1_000", vars)).toBe(990);
  });
  it("supports min and max", () => {
    expect(evaluate("max(a - 30, 0)", vars)).toBe(0);
    expect(evaluate("min(a, b, 3)", vars)).toBe(3);
  });
  it("rejects unknown names and anything else", () => {
    expect(() => evaluate("c + 1", vars)).toThrow(/unknown quantity/);
    expect(() => evaluate("a.constructor", vars)).toThrow();
    expect(() => evaluate("alert(1)", vars)).toThrow();
    expect(() => evaluate("a / 0", vars)).toThrow(/division by zero/);
    expect(() => evaluate("a +", vars)).toThrow();
  });
  it("lists identifiers", () => {
    expect(identifiers("max(log_gb - 5, 0) * hosts")).toEqual(["log_gb", "hosts"]);
  });
});
