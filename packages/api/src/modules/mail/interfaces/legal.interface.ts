import type { MailConfig } from '../../../config/mail.config';

export interface LegalInfo {
  companyName?: string;
  street?: string;
  city?: string;
  registration?: string;
  vatId?: string;
  owner?: string;
  phone?: string;
  email?: string;
  privacyUrl?: string;
}

export const buildLegalInfo = (mailConfig: MailConfig): LegalInfo => ({
  companyName: mailConfig.API_MAIL_LEGAL_COMPANY_NAME,
  street: mailConfig.API_MAIL_LEGAL_STREET,
  city: mailConfig.API_MAIL_LEGAL_CITY,
  registration: mailConfig.API_MAIL_LEGAL_REGISTRATION,
  vatId: mailConfig.API_MAIL_LEGAL_VAT_ID,
  owner: mailConfig.API_MAIL_LEGAL_OWNER,
  phone: mailConfig.API_MAIL_LEGAL_PHONE,
  email: mailConfig.API_MAIL_LEGAL_CONTACT_EMAIL,
  privacyUrl: mailConfig.API_MAIL_LEGAL_PRIVACY_URL,
});
