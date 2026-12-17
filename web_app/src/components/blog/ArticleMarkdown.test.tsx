import { render, screen } from "@testing-library/react";
import ArticleMarkdown from "@/components/blog/ArticleMarkdown";

describe("ArticleMarkdown", () => {
  it("inserts learning content once after the second body paragraph, not inside a list or quote", () => {
    const body = "## Heading\n\nFirst paragraph.\n\n> Quoted paragraph.\n\n- List item\n\nSecond paragraph with **emphasis**.\n\nThird paragraph.";
    const { rerender } = render(
      <ArticleMarkdown body={body} afterSecondParagraph={<aside>Learning cards</aside>} />,
    );

    const cards = screen.getByRole("complementary");
    expect(cards.previousElementSibling).toHaveTextContent("Second paragraph with emphasis.");
    expect(cards.nextElementSibling).toHaveTextContent("Third paragraph.");
    expect(cards.parentElement).toBe(screen.getByTestId("article-markdown"));
    rerender(<ArticleMarkdown body={body} afterSecondParagraph={<aside>Learning cards</aside>} />);
    expect(screen.getAllByRole("complementary")).toHaveLength(1);
  });

  it("leaves editor previews and bodies without a second paragraph unchanged", () => {
    const { rerender } = render(<ArticleMarkdown body={"First.\n\nSecond."} />);
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
    rerender(<ArticleMarkdown body="Only paragraph." afterSecondParagraph={<aside>Learning cards</aside>} />);
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
  });

  it("links phrases already in the body once, outside headings and existing links", () => {
    const body = "## Braking distance\n\nThe braking distance and the [motorway](/nl/lessons/les-6#section-1).\n\n- A motorway and a braking distance.";
    render(<ArticleMarkdown body={body} contextualLinks={{ locale: "en", selfPath: "/blog/x", exclude: [] }} />);
    expect(screen.getAllByRole("link").map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["braking distance", "/lessons/les-14#section-3"],
      ["motorway", "/lessons/les-6#section-1"],
    ]);

    render(<ArticleMarkdown body={"De remafstand en de remafstand."} contextualLinks={{ locale: "nl", selfPath: "/blog/x", exclude: [] }} />);
    expect(screen.getByRole("link", { name: "remafstand" })).toHaveAttribute("href", "/nl/lessons/les-14#section-3");
    expect(screen.getAllByRole("link", { name: "remafstand" })).toHaveLength(1);
  });

  it("keeps every link of an article in the article's language", () => {
    const body = "[a](ar/exam) [b](/ar/exam/) [c](/lessons) [d](/ar/blog/امتحان-السياقة-النظري-في-بلجيكا) [e](https://rijvia.be/en/practice) [f](https://www.vlaanderen.be/x/)";
    render(<ArticleMarkdown body={body} contextualLinks={{ locale: "nl", selfPath: "/blog/x", exclude: [] }} />);
    expect(screen.getAllByRole("link").map((link) => decodeURI(link.getAttribute("href") ?? ""))).toEqual([
      "/nl/exam",
      "/nl/exam",
      "/nl/lessons",
      "/nl/blog/theoretisch-rijexamen-in-belgie",
      "/nl/practice",
      "https://www.vlaanderen.be/x/",
    ]);
  });

  it("links English pages without the redirecting /en prefix", () => {
    render(<ArticleMarkdown body={"[Exam](/en/exam) [Home](/en) [Signs](/en/traffic-signs?x=1) [Energy](/energy) [Dutch](/nl/exam) [Query](/en?x=1) [Anchor](/en#top) [Slashes](/en//example.com)"} />);
    expect(screen.getAllByRole("link").map((link) => link.getAttribute("href")))
      .toEqual(["/exam", "/", "/traffic-signs?x=1", "/energy", "/nl/exam", "/?x=1", "/#top", "/example.com"]);
  });

  it("renders structured Markdown without accepting raw HTML or unsafe URLs", () => {
    render(
      <ArticleMarkdown
        body={[
          "## Structured heading",
          "",
          "A paragraph with **reviewed evidence**.",
          "",
          "- First point",
          "- Second point",
          "",
          "[Internal lesson](/ar/lessons/les-19/2)",
          "",
          "[Unsafe link](javascript:alert('no'))",
          "",
          "<script>window.alert('blocked')</script>",
        ].join("\n")}
      />,
    );

    expect(screen.getByRole("heading", { name: "Structured heading", level: 2 })).toBeInTheDocument();
    expect(screen.getByText("reviewed evidence")).toBeInTheDocument();
    expect(screen.getByRole("list")).toBeInTheDocument();

    const safeLink = screen.getByRole("link", { name: "Internal lesson" });
    expect(safeLink).toHaveAttribute("href", "/ar/lessons/les-19/2");

    expect(screen.queryByRole("link", { name: "Unsafe link" })).not.toBeInTheDocument();
    expect(document.querySelector("script")).not.toBeInTheDocument();
  });

  it("continues to render legacy plain-text paragraphs", () => {
    render(<ArticleMarkdown body={"First legacy paragraph.\n\nSecond legacy paragraph."} />);

    expect(screen.getByText("First legacy paragraph.")).toBeInTheDocument();
    expect(screen.getByText("Second legacy paragraph.")).toBeInTheDocument();
  });

  it("applies only the approved typography token set", () => {
    render(
      <ArticleMarkdown
        body={"# Main heading\n\n#### Detail\n\nReadable paragraph."}
        typography={{
          h1Size: "LARGE",
          h2Size: "DEFAULT",
          h3Size: "DEFAULT",
          h4Size: "COMPACT",
          paragraphSize: "LARGE",
          textColor: "SECONDARY",
        }}
      />,
    );

    expect(screen.getByRole("heading", { name: "Main heading", level: 1 }))
      .toHaveClass("text-4xl");
    expect(screen.getByRole("heading", { name: "Detail", level: 4 }))
      .toHaveClass("text-sm");
    expect(screen.getByText("Readable paragraph."))
      .toHaveClass("text-lg");
    expect(screen.getByTestId("article-markdown"))
      .toHaveClass("text-secondary");
  });
});
