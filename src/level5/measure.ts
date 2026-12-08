export type Measurement = {
  provider: string;
  model: string;
  firstPieceMs: number;
  totalMs: number;
  totalTokens: number;
  toolCalls: "yes" | "no";
  note: string;
};

function pad(text: string, width: number): string {
  return text.length >= width ? text : text + " ".repeat(width - text.length);
}

/** One markdown table, so results can be pasted straight into docs/. */
export function formatTable(rows: Measurement[]): string {
  const header = ["provider", "model", "first piece", "total", "tokens", "tool calls", "note"];

  const body = rows.map((row) => [
    row.provider,
    row.model,
    `${row.firstPieceMs}ms`,
    `${row.totalMs}ms`,
    String(row.totalTokens),
    row.toolCalls,
    row.note,
  ]);

  const widths = header.map((title, column) =>
    Math.max(title.length, ...body.map((cells) => cells[column].length)),
  );

  const line = (cells: string[]): string =>
    `| ${cells.map((cell, index) => pad(cell, widths[index])).join(" | ")} |`;

  return [
    line(header),
    `| ${widths.map((width) => "-".repeat(width)).join(" | ")} |`,
    ...body.map(line),
  ].join("\n");
}

/** The share of the wait the user spends staring at nothing. */
export function waitShare(row: Measurement): string {
  if (row.totalMs === 0) {
    return "0%";
  }
  return `${Math.round((row.firstPieceMs / row.totalMs) * 100)}%`;
}
