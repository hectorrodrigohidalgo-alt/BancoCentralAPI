import "server-only";
import { createHash } from "node:crypto";

// Comparar el valor exacto; normalizarlo ocultaría diferencias entre entornos.
export function describeRequestToken(url) {
  const token = url.searchParams.get("token");
  return {
    length: token?.length ?? 0,
    sha256: token === null ? null : createHash("sha256").update(token, "utf8").digest("hex"),
    hasOuterWhitespace: token !== null && token !== token.trim(),
    hasBoundaryQuotes: token !== null && /^["']|["']$/.test(token),
    hasLineBreak: token !== null && /[\r\n]/.test(token),
  };
}
