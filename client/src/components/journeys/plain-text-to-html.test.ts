import { describe, expect, it } from "vitest";
import { plainTextToHtml } from "./plain-text-to-html";

describe("plainTextToHtml", () => {
  it("wraps a single line in a paragraph", () => {
    expect(plainTextToHtml("New coilovers fitted")).toBe(
      "<p>New coilovers fitted</p>",
    );
  });

  it("escapes characters that would otherwise be read as HTML", () => {
    expect(plainTextToHtml(`<b>"Tom" & 'Jerry'</b>`)).toBe(
      "<p>&lt;b&gt;&quot;Tom&quot; &amp; &#39;Jerry&#39;&lt;/b&gt;</p>",
    );
  });

  it("turns blank-line separated blocks into separate paragraphs", () => {
    expect(plainTextToHtml("First\n\nSecond")).toBe(
      "<p>First</p><p>Second</p>",
    );
  });

  it("keeps single line breaks inside a paragraph", () => {
    expect(plainTextToHtml("Line one\nLine two")).toBe(
      "<p>Line one<br>Line two</p>",
    );
  });

  it("trims surrounding whitespace and ignores empty blocks", () => {
    expect(plainTextToHtml("  \n\nHello\n\n\n  ")).toBe("<p>Hello</p>");
  });

  it("returns an empty string for whitespace-only input", () => {
    expect(plainTextToHtml("   \n ")).toBe("");
  });
});
