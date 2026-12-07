const IPV4_PATTERN = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

export const getProjectHost = (url) => {
  if (typeof url !== 'string' || !url.trim()) return '';
  try {
    const parsed = new URL(url.trim());
    return ['http:', 'https:'].includes(parsed.protocol) ? parsed.hostname : '';
  } catch {
    return '';
  }
};

const isBlockedIpv4 = (address) => {
  const match = address.match(IPV4_PATTERN);
  if (!match) return null;
  const octets = match.slice(1).map(Number);
  if (octets.some((value) => value > 255)) return 'invalid';
  const [a, b] = octets;
  return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && (b === 168 || b === 0)) || (a === 198 && (b === 18 || b === 19 || b === 51)) ||
    (a === 203 && b === 0) || a >= 224;
};

const isBlockedIpv6 = (address) => {
  const value = address.toLowerCase();
  if (value === '::' || value === '::1') return true;
  if (/^(fc|fd)/.test(value) || /^fe[89ab]/.test(value)) return true;
  const mapped = value.match(/::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  return mapped ? isBlockedIpv4(mapped[1]) === true : false;
};

export const validateTcpHost = (input) => {
  if (typeof input !== 'string' || !input.trim()) return 'Enter a host name or IP address.';
  const value = input.trim();
  if (/[\s/@?#\\]/.test(value)) return 'Enter a host only, without a protocol, path, or credentials.';

  const ipv6 = value.startsWith('[') && value.endsWith(']') ? value.slice(1, -1) : value;
  if (ipv6.includes(':')) {
    const mappedIpv4 = ipv6.match(/::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
    if (mappedIpv4 && isBlockedIpv4(mappedIpv4[1]) === true) return 'Private, loopback, and link-local addresses cannot be monitored.';
    try { new URL(`http://[${ipv6}]/`); } catch { return 'Enter a valid IPv6 address.'; }
    if (isBlockedIpv6(ipv6)) return 'Private, loopback, and link-local addresses cannot be monitored.';
    return null;
  }

  const blockedIpv4 = isBlockedIpv4(value);
  if (blockedIpv4 !== null) {
    if (blockedIpv4 === 'invalid') return 'Enter a valid IPv4 address.';
    if (blockedIpv4) return 'Private, loopback, and link-local addresses cannot be monitored.';
    return null;
  }

  const hostname = value.toLowerCase().replace(/\.$/, '');
  if (hostname === 'localhost' || ['.local', '.internal', '.lan', '.localhost'].some((suffix) => hostname.endsWith(suffix))) {
    return 'Private and local host names cannot be monitored.';
  }
  if (hostname.length > 253 || hostname.split('.').some((part) => !part || part.length > 63 || !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(part))) {
    return 'Enter a valid host name or IP address.';
  }
  return null;
};

export const parseTcpTarget = (target) => {
  if (typeof target !== 'string') return null;
  const value = target.trim();
  const match = value.startsWith('[') ? value.match(/^(\[[^\]]+\]):(\d+)$/) : value.match(/^([^:]+):(\d+)$/);
  if (!match) return null;
  const port = Number(match[2]);
  if (!Number.isInteger(port) || port < 1 || port > 65535 || validateTcpHost(match[1]) !== null) return null;
  return { host: match[1], port };
};
