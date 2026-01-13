import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Link,
  pixelBasedPreset,
  Preview,
  Section,
  Tailwind,
  Text,
} from '@react-email/components';
import * as React from 'react';

import type { OrganizationInvitationEmailTranslations } from '../interfaces/mail.interface';

interface OrganizationInvitationEmailProps {
  translations: OrganizationInvitationEmailTranslations;
  invitationUrl: string;
  inviteCode: string;
}

export const OrganizationInvitationEmail = ({
  translations,
  invitationUrl,
  inviteCode,
}: OrganizationInvitationEmailProps) => {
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

            <Button
              className="rounded bg-[#000000] px-5 py-3 text-center font-medium text-[15px] text-white no-underline"
              href={invitationUrl}
            >
              {translations.button}
            </Button>

            <Section className="mx-auto my-6 rounded-lg bg-[#f5f5f5] p-6 text-center">
              <Text className="text-[#666666] text-[13px] m-0 mb-2">{translations.codeLabel}</Text>
              <Text className="text-[28px] font-mono font-bold tracking-widest text-black m-0 py-2">
                {inviteCode}
              </Text>
              <Text className="text-[#666666] text-[11px] m-0 mt-2">
                {translations.codeInstruction}
              </Text>
            </Section>

            <Text className="text-[#666666] text-[14px] leading-6 mt-6">
              {translations.expires}
            </Text>

            <Text className="text-[#666666] text-[12px] leading-6 mt-4">
              {translations.alternativeText}
            </Text>
            <Link href={invitationUrl} className="text-[#666666] text-[12px] break-all">
              {invitationUrl}
            </Link>

            <Text className="text-[#666666] text-[14px] leading-6 mt-4">{translations.ignore}</Text>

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
