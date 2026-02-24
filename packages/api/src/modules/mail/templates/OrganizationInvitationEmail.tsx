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
import en from '../../../i18n/en/mail.json';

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
            <Heading className="mx-0 my-4 p-0 text-24 font-semibold text-black">
              {translations.heading}
            </Heading>

            <Text className="text-15 leading-6 text-black">{translations.greeting}</Text>

            <Text className="text-15 leading-6 text-black">{translations.body}</Text>

            <Button
              className="rounded bg-black px-5 py-3 text-center text-15 font-medium text-white no-underline"
              href={invitationUrl}
            >
              {translations.button}
            </Button>

            <Section className="mx-auto my-6 rounded-lg bg-[#f9fafb] p-6 text-center">
              <Text className="m-0 mb-2 text-13 text-[#666666]">{translations.codeLabel}</Text>
              <Text className="m-0 py-2 font-mono text-28 font-bold tracking-widest text-black">
                {inviteCode}
              </Text>
              <Text className="m-0 mt-2 text-11 text-[#666666]">
                {translations.codeInstruction}
              </Text>
            </Section>

            <Text className="mt-6 text-14 leading-6 text-[#666666]">{translations.expires}</Text>

            <Text className="mt-4 text-12 leading-6 text-[#666666]">
              {translations.alternativeText}
            </Text>
            <Link href={invitationUrl} className="text-12 text-[#666666] break-all">
              {invitationUrl}
            </Link>

            <Text className="mt-4 text-14 leading-6 text-[#666666]">{translations.ignore}</Text>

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

OrganizationInvitationEmail.PreviewProps = {
  translations: {
    ...en.invitation,
    footer: en.footer,
  },
  invitationUrl: 'https://example.com/invite?token=xxx',
  inviteCode: 'ABC-123-XYZ',
} as OrganizationInvitationEmailProps;

export default OrganizationInvitationEmail;
