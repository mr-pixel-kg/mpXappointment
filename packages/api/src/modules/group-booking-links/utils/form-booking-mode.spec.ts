import type { FormSchema } from '../../forms/schema-validation/form-schema.types';
import {
  DEFAULT_SLOT_DURATIONS,
  isTimedBookingForm,
  resolveAllowedDurations,
} from './form-booking-mode';

function schemaWith(...steps: FormSchema['steps']): FormSchema {
  return { steps };
}

describe('form-booking-mode', () => {
  const dateTimeStep = {
    id: 's1',
    type: 'template' as const,
    templateType: 'DateTimeSelect',
    title: 'When',
  };

  it('treats a form with a date time step as timed', () => {
    expect(isTimedBookingForm(schemaWith(dateTimeStep))).toBe(true);
  });

  it('rejects forms with a date range step', () => {
    expect(
      isTimedBookingForm(
        schemaWith(dateTimeStep, {
          id: 's2',
          type: 'template',
          templateType: 'DateRangeSelect',
          title: 'Range',
        }),
      ),
    ).toBe(false);
  });

  it('rejects forms without a scheduling step', () => {
    expect(isTimedBookingForm(schemaWith())).toBe(false);
    expect(isTimedBookingForm(null)).toBe(false);
  });

  it('reads durations from the duration field options', () => {
    const schema = schemaWith({
      ...dateTimeStep,
      fields: [
        {
          id: 'duration',
          type: 'select',
          label: 'Duration',
          options: [
            { value: '60', label: '1h' },
            { value: '30', label: '30m' },
            { value: 'x', label: 'bad' },
            { value: '30', label: 'dup' },
          ],
        },
      ],
    });

    expect(resolveAllowedDurations(schema)).toEqual([30, 60]);
  });

  it('falls back to the default durations', () => {
    expect(resolveAllowedDurations(schemaWith(dateTimeStep))).toEqual(DEFAULT_SLOT_DURATIONS);
  });
});
