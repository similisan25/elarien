// Fills placeholders in a text: fill('{n} Leben', { n: 5 }) -> '5 Leben'.
export function fill(template, values = {}) {
  return template.replace(/\{(\w+)\}/g, (match, key) => (key in values ? String(values[key]) : match));
}
