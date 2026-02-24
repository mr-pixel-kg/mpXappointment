import {
  Body,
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

import type { AppointmentCancelledEmailTranslations } from '../interfaces/mail.interface';
import en from '../../../i18n/en/mail.json';

interface AppointmentCancelledEmailProps {
  translations: AppointmentCancelledEmailTranslations;
  appointmentDate: string;
  appointmentTime: string;
  calendarName: string;
  reason?: string;
}

export const AppointmentCancelledEmail = ({
  translations,
  appointmentDate,
  appointmentTime,
  calendarName,
  reason,
}: AppointmentCancelledEmailProps) => {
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
            </Section>

            {reason && (
              <Section className="my-6 rounded-lg bg-[#fef2f2] p-4">
                <Text className="m-0 text-14 text-[#4b5563]">
                  <strong>{translations.reasonLabel}:</strong> {reason}
                </Text>
              </Section>
            )}

            <Text className="mt-6 text-14 leading-6 text-[#666666]">{translations.rebookText}</Text>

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

AppointmentCancelledEmail.PreviewProps = {
  translations: {
    ...en.appointmentCancelled,
    footer: en.footer,
  },
  appointmentDate: 'January 25, 2024',
  appointmentTime: '2:00 PM - 3:00 PM',
  calendarName: 'Main Calendar',
} as AppointmentCancelledEmailProps;

export default AppointmentCancelledEmail;
