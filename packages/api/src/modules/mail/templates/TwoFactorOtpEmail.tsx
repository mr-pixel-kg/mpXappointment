import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  pixelBasedPreset,
  Preview,
  Tailwind,
  Text,
} from '@react-email/components';
import * as React from 'react';

import { EmailFooter } from '../components/EmailFooter';
import { PREVIEW_LEGAL } from '../components/preview-legal';
import type { LegalInfo } from '../interfaces/legal.interface';
import type { TwoFactorOtpEmailTranslations } from '../interfaces/mail.interface';
import en from '../../../i18n/en/mail.json';

interface TwoFactorOtpEmailProps {
  translations: TwoFactorOtpEmailTranslations;
  legal: LegalInfo;
  otpCode: string;
}

export const TwoFactorOtpEmail = ({ translations, legal, otpCode }: TwoFactorOtpEmailProps) => {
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

            <Text className="text-14 leading-6 text-[#666666]">{translations.codeLabel}</Text>

            <Text className="my-4 text-center text-32 font-bold tracking-[0.3em] text-black">
              {otpCode}
            </Text>

            <Text className="mt-6 text-14 leading-6 text-[#666666]">{translations.expires}</Text>

            <Text className="mt-4 text-14 leading-6 text-[#666666]">{translations.ignore}</Text>

            <EmailFooter translations={translations.footer} legal={legal} />
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
};

TwoFactorOtpEmail.PreviewProps = {
  translations: {
    ...en.twoFactorOtp,
    footer: en.footer,
  },
  legal: PREVIEW_LEGAL,
  otpCode: '847293',
} as TwoFactorOtpEmailProps;

export default TwoFactorOtpEmail;
