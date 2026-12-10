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
import type { AppointmentOwnerNotificationTranslations } from '../interfaces/mail.interface';
import en from '../../../i18n/en/mail.json';
import { MailTemplateType } from '../../mail-templates/enums/mail-template-type.enum';
import { CustomBody } from './CustomBody';
import { defaultBuildVariables } from '../interfaces/template-config.interface';
import type {
  TemplateConfig,
  TemplateVariableSchema,
} from '../interfaces/template-config.interface';

export type OwnerNotificationEventType = 'created' | 'confirmed' | 'cancelled';

interface AppointmentOwnerNotificationEmailData {
  eventType: OwnerNotificationEventType;
  attendeeName: string;
  attendeeEmail: string;
  attendeePhone?: string;
  attendeeCompany?: string;
  appointmentDate: string;
  appointmentTime: string;
  calendarName: string;
  dashboardUrl: string;
  cancelledBy?: 'attendee' | 'admin';
  reason?: string;
  onlineMeetingUrl?: string;
}

interface AppointmentOwnerNotificationEmailProps {
  translations: AppointmentOwnerNotificationTranslations;
  legal: LegalInfo;
  data: AppointmentOwnerNotificationEmailData;
  customBody?: string;
}

export const AppointmentOwnerNotificationEmail = ({
  translations,
  legal,
  data,
  customBody,
}: AppointmentOwnerNotificationEmailProps) => {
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

                <Section className="my-6 rounded-lg bg-[#eff6ff] p-4">
                  <Text className="m-0 text-14 font-semibold text-[#374151]">
                    {translations.attendeeDetails.label}
                  </Text>
                  <Text className="m-0 mt-2 text-14 text-[#4b5563]">{data.attendeeName}</Text>
                  <Text className="m-0 mt-1 text-14 text-[#4b5563]">
                    <strong>{translations.attendeeDetails.emailLabel}:</strong> {data.attendeeEmail}
                  </Text>
                  {data.attendeePhone && (
                    <Text className="m-0 mt-1 text-14 text-[#4b5563]">
                      <strong>{translations.attendeeDetails.phoneLabel}:</strong>{' '}
                      {data.attendeePhone}
                    </Text>
                  )}
                  {data.attendeeCompany && (
                    <Text className="m-0 mt-1 text-14 text-[#4b5563]">
                      <strong>{translations.attendeeDetails.companyLabel}:</strong>{' '}
                      {data.attendeeCompany}
                    </Text>
                  )}
                </Section>

                <Section className="my-6 rounded-lg bg-[#f9fafb] p-4">
                  <Text className="m-0 text-14 text-[#4b5563]">
                    <strong>{translations.appointmentDetails.calendarLabel}:</strong>{' '}
                    {data.calendarName}
                  </Text>
                  <Text className="m-0 mt-2 text-14 text-[#4b5563]">
                    <strong>{translations.appointmentDetails.dateLabel}:</strong>{' '}
                    {data.appointmentDate}
                  </Text>
                  <Text className="m-0 mt-2 text-14 text-[#4b5563]">
                    <strong>{translations.appointmentDetails.timeLabel}:</strong>{' '}
                    {data.appointmentTime}
                  </Text>
                  {data.onlineMeetingUrl && (
                    <Text className="m-0 mt-2 text-14 text-[#4b5563]">
                      <strong>{translations.appointmentDetails.meetingLinkLabel}:</strong>{' '}
                      <a href={data.onlineMeetingUrl} style={{ color: '#5b5fc7' }}>
                        {translations.appointmentDetails.joinMeetingButton}
                      </a>
                    </Text>
                  )}
                </Section>

                {data.eventType === 'cancelled' && data.cancelledBy && (
                  <Section className="my-6 rounded-lg bg-[#fef2f2] p-4">
                    <Text className="m-0 text-14 text-[#4b5563]">
                      <strong>{translations.cancelledByLabel}:</strong>{' '}
                      {data.cancelledBy === 'attendee'
                        ? translations.cancelledByAttendee
                        : translations.cancelledByAdmin}
                    </Text>
                    {data.reason && (
                      <Text className="m-0 mt-2 text-14 text-[#4b5563]">
                        <strong>{translations.reasonLabel}:</strong> {data.reason}
                      </Text>
                    )}
                  </Section>
                )}

                <Section className="mt-6">
                  <Button
                    className="rounded bg-black px-5 py-3 text-center text-15 font-medium text-white no-underline"
                    href={data.dashboardUrl}
                  >
                    {translations.viewButton}
                  </Button>
                </Section>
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
  attendeeName: 'John Doe',
};

const previewData = {
  eventType: 'created',
  attendeeName: 'John Doe',
  attendeeEmail: 'john@example.com',
  attendeePhone: '+1 234 567 890',
  attendeeCompany: 'Acme Inc.',
  appointmentDate: 'January 25, 2024',
  appointmentTime: '2:00 PM - 3:00 PM',
  calendarName: 'Main Calendar',
  dashboardUrl: 'https://example.com/dashboard',
};

AppointmentOwnerNotificationEmail.PreviewProps = {
  translations: {
    ...en.appointmentOwnerNotification,
    ...en.appointmentOwnerNotification.created,
    footer: en.footer,
  },
  legal: PREVIEW_LEGAL,
  data: previewData,
} as AppointmentOwnerNotificationEmailProps;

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
  style="margin: 24px 0; border-radius: 8px; background-color: #eff6ff"
