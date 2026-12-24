// Minimal JSON5 shim (relaxed JSON parsing used only by a few rules).
const JSON5 = {
  parse(s) {
    try { return JSON.parse(s); } catch (e) {
      const relaxed = String(s).replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/,\s*([}\]])/g, '$1').replace(/'([^']*)'(\s*:)/g, '"$1"$2').replace(/([{,]\s*)([A-Za-z_$][\w$]*)\s*:/g, '$1"$2":');
      return JSON.parse(relaxed);
    }
  },
  stringify: (v) => JSON.stringify(v),
};
globalThis.JSON5 = JSON5;
export default JSON5;
