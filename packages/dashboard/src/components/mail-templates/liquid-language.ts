export const LIQUID_LANGUAGE_ID = 'liquid';

export interface LiquidTagCompletion {
  label: string;
  insertText: string;
  detailKey: string;
}

export const LIQUID_TAG_COMPLETIONS: LiquidTagCompletion[] = [
  {
    label: 'if',
    insertText: '{% if ${1:condition} %}\n\t$0\n{% endif %}',
    detailKey: 'mailTemplates.editor.snippets.if',
  },
  {
    label: 'if/else',
    insertText: '{% if ${1:condition} %}\n\t$2\n{% else %}\n\t$0\n{% endif %}',
    detailKey: 'mailTemplates.editor.snippets.ifElse',
  },
  {
    label: 'unless',
    insertText: '{% unless ${1:condition} %}\n\t$0\n{% endunless %}',
    detailKey: 'mailTemplates.editor.snippets.unless',
  },
  {
    label: 'for',
    insertText: '{% for ${1:item} in ${2:collection} %}\n\t$0\n{% endfor %}',
    detailKey: 'mailTemplates.editor.snippets.for',
  },
  {
    label: 'default filter',
    insertText: '{{ ${1:value} | default: "${2:fallback}" }}',
    detailKey: 'mailTemplates.editor.snippets.default',
  },
  {
    label: 'date filter',
    insertText: '{{ ${1:value} | date: "${2:%d.%m.%Y}" }}',
    detailKey: 'mailTemplates.editor.snippets.date',
  },
];
