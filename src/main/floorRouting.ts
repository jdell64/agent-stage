/** A sender whose floor was closed must never mutate another floor. */
export function requireMappedFloor<T>(floors: ReadonlyMap<number, T>, senderId: number): T {
  const floor = floors.get(senderId);
  if (!floor) throw new Error('Sender floor is no longer active');
  return floor;
}
