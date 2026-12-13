/**
 * Safely render multi-line plain text preserving `\n` line breaks and `•` bullet lines
 * as React text nodes and semantic elements, without using `dangerouslySetInnerHTML`.
 *
 * @param {unknown} text - Admin-authored plain text (may contain `\n` and `•` bullets).
 * @param {{ className?: string }} [options] - Optional styling configuration.
 * @returns {import("react").ReactElement | null} Rendered React element tree or `null` if empty.
 */
export function renderSafeLines(text, options = {}) {
  if (typeof text !== "string") return null;

  const normalized = text.replace(/\r\n?/g, "\n");
  const rawLines = normalized.split("\n");
  if (rawLines.every((line) => line.trim() === "")) {
    return null;
  }

  const blocks = [];
  let bulletBuffer = [];

  const flushBullets = () => {
    if (bulletBuffer.length === 0) return;
    const listKey = `bullets-${blocks.length}`;
    blocks.push(
      <ul key={listKey} className="list-none space-y-1.5 pl-1">
        {bulletBuffer.map((itemText, idx) => (
          <li key={`${listKey}-${idx}`} className="flex items-start gap-2">
            <span aria-hidden="true" className="select-none">
              •
            </span>
            <span>{itemText}</span>
          </li>
        ))}
      </ul>
    );
    bulletBuffer = [];
  };

  rawLines.forEach((line, index) => {
    const trimmed = line.trim();
    if (!trimmed) {
      flushBullets();
      return;
    }

    if (trimmed.startsWith("•")) {
      bulletBuffer.push(trimmed.slice(1).trim());
      return;
    }

    flushBullets();
    blocks.push(
      <p key={`line-${index}`} className="leading-relaxed">
        {line.trimEnd()}
      </p>
    );
  });

  flushBullets();

  const { className = "" } = options;
  const wrapperClass = className ? `space-y-2 ${className}` : "space-y-2";

  return <div className={wrapperClass}>{blocks}</div>;
}
