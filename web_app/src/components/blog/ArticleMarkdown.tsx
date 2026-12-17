import type { ReactNode } from "react";
import type { Element, ElementContent, Root, Text } from "hast";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";
import { articleLinkTarget, planContextualLinks, normaliseTarget } from "@/components/seo/contextual-links";
import { localizeHref } from "@/lib/i18n-routing";
import type { SiteLocale } from "@/lib/site-copy";

interface ArticleMarkdownProps {
  body: string;
  className?: string;
  typography?: Partial<ArticleTypography> | null;
  afterSecondParagraph?: ReactNode;
  /** Turns phrases already in the body into links to lessons, signs and practice. */
  contextualLinks?: { locale: SiteLocale; selfPath: string; exclude: readonly string[] };
}

function markSecondParagraph() {
  return (tree: Root) => {
    // Count body paragraphs only, excluding paragraphs inside lists or quotations.
    const paragraph = tree.children.filter(
      (node) => node.type === "element" && node.tagName === "p",
    )[1];
    if (paragraph?.type === "element") {
      paragraph.properties.dataLearningCards = true;
    }
  };
}

type ContextualLinkOptions = NonNullable<ArticleMarkdownProps["contextualLinks"]>;

const NOT_LINKABLE = new Set(["a", "h1", "h2", "h3", "h4", "h5", "h6", "code", "pre", "table"]);

function linkPhrases({ locale, selfPath, exclude }: ContextualLinkOptions) {
  return () => (tree: Root) => {
    const texts: { parent: Element; node: Text }[] = [];
    const written = new Set(exclude.map(normaliseTarget));
    const walk = (parent: Root | Element, inText: boolean) => {
      for (const child of parent.children) {
        if (child.type === "text" && inText && parent.type === "element") {
          texts.push({ parent, node: child });
        } else if (child.type === "element") {
          if (child.tagName === "a") written.add(normaliseTarget(String(child.properties.href ?? "")));
          if (!NOT_LINKABLE.has(child.tagName)) walk(child, inText || child.tagName === "p" || child.tagName === "li");
        }
      }
    };
    walk(tree, false);

    const plan = planContextualLinks({
      blocks: texts.map(({ node }) => node.value),
      language: locale,
      selfPath,
      used: written,
      limit: 6,
    });

    texts.forEach(({ parent, node }, index) => {
      if (!plan[index].length) return;
      const parts: ElementContent[] = [];
      let position = 0;
      for (const link of [...plan[index]].sort((a, b) => a.start - b.start)) {
        parts.push({ type: "text", value: node.value.slice(position, link.start) });
        parts.push({
          type: "element",
          tagName: "a",
          properties: { href: link.href },
          children: [{ type: "text", value: node.value.slice(link.start, link.end) }],
        });
        position = link.end;
      }
      parts.push({ type: "text", value: node.value.slice(position) });
      parent.children.splice(parent.children.indexOf(node), 1, ...parts);
    });
  };
}

export interface ArticleTypography {
  h1Size: "COMPACT" | "DEFAULT" | "LARGE";
  h2Size: "COMPACT" | "DEFAULT" | "LARGE";
  h3Size: "COMPACT" | "DEFAULT" | "LARGE";
  h4Size: "COMPACT" | "DEFAULT" | "LARGE";
  paragraphSize: "COMPACT" | "DEFAULT" | "LARGE";
  textColor: "DEFAULT" | "MUTED" | "PRIMARY" | "SECONDARY";
}

export const DEFAULT_ARTICLE_TYPOGRAPHY: ArticleTypography = {
  h1Size: "DEFAULT",
  h2Size: "DEFAULT",
  h3Size: "DEFAULT",
  h4Size: "DEFAULT",
  paragraphSize: "DEFAULT",
  textColor: "DEFAULT",
};

