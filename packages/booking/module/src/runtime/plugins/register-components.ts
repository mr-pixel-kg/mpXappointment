import { defineNuxtPlugin } from '#imports';
import { registerField, registerTemplate } from '../utils/component-registry';
import { FormFieldType, TemplateStepType } from '../types/form.types';
import TextField from '../components/forms/render/fields/TextField.vue';
import EmailField from '../components/forms/render/fields/EmailField.vue';
import PhoneField from '../components/forms/render/fields/PhoneField.vue';
import NumberField from '../components/forms/render/fields/NumberField.vue';
import TextareaField from '../components/forms/render/fields/TextareaField.vue';
import SelectField from '../components/forms/render/fields/SelectField.vue';
import MultiSelectField from '../components/forms/render/fields/MultiSelectField.vue';
import RadioField from '../components/forms/render/fields/RadioField.vue';
import CheckboxField from '../components/forms/render/fields/CheckboxField.vue';
import RatingField from '../components/forms/render/fields/RatingField.vue';
import DateField from '../components/forms/render/fields/DateField.vue';
import TimeField from '../components/forms/render/fields/TimeField.vue';
import DateTimeField from '../components/forms/render/fields/DateTimeField.vue';
import HeadingField from '../components/forms/render/fields/HeadingField.vue';
import ParagraphField from '../components/forms/render/fields/ParagraphField.vue';
import DividerField from '../components/forms/render/fields/DividerField.vue';
import DateTimeSelectTemplate from '../components/forms/render/templates/DateTimeSelectTemplate.vue';
import ContactInfoTemplate from '../components/forms/render/templates/ContactInfoTemplate.vue';
import SummaryTemplate from '../components/forms/render/templates/SummaryTemplate.vue';

export default defineNuxtPlugin({
  name: 'booking-theme:register-components',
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
    registerTemplate(TemplateStepType.CONTACT_INFO, ContactInfoTemplate);
    registerTemplate(TemplateStepType.SUMMARY, SummaryTemplate);
  },
});
