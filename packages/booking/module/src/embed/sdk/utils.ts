const _scriptOrigin = (() => {
  const src = (document.currentScript as HTMLScriptElement | null)?.src;
  if (src) {
    try {
      return new URL(src).origin;
    } catch {
      void 0;
    }
  }
  return '';
})();

export function resolveScriptOrigin(): string {
  return _scriptOrigin || window.location.origin;
}
