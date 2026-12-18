import { describe, expect, it, beforeEach } from 'vitest';
import { registerSlot, registerSlots, wrapSlot, modifySlotProps, getSlot, getSlotProps, _resetSlotRegistry } from '../src/theme/runtime.js';

const BaseSlot = ({ text }: { text: string }) => text;

describe('theme hook registry', () => {
  beforeEach(() => {
    _resetSlotRegistry();
  });

  it('registerSlot sets slot', () => {
    registerSlot('Sidebar', BaseSlot);
    expect(getSlot('Sidebar')).toBe(BaseSlot);
  });

  it('registerSlots registers multiple', () => {
    registerSlots({ Sidebar: BaseSlot, Toc: BaseSlot });
    expect(getSlot('Sidebar')).toBe(BaseSlot);
    expect(getSlot('Toc')).toBe(BaseSlot);
  });

  it('wrapSlot wraps slot component', () => {
    registerSlot('Sidebar', BaseSlot);
    wrapSlot('Sidebar', (next) => (props: any) => ({ ...next(props), wrapped: true }));
    const wrapped = getSlot('Sidebar');
    expect(wrapped).not.toBe(BaseSlot);
  });

  it('modifySlotProps modifies props', () => {
    registerSlot('Sidebar', BaseSlot);
    modifySlotProps('Sidebar', (props) => ({ ...props, text: 'MODIFIED' }));
    expect(getSlotProps('Sidebar', { text: 'x' })).toEqual({ text: 'MODIFIED' });
  });

  it('getSlot returns undefined for unknown', () => {
    expect(getSlot('NoSuchSlot')).toBeUndefined();
  });
});