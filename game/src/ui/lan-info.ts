import { registerPlugin } from '@capacitor/core';

/** Both menus use the same native plugin. Register it once per web view. */
interface LanInfoPlugin {
  caps(): Promise<{ server?: boolean }>;
  find(o: { ports: number[] }): Promise<{ found: { addr: string; body: string }[] }>;
}
export const LanInfo = registerPlugin<LanInfoPlugin>('LanInfo');
