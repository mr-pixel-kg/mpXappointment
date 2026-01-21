import {
  Body,
  Column,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  pixelBasedPreset,
  Preview,
  Row,
  Section,
  Tailwind,
  Text,
} from '@react-email/components';
import * as React from 'react';

import type { LoginNotificationEmailTranslations } from '../interfaces/mail.interface';
import en from '../../../i18n/en/mail.json';

interface LoginNotificationEmailProps {
  translations: LoginNotificationEmailTranslations;
  loginDetails: {
    time: string;
    device: string;
    browser: string;
    location: string;
    ipAddress: string;
  };
}

export const LoginNotificationEmail = ({
  translations,
  loginDetails,
}: LoginNotificationEmailProps) => {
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

            <Section className="my-6">
              <Row>
                <Column>
                  <Text className="my-2 text-14 leading-5 text-[#666666]">
                    {translations.labels.time}
                  </Text>
                </Column>
                <Column align="right">
                  <Text className="my-2 text-14 font-medium leading-5 text-black">
                    {loginDetails.time}
                  </Text>
                </Column>
              </Row>
              <Row>
                <Column>
                  <Text className="my-2 text-14 leading-5 text-[#666666]">
                    {translations.labels.device}
                  </Text>
                </Column>
                <Column align="right">
                  <Text className="my-2 text-14 font-medium leading-5 text-black">
                    {loginDetails.device}
                  </Text>
                </Column>
              </Row>
              <Row>
                <Column>
                  <Text className="my-2 text-14 leading-5 text-[#666666]">
                    {translations.labels.browser}
                  </Text>
                </Column>
                <Column align="right">
                  <Text className="my-2 text-14 font-medium leading-5 text-black">
                    {loginDetails.browser}
                  </Text>
                </Column>
              </Row>
              <Row>
                <Column>
                  <Text className="my-2 text-14 leading-5 text-[#666666]">
                    {translations.labels.location}
                  </Text>
                </Column>
                <Column align="right">
                  <Text className="my-2 text-14 font-medium leading-5 text-black">
                    {loginDetails.location}
                  </Text>
                </Column>
              </Row>
              <Row>
                <Column>
                  <Text className="my-2 text-14 leading-5 text-[#666666]">
                    {translations.labels.ip}
                  </Text>
                </Column>
                <Column align="right">
                  <Text className="my-2 text-14 font-medium leading-5 text-black">
                    {loginDetails.ipAddress}
                  </Text>
                </Column>
              </Row>
            </Section>

            <Section className="my-6 rounded-lg border border-[#fecaca] border-solid bg-[#fef2f2] p-4">
              <Text className="m-0 text-14 font-medium leading-[22px] text-[#dc2626]">
                {translations.notYou}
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

LoginNotificationEmail.PreviewProps = {
  translations: {
    ...en.loginNotification,
    footer: en.footer,
  },
  loginDetails: {
    time: 'January 25, 2024 at 10:30 AM',
    device: 'MacBook Pro',
    browser: 'Chrome 120',
    location: 'San Francisco, CA',
    ipAddress: '192.168.1.1',
  },
} as LoginNotificationEmailProps;

export default LoginNotificationEmail;