>
  <tr>
    <td style="padding: 16px">
      <p style="margin: 0 0 8px; font-size: 14px; font-weight: 600; color: #374151">
        {{ translations.attendeeDetails.label }}
      </p>
      <p style="margin: 0; font-size: 14px; line-height: 22px; color: #4b5563">
        {{ data.attendeeName }}
      </p>
      <p style="margin: 4px 0 0; font-size: 14px; line-height: 22px; color: #4b5563">
        <strong>{{ translations.attendeeDetails.emailLabel }}:</strong> {{ data.attendeeEmail }}
      </p>
      {% if data.attendeePhone %}
        <p style="margin: 4px 0 0; font-size: 14px; line-height: 22px; color: #4b5563">
          <strong>{{ translations.attendeeDetails.phoneLabel }}:</strong> {{ data.attendeePhone }}
        </p>
      {% endif %}
      {% if data.attendeeCompany %}
        <p style="margin: 4px 0 0; font-size: 14px; line-height: 22px; color: #4b5563">
          <strong>{{ translations.attendeeDetails.companyLabel }}:</strong> {{ data.attendeeCompany }}
        </p>
      {% endif %}
    </td>
  </tr>
</table>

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
        <strong>{{ translations.appointmentDetails.calendarLabel }}:</strong> {{ data.calendarName }}
      </p>
      <p style="margin: 8px 0 0; font-size: 14px; line-height: 22px; color: #4b5563">
        <strong>{{ translations.appointmentDetails.dateLabel }}:</strong> {{ data.appointmentDate }}
      </p>
      <p style="margin: 8px 0 0; font-size: 14px; line-height: 22px; color: #4b5563">
        <strong>{{ translations.appointmentDetails.timeLabel }}:</strong> {{ data.appointmentTime }}
      </p>
      {% if data.onlineMeetingUrl %}
        <p style="margin: 8px 0 0; font-size: 14px; line-height: 22px; color: #4b5563">
          <strong>{{ translations.appointmentDetails.meetingLinkLabel }}:</strong>
          <a href="{{ data.onlineMeetingUrl }}" style="color: #5b5fc7">
            {{ translations.appointmentDetails.joinMeetingButton }}
          </a>
        </p>
      {% endif %}
    </td>
  </tr>
</table>

{% if data.eventType == "cancelled" and data.cancelledBy %}
  <table
    role="presentation"
    width="100%"
    cellpadding="0"
    cellspacing="0"
    style="margin: 24px 0; border-radius: 8px; background-color: #fef2f2"
  >
    <tr>
      <td style="padding: 16px">
        <p style="margin: 0; font-size: 14px; line-height: 22px; color: #4b5563">
          <strong>{{ translations.cancelledByLabel }}:</strong>
          {% if data.cancelledBy == "attendee" %}
            {{ translations.cancelledByAttendee }}
          {% else %}
            {{ translations.cancelledByAdmin }}
          {% endif %}
        </p>
        {% if data.reason %}
          <p style="margin: 8px 0 0; font-size: 14px; line-height: 22px; color: #4b5563">
            <strong>{{ translations.reasonLabel }}:</strong> {{ data.reason }}
          </p>
        {% endif %}
      </td>
    </tr>
  </table>
{% endif %}

<table role="presentation" cellpadding="0" cellspacing="0" style="margin: 24px 0 0">
  <tr>
    <td style="border-radius: 4px; background-color: #000000">
      <a
        href="{{ data.dashboardUrl }}"
        style="display: inline-block; padding: 12px 20px; font-size: 15px; font-weight: 500; color: #ffffff; text-decoration: none"
      >
        {{ translations.viewButton }}
      </a>
    </td>
  </tr>
</table>`;

export const templateVariables: TemplateVariableSchema = {
  translations: {
    preview: 'string',
    heading: 'string',
    greeting: 'string',
    body: 'string',
    attendeeDetails: {
      label: 'string',
      emailLabel: 'string',
      phoneLabel: 'string',
      companyLabel: 'string',
    },
    appointmentDetails: {
      calendarLabel: 'string',
      dateLabel: 'string',
      timeLabel: 'string',
      meetingLinkLabel: 'string',
      joinMeetingButton: 'string',
    },
    cancelledByLabel: 'string',
    cancelledByAttendee: 'string',
    cancelledByAdmin: 'string',
    reasonLabel: 'string',
    viewButton: 'string',
  },
  data: {
    eventType: 'string',
    attendeeName: 'string',
    attendeeEmail: 'string',
    attendeePhone: 'string',
    attendeeCompany: 'string',
    appointmentDate: 'string',
    appointmentTime: 'string',
    calendarName: 'string',
    dashboardUrl: 'string',
    cancelledBy: 'string',
    reason: 'string',
    onlineMeetingUrl: 'string',
  },
};

export const templateConfig: TemplateConfig = {
  type: MailTemplateType.APPOINTMENT_OWNER_NOTIFICATION,
  component: AppointmentOwnerNotificationEmail as unknown as TemplateConfig['component'],
  i18nKey: 'mail.appointmentOwnerNotification',
  defaultBody,
  variables: templateVariables,
  previewProps: AppointmentOwnerNotificationEmail.PreviewProps as unknown as Record<
    string,
    unknown
  >,
  previewArgs,
  previewData,
  buildPreviewTranslations(resolve, footer) {
    const base = resolve('mail.appointmentOwnerNotification') as Record<string, unknown>;
    const event = resolve(`mail.appointmentOwnerNotification.${previewData.eventType}`) as Record<
      string,
      unknown
    >;
    const {
      created: _created,
      confirmed: _confirmed,
      cancelled: _cancelled,
      subject: _subject,
      ...rest
    } = base;
    const { subject: _eventSubject, ...eventRest } = event;
    return { ...rest, ...eventRest, footer };
  },
  buildVariables: defaultBuildVariables,
};

export default AppointmentOwnerNotificationEmail;
