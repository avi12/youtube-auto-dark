/**
 * The values the page resolves for the custom properties `names` under `<body>`, where every visible surface lives:
 * those of the shown stylesheet and island. Reading them computes the page's style once, which the switch's frame reuses
 */
export function readResolvedTokens(names: Iterable<string>) {
  const style = getComputedStyle(document.body);
  return Object.fromEntries([...names].map(name => [name, style.getPropertyValue(name).trim()]));
}
