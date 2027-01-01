import type { Player } from '../../core/types';

/** The toolbar belongs to the current human in a shared-screen game.
 * With one local human, their active delegation stays reachable between turns. */
export function autoSeat<T extends Pick<Player, 'human' | 'bankrupt' | 'autopilot'>>(
  players: readonly T[], current: number,
): T | undefined {
  const seat = players[current];
  if (seat?.human) return seat.bankrupt ? undefined : seat;
  const locals = players.filter(p => p.human);
  if (locals.length === 1 && locals[0].autopilot && !locals[0].bankrupt) return locals[0];
}
