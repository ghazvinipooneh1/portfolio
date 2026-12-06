import { readFileSync } from "node:fs";
import { join } from "node:path";

const portfolioMarkup = readFileSync(join(process.cwd(), "content", "portfolio.html"), "utf8");

export default function PortfolioPage() {
  return (
    <div
      style={{ display: "contents" }}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: portfolioMarkup }}
    />
  );
}
