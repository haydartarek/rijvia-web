import { roleAvatarClass, roleSelectClass } from "./admin-role-style";

describe("admin role styles", () => {
  it("uses brand tokens, not ad-hoc palette colours", () => {
    for (const role of ["ADMIN", "MODERATOR", "USER"]) {
      expect(roleAvatarClass(role)).not.toMatch(/purple|blue-|slate/);
      expect(roleSelectClass(role)).not.toMatch(/purple|blue-|slate/);
    }
    expect(roleAvatarClass("ADMIN")).toBe("bg-primary");
    expect(roleAvatarClass("MODERATOR")).toBe("bg-brand-navy");
  });

  it("falls back to the neutral user style for unknown roles", () => {
    expect(roleAvatarClass("SOMETHING_ELSE")).toBe(roleAvatarClass("USER"));
    expect(roleSelectClass("SOMETHING_ELSE")).toBe(roleSelectClass("USER"));
  });
});
