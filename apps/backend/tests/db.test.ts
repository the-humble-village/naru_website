// AI-assisted: see AI-ATTRIBUTION.md
import { describe, expect, it } from 'vitest';
import { withLibpqSslSemantics } from '@/db';

const params = (url: string) => new URL(url).searchParams;

describe('withLibpqSslSemantics', () => {
  it('defaults to libpq mode with sslmode=require when the URL sets neither', () => {
    const out = params(withLibpqSslSemantics('postgresql://u:p@db.example.com:5432/naru'));
    expect(out.get('uselibpqcompat')).toBe('true');
    expect(out.get('sslmode')).toBe('require');
  });

  it('keeps an explicit sslmode', () => {
    const out = params(
      withLibpqSslSemantics('postgresql://u:p@db.example.com/naru?sslmode=verify-full'),
    );
    expect(out.get('sslmode')).toBe('verify-full');
    expect(out.get('uselibpqcompat')).toBe('true');
  });

  it('keeps an explicit uselibpqcompat', () => {
    const out = params(
      withLibpqSslSemantics('postgresql://u:p@db.example.com/naru?uselibpqcompat=false'),
    );
    expect(out.get('uselibpqcompat')).toBe('false');
  });

  it('leaves an encoded password intact', () => {
    const out = new URL(withLibpqSslSemantics('postgresql://u:p%40ss%2F1@db.example.com/naru'));
    expect(out.password).toBe('p%40ss%2F1');
  });
});