const H1_CLASSES = {
  COMPACT: "text-2xl sm:text-3xl",
  DEFAULT: "text-3xl sm:text-4xl",
  LARGE: "text-4xl sm:text-5xl",
} as const;
const H2_CLASSES = {
  COMPACT: "text-xl sm:text-2xl",
  DEFAULT: "text-2xl sm:text-3xl",
  LARGE: "text-3xl sm:text-4xl",
} as const;
const H3_CLASSES = {
  COMPACT: "text-base sm:text-lg",
  DEFAULT: "text-xl sm:text-2xl",
  LARGE: "text-2xl sm:text-3xl",
} as const;
const H4_CLASSES = {
  COMPACT: "text-sm",
  DEFAULT: "text-base sm:text-lg",
  LARGE: "text-lg sm:text-xl",
} as const;
const PARAGRAPH_CLASSES = {
  COMPACT: "text-sm",
  DEFAULT: "text-base",
  LARGE: "text-lg",
} as const;
const COLOR_CLASSES = {
  DEFAULT: "text-foreground",
  MUTED: "text-muted-foreground",
  PRIMARY: "text-primary",
  SECONDARY: "text-secondary",
} as const;

function isSafeArticleHref(href: string | undefined): href is string {
  if (!href) return false;

  return (
    (href.startsWith("/") && !href.startsWith("//"))
    || /^https?:\/\//i.test(href)
  );
}

function inLocale(href: string | undefined, locale: SiteLocale | undefined) {
  if (!href || !locale) return href;
  const target = articleLinkTarget(href, locale);
  return target.keep ? target.path : localizeHref(target.path, locale);
}

function SafeLink({
  href: written,
  locale,
  children,
}: {
  href?: string;
  locale?: SiteLocale;
  children?: ReactNode;
}) {
  const href = inLocale(written, locale);
  if (!isSafeArticleHref(href)) {
    return <span>{children}</span>;
  }

  const external = /^https?:\/\//i.test(href);

  return (
    <a
      // English has no URL prefix: an "/en/…" link written in an article would only reach the page through a redirect.
      href={href.replace(/^\/en(?=$|[?#])/, "/").replace(/^\/en\/+/, "/")}
      target={external ? "_blank" : undefined}
      rel={external ? "noreferrer" : undefined}
      className="font-bold text-primary underline decoration-primary/35 underline-offset-4 transition-colors hover:text-primary/75"
    >
      {children}
    </a>
  );
}

export default function ArticleMarkdown({
  body,
  className,
  typography,
  afterSecondParagraph,
  contextualLinks,
}: ArticleMarkdownProps) {
  const styles: ArticleTypography = {
    ...DEFAULT_ARTICLE_TYPOGRAPHY,
    ...typography,
  };

  return (
    <div
      className={cn("min-w-0 break-words", COLOR_CLASSES[styles.textColor], className)}
      data-testid="article-markdown"
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[
          ...(afterSecondParagraph ? [markSecondParagraph] : []),
          ...(contextualLinks ? [linkPhrases(contextualLinks)] : []),
        ]}
        skipHtml
        components={{
          h1: ({ children }) => (
            <h1 className={cn("mt-10 font-semibold leading-tight first:mt-0", H1_CLASSES[styles.h1Size])}>
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className={cn("mt-10 font-semibold leading-tight first:mt-0", H2_CLASSES[styles.h2Size])}>
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className={cn("mt-8 font-semibold leading-tight", H3_CLASSES[styles.h3Size])}>
              {children}
            </h3>
          ),
          h4: ({ children }) => (
            <h4 className={cn("mt-7 font-semibold leading-tight", H4_CLASSES[styles.h4Size])}>
              {children}
            </h4>
          ),
          p: ({ children, node }) => (
            <>
              <p className={cn("mt-5 whitespace-pre-wrap leading-inherit first:mt-0", PARAGRAPH_CLASSES[styles.paragraphSize])}>
                {children}
              </p>
              {node?.properties.dataLearningCards ? afterSecondParagraph : null}
            </>
          ),
          ul: ({ children }) => (
            <ul className="mt-5 list-disc space-y-2 ps-6 marker:text-primary">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="mt-5 list-decimal space-y-2 ps-6 marker:font-bold marker:text-primary">
              {children}
            </ol>
          ),
          li: ({ children }) => <li className="ps-1">{children}</li>,
          blockquote: ({ children }) => (
            <blockquote className="mt-6 border-s-4 border-primary/40 bg-primary/[0.04] px-5 py-3 font-semibold italic">
              {children}
            </blockquote>
          ),
          a: ({ href, children }) => <SafeLink href={href} locale={contextualLinks?.locale}>{children}</SafeLink>,
          strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
          code: ({ children }) => (
            <code className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[0.9em]">
              {children}
            </code>
          ),
        }}
      >
        {body}
      </ReactMarkdown>
    </div>
  );
}
