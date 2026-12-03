import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { combinationFor, evidenceCode, isCorrect, sanitizeDigit, turnDigit } from "./lock";
import { digit } from "./arbitraries.test-utils";

describe("lock", () => {
  it("matches the chapter combinations", () => {
    expect(combinationFor([{ digit: "7" }, { digit: "3" }, { digit: "1" }])).toBe("731");
    expect(isCorrect("731", [{ digit: "7" }, { digit: "3" }, { digit: "1" }])).toBe(true);
    expect(isCorrect("713", [{ digit: "7" }, { digit: "3" }, { digit: "1" }])).toBe(false);
  });

  it("turning a dial up then down is a no-op, and ten turns wrap around (property)", () => {
    fc.assert(
      fc.property(digit, d => {
        expect(turnDigit(turnDigit(d, 1), -1)).toBe(d);
        let value = d;
        for (let i = 0; i < 10; i += 1) value = turnDigit(value, 1);
        expect(value).toBe(d);
      })
    );
  });

  it("sanitised input is empty or a single digit (property)", () => {
    fc.assert(fc.property(fc.string(), input => { expect(sanitizeDigit(input)).toMatch(/^[0-9]?$/); }));
  });

  it("only the full combination opens the lock (property)", () => {
    fc.assert(
      fc.property(fc.array(digit, { minLength: 1, maxLength: 6 }), fc.array(digit, { minLength: 1, maxLength: 6 }), (a, b) => {
        const clues = a.map(d => ({ digit: d }));
        expect(isCorrect(b.join(""), clues)).toBe(a.join("") === b.join(""));
      })
    );
  });

  it("evidence code reveals exactly the found digits", () => {
    const clues = [{ id: "a", digit: "4" }, { id: "b", digit: "8" }, { id: "c", digit: "2" }];
    expect(evidenceCode(clues, new Set(["c"]))).toBe("••2");
  });
});
