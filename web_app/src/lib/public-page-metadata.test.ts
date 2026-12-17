import { createPublicPageMetadata } from "./public-page-metadata";
import { getRequestLocale } from "@/lib/server/request-locale";

jest.mock("server-only", () => ({}));
jest.mock("@/lib/server/request-locale", () => ({ getRequestLocale: jest.fn() }));

describe("public page titles", () => {
  it.each([
    ["en", "About Rijvia"],
    ["nl", "Over Rijvia"],
    ["fr", "À propos de Rijvia"],
    ["ar", "عن Rijvia"],
  ])("keeps the brand in the %s about title", async (locale, title) => {
    (getRequestLocale as jest.Mock).mockResolvedValue(locale);

    const metadata = await createPublicPageMetadata("about", "/about");

    expect(metadata.title).toEqual({ absolute: title });
  });
});
