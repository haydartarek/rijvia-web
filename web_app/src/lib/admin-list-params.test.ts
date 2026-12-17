import {
  generatePageNumbers,
  parseOptionParam,
  parsePageParam,
} from "./admin-list-params";

describe("admin list params", () => {
  it.each([
    [null, 0],
    ["", 0],
    ["abc", 0],
    ["-3", 0],
    ["1.5", 0],
    ["0", 0],
    ["7", 7],
  ])("parses page %p as %p", (input, expected) => {
    expect(parsePageParam(input)).toBe(expected);
  });

  it("accepts only listed options", () => {
    expect(parseOptionParam("50", [10, 20, 50], 20)).toBe(50);
    expect(parseOptionParam("500", [10, 20, 50], 20)).toBe(20);
    expect(parseOptionParam(null, [10, 20, 50], 20)).toBe(20);
    expect(parseOptionParam("desc", ["asc", "desc"] as const, "asc")).toBe("desc");
    expect(parseOptionParam("DROP", ["asc", "desc"] as const, "asc")).toBe("asc");
  });

  it("shows first, last and the neighbours of the current page", () => {
    expect(generatePageNumbers(0, 3)).toEqual([0, 1, 2]);
    expect(generatePageNumbers(10, 20)).toEqual([0, 8, 9, 10, 11, 12, 19]);
    expect(generatePageNumbers(0, 0)).toEqual([]);
  });
});
