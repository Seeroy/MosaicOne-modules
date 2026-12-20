import { useSyncExternalStore } from "react";
import type { CarView } from "../../shared/contract.ts";

// the choice follows the owner from one screen of the module to another
let chosen: string | null = null;
const listeners = new Set<() => void>();

export function chooseCar(id: string): void {
  chosen = id;
  for (const listener of listeners) listener();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const read = (): string | null => chosen;

/** the car a screen shows: the chosen one, else the current, which the garage lists first */
export function useChosenCar(cars: readonly CarView[]): CarView | undefined {
  const id = useSyncExternalStore(subscribe, read, read);
  return cars.find((car) => car.id === id) ?? cars[0];
}
