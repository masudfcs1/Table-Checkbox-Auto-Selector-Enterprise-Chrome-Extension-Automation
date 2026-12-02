import { describe, expect, it } from 'vitest';
import { parseSearchInput } from '@shared/utils/searchParser';

describe('parseSearchInput', () => {
  it('parses newline and comma-separated items with trimming', () => {
    const input = '  ITEM-1001 \n ITEM-1002, ITEM-1003 , \n\n  ITEM-1004  ';
    const result = parseSearchInput(input, false);
    expect(result.rawCount).toBe(4);
    expect(result.uniqueTerms).toEqual([
      'ITEM-1001',
      'ITEM-1002',
      'ITEM-1003',
      'ITEM-1004',
    ]);
    expect(result.duplicates).toEqual([]);
  });

  it('detects duplicates case-insensitively by default', () => {
    const input = 'ITEM-1001\nitem-1001\nITEM-1002\nITEM-1002';
    const result = parseSearchInput(input, false);
    expect(result.rawCount).toBe(4);
    expect(result.uniqueTerms).toEqual(['ITEM-1001', 'ITEM-1002']);
    expect(result.duplicates).toEqual(['item-1001', 'ITEM-1002']);
  });

  it('treats different casing as unique when caseSensitive is true', () => {
    const input = 'ITEM-1001\nitem-1001';
    const result = parseSearchInput(input, true);
    expect(result.uniqueTerms).toEqual(['ITEM-1001', 'item-1001']);
    expect(result.duplicates).toEqual([]);
  });

  it('handles empty input gracefully', () => {
    expect(parseSearchInput('   \n ,  ')).toEqual({
      rawCount: 0,
      uniqueTerms: [],
      duplicates: [],
    });
  });
});
