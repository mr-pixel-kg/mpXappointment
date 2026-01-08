import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  pixelBasedPreset,
  Preview,
  Tailwind,
  Text,
} from '@react-email/components';
import * as React from 'react';

interface WelcomeEmailProps {
  appName?: string;
  userName: string;
}

export const WelcomeEmail = ({
  appName = 'mpXappointment',
  userName = 'User',
}: WelcomeEmailProps) => {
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
          <Preview>Welcome to {appName}!</Preview>
          <Container className="mx-auto my-10 max-w-140 p-5">
            <Heading className="mx-0 my-4 p-0 text-[24px] font-semibold text-black">
              Welcome to {appName}!
            </Heading>

            <Text className="text-[15px] text-black leading-6">Hi {userName},</Text>

            <Text className="text-[15px] text-black leading-6">
              Thank you for creating an account with {appName}. We're excited to have you on board!
            </Text>

            <Text className="text-[15px] text-black leading-6">
              Your account has been successfully created and you can now start booking appointments.
            </Text>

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
