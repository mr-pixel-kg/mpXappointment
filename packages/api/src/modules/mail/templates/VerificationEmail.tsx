import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Link,
  pixelBasedPreset,
  Preview,
  Tailwind,
  Text,
} from '@react-email/components';
import * as React from 'react';

import { EmailFooter } from '../components/EmailFooter';
import { PREVIEW_LEGAL } from '../components/preview-legal';
import type { LegalInfo } from '../interfaces/legal.interface';
import type { VerificationEmailTranslations } from '../interfaces/mail.interface';
import en from '../../../i18n/en/mail.json';

interface VerificationEmailProps {
  translations: VerificationEmailTranslations;
  legal: LegalInfo;
  verificationUrl: string;
}

export const VerificationEmail = ({
  translations,
  legal,
  verificationUrl,
}: VerificationEmailProps) => {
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
              href={verificationUrl}
            >
              {translations.button}
            </Button>

            <Text className="mt-6 text-14 leading-6 text-[#666666]">{translations.expires}</Text>

            <Text className="mt-4 text-12 leading-6 text-[#666666]">
              {translations.alternativeText}
            </Text>
            <Link href={verificationUrl} className="text-12 text-[#666666] break-all">
              {verificationUrl}
            </Link>

            <Text className="mt-4 text-14 leading-6 text-[#666666]">{translations.ignore}</Text>

            <EmailFooter translations={translations.footer} legal={legal} />
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
};

VerificationEmail.PreviewProps = {
  translations: {
    ...en.verification,
    footer: en.footer,
  },
  legal: PREVIEW_LEGAL,
  verificationUrl: 'https://example.com/verify?token=xxx',
} as VerificationEmailProps;

export default VerificationEmail;
