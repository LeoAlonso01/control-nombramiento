/** Ambas colecciones usan un campo de archivo único. */
export function recordDocumentName(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim() || value === "." || value === ".." || /[\\/]/.test(value)) {
    return null;
  }
  return value;
}
