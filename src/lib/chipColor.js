export const chipPalette = [
  "var(--chip-blue)",
  "var(--chip-pink)",
  "var(--chip-green)",
  "var(--chip-purple)",
  "var(--chip-orange)",
];

export function chipColorFor(label) {
  if (typeof label !== "string" || label.length === 0) {
    return chipPalette[0];
  }
  let hash = 0;
  for (let i = 0; i < label.length; i++) {
    hash = (hash * 31 + label.charCodeAt(i)) >>> 0;
  }
  return chipPalette[hash % chipPalette.length];
}