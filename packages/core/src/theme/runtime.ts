import type React from 'react';

export type SlotName = string;
export type SlotComponent<P = any> = React.ComponentType<P>;

interface SlotRegistry {
  slots: Map<SlotName, SlotComponent>;
  wrappers: Map<SlotName, Array<(next: SlotComponent) => SlotComponent>>;
  propModifiers: Map<SlotName, Array<(props: any) => any>>;
}

const registry: SlotRegistry = {
  slots: new Map(),
  wrappers: new Map(),
  propModifiers: new Map(),
};

/** Register/replace a slot component. */
export function registerSlot(name: SlotName, component: SlotComponent): void {
  registry.slots.set(name, component);
}

/** Register multiple slots at once. */
export function registerSlots(map: Record<SlotName, SlotComponent>): void {
  for (const [name, comp] of Object.entries(map)) registerSlot(name, comp);
}

/** Wrap an existing slot (HOC style). Wrappers compose in registration order. */
export function wrapSlot(name: SlotName, wrapper: (next: SlotComponent) => SlotComponent): void {
  const list = registry.wrappers.get(name) ?? [];
  list.push(wrapper);
  registry.wrappers.set(name, list);
}

/** Modify props passed to a slot. Modifiers compose in registration order. */
export function modifySlotProps(name: SlotName, modifier: (props: any) => any): void {
  const list = registry.propModifiers.get(name) ?? [];
  list.push(modifier);
  registry.propModifiers.set(name, list);
}

/** Resolve final slot component (base + wrappers). */
export function getSlot<P = any>(name: SlotName): SlotComponent<P> | undefined {
  const base = registry.slots.get(name);
  if (!base) return undefined;
  const wrappers = registry.wrappers.get(name) ?? [];
  return wrappers.reduce((acc, w) => w(acc), base) as SlotComponent<P>;
}

/** Resolve final props for a slot. */
export function getSlotProps(name: SlotName, props: any): any {
  const mods = registry.propModifiers.get(name) ?? [];
  return mods.reduce((p, m) => m(p), props);
}

/** Clear registry (for tests). */
export function _resetSlotRegistry(): void {
  registry.slots.clear();
  registry.wrappers.clear();
  registry.propModifiers.clear();
}

export type { SlotRegistry };
