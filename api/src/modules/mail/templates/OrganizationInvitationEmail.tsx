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
  Tailwind,
  Text,
} from '@react-email/components';
import * as React from 'react';

interface OrganizationInvitationEmailProps {
  appName?: string;
  userName?: string;
  organizationName?: string;
  invitationUrl?: string;
  expiresIn?: string;
}

export const OrganizationInvitationEmail = ({
  appName = 'mpXappointment',
  userName = 'User',
  organizationName = 'Organization',
  invitationUrl = 'http://localhost:5173/invitations/accept?token=abc123',
  expiresIn = '7 days',
}: OrganizationInvitationEmailProps) => {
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
          <Preview>You've been invited to join {organizationName}</Preview>
          <Container className="mx-auto my-10 max-w-140 p-5">
            <Heading className="mx-0 my-4 p-0 text-[24px] font-semibold text-black">
              You're Invited!
            </Heading>

            <Text className="text-[15px] text-black leading-6">Hi {userName},</Text>

            <Text className="text-[15px] text-black leading-6">
              You've been invited to join <strong>{organizationName}</strong> on {appName}.
            </Text>

            <Text className="text-[15px] text-black leading-6">
              Click the button below to accept the invitation and join the organization:
            </Text>

            <Button
              className="rounded bg-[#000000] px-5 py-3 text-center font-medium text-[15px] text-white no-underline"
              href={invitationUrl}
            >
              Accept Invitation
            </Button>

            <Text className="text-[#666666] text-[14px] leading-6 mt-6">
              This invitation will expire in {expiresIn}. If you don't want to join this
              organization, you can safely ignore this email.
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
