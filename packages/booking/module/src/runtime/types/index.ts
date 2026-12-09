import type { FormField, FormSchema, FormStep } from './definitions/form.types';
import type { BookingSource } from './definitions/public-booking.types';

export { AppointmentStatus, AppointmentTimeKind } from './definitions/appointment.types';
export type { AttendeeInfo, CancelAppointmentDto } from './definitions/appointment.types';

export type {
  PublicBookingFormResponseDto,
  PublicBookingSubmissionResponseDto,
  PublicBookingSubmitDto,
  PublicAppointmentResponseDto,
  PublicAvailabilityQueryDto,
  PublicAvailabilityResponseDto,
  PublicDayAvailabilityQueryDto,
  PublicDayAvailabilityResponseDto,
  AvailabilitySlotDto,
  AvailabilityDayDto,
  WeeklyScheduleDto,
  SubmissionMetadata,
  ResolvedFieldOverrideDto,
  ResolvedBookingLinkPresetDto,
  GroupBookingTitleMode,
  PublicGroupMemberDto,
  PublicGroupInfoDto,
  PublicGroupBookingResponseDto,
  PublicGroupBookingSubmissionResponseDto,
  PublicAppointmentGroupDto,
  BookingSource,
} from './definitions/public-booking.types';

export {
  FormFieldType,
  TemplateStepType,
  FormStepType,
  RatingType,
  ConditionOperator,
  ConditionLogic,
  DateRangeSpanMode,
  DateRangeUnit,
} from './definitions/form.types';
export type {
  FormField,
  FormStep,
  FormSchema,
  FormSchemaSettings,
  FieldOption,
  FieldValidation,
  ConditionGroup,
  ConditionRule,
  DateTimeSelectConfig,
  DateRangeSelectConfig,
  ContactInfoConfig,
  SummaryConfig,
  TemplateStepConfigData,
} from './definitions/form.types';

export { TemplateFieldId } from './definitions/field-ids';

export type { BookingModuleOptions, BookingRouteConfig } from './definitions/module-options';

export type { BookingRuntimeHooks } from './definitions/hooks';

export interface UserFacingError {
  message: string;
  retryable: boolean;
}

export interface TemplateComponentProps {
  step: FormStep;
  schema: FormSchema;
  values: Record<string, unknown>;
  errors: Record<string, string>;
  disabled?: boolean;
  previewMode?: boolean;
  calendarFormId?: string;
  availabilitySource?: BookingSource;
}

export interface FieldComponentProps {
  field: FormField;
  modelValue: unknown;
  error?: string;
  disabled?: boolean;
}
