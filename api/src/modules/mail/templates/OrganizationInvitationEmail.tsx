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
  Tailwind,
  Text,
} from '@react-email/components';
import * as React from 'react';

import type { OrganizationInvitationEmailTranslations } from '../interfaces/mail.interface';

interface OrganizationInvitationEmailProps {
  translations: OrganizationInvitationEmailTranslations;
  invitationUrl: string;
}

export const OrganizationInvitationEmail = ({
  translations,
  invitationUrl,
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
