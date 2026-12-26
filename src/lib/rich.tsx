import { Fragment, type ReactNode } from "react";

/** One whole sentence with a bold word or a link in it: "See <a>the demo</a>." Kept whole, because each language puts its words in its own order. */
export function rich(text: string, tags: Record<string, (inside: string) => ReactNode>): ReactNode {
  return text.split(/(<(\w)>.*?<\/\2>)/).filter((_, i) => i % 3 !== 2).map((part, i) => {
    const m = /^<(\w)>(.*)<\/\1>$/.exec(part);
    return <Fragment key={i}>{m && tags[m[1]] ? tags[m[1]](m[2]) : part}</Fragment>;
  });
}
