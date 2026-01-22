import { computed, ref, type Ref } from 'vue';
import { z } from 'zod';

export function useBulkEmailValidation(existingEmails?: Ref<string[]>) {
  const emails = ref<string[]>([]);
  const emailSchema = z.string().email();

  const validEmails = computed(() => emails.value.filter((e) => emailSchema.safeParse(e).success));

  const invalidEmails = computed(() =>
    emails.value.filter((e) => !emailSchema.safeParse(e).success),
  );

  const duplicateEmails = computed(() => {
    if (!existingEmails?.value) return [];
    const existingLower = existingEmails.value.map((e) => e.toLowerCase());
    return emails.value.filter((e) => existingLower.includes(e.toLowerCase()));
  });

  const uniqueValidEmails = computed(() =>
    validEmails.value.filter((e) => !duplicateEmails.value.includes(e)),
  );

  function isValidEmail(email: string): boolean {
    return emailSchema.safeParse(email).success;
  }

  function parseAndAddEmails(input: string): string[] {
    return input
      .split(/[,;\n\s]+/)
      .map((e) => e.trim().toLowerCase())
      .filter((e) => e.length > 0 && !emails.value.includes(e));
  }

  function addEmail(email: string): boolean {
    const normalized = email.trim().toLowerCase();
    if (normalized.length > 0 && !emails.value.includes(normalized)) {
      emails.value = [...emails.value, normalized];
      return true;
    }
    return false;
  }

  function removeEmail(email: string): void {
    emails.value = emails.value.filter((e) => e !== email);
  }

  function clearEmails(): void {
    emails.value = [];
  }

  return {
    emails,
    validEmails,
    invalidEmails,
    duplicateEmails,
    uniqueValidEmails,
    isValidEmail,
    parseAndAddEmails,
    addEmail,
    removeEmail,
    clearEmails,
  };
}
