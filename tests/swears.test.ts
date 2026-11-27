import { describe, expect, it } from 'vitest';
import { findSwears, isSwear } from '../src/lib/stats/swears';

describe('findSwears', () => {
  it.each([
    ['ma che cazzo dici', ['cazzo']],
    ['CAZZOOOO ahah', ['cazzo']],
    ['che stronzata, vaffanculo', ['stronzata', 'vaffanculo']],
    ['porco dio che caldo', ['porco dio']],
    ['porcoddio raga', ['porcoddio']],
    ['ma figaaaa', ['figa']],
    ['what the fuck, shit happens', ['fuck', 'shit']],
    ['minchia raga sei un pirla', ['minchia', 'pirla']],
  ])('finds the swears in "%s"', (text, expected) => {
    expect(findSwears(text)).toEqual(expected);
  });

  it.each([
    'passami la pizza',
    'scazzottata epica? no',
    'figata pazzesca',
    'cazzarola che freddo',
    'Cristina arriva',
    'shitake e cultura',
    'https://example.com/cazzo',
  ])('leaves "%s" alone', (text) => {
    expect(findSwears(text)).toEqual([]);
  });
});

describe('isSwear', () => {
  it('checks single words, stretched or not', () => {
    expect(isSwear('merdaaa')).toBe(true);
    expect(isSwear('pizza')).toBe(false);
  });
});
