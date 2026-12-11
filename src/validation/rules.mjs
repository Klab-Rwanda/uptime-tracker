export const normalizeEmail = (value) => typeof value === 'string' ? value.trim().toLowerCase() : '';

export const validateEmail = (value) => {
  const email = normalizeEmail(value);
  if (!email) return 'Enter your email address.';
  if (email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Enter a valid email address.';
  return '';
};

export const validateRequiredText = (value, label = 'This field', maxLength = 255) => {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) return `${label} is required.`;
  if (text.length > maxLength) return `${label} must be ${maxLength} characters or fewer.`;
  return '';
};

export const validatePassword = (value) => {
  if (typeof value !== 'string' || value.length < 8) return 'Password must be at least 8 characters';
  if (!/[A-Z]/.test(value)) return 'Password must contain at least one uppercase letter';
  if (!/[^A-Za-z0-9]/.test(value)) return 'Password must contain at least one symbol';
  return '';
};

export const validatePasswordConfirmation = (password, confirmation) =>
  confirmation ? (password === confirmation ? '' : 'Passwords do not match.') : 'Confirm your password.';

export const validateHttpUrl = (value) => {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) return 'Enter a URL.';
  try {
    const url = new URL(text);
    return ['http:', 'https:'].includes(url.protocol) && url.hostname ? '' : 'Enter a valid http:// or https:// URL.';
  } catch {
    return 'Enter a valid http:// or https:// URL.';
  }
};

export const validatePort = (value) => {
  const port = typeof value === 'number' ? value : Number(value);
  return Number.isInteger(port) && port >= 1 && port <= 65535 ? '' : 'Enter a port from 1 to 65535.';
};

const ipv4 = (value) => {
  const parts = value.split('.');
  return parts.length === 4 && parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255);
};

export const validateTcpHost = (value) => {
  const host = typeof value === 'string' ? value.trim() : '';
  if (!host) return 'Enter a host name or IP address.';
  if (/[\s/@?#\\]/.test(host)) return 'Enter a host only, without a protocol, path, or credentials.';
  const address = host.startsWith('[') && host.endsWith(']') ? host.slice(1, -1) : host;
  if (address.includes(':')) {
    try { new URL(`http://[${address}]/`); return ''; } catch { return 'Enter a valid IPv6 address.'; }
  }
  if (/^\d+(\.\d+){3}$/.test(address)) return ipv4(address) ? '' : 'Enter a valid IPv4 address.';
  const name = address.toLowerCase().replace(/\.$/, '');
  if (name === 'localhost' || ['.local', '.internal', '.lan', '.localhost'].some((suffix) => name.endsWith(suffix))) return 'Private and local host names cannot be monitored.';
  return name.length <= 253 && name.split('.').every((part) => part.length <= 63 && /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(part)) ? '' : 'Enter a valid host name or IP address.';
};

export const validateWebhookUrl = (value) => validateHttpUrl(value);
