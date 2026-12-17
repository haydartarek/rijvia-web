import type { MetadataRoute } from "next";
import { DEFAULT_APP_URL } from "@/lib/site-copy";
import { URL_LOCALES } from "@/lib/i18n-routing";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || DEFAULT_APP_URL;

export default function robots(): MetadataRoute.Robots {
  const privatePaths = [
    "/dashboard",
    "/profile",
    "/analytics",
    "/admin",
  ];
  const publicLearningPaths = ["/practice", "/practice/random", "/exam"];
  const privateLearningPaths = ["/practice/", "/exam/"];

  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/traffic-signs/",
          ...URL_LOCALES.map((locale) => "/" + locale + "/traffic-signs/"),
          "/lessons/",
          "/about",
          "/contact",
          "/faq",
          "/terms",
          "/privacy-policy",
          "/cookie-policy",
          "/disclaimer",
          ...publicLearningPaths,
          ...URL_LOCALES.flatMap((locale) =>
            publicLearningPaths.map((path) => "/" + locale + path),
          ),
        ],
        disallow: [
          ...privatePaths,
          ...privateLearningPaths,
          ...URL_LOCALES.flatMap((locale) =>
            [...privatePaths, ...privateLearningPaths].map(
              (path) => "/" + locale + path,
            ),
          ),
          "/api/",
        ],
      },
      {
        userAgent: [
          // Training crawlers stay blocked. ChatGPT-User is not listed: it only fetches a page
          // when a person asks ChatGPT about it, so blocking it only hides Rijvia from answers.
          "GPTBot",
          "CCBot",
          "anthropic-ai",
          "ClaudeBot",
        ],
        disallow: ["/"],
      },
    ],
    sitemap: APP_URL + "/sitemap.xml",
    host: APP_URL,
  };
}
