import type { WidgetData } from './types';

interface FormSchema {
  steps?: Array<{
    type?: string;
    templateType?: string;
    templateConfig?: {
      allowedDurations?: number[];
      defaultDuration?: number;
    };
  }>;
}

interface BookingFormResponse {
  id: string;
  calendar: {
    name: string;
    slug: string;
    description: string | null;
    avatarUrl: string | null;
  };
  form: {
    name: string;
    description: string | null;
    schema: FormSchema;
  };
}

export async function fetchWidgetData(
  apiUrl: string,
  org: string,
  calendar: string,
  form: string,
  bookingBaseUrl: string,
  signal?: AbortSignal,
): Promise<WidgetData> {
  const url = `${apiUrl}/public/book/${org}/${calendar}/${form}`;
  const response = await fetch(url, { signal });

  if (!response.ok) {
    throw new Error(`Failed to fetch booking data: ${response.status}`);
  }

  const data: BookingFormResponse = await response.json();

  let allowedDurations: number[] = [];
  let defaultDuration: number | null = null;

  if (data.form.schema?.steps) {
    for (const step of data.form.schema.steps) {
      if (step.templateType === 'DateTimeSelect' || step.type === 'DateTimeSelect') {
        allowedDurations = step.templateConfig?.allowedDurations ?? [];
        defaultDuration = step.templateConfig?.defaultDuration ?? null;
        break;
      }
    }
  }

  const bookingUrl = `${bookingBaseUrl}/${org}/${calendar}/${form}`;

  return {
    calendarName: data.calendar.name,
    calendarDescription: data.calendar.description,
    calendarAvatarUrl: data.calendar.avatarUrl,
    formName: data.form.name,
    formDescription: data.form.description,
    allowedDurations,
    defaultDuration,
    bookingUrl,
  };
}
