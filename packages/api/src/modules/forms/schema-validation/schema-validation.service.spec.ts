import { SchemaValidationService } from './schema-validation.service';
import { FIELD_TYPES, type FormSchema } from './form-schema.types';

describe('SchemaValidationService', () => {
  let service: SchemaValidationService;

  beforeEach(() => {
    service = new SchemaValidationService();
  });

  const buildSchema = (fields: FormSchema['steps'][0]['fields']): FormSchema => ({
    steps: [
      {
        id: 'step-1',
        type: 'custom',
        title: 'Step 1',
        fields,
      },
    ],
  });

  describe('validateSubmission', () => {
    it('should return isValid: true for valid data', () => {
      const schema = buildSchema([
        { id: 'name', type: FIELD_TYPES.TEXT, label: 'Name', required: true },
        { id: 'email', type: FIELD_TYPES.EMAIL, label: 'Email', required: true },
      ]);

      const result = service.validateSubmission(schema, {
        name: 'John',
        email: 'john@example.com',
      });

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should return errors for invalid data', () => {
      const schema = buildSchema([
        { id: 'name', type: FIELD_TYPES.TEXT, label: 'Name', required: true },
        { id: 'email', type: FIELD_TYPES.EMAIL, label: 'Email', required: true },
      ]);

      const result = service.validateSubmission(schema, {});

      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThanOrEqual(2);
      expect(result.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ fieldId: 'name' }),
          expect.objectContaining({ fieldId: 'email' }),
        ]),
      );
    });

    it('should skip layout elements (heading, paragraph, divider)', () => {
      const schema = buildSchema([
        { id: 'h1', type: FIELD_TYPES.HEADING, label: 'Header' },
        { id: 'p1', type: FIELD_TYPES.PARAGRAPH, label: 'Intro Text' },
        { id: 'div1', type: FIELD_TYPES.DIVIDER, label: 'Divider' },
        { id: 'name', type: FIELD_TYPES.TEXT, label: 'Name', required: true },
      ]);

      const result = service.validateSubmission(schema, { name: 'Alice' });

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });
  });

  describe('Field type validation', () => {
    it('should accept valid email format', () => {
      const schema = buildSchema([{ id: 'email', type: FIELD_TYPES.EMAIL, label: 'Email' }]);

      const result = service.validateSubmission(schema, { email: 'test@example.com' });

      expect(result.isValid).toBe(true);
    });

    it('should reject invalid email format', () => {
      const schema = buildSchema([{ id: 'email', type: FIELD_TYPES.EMAIL, label: 'Email' }]);

      const result = service.validateSubmission(schema, { email: 'not-an-email' });

      expect(result.isValid).toBe(false);
      expect(result.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            fieldId: 'email',
            message: 'Invalid email format',
          }),
        ]),
      );
    });

    it('should accept valid select option', () => {
      const schema = buildSchema([
        {
          id: 'color',
          type: FIELD_TYPES.SELECT,
          label: 'Color',
          options: [
            { value: 'red', label: 'Red' },
            { value: 'blue', label: 'Blue' },
          ],
        },
      ]);

      const result = service.validateSubmission(schema, { color: 'red' });

      expect(result.isValid).toBe(true);
    });

    it('should reject invalid select option', () => {
      const schema = buildSchema([
        {
          id: 'color',
          type: FIELD_TYPES.SELECT,
          label: 'Color',
          options: [
            { value: 'red', label: 'Red' },
            { value: 'blue', label: 'Blue' },
          ],
        },
      ]);

      const result = service.validateSubmission(schema, { color: 'green' });

      expect(result.isValid).toBe(false);
      expect(result.errors[0].message).toBe('Invalid option for Color');
    });

    it('should accept valid radio option', () => {
      const schema = buildSchema([
        {
          id: 'size',
          type: FIELD_TYPES.RADIO,
          label: 'Size',
          options: [
            { value: 'small', label: 'Small' },
            { value: 'large', label: 'Large' },
          ],
        },
      ]);

      const result = service.validateSubmission(schema, { size: 'small' });

      expect(result.isValid).toBe(true);
    });

    it('should reject invalid radio option', () => {
      const schema = buildSchema([
        {
          id: 'size',
          type: FIELD_TYPES.RADIO,
          label: 'Size',
          options: [
            { value: 'small', label: 'Small' },
            { value: 'large', label: 'Large' },
          ],
        },
      ]);

      const result = service.validateSubmission(schema, { size: 'medium' });

      expect(result.isValid).toBe(false);
      expect(result.errors[0].message).toBe('Invalid option for Size');
    });

    it('should accept valid multiselect options', () => {
      const schema = buildSchema([
        {
          id: 'tags',
          type: FIELD_TYPES.MULTISELECT,
          label: 'Tags',
          options: [
            { value: 'a', label: 'A' },
            { value: 'b', label: 'B' },
            { value: 'c', label: 'C' },
          ],
        },
      ]);

      const result = service.validateSubmission(schema, { tags: ['a', 'c'] });

      expect(result.isValid).toBe(true);
    });

    it('should reject invalid multiselect options', () => {
      const schema = buildSchema([
        {
          id: 'tags',
          type: FIELD_TYPES.MULTISELECT,
          label: 'Tags',
          options: [
            { value: 'a', label: 'A' },
            { value: 'b', label: 'B' },
          ],
        },
      ]);

      const result = service.validateSubmission(schema, { tags: ['a', 'z'] });

      expect(result.isValid).toBe(false);
      expect(result.errors[0].message).toBe('Invalid option(s) for Tags');
    });

    it('should accept valid checkbox options', () => {
      const schema = buildSchema([
        {
          id: 'prefs',
          type: FIELD_TYPES.CHECKBOX,
          label: 'Preferences',
          options: [
            { value: 'opt1', label: 'Option 1' },
            { value: 'opt2', label: 'Option 2' },
          ],
        },
      ]);

      const result = service.validateSubmission(schema, { prefs: ['opt1'] });

      expect(result.isValid).toBe(true);
    });

    it('should reject invalid checkbox options', () => {
      const schema = buildSchema([
        {
          id: 'prefs',
          type: FIELD_TYPES.CHECKBOX,
          label: 'Preferences',
          options: [
            { value: 'opt1', label: 'Option 1' },
            { value: 'opt2', label: 'Option 2' },
          ],
        },
      ]);

      const result = service.validateSubmission(schema, { prefs: ['opt1', 'invalid'] });

      expect(result.isValid).toBe(false);
      expect(result.errors[0].message).toBe('Invalid option(s) for Preferences');
    });

    it('should fail required field when value is empty', () => {
      const schema = buildSchema([
        { id: 'name', type: FIELD_TYPES.TEXT, label: 'Full Name', required: true },
      ]);

      const result = service.validateSubmission(schema, { name: '' });

      expect(result.isValid).toBe(false);
      expect(result.errors[0]).toEqual({
        fieldId: 'name',
        message: 'Full Name is required',
      });
    });

    it('should pass non-required field when value is empty', () => {
      const schema = buildSchema([
        { id: 'name', type: FIELD_TYPES.TEXT, label: 'Full Name', required: false },
      ]);

      const result = service.validateSubmission(schema, { name: '' });

      expect(result.isValid).toBe(true);
    });
  });

  describe('Rule validation', () => {
    it('should pass minLength validation', () => {
      const schema = buildSchema([
        {
          id: 'name',
          type: FIELD_TYPES.TEXT,
          label: 'Name',
          validation: { minLength: 3 },
        },
      ]);

      const result = service.validateSubmission(schema, { name: 'John' });

      expect(result.isValid).toBe(true);
    });

    it('should fail minLength validation', () => {
      const schema = buildSchema([
        {
          id: 'name',
          type: FIELD_TYPES.TEXT,
          label: 'Name',
          validation: { minLength: 5 },
        },
      ]);

      const result = service.validateSubmission(schema, { name: 'Jo' });

      expect(result.isValid).toBe(false);
      expect(result.errors[0].message).toBe('Name must be at least 5 characters');
    });

    it('should pass maxLength validation', () => {
      const schema = buildSchema([
        {
          id: 'name',
          type: FIELD_TYPES.TEXT,
          label: 'Name',
          validation: { maxLength: 10 },
        },
      ]);

      const result = service.validateSubmission(schema, { name: 'John' });

      expect(result.isValid).toBe(true);
    });

    it('should fail maxLength validation', () => {
      const schema = buildSchema([
        {
          id: 'name',
          type: FIELD_TYPES.TEXT,
          label: 'Name',
          validation: { maxLength: 3 },
        },
      ]);

      const result = service.validateSubmission(schema, { name: 'Jonathan' });

      expect(result.isValid).toBe(false);
      expect(result.errors[0].message).toBe('Name must be at most 3 characters');
    });

    it('should pass pattern validation', () => {
      const schema = buildSchema([
        {
          id: 'code',
          type: FIELD_TYPES.TEXT,
          label: 'Code',
          validation: { pattern: '^[A-Z]{3}$' },
        },
      ]);

      const result = service.validateSubmission(schema, { code: 'ABC' });

      expect(result.isValid).toBe(true);
    });

    it('should fail pattern validation', () => {
      const schema = buildSchema([
        {
          id: 'code',
          type: FIELD_TYPES.TEXT,
          label: 'Code',
          validation: { pattern: '^[A-Z]{3}$' },
        },
      ]);

      const result = service.validateSubmission(schema, { code: 'abc' });

      expect(result.isValid).toBe(false);
      expect(result.errors[0].message).toBe('Invalid format for Code');
    });

    it('should use custom error message when provided', () => {
      const schema = buildSchema([
        {
          id: 'code',
          type: FIELD_TYPES.TEXT,
          label: 'Code',
          validation: {
            minLength: 5,
            customError: 'Please enter a valid code with at least 5 characters',
          },
        },
      ]);

      const result = service.validateSubmission(schema, { code: 'AB' });

      expect(result.isValid).toBe(false);
      expect(result.errors[0].message).toBe('Please enter a valid code with at least 5 characters');
    });
  });
});
