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

import type { PasswordResetEmailTranslations } from '../interfaces/mail.interface';
import en from '../../../i18n/en/mail.json';

interface PasswordResetEmailProps {
  translations: PasswordResetEmailTranslations;
  resetUrl: string;
}

export const PasswordResetEmail = ({ translations, resetUrl }: PasswordResetEmailProps) => {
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
              href={resetUrl}
            >
              {translations.button}
            </Button>

            <Text className="mt-6 text-14 leading-6 text-[#666666]">{translations.expires}</Text>

            <Text className="mt-4 text-12 leading-6 text-[#666666]">
              {translations.alternativeText}
            </Text>
            <Link href={resetUrl} className="text-12 text-[#666666] break-all">
              {resetUrl}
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

PasswordResetEmail.PreviewProps = {
  translations: {
    ...en.passwordReset,
    footer: en.footer,
  },
  resetUrl: 'https://example.com/reset?token=xxx',
} as PasswordResetEmailProps;

export default PasswordResetEmail;
