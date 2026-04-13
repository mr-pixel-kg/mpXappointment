import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  pixelBasedPreset,
  Preview,
  Section,
  Tailwind,
  Text,
} from '@react-email/components';
import * as React from 'react';

import type { AppointmentOwnerNotificationTranslations } from '../interfaces/mail.interface';
import en from '../../../i18n/en/mail.json';

export type OwnerNotificationEventType = 'created' | 'confirmed' | 'cancelled';

interface AppointmentOwnerNotificationEmailProps {
  translations: AppointmentOwnerNotificationTranslations;
  eventType: OwnerNotificationEventType;
  attendeeName: string;
  attendeeEmail: string;
  attendeePhone?: string;
  appointmentDate: string;
  appointmentTime: string;
  calendarName: string;
  dashboardUrl: string;
  cancelledBy?: 'attendee' | 'admin';
  reason?: string;
  onlineMeetingUrl?: string;
}

export const AppointmentOwnerNotificationEmail = ({
  translations,
  eventType,
  attendeeName,
  attendeeEmail,
  attendeePhone,
  appointmentDate,
  appointmentTime,
  calendarName,
  dashboardUrl,
  cancelledBy,
  reason,
  onlineMeetingUrl,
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
            <Heading className="mx-0 my-4 p-0 text-24 font-semibold text-black">
              {translations.heading}
            </Heading>

            <Text className="text-15 leading-6 text-black">{translations.greeting}</Text>

            <Text className="text-15 leading-6 text-black">{translations.body}</Text>

            <Section className="my-6 rounded-lg bg-[#eff6ff] p-4">
              <Text className="m-0 text-14 font-semibold text-[#374151]">
                {translations.attendeeDetails.label}
              </Text>
              <Text className="m-0 mt-2 text-14 text-[#4b5563]">{attendeeName}</Text>
              <Text className="m-0 mt-1 text-14 text-[#4b5563]">
                <strong>{translations.attendeeDetails.emailLabel}:</strong> {attendeeEmail}
              </Text>
              {attendeePhone && (
                <Text className="m-0 mt-1 text-14 text-[#4b5563]">
                  <strong>{translations.attendeeDetails.phoneLabel}:</strong> {attendeePhone}
                </Text>
              )}
            </Section>

            <Section className="my-6 rounded-lg bg-[#f9fafb] p-4">
              <Text className="m-0 text-14 text-[#4b5563]">
                <strong>{translations.appointmentDetails.calendarLabel}:</strong> {calendarName}
              </Text>
              <Text className="m-0 mt-2 text-14 text-[#4b5563]">
                <strong>{translations.appointmentDetails.dateLabel}:</strong> {appointmentDate}
              </Text>
              <Text className="m-0 mt-2 text-14 text-[#4b5563]">
                <strong>{translations.appointmentDetails.timeLabel}:</strong> {appointmentTime}
              </Text>
              {onlineMeetingUrl && (
                <Text className="m-0 mt-2 text-14 text-[#4b5563]">
                  <strong>{translations.appointmentDetails.meetingLinkLabel}:</strong>{' '}
                  <a href={onlineMeetingUrl} style={{ color: '#5b5fc7' }}>
                    {translations.appointmentDetails.joinMeetingButton}
                  </a>
                </Text>
              )}
            </Section>

            {eventType === 'cancelled' && cancelledBy && (
              <Section className="my-6 rounded-lg bg-[#fef2f2] p-4">
                <Text className="m-0 text-14 text-[#4b5563]">
                  <strong>{translations.cancelledByLabel}:</strong>{' '}
                  {cancelledBy === 'attendee'
                    ? translations.cancelledByAttendee
                    : translations.cancelledByAdmin}
                </Text>
                {reason && (
                  <Text className="m-0 mt-2 text-14 text-[#4b5563]">
                    <strong>{translations.reasonLabel}:</strong> {reason}
                  </Text>
                )}
              </Section>
            )}

            <Section className="mt-6">
              <Button
                className="rounded bg-black px-5 py-3 text-center text-15 font-medium text-white no-underline"
                href={dashboardUrl}
              >
                {translations.viewButton}
              </Button>
            </Section>

            <Hr className="mx-0 my-8 w-full border border-[#e5e5e5] border-solid" />

            <Text className="text-center text-12 leading-6 text-[#666666]">
              {translations.footer.automated}
            </Text>

            <Text className="text-center text-12 leading-6 text-[#666666]">
              {translations.footer.copyright}
            </Text>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
};

AppointmentOwnerNotificationEmail.PreviewProps = {
  translations: {
    ...en.appointmentOwnerNotification.created,
    ...en.appointmentOwnerNotification,
    footer: en.footer,
  },
  eventType: 'created',
  attendeeName: 'John Doe',
  attendeeEmail: 'john@example.com',
  attendeePhone: '+1 234 567 890',
  appointmentDate: 'January 25, 2024',
  appointmentTime: '2:00 PM - 3:00 PM',
  calendarName: 'Main Calendar',
  dashboardUrl: 'https://example.com/dashboard',
} as AppointmentOwnerNotificationEmailProps;

export default AppointmentOwnerNotificationEmail;
