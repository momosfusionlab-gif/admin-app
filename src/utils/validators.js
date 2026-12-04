export const validateEmail = (value) => {
  if (!value || !value.trim()) return 'Email address is required';
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
    ? null
    : 'Enter a valid email address';
};

export const validateRequired = (value, label = 'This field') => {
  if (!value || !String(value).trim()) return `${label} is required`;
  return null;
};

export const validatePositivePrice = (value) => {
  if (value === '' || value === null || value === undefined) {
    return 'Price is required';
  }
  const num = Number(value);
  if (Number.isNaN(num) || num <= 0) {
    return 'Price must be greater than 0';
  }
  return null;
};

export const validateNonNegativeInteger = (value, label = 'Quantity') => {
  if (value === '' || value === null || value === undefined) {
    return `${label} is required`;
  }
  const num = Number(value);
  if (!Number.isInteger(num) || num < 0) {
    return `${label} must be a non-negative whole number`;
  }
  return null;
};
