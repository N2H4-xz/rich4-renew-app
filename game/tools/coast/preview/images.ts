// HTMLImageElement can display local file:// WebPs without fetch or a server.
// Both land vehicles and the shared boat fit the full resolution budget.
const pending = new Set<Promise<void>>();
export function memTier() { return {name:'high',figureBytes:128*1024**2} }
export function releasePic() { /* HTMLImageElement is garbage collected. */ }
export async function decodeImage(src:string) {
  const image = new Image();
  image.src = src;
  const task = image.decode();
  pending.add(task);
  try { await task; return image }
  finally { pending.delete(task) }
}
export async function waitForImages() { await Promise.allSettled([...pending]); }
