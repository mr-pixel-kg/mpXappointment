import { defineNuxtPlugin } from '#imports';
import { registerField, registerTemplate, logRegistrySummary } from '../utils/component-registry';
import { FormFieldType, TemplateStepType } from '../types';
import TextField from '../components/forms/fields/TextField.vue';
import EmailField from '../components/forms/fields/EmailField.vue';
import PhoneField from '../components/forms/fields/PhoneField.vue';
import NumberField from '../components/forms/fields/NumberField.vue';
import TextareaField from '../components/forms/fields/TextareaField.vue';
import SelectField from '../components/forms/fields/SelectField.vue';
import MultiSelectField from '../components/forms/fields/MultiSelectField.vue';
import RadioField from '../components/forms/fields/RadioField.vue';
import CheckboxField from '../components/forms/fields/CheckboxField.vue';
import RatingField from '../components/forms/fields/RatingField.vue';
import DateField from '../components/forms/fields/DateField.vue';
import TimeField from '../components/forms/fields/TimeField.vue';
import DateTimeField from '../components/forms/fields/DateTimeField.vue';
import HeadingField from '../components/forms/fields/HeadingField.vue';
import ParagraphField from '../components/forms/fields/ParagraphField.vue';
import DividerField from '../components/forms/fields/DividerField.vue';
import DateTimeSelectTemplate from '../components/forms/templates/DateTimeSelectTemplate.vue';
import DateRangeSelectTemplate from '../components/forms/templates/DateRangeSelectTemplate.vue';
import ContactInfoTemplate from '../components/forms/templates/ContactInfoTemplate.vue';
import SummaryTemplate from '../components/forms/templates/SummaryTemplate.vue';

export default defineNuxtPlugin({
  name: 'booking:register-components',
  enforce: 'pre',
  setup() {
    registerField(FormFieldType.TEXT, TextField);
    registerField(FormFieldType.EMAIL, EmailField);
    registerField(FormFieldType.PHONE, PhoneField);
    registerField(FormFieldType.NUMBER, NumberField);
    registerField(FormFieldType.TEXTAREA, TextareaField);
    registerField(FormFieldType.SELECT, SelectField);
    registerField(FormFieldType.MULTISELECT, MultiSelectField);
    registerField(FormFieldType.RADIO, RadioField);
    registerField(FormFieldType.CHECKBOX, CheckboxField);
    registerField(FormFieldType.RATING, RatingField);
    registerField(FormFieldType.DATE, DateField);
    registerField(FormFieldType.TIME, TimeField);
    registerField(FormFieldType.DATETIME, DateTimeField);
    registerField(FormFieldType.HEADING, HeadingField);
    registerField(FormFieldType.PARAGRAPH, ParagraphField);
    registerField(FormFieldType.DIVIDER, DividerField);

    registerTemplate(TemplateStepType.DATE_TIME_SELECT, DateTimeSelectTemplate);
    registerTemplate(TemplateStepType.DATE_RANGE_SELECT, DateRangeSelectTemplate);
    registerTemplate(TemplateStepType.CONTACT_INFO, ContactInfoTemplate);
    registerTemplate(TemplateStepType.SUMMARY, SummaryTemplate);

    logRegistrySummary('defaults');
  },
});
