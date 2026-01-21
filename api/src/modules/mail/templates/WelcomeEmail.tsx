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

import type { WelcomeEmailTranslations } from '../interfaces/mail.interface';
import en from '../../../i18n/en/mail.json';

interface WelcomeEmailProps {
  translations: WelcomeEmailTranslations;
}

export const WelcomeEmail = ({ translations }: WelcomeEmailProps) => {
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

            <Text className="text-15 leading-6 text-black">{translations.body1}</Text>

            <Text className="text-15 leading-6 text-black">{translations.body2}</Text>

            <Text className="text-15 leading-6 text-black">
              {translations.signature}
              <br />
              {translations.team}
            </Text>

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

WelcomeEmail.PreviewProps = {
  translations: {
    ...en.welcome,
    footer: en.footer,
  },
} as WelcomeEmailProps;

export default WelcomeEmail;
