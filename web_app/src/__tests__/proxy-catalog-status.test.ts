import { isMissingCatalogEntry } from "@/lib/server/catalog-route-status";

describe("public lesson and traffic sign proxy status", () => {
  const originalFetch = global.fetch;
  const originalBackendUrl = process.env.BACKEND_URL;

  beforeEach(() => {
    process.env.BACKEND_URL = "https://backend.example.test";
  });

  afterEach(() => {
    global.fetch = originalFetch;
    if (originalBackendUrl === undefined) delete process.env.BACKEND_URL;
    else process.env.BACKEND_URL = originalBackendUrl;
    jest.restoreAllMocks();
  });

  it.each([
    ["/lessons/les-9999", "https://backend.example.test/api/lessons/les-9999"],
    ["/lessons/les-9999/", "https://backend.example.test/api/lessons/les-9999"],
    ["/traffic-signs/ZZ99", "https://backend.example.test/api/traffic-signs/ZZ99"],
    ["/traffic-signs/ZZ99/exam/1", "https://backend.example.test/api/traffic-signs/ZZ99"],
    ["/traffic-signs/ZZ99/practice", "https://backend.example.test/api/traffic-signs/ZZ99"],
  ])("marks %s as missing only on a confirmed backend 404", async (pathname, url) => {
    global.fetch = jest.fn().mockResolvedValue({ status: 404 }) as jest.Mock;

    await expect(isMissingCatalogEntry(pathname)).resolves.toBe(true);
    expect(global.fetch).toHaveBeenCalledWith(
      url,
      expect.objectContaining({ headers: { Accept: "application/json" } }),
    );
  });

  it("keeps existing lessons and signs", async () => {
    global.fetch = jest.fn().mockResolvedValue({ status: 200 }) as jest.Mock;

    await expect(isMissingCatalogEntry("/lessons/les-1")).resolves.toBe(false);
    await expect(isMissingCatalogEntry("/traffic-signs/A21")).resolves.toBe(false);
  });

  it("never turns an outage into a 404", async () => {
    global.fetch = jest.fn()
      .mockResolvedValueOnce({ status: 500 })
      .mockResolvedValueOnce({ status: 503 })
      .mockRejectedValueOnce(new Error("unavailable")) as jest.Mock;

    await expect(isMissingCatalogEntry("/lessons/les-1")).resolves.toBe(false);
    await expect(isMissingCatalogEntry("/traffic-signs/A21")).resolves.toBe(false);
    await expect(isMissingCatalogEntry("/lessons/les-2")).resolves.toBe(false);
  });

  it("ignores listings, the favorites page and unrelated routes without asking the backend", async () => {
    global.fetch = jest.fn() as jest.Mock;

    for (const pathname of [
      "/lessons",
      "/traffic-signs",
      "/traffic-signs/favorites",
      "/traffic-signs/favorites/practice",
      "/lessons/les-1/2/3",
      "/blog/some-post",
      "/dashboard",
    ]) {
      await expect(isMissingCatalogEntry(pathname)).resolves.toBe(false);
    }
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("decodes an encoded code once before asking the backend", async () => {
    global.fetch = jest.fn().mockResolvedValue({ status: 404 }) as jest.Mock;

    await isMissingCatalogEntry("/traffic-signs/A%2021");
    expect(global.fetch).toHaveBeenCalledWith(
      "https://backend.example.test/api/traffic-signs/A%2021",
      expect.anything(),
    );
  });
});
