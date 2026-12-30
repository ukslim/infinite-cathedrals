/**
 * Which of a shader's `override` switches an entry point uses, itself or through what it calls. WebGPU allows setting the others too, but WebKit
 * before 625 then makes no pipeline and gives no reason: "Fragment library could not be created", on every browser on an iPad.
 */
export function overridesOf(code: string, entry: string): Set<string> {
  const plain = code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*/g, ''), all = [...plain.matchAll(/\boverride\s+(\w+)/g)].map((m) => m[1]), bodies = new Map<string, Set<string>>(), seen = new Set<string>();
  for (const m of plain.matchAll(/\bfn\s+(\w+)/g)) {
    const from = plain.indexOf('{', m.index); let to = from, deep = 0;
    do { deep += plain[to] === '{' ? 1 : plain[to] === '}' ? -1 : 0; to++; } while (deep && to < plain.length);
    bodies.set(m[1], new Set(plain.slice(from, to).match(/\b[A-Za-z_]\w*/g)));
  }
  if (!bodies.has(entry)) throw new Error(`No shader function called ${entry}`);
  const visit = (name: string) => { if (seen.has(name)) return; seen.add(name); for (const w of bodies.get(name)!) if (bodies.has(w)) visit(w); };
  visit(entry); return new Set(all.filter((o) => [...seen].some((n) => bodies.get(n)!.has(o))));
}
