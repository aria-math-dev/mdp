/** Chrome and Edge hand the page an install prompt; it can come before the page is drawn, so it is caught here. */
interface Prompt extends Event { prompt: () => Promise<{ outcome: string }> }
let ready: Prompt | null = null;
if (typeof window !== 'undefined') window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); ready = e as Prompt; });

export const isInstalled = () => matchMedia('(display-mode:standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

/** True when the browser showed its own install window; false means the person needs the steps instead. */
export async function install() {
  if (!ready) return false;
  const p = ready; ready = null; // a prompt works once
  await p.prompt();
  return true;
}
