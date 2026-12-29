import { describe, expect, it } from 'vitest';
import { requireMappedFloor } from '../../src/main/floorRouting';

describe('floor mutation routing', () => {
  const primary = { home: 'primary' };
  const secondary = { home: 'secondary' };
  const floors = new Map([[1, primary], [2, secondary]]);

  it('routes an active sender to its own floor', () => {
    expect(requireMappedFloor(floors, 2)).toBe(secondary);
    expect(requireMappedFloor(floors, 1)).toBe(primary);
  });

  it('rejects a closed sender instead of selecting the primary floor', () => {
    expect(() => requireMappedFloor(floors, 3)).toThrow('Sender floor is no longer active');
    expect(() => requireMappedFloor(new Map([[1, primary]]), 2)).toThrow('Sender floor is no longer active');
  });
});
