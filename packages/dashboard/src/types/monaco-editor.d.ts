declare module 'monaco-editor/esm/vs/editor/editor.api' {
  export * from 'monaco-editor';
}

declare module 'monaco-editor/esm/vs/basic-languages/liquid/liquid.contribution';

declare module 'monaco-editor/esm/vs/language/html/monaco.contribution' {
  import type { languages } from 'monaco-editor';

  export function registerHTMLLanguageService(
    languageId: string,
    options?: languages.html.Options,
    modeConfiguration?: languages.html.ModeConfiguration,
  ): languages.html.LanguageService;
}
