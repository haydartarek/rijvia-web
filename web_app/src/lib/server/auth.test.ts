import { getForwardedClientHeaders } from "@/lib/server/auth";

const requestWith = (value: string | null) => ({
  headers: new Headers(value === null ? {} : { "x-forwarded-for": value }),
});

describe("getForwardedClientHeaders", () => {
  it("passes on the first address that the reverse proxy reported", () => {
    expect(getForwardedClientHeaders(requestWith("203.0.113.9, 10.0.0.2"))).toEqual({
      "X-Forwarded-For": "203.0.113.9",
    });
    expect(getForwardedClientHeaders(requestWith("2001:db8::1"))).toEqual({
      "X-Forwarded-For": "2001:db8::1",
    });
  });

  it("sends nothing when the header is missing or is not an address", () => {
    expect(getForwardedClientHeaders(requestWith(null))).toEqual({});
    expect(getForwardedClientHeaders(requestWith("not an ip; DROP"))).toEqual({});
    expect(getForwardedClientHeaders(requestWith(""))).toEqual({});
  });
});
