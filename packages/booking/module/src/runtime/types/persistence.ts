import type { FormSchema } from './definitions/form.types';

export interface BookingDraftSnapshot {
  schemaHash: string;
  scope: string;
  formId: string;
  savedAt: number;
  values: Record<string, unknown>;
  currentStepIndex: number;
}

export function computeSchemaHash(schema: FormSchema | null | undefined): string {
  if (!schema) return '';
  const shape = schema.steps.map((s) => ({
    i: s.id,
    t: s.type,
    f: (s.fields ?? []).map((f) => [f.id, f.type] as const),
  }));
  return djb2(JSON.stringify(shape));
}

function djb2(input: string): string {
  let hash = 5381;
  for (let i = 0; i < input.length; i++) {
    hash = ((hash << 5) + hash + input.charCodeAt(i)) | 0;
  }
  return (hash >>> 0).toString(36);
}
