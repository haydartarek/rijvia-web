import robots from "@/app/robots";
import { DEFAULT_APP_URL } from "@/lib/site-copy";

describe("robots policy", () => {
  it("blocks AI training crawlers but not the user-triggered ChatGPT fetcher", () => {
    const rules = robots().rules;
    const list = Array.isArray(rules) ? rules : [rules];
    const blocked = list.flatMap((rule) =>
      Array.isArray(rule.userAgent) ? rule.userAgent : [rule.userAgent],
    );

    expect(blocked).toEqual(expect.arrayContaining(["GPTBot", "CCBot", "anthropic-ai", "ClaudeBot"]));
    expect(blocked).not.toContain("ChatGPT-User");
  });

  it("keeps public content crawlable and private surfaces blocked", () => {
    const policy = robots();
    const defaultRule = Array.isArray(policy.rules)
      ? policy.rules.find((rule) => rule.userAgent === "*")
      : policy.rules;
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || DEFAULT_APP_URL;

    expect(defaultRule).toEqual(
      expect.objectContaining({
        allow: expect.arrayContaining([
          "/",
          "/traffic-signs/",
          "/nl/traffic-signs/",
          "/fr/traffic-signs/",
          "/ar/traffic-signs/",
          "/lessons/",
        ]),
        disallow: expect.arrayContaining(["/admin", "/api/", "/dashboard"]),
      }),
    );
    expect(defaultRule?.disallow).not.toContain("/_next/");
    expect(defaultRule?.allow).toEqual(
      expect.arrayContaining([
        "/practice",
        "/practice/random",
        "/exam",
        "/nl/practice",
        "/fr/practice/random",
        "/ar/exam",
      ]),
    );
    expect(defaultRule?.disallow).not.toContain("/practice");
    expect(defaultRule?.disallow).not.toContain("/exam");
    expect(defaultRule?.disallow).toEqual(
      expect.arrayContaining(["/practice/", "/exam/"]),
    );
    expect(policy.sitemap).toBe(appUrl + "/sitemap.xml");
    expect(policy.host).toBe(appUrl);
  });
});
