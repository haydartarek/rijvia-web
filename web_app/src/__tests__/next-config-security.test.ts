import nextConfig from "../../next.config";

describe("next.config image optimizer", () => {
  it("only fetches images from the hosts the site really uses", () => {
    const patterns = nextConfig.images?.remotePatterns ?? [];
    const hosts = patterns.map((pattern) =>
      pattern instanceof URL ? pattern.hostname : pattern.hostname,
    );

    expect(hosts).toEqual(
      expect.arrayContaining(["i.ytimg.com", "api.rijvia.be", "rijvia.be"]),
    );
    expect(hosts.some((host) => host.includes("*"))).toBe(false);
    expect(
      patterns.every((pattern) =>
        pattern instanceof URL ? pattern.protocol === "https:" : pattern.protocol === "https",
      ),
    ).toBe(true);
  });
});
