// Minimal jinja shim: supports {{ var }} substitution; fallback to cheerio's own template support.
const jinja = {
  render(tpl, obj) {
    return String(tpl == null ? '' : tpl).replace(/\{\{\s*([\w.$]+)\s*\}\}/g, (m, k) => {
      const v = k.split('.').reduce((o, p) => (o == null ? undefined : o[p]), obj);
      return v == null ? '' : String(v);
    });
  },
};
globalThis.jinja = jinja;
export default jinja;
