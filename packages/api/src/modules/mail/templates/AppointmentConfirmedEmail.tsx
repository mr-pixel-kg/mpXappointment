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

import type { AppointmentConfirmedEmailTranslations } from '../interfaces/mail.interface';
import en from '../../../i18n/en/mail.json';

interface AppointmentConfirmedEmailProps {
  translations: AppointmentConfirmedEmailTranslations;
  appointmentDate: string;
  appointmentTime: string;
  calendarName: string;
  cancellationUrl: string;
  onlineMeetingUrl?: string;
}

export const AppointmentConfirmedEmail = ({
  translations,
  appointmentDate,
  appointmentTime,
  calendarName,
  cancellationUrl,
  onlineMeetingUrl,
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
            <Heading className="mx-0 my-4 p-0 text-24 font-semibold text-black">
              {translations.heading}
            </Heading>

            <Text className="text-15 leading-6 text-black">{translations.greeting}</Text>

            <Text className="text-15 leading-6 text-black">{translations.body}</Text>

            <Section className="my-6 rounded-lg bg-[#f9fafb] p-4">
              <Text className="m-0 text-14 text-[#4b5563]">
                <strong>{translations.details.calendarLabel}:</strong> {calendarName}
              </Text>
              <Text className="m-0 mt-2 text-14 text-[#4b5563]">
                <strong>{translations.details.dateLabel}:</strong> {appointmentDate}
              </Text>
              <Text className="m-0 mt-2 text-14 text-[#4b5563]">
                <strong>{translations.details.timeLabel}:</strong> {appointmentTime}
              </Text>
              {onlineMeetingUrl && (
                <Text className="m-0 mt-2 text-14 text-[#4b5563]">
                  <strong>{translations.details.meetingLinkLabel}:</strong>{' '}
                  <a href={onlineMeetingUrl} style={{ color: '#5b5fc7' }}>
                    {translations.details.joinMeetingButton}
                  </a>
                </Text>
              )}
            </Section>

            <Section className="mt-6">
              <Button
                className="rounded bg-[#dc2626] px-5 py-3 text-center text-15 font-medium text-white no-underline"
                href={cancellationUrl}
              >
                {translations.cancelButton}
              </Button>

              <Text className="mt-4 text-14 leading-6 text-[#666666]">
                {translations.cancelNote}
              </Text>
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

AppointmentConfirmedEmail.PreviewProps = {
  translations: {
    ...en.appointmentConfirmed,
    footer: en.footer,
  },
  appointmentDate: 'January 25, 2024',
  appointmentTime: '2:00 PM - 3:00 PM',
  calendarName: 'Main Calendar',
  cancellationUrl: 'https://example.com/cancel?token=xxx',
} as AppointmentConfirmedEmailProps;

export default AppointmentConfirmedEmail;
