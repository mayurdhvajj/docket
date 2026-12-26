import type { ReactNode } from "react";

// Colours for the code in our docs. Knows just enough of each language to tell words, text and notes apart.
const WORDS: Record<string, string> = {
  js: "import|from|export|const|let|new|async|await|function|return|if|else|try|catch|throw|instanceof|class|extends|typeof",
  python: "import|from|def|return|if|not|or|and|raise|with|as|None|True|False|for|in",
  bash: "curl|npm|run",
};
const NOTE: Record<string, string> = { js: "//[^\\n]*", python: "#[^\\n]*", bash: "#[^\\n]*" };
const COLOR = { note: "text-[#8f8d86]", text: "text-[#a5d6a7]", word: "text-[#ff9b73]", value: "text-[#f3c969]", name: "text-[#9cc7ff]" };

export function highlight(code: string, lang: string): ReactNode {
  if (lang === "text") return code;
  const l = lang === "json" ? "js" : lang, parts = [
    ["note", lang === "json" ? "(?!)" : `(?<![:"'])(?:${NOTE[l] ?? "(?!)"})`],
    ["name", `"[^"\\n]*"(?=\\s*:)|(?<=\\s)-[a-zA-Z]+\\b(?=\\s)`],
    ["text", "[rb]?\"(?:[^\"\\\\\\n]|\\\\.)*\"|b?'(?:[^'\\\\\\n]|\\\\.)*'|`[^`]*`"],
    ["word", `\\b(?:${WORDS[l] ?? "(?!)"})\\b`],
    ["value", "\\b(?:true|false|null|\\d[\\d_.]*)\\b"],
    ["name", "\\b[a-zA-Z_]\\w*(?=\\()"],
  ] as const;
  const all = new RegExp(parts.map(([, p]) => `(${p})`).join("|"), "g"), out: ReactNode[] = [];
  let at = 0;
  for (const m of code.matchAll(all)) {
    if (!m[0]) continue;
    const kind = parts[m.slice(1).findIndex((x) => x !== undefined)][0];
    out.push(code.slice(at, m.index), <span key={m.index} className={COLOR[kind]}>{m[0]}</span>);
    at = m.index + m[0].length;
  }
  return [...out, code.slice(at)];
}
