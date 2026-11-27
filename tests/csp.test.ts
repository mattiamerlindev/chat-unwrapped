import { describe, expect, it } from 'vitest';
import { CSP } from '../build/csp';

describe('production CSP', () => {
  const directives = new Map(
    CSP.split(';').map((d) => {
      const [name = '', ...values] = d.trim().split(/\s+/);
      return [name, values];
    }),
  );

  it('restricts network requests to same origin', () => {
    expect(directives.get('connect-src')).toEqual(["'self'"]);
    expect(directives.get('default-src')).toEqual(["'self'"]);
  });

  it('allows no remote origins anywhere', () => {
    expect(CSP).not.toMatch(/https?:|\*/);
  });
});
