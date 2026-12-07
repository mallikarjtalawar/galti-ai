export type DiffPart = { type: "same" | "removed" | "added"; text: string };

/**
 * Word-level diff between the original and corrected text.
 * Consecutive changed words are grouped, so you see
 * "[do the needful] → {take care of this}" instead of word-by-word noise.
 */
export function wordDiff(a: string, b: string): DiffPart[] {
  const words = (s: string) => s.match(/\S+/g) ?? [];
  const x = words(a);
  const y = words(b);

  const n = x.length;
  const m = y.length;
  if (n * m > 400_000) {
    return [
      { type: "removed", text: a },
      { type: "same", text: " " },
      { type: "added", text: b },
    ];
  }

  // Longest common subsequence table.
  const dp: Uint16Array[] = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = x[i] === y[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const out: DiffPart[] = [];
  let removed: string[] = [];
  let added: string[] = [];

  const flush = () => {
    if (removed.length) out.push({ type: "removed", text: removed.join(" ") });
    if (removed.length && added.length) out.push({ type: "same", text: " " });
    if (added.length) out.push({ type: "added", text: added.join(" ") });
    if (removed.length || added.length) out.push({ type: "same", text: " " });
    removed = [];
    added = [];
  };

  let i = 0;
  let j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && x[i] === y[j]) {
      flush();
      out.push({ type: "same", text: x[i] + " " });
      i++;
      j++;
    } else if (j >= m || (i < n && dp[i + 1][j] >= dp[i][j + 1])) {
      removed.push(x[i++]);
    } else {
      added.push(y[j++]);
    }
  }
  flush();

  // Merge neighbouring "same" parts and trim the trailing space.
  const merged: DiffPart[] = [];
  for (const p of out) {
    const last = merged[merged.length - 1];
    if (last && last.type === "same" && p.type === "same") last.text += p.text;
    else merged.push({ ...p });
  }
  const tail = merged[merged.length - 1];
  if (tail?.type === "same") tail.text = tail.text.trimEnd();
  return merged.filter((p) => p.text.length > 0);
}
