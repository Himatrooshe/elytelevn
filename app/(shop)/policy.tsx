// Shows a policy typed in the admin. Headings (# or ##), bullet points (-), numbers (1.) and **bold** are supported.
const inline = (text: string) => text.split(/(\*\*[^*]+\*\*)/g).map((part, i) => part.startsWith("**") && part.endsWith("**") && part.length > 4 ? <strong key={i}>{part.slice(2, -2)}</strong> : part);

// {{shop}}, {{days}}, {{country}}, {{phone}} and {{email}} are replaced with the values from Settings.
export type PolicyVars = { shop: string; days: number; country: string; phone: string; email: string };
const fill = (text: string, v: PolicyVars) => text.replace(/\{\{\s*(shop|days|country|phone|email)\s*\}\}/gi, (_, key: string) => String(v[key.toLowerCase() as keyof PolicyVars]));

export function Policy({ text: source, vars }: { text: string; vars: PolicyVars }) {
  const text = fill(source, vars);
  const blocks: React.ReactNode[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  const flush = () => {
    if (!list) return;
    const items = list.items.map((item, i) => <li key={i}>{inline(item)}</li>);
    blocks.push(list.ordered ? <ol key={blocks.length}>{items}</ol> : <ul key={blocks.length}>{items}</ul>);
    list = null;
  };
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    const bullet = /^[-*•]\s+(.*)$/.exec(line);
    const number = /^\d+[.)]\s+(.*)$/.exec(line);
    if (bullet || number) {
      const ordered = Boolean(number);
      if (list && list.ordered !== ordered) flush();
      list ??= { ordered, items: [] };
      list.items.push((bullet ?? number)![1]);
      continue;
    }
    flush();
    if (!line) continue;
    const heading = /^(#{1,3})\s+(.*)$/.exec(line);
    if (heading) blocks.push(heading[1].length === 1 ? <h1 key={blocks.length}>{inline(heading[2])}</h1> : <h2 key={blocks.length}>{inline(heading[2])}</h2>);
    else blocks.push(<p key={blocks.length}>{inline(line)}</p>);
  }
  flush();
  return <>{blocks}</>;
}
