<script setup lang="ts">
import { computed } from 'vue';
import { storeToRefs } from 'pinia';
import { useFormStore } from '@/stores/form.store';
import { useOrganizationStore } from '@/stores/organization.store';
import MailTemplateEditor from '@/components/mail-templates/MailTemplateEditor.vue';

const formStore = useFormStore();
const orgStore = useOrganizationStore();
const { currentForm } = storeToRefs(formStore);
const { currentOrganization } = storeToRefs(orgStore);

const organizationId = computed(() => currentOrganization.value?.id ?? '');
const formId = computed(() => currentForm.value?.id ?? '');
</script>

<template>
  <MailTemplateEditor
    v-if="organizationId && formId"
    :organization-id="organizationId"
    :form-id="formId"
  />
</template>
