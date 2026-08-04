import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  pixelBasedPreset,
  Preview,
  Section,
  Tailwind,
  Text,
} from '@react-email/components';
import * as React from 'react';

import { EmailFooter } from '../components/EmailFooter';
import { PREVIEW_LEGAL } from '../components/preview-legal';
import type { LegalInfo } from '../interfaces/legal.interface';
import type { AppointmentConfirmedEmailTranslations } from '../interfaces/mail.interface';
import en from '../../../i18n/en/mail.json';
import { MailTemplateType } from '../../mail-templates/enums/mail-template-type.enum';
import { CustomBody } from './CustomBody';
import { defaultBuildVariables } from '../interfaces/template-config.interface';
import type {
  TemplateConfig,
  TemplateVariableSchema,
} from '../interfaces/template-config.interface';

interface AppointmentConfirmedEmailData {
  appointmentDate: string;
  appointmentTime: string;
  calendarName: string;
  cancellationUrl?: string;
  onlineMeetingUrl?: string;
}

interface AppointmentConfirmedEmailProps {
  translations: AppointmentConfirmedEmailTranslations;
  legal: LegalInfo;
  data: AppointmentConfirmedEmailData;
  customBody?: string;
}

export const AppointmentConfirmedEmail = ({
  translations,
  legal,
  data,
  customBody,
}: AppointmentConfirmedEmailProps) => {
  return (
    <Html>
      <Head />
      <Tailwind
        config={{
          presets: [pixelBasedPreset],
        }}
      >
        <Body className="mx-auto my-auto bg-white px-2 font-sans">
          <Preview>{translations.preview}</Preview>
          <Container className="mx-auto my-10 max-w-140 p-5">
            {customBody ? (
              <CustomBody html={customBody} />
            ) : (
              <>
                <Heading className="mx-0 my-4 p-0 text-24 font-semibold text-black">
                  {translations.heading}
                </Heading>

                <Text className="text-15 leading-6 text-black">{translations.greeting}</Text>

                <Text className="text-15 leading-6 text-black">{translations.body}</Text>

                <Section className="my-6 rounded-lg bg-[#f9fafb] p-4">
                  <Text className="m-0 text-14 text-[#4b5563]">
                    <strong>{translations.details.calendarLabel}:</strong> {data.calendarName}
                  </Text>
                  <Text className="m-0 mt-2 text-14 text-[#4b5563]">
                    <strong>{translations.details.dateLabel}:</strong> {data.appointmentDate}
                  </Text>
                  <Text className="m-0 mt-2 text-14 text-[#4b5563]">
                    <strong>{translations.details.timeLabel}:</strong> {data.appointmentTime}
                  </Text>
                  {data.onlineMeetingUrl && (
                    <Text className="m-0 mt-2 text-14 text-[#4b5563]">
                      <strong>{translations.details.meetingLinkLabel}:</strong>{' '}
                      <a href={data.onlineMeetingUrl} style={{ color: '#5b5fc7' }}>
                        {translations.details.joinMeetingButton}
                      </a>
                    </Text>
                  )}
                </Section>

                {data.cancellationUrl && (
                  <Section className="mt-6">
                    <Button
                      className="rounded bg-[#dc2626] px-5 py-3 text-center text-15 font-medium text-white no-underline"
                      href={data.cancellationUrl}
                    >
                      {translations.cancelButton}
                    </Button>

                    <Text className="mt-4 text-14 leading-6 text-[#666666]">
                      {translations.cancelNote}
                    </Text>
                  </Section>
                )}
              </>
            )}

            <EmailFooter translations={translations.footer} legal={legal} />
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
};

const previewArgs = {
  userName: 'Alex Müller',
  calendarName: 'Main Calendar',
};

const previewData = {
  appointmentDate: 'January 25, 2024',
  appointmentTime: '2:00 PM - 3:00 PM',
  calendarName: 'Main Calendar',
  cancellationUrl: 'https://example.com/cancel?token=xxx',
};

AppointmentConfirmedEmail.PreviewProps = {
  translations: {
    ...en.appointmentConfirmed,
    footer: en.footer,
  },
  legal: PREVIEW_LEGAL,
  data: previewData,
} as AppointmentConfirmedEmailProps;

export const defaultBody = `<h1 style="margin: 0 0 16px; font-size: 24px; font-weight: 600; color: #000000">
  {{ translations.heading }}
</h1>

<p style="margin: 0 0 16px; font-size: 15px; line-height: 24px; color: #000000">
  {{ translations.greeting }}
</p>
<p style="margin: 0 0 24px; font-size: 15px; line-height: 24px; color: #000000">
  {{ translations.body }}
</p>

<table
  role="presentation"
  width="100%"
  cellpadding="0"
  cellspacing="0"
  style="margin: 24px 0; border-radius: 8px; background-color: #f9fafb"
>
  <tr>
    <td style="padding: 16px">
      <p style="margin: 0; font-size: 14px; line-height: 22px; color: #4b5563">
        <strong>{{ translations.details.calendarLabel }}:</strong> {{ data.calendarName }}
      </p>
      <p style="margin: 8px 0 0; font-size: 14px; line-height: 22px; color: #4b5563">
        <strong>{{ translations.details.dateLabel }}:</strong> {{ data.appointmentDate }}
      </p>
      <p style="margin: 8px 0 0; font-size: 14px; line-height: 22px; color: #4b5563">
        <strong>{{ translations.details.timeLabel }}:</strong> {{ data.appointmentTime }}
      </p>
      {% if data.onlineMeetingUrl %}
        <p style="margin: 8px 0 0; font-size: 14px; line-height: 22px; color: #4b5563">
          <strong>{{ translations.details.meetingLinkLabel }}:</strong>
          <a href="{{ data.onlineMeetingUrl }}" style="color: #5b5fc7">
            {{ translations.details.joinMeetingButton }}
          </a>
        </p>
      {% endif %}
    </td>
  </tr>
</table>

{% if data.cancellationUrl %}
  <table role="presentation" cellpadding="0" cellspacing="0" style="margin: 24px 0 0">
    <tr>
      <td style="border-radius: 4px; background-color: #dc2626">
        <a
          href="{{ data.cancellationUrl }}"
          style="display: inline-block; padding: 12px 20px; font-size: 15px; font-weight: 500; color: #ffffff; text-decoration: none"
        >
          {{ translations.cancelButton }}
        </a>
      </td>
    </tr>
  </table>
  <p style="margin: 16px 0 0; font-size: 14px; line-height: 24px; color: #666666">
    {{ translations.cancelNote }}
  </p>
{% endif %}`;

export const templateVariables: TemplateVariableSchema = {
  translations: {
    preview: 'string',
    heading: 'string',
    greeting: 'string',
    body: 'string',
    details: {
      calendarLabel: 'string',
      dateLabel: 'string',
      timeLabel: 'string',
      meetingLinkLabel: 'string',
      joinMeetingButton: 'string',
    },
    cancelButton: 'string',
    cancelNote: 'string',
  },
  data: {
    appointmentDate: 'string',
    appointmentTime: 'string',
    calendarName: 'string',
    cancellationUrl: 'string',
    onlineMeetingUrl: 'string',
  },
};

export const templateConfig: TemplateConfig = {
  type: MailTemplateType.APPOINTMENT_CONFIRMED,
  component: AppointmentConfirmedEmail as unknown as TemplateConfig['component'],
  i18nKey: 'mail.appointmentConfirmed',
  defaultBody,
  variables: templateVariables,
  previewProps: AppointmentConfirmedEmail.PreviewProps as unknown as Record<string, unknown>,
  previewArgs,
  previewData,
  buildVariables: defaultBuildVariables,
};

export default AppointmentConfirmedEmail;
