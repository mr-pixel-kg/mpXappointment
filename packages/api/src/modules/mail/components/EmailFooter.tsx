import { Hr, Link, Text } from '@react-email/components';
import * as React from 'react';

import type { LegalInfo } from '../interfaces/legal.interface';
import type { FooterTranslations } from '../interfaces/mail.interface';

interface EmailFooterProps {
  translations: FooterTranslations;
  legal: LegalInfo;
}

const hasAnyLegal = (legal: LegalInfo): boolean =>
  Boolean(
    legal.companyName ||
      legal.street ||
      legal.city ||
      legal.registration ||
      legal.vatId ||
      legal.owner ||
      legal.phone ||
      legal.email ||
      legal.privacyUrl,
  );

export const EmailFooter = ({ translations, legal }: EmailFooterProps) => {
  const showImpressum = hasAnyLegal(legal);
  const showRegistrationLine = Boolean(legal.registration || legal.vatId);
  const registrationLine = [
    legal.registration,
    legal.vatId ? `USt-IdNr.: ${legal.vatId}` : undefined,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <>
      <Hr className="mx-0 my-8 w-full border border-[#e5e5e5] border-solid" />

      <Text className="text-center text-12 leading-6 text-[#666666]">{translations.automated}</Text>

      <Text className="text-center text-12 leading-6 text-[#666666]">{translations.copyright}</Text>

      {showImpressum && (
        <>
          <Hr className="mx-0 mt-6 mb-3 w-full border border-[#e5e5e5] border-solid" />

          <Text className="m-0 text-center text-11 font-semibold leading-5 text-[#666666]">
            {translations.impressumHeading}
          </Text>

          {legal.companyName && (
            <Text className="m-0 text-center text-11 leading-5 text-[#888888]">
              {legal.companyName}
            </Text>
          )}
          {legal.street && (
            <Text className="m-0 text-center text-11 leading-5 text-[#888888]">{legal.street}</Text>
          )}
          {legal.city && (
            <Text className="m-0 text-center text-11 leading-5 text-[#888888]">{legal.city}</Text>
          )}

          {legal.owner && (
            <Text className="m-0 mt-2 text-center text-11 leading-5 text-[#888888]">
              {translations.ownerLabel}: {legal.owner}
            </Text>
          )}

          {showRegistrationLine && (
            <Text className="m-0 text-center text-11 leading-5 text-[#888888]">
              {registrationLine}
            </Text>
          )}

          {legal.phone && (
            <Text className="m-0 text-center text-11 leading-5 text-[#888888]">
              {translations.phoneLabel}: {legal.phone}
            </Text>
          )}

          {legal.email && (
            <Text className="m-0 text-center text-11 leading-5 text-[#888888]">
              {translations.emailLabel}:{' '}
              <Link href={`mailto:${legal.email}`} className="text-[#5b5fc7] underline">
                {legal.email}
              </Link>
            </Text>
          )}

          {legal.privacyUrl && (
            <Text className="m-0 mt-2 text-center text-11 leading-5 text-[#888888]">
              <Link href={legal.privacyUrl} className="text-[#5b5fc7] underline">
                {translations.privacyLinkLabel}
              </Link>
            </Text>
          )}
        </>
      )}
    </>
  );
};

export default EmailFooter;
