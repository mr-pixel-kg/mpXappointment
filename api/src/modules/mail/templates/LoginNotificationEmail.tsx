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
            <Heading className="mx-0 my-4 p-0 text-[24px] font-semibold text-black">
              {translations.heading}
            </Heading>

            <Text className="text-[15px] text-black leading-6">{translations.greeting}</Text>

            <Text className="text-[15px] text-black leading-6">{translations.body}</Text>

            <Section className="my-6">
              <Row>
                <Column>
                  <Text className="text-[#666666] text-[14px] leading-5 m-[8px_0]">
                    {translations.labels.time}
                  </Text>
                </Column>
                <Column align="right">
                  <Text className="text-black text-[14px] font-medium leading-5 m-[8px_0]">
                    {loginDetails.time}
                  </Text>
                </Column>
              </Row>
              <Row>
                <Column>
                  <Text className="text-[#666666] text-[14px] leading-5 m-[8px_0]">
                    {translations.labels.device}
                  </Text>
                </Column>
                <Column align="right">
                  <Text className="text-black text-[14px] font-medium leading-5 m-[8px_0]">
                    {loginDetails.device}
                  </Text>
                </Column>
              </Row>
              <Row>
                <Column>
                  <Text className="text-[#666666] text-[14px] leading-5 m-[8px_0]">
                    {translations.labels.browser}
                  </Text>
                </Column>
                <Column align="right">
                  <Text className="text-black text-[14px] font-medium leading-5 m-[8px_0]">
                    {loginDetails.browser}
                  </Text>
                </Column>
              </Row>
              <Row>
                <Column>
                  <Text className="text-[#666666] text-[14px] leading-5 m-[8px_0]">
                    {translations.labels.location}
                  </Text>
                </Column>
                <Column align="right">
                  <Text className="text-black text-[14px] font-medium leading-5 m-[8px_0]">
                    {loginDetails.location}
                  </Text>
                </Column>
              </Row>
              <Row>
                <Column>
                  <Text className="text-[#666666] text-[14px] leading-5 m-[8px_0]">
                    {translations.labels.ip}
                  </Text>
                </Column>
                <Column align="right">
                  <Text className="text-black text-[14px] font-medium leading-5 m-[8px_0]">
                    {loginDetails.ipAddress}
                  </Text>
                </Column>
              </Row>
            </Section>

            <Section className="rounded bg-[#fef2f2] border border-[#fecaca] border-solid p-4 my-6">
              <Text className="text-[#dc2626] text-[14px] leading-5.5 m-0 font-medium">
                {translations.notYou}
              </Text>
            </Section>

            <Hr className="mx-0 my-8 w-full border border-[#e5e5e5] border-solid" />

            <Text className="text-[#666666] text-[12px] leading-6 text-center">
              {translations.footer.automated}
            </Text>

            <Text className="text-[#666666] text-[12px] leading-6 text-center">
              {translations.footer.copyright}
            </Text>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
};
