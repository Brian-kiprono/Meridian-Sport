import { describe, expect, it } from 'vitest';
import { formatLocalTime, formatUtcReference, shiftIsoDate } from '../../src/utils/dateTime';
import { sanitizeExternalUrl } from '../../src/utils/safeUrl';

describe('Date & Timezone Utilities', () => {
  it('shifts ISO YYYY-MM-DD dates accurately across month boundaries', () => {
    expect(shiftIsoDate('2026-03-01', -1)).toBe('2026-02-28');
    expect(shiftIsoDate('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('preserves UTC source reference and formats configured timezone', () => {
    const utc = '2026-12-01T17:30:00.000Z';
    expect(formatUtcReference(utc)).toContain('UTC');
    const localUtc = formatLocalTime(utc, 'UTC');
    expect(localUtc).toContain('UTC');
    expect(localUtc).toMatch(/17:30|05:30\s*PM/);
  });
});

describe('URL Sanitization Security', () => {
  it('blocks dangerous javascript: and data: schemes', () => {
    expect(sanitizeExternalUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeExternalUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
  });

  it('allows valid https URLs', () => {
    expect(sanitizeExternalUrl('https://example.com/article')).toBe('https://example.com/article');
  });
});
