import { computed, onScopeDispose, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { mailTemplatesApi } from '@/api/mail-templates.api';
import { getApiErrorMessage } from '@/utils/error';
import {
  MAIL_TEMPLATE_LANGUAGES,
  MailTemplateResolvedFrom,
  MailTemplateType,
} from '@/types/mail-template.types';
import type {
  MailTemplateLanguage,
  MailTemplateResponse,
  TemplateVariable,
  ValidationResult,
} from '@/types/mail-template.types';

const VALIDATE_DEBOUNCE_MS = 500;
const PREVIEW_DEBOUNCE_MS = 1000;

function isSupportedLanguage(value: string): value is MailTemplateLanguage {
  return (MAIL_TEMPLATE_LANGUAGES as readonly string[]).includes(value);
}

export function useMailTemplates(organizationId: () => string, formId: () => string) {
  const { t, locale } = useI18n();

  const initialLanguage = isSupportedLanguage(locale.value)
    ? locale.value
    : MAIL_TEMPLATE_LANGUAGES[0];

  const selectedType = ref<MailTemplateType>(MailTemplateType.APPOINTMENT_CREATED);
  const selectedLanguage = ref<MailTemplateLanguage>(initialLanguage);
  const template = ref<MailTemplateResponse | null>(null);
  const body = ref('');
  const subjectTemplate = ref('');
  const translationVars = ref<TemplateVariable[]>([]);
  const dataVars = ref<TemplateVariable[]>([]);
  const previewHtml = ref('');
  const previewSubject = ref<string | null>(null);
  const previewError = ref<string | null>(null);
  const validationResult = ref<ValidationResult | null>(null);
  const unlinkedLanguages = ref<MailTemplateLanguage[]>([]);
  const isLoading = ref(false);
  const isSaving = ref(false);
  const isPreviewing = ref(false);
  const isValidating = ref(false);
  const hasChanges = ref(false);

  const isValid = computed(() => validationResult.value?.valid !== false);
  const resolvedFrom = computed(() => template.value?.resolvedFrom ?? null);
  const isLinked = computed(() => resolvedFrom.value !== MailTemplateResolvedFrom.LANGUAGE);
  const isCustomized = computed(
    () => !!resolvedFrom.value && resolvedFrom.value !== MailTemplateResolvedFrom.DEFAULT,
  );
  const saveTarget = computed<MailTemplateLanguage | null>(() =>
    isLinked.value ? null : selectedLanguage.value,
  );

  let validateTimeout: ReturnType<typeof setTimeout> | null = null;
  let previewTimeout: ReturnType<typeof setTimeout> | null = null;

  let loadToken = 0;
  let validateToken = 0;
  let previewToken = 0;

  function confirmDiscard(): boolean {
    if (!hasChanges.value) return true;
    return window.confirm(t('mailTemplates.unsavedChanges'));
  }

  function clearTimers() {
    if (validateTimeout) {
      clearTimeout(validateTimeout);
      validateTimeout = null;
    }
    if (previewTimeout) {
      clearTimeout(previewTimeout);
      previewTimeout = null;
    }
  }

  async function loadTemplate() {
    const token = ++loadToken;
    clearTimers();
    isLoading.value = true;
    validationResult.value = null;
    previewError.value = null;

    try {
      const [templateRes, variablesRes, savedTemplates] = await Promise.all([
        mailTemplatesApi.findOne(
          organizationId(),
          formId(),
          selectedType.value,
          selectedLanguage.value,
        ),
        mailTemplatesApi.getVariables(organizationId(), selectedType.value),
        mailTemplatesApi.findAll(organizationId(), formId()),
      ]);

      if (token !== loadToken) return;

      template.value = templateRes;
      body.value = templateRes.body;
      subjectTemplate.value = templateRes.subjectTemplate ?? '';
      translationVars.value = variablesRes.translations;
      dataVars.value = variablesRes.data;
      unlinkedLanguages.value = savedTemplates
        .filter((saved) => saved.templateType === selectedType.value && saved.language !== null)
        .map((saved) => saved.language as MailTemplateLanguage);
      hasChanges.value = false;

      await Promise.all([validate(), fetchPreview()]);
    } catch (error) {
      if (token !== loadToken) return;
      toast.error(getApiErrorMessage(error, t('mailTemplates.errors.loadFailed')));
    } finally {
      if (token === loadToken) isLoading.value = false;
    }
  }

  async function save() {
    isSaving.value = true;
    try {
      template.value = await mailTemplatesApi.upsert(
        organizationId(),
        formId(),
        selectedType.value,
        saveTarget.value,
        {
          body: body.value,
          subjectTemplate: subjectTemplate.value || undefined,
        },
      );
      hasChanges.value = false;
      toast.success(
        saveTarget.value === null ? t('mailTemplates.savedShared') : t('mailTemplates.saved'),
      );
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('mailTemplates.errors.saveFailed')));
    } finally {
      isSaving.value = false;
    }
  }

  async function resetToDefault() {
    const target = saveTarget.value;
    const confirmMessage =
      target === null
        ? t('mailTemplates.confirmResetShared')
        : t('mailTemplates.confirmResetLanguage', {
            language: selectedLanguage.value.toUpperCase(),
          });

    if (!window.confirm(confirmMessage)) return;

    try {
      await mailTemplatesApi.delete(organizationId(), formId(), selectedType.value, target);
      toast.success(t('mailTemplates.resetSuccess'));
      await loadTemplate();
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('mailTemplates.errors.resetFailed')));
    }
  }

  async function unlinkLanguage() {
    try {
      await mailTemplatesApi.unlink(
        organizationId(),
        formId(),
        selectedType.value,
        selectedLanguage.value,
      );
      toast.success(
        t('mailTemplates.unlinkSuccess', { language: selectedLanguage.value.toUpperCase() }),
      );
      await loadTemplate();
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('mailTemplates.errors.unlinkFailed')));
    }
  }

  async function relinkLanguage() {
    if (
      !window.confirm(
        t('mailTemplates.confirmRelink', { language: selectedLanguage.value.toUpperCase() }),
      )
    ) {
      return;
    }

    try {
      await mailTemplatesApi.relink(
        organizationId(),
        formId(),
        selectedType.value,
        selectedLanguage.value,
      );
      toast.success(
        t('mailTemplates.relinkSuccess', { language: selectedLanguage.value.toUpperCase() }),
      );
      await loadTemplate();
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('mailTemplates.errors.relinkFailed')));
    }
  }

  async function validate() {
    const token = ++validateToken;
    isValidating.value = true;

    try {
      const result = await mailTemplatesApi.validate(organizationId(), formId(), {
        templateType: selectedType.value,
        body: body.value,
        subjectTemplate: subjectTemplate.value || undefined,
      });

      if (token !== validateToken) return;
      validationResult.value = result;
    } catch (error) {
      if (token !== validateToken) return;
      validationResult.value = {
        valid: false,
        errors: [{ message: getApiErrorMessage(error, t('mailTemplates.errors.validateFailed')) }],
      };
    } finally {
      if (token === validateToken) isValidating.value = false;
    }
  }

  async function fetchPreview() {
    const token = ++previewToken;
    isPreviewing.value = true;

    try {
      const result = await mailTemplatesApi.preview(organizationId(), formId(), {
        templateType: selectedType.value,
        language: selectedLanguage.value,
        body: body.value,
        subjectTemplate: subjectTemplate.value || undefined,
      });

      if (token !== previewToken) return;
      previewHtml.value = result.html;
      previewSubject.value = result.subject;
      previewError.value = null;
    } catch (error) {
      if (token !== previewToken) return;
      previewError.value = getApiErrorMessage(error, t('mailTemplates.errors.previewFailed'));
    } finally {
      if (token === previewToken) isPreviewing.value = false;
    }
  }

  function scheduleRefresh() {
    hasChanges.value = true;

    if (validateTimeout) clearTimeout(validateTimeout);
    validateTimeout = setTimeout(() => void validate(), VALIDATE_DEBOUNCE_MS);

    if (previewTimeout) clearTimeout(previewTimeout);
    previewTimeout = setTimeout(() => void fetchPreview(), PREVIEW_DEBOUNCE_MS);
  }

  function onBodyChange(newBody: string) {
    body.value = newBody;
    scheduleRefresh();
  }

  function onSubjectChange(newSubject: string) {
    subjectTemplate.value = newSubject;
    scheduleRefresh();
  }

  let isRevertingSelection = false;

  watch([selectedType, selectedLanguage], (_current, [previousType, previousLanguage]) => {
    if (isRevertingSelection) {
      isRevertingSelection = false;
      return;
    }

    if (!confirmDiscard()) {
      isRevertingSelection = true;
      selectedType.value = previousType;
      selectedLanguage.value = previousLanguage;
      return;
    }

    void loadTemplate();
  });

  onScopeDispose(clearTimers);

  return {
    selectedType,
    selectedLanguage,
    body,
    subjectTemplate,
    translationVars,
    dataVars,
    previewHtml,
    previewSubject,
    previewError,
    validationResult,
    isValid,
    isCustomized,
    isLinked,
    resolvedFrom,
    unlinkedLanguages,
    isLoading,
    isSaving,
    isPreviewing,
    hasChanges,
    loadTemplate,
    save,
    resetToDefault,
    unlinkLanguage,
    relinkLanguage,
    confirmDiscard,
    onBodyChange,
    onSubjectChange,
  };
}
