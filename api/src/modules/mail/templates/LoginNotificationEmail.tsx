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

interface LoginNotificationEmailProps {
  appName?: string;
  userName: string;
  loginDetails: {
    time: string;
    device: string;
    browser: string;
    location: string;
    ipAddress: string;
  };
}

export const LoginNotificationEmail = ({
  appName = 'mpXappointment',
  userName = 'User',
  loginDetails = {
    time: 'January 8, 2026 at 3:45 PM',
    device: 'macOS - Desktop',
    browser: 'Chrome 131',
    location: 'Unknown',
    ipAddress: '192.168.1.1',
  },
}: LoginNotificationEmailProps) => {
  const currentYear = new Date().getFullYear();

  return (
    <Html>
      <Head />
      <Tailwind
        config={{
          presets: [pixelBasedPreset],
        }}
      >
        <Body className="mx-auto my-auto bg-white px-2 font-sans">
          <Preview>New Login to Your {appName} Account</Preview>
          <Container className="mx-auto my-10 max-w-140 p-5">
            <Heading className="mx-0 my-4 p-0 text-[24px] font-semibold text-black">
              New Login Detected
            </Heading>

            <Text className="text-[15px] text-black leading-6">Hi {userName},</Text>

            <Text className="text-[15px] text-black leading-6">
              We detected a new login to your {appName} account.
            </Text>

            <Section className="my-6">
              <Row>
                <Column>
                  <Text className="text-[#666666] text-[14px] leading-5 m-[8px_0]">Time</Text>
                </Column>
                <Column align="right">
                  <Text className="text-black text-[14px] font-medium leading-5 m-[8px_0]">
                    {loginDetails.time}
                  </Text>
                </Column>
              </Row>
              <Row>
                <Column>
                  <Text className="text-[#666666] text-[14px] leading-5 m-[8px_0]">Device</Text>
                </Column>
                <Column align="right">
                  <Text className="text-black text-[14px] font-medium leading-5 m-[8px_0]">
                    {loginDetails.device}
                  </Text>
                </Column>
              </Row>
              <Row>
                <Column>
                  <Text className="text-[#666666] text-[14px] leading-5 m-[8px_0]">Browser</Text>
                </Column>
                <Column align="right">
                  <Text className="text-black text-[14px] font-medium leading-5 m-[8px_0]">
                    {loginDetails.browser}
                  </Text>
                </Column>
              </Row>
              <Row>
                <Column>
                  <Text className="text-[#666666] text-[14px] leading-5 m-[8px_0]">Location</Text>
                </Column>
                <Column align="right">
                  <Text className="text-black text-[14px] font-medium leading-5 m-[8px_0]">
                    {loginDetails.location}
                  </Text>
                </Column>
              </Row>
              <Row>
                <Column>
                  <Text className="text-[#666666] text-[14px] leading-5 m-[8px_0]">IP Address</Text>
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
                If this wasn't you
              </Text>
              <Text className="text-[#666666] text-[14px] leading-5.5 m-0 mt-2">
                Please change your password immediately and review your account security.
              </Text>
            </Section>

            <Text className="text-[15px] text-black leading-6">
              Best regards,
              <br />
              The {appName} Team
            </Text>

            <Hr className="mx-0 my-8 w-full border border-[#e5e5e5] border-solid" />

            <Text className="text-[#666666] text-[12px] leading-6 text-center">
              This is an automated message. Please do not reply to this email.
            </Text>

            <Text className="text-[#666666] text-[12px] leading-6 text-center">
              {currentYear} {appName}. All rights reserved.
            </Text>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
};
