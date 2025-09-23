/**
 * Validation utilities for form fields
 */

export const isValidEmail = (email: string): boolean => {
  if (!email) return false;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
};

export const isValidPhone = (phone: string): boolean => {
  if (!phone) return false;
  const phoneRegex = /^[+]?[\d\s\-()]{10,}$/;
  return phoneRegex.test(phone.trim());
};

export const isValidRequired = (value: any): boolean => {
  if (value === null || value === undefined) return false;
  if (typeof value === "string") return value.trim().length > 0;
  if (typeof value === "boolean") return true;
  if (Array.isArray(value)) return value.length > 0;
  return true;
};

export const isValidMinLength = (value: string, minLength: number): boolean => {
  if (!value) return false;
  return value.trim().length >= minLength;
};

export const isValidNumber = (value: any): boolean => {
  return !isNaN(Number(value)) && isFinite(Number(value));
};

export const isValidDate = (value: any): boolean => {
  if (!value) return false;

  if (typeof value === "string") {
    const date = new Date(value);
    return !isNaN(date.getTime());
  }

  if (typeof value === "object" && value.year && value.month && value.day) {
    const date = new Date(value.year, value.month - 1, value.day);
    return !isNaN(date.getTime());
  }

  return false;
};

export const isValidUrl = (url: string): boolean => {
  if (!url) return false;
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};
