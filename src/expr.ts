// A small, safe arithmetic evaluator for price-file quantities.
// Supports numbers, identifiers, + - * /, parentheses, and min() / max().
// No property access, no calls other than min and max, no eval.

type Token = { kind: "num"; value: number } | { kind: "id"; value: string } | { kind: "op"; value: string };

function tokenize(src: string): Token[] {
  const out: Token[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === " " || c === "\t") { i++; continue; }
    if (/[0-9.]/.test(c)) {
      let j = i;
      while (j < src.length && /[0-9._]/.test(src[j])) j++;
      const value = Number(src.slice(i, j).replace(/_/g, ""));
      if (!Number.isFinite(value)) throw new Error(`bad number in "${src}"`);
      out.push({ kind: "num", value });
      i = j;
      continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      let j = i;
      while (j < src.length && /[A-Za-z0-9_]/.test(src[j])) j++;
      out.push({ kind: "id", value: src.slice(i, j) });
      i = j;
      continue;
    }
    if ("+-*/(),".includes(c)) { out.push({ kind: "op", value: c }); i++; continue; }
    throw new Error(`unexpected "${c}" in "${src}"`);
  }
  return out;
}

export type Vars = Record<string, number>;

export function evaluate(src: string, vars: Vars): number {
  const t = tokenize(src);
  let p = 0;
  const peek = () => t[p];
  const take = (v?: string) => {
    const tok = t[p];
    if (!tok || (v !== undefined && !(tok.kind === "op" && tok.value === v))) {
      throw new Error(`expected "${v ?? "token"}" in "${src}"`);
    }
    p++;
    return tok;
  };
  const isOp = (v: string) => peek()?.kind === "op" && peek()!.value === v;

  function expr(): number {
    let v = term();
    while (isOp("+") || isOp("-")) v = take().value === "+" ? v + term() : v - term();
    return v;
  }
  function term(): number {
    let v = unary();
    while (isOp("*") || isOp("/")) {
      if (take().value === "*") v *= unary();
      else {
        const d = unary();
        if (d === 0) throw new Error(`division by zero in "${src}"`);
        v /= d;
      }
    }
    return v;
  }
  function unary(): number {
    if (isOp("-")) { take(); return -unary(); }
    return atom();
  }
  function atom(): number {
    const tok = take();
    if (tok.kind === "num") return tok.value;
    if (tok.kind === "op" && tok.value === "(") { const v = expr(); take(")"); return v; }
    if (tok.kind === "id") {
      if (tok.value === "min" || tok.value === "max") {
        take("(");
        const args = [expr()];
        while (isOp(",")) { take(); args.push(expr()); }
        take(")");
        return tok.value === "min" ? Math.min(...args) : Math.max(...args);
      }
      if (!(tok.value in vars)) throw new Error(`unknown quantity "${tok.value}" in "${src}"`);
      return vars[tok.value];
    }
    throw new Error(`unexpected token in "${src}"`);
  }
  const v = expr();
  if (p !== t.length) throw new Error(`trailing input in "${src}"`);
  return v;
}

/** Identifiers an expression uses, for validating price files. */
export function identifiers(src: string): string[] {
  return tokenize(src).filter((t) => t.kind === "id" && t.value !== "min" && t.value !== "max").map((t) => t.value as string);
}
