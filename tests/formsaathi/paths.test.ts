// AIVEXA mein FormSaathi /formsaathi ke neeche hai: base URL aur middleware ka daayra
import { afterEach, describe, expect, test } from 'vitest';
import { env } from '@/lib/formsaathi/env';
import { config } from '@/middleware';

const saved = { ...process.env };
afterEach(() => { process.env = { ...saved }; });

describe('FormSaathi inside AIVEXA', () => {
  test('siteUrl = AIVEXA site + /formsaathi', () => {
    delete process.env.FS_SITE_URL;
    process.env.NEXT_PUBLIC_SITE_URL = 'https://www.aivexallp.com/';
    expect(env.siteUrl()).toBe('https://www.aivexallp.com/formsaathi');
  });
  test('FS_SITE_URL wins when set', () => {
    process.env.FS_SITE_URL = 'https://x.test/formsaathi/';
    expect(env.siteUrl()).toBe('https://x.test/formsaathi');
  });
  test('middleware runs only on FormSaathi pages, never on the rest of AIVEXA', () => {
    expect(config.matcher.length).toBeGreaterThan(0);
    for (const m of config.matcher) expect(m.startsWith('/formsaathi/')).toBe(true);
  });
  test('live payments are off unless FS_ALLOW_LIVE_PAYMENTS=true', () => {
    delete process.env.FS_ALLOW_LIVE_PAYMENTS;
    process.env.ALLOW_LIVE_PAYMENTS = 'true';
    expect(env.allowLivePayments()).toBe(false);
    process.env.FS_ALLOW_LIVE_PAYMENTS = 'true';
    expect(env.allowLivePayments()).toBe(true);
  });
});
