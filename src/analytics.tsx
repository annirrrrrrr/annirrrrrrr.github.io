import {useEffect} from 'react';

// Public dashboard address, supplied by the site owner after account creation.
// Empty means disabled; never send visitor data to a guessed account.
export const analyticsSite = 'https://annirrrrrrr.goatcounter.com';
type Hit = {path: string; title: string; event?: boolean; referrer?: string};
declare global {
 interface Window { goatcounter?: {count?: (hit: Hit) => void} }
}

export function Analytics() {
 useEffect(() => {
  if (!/^https:\/\/[a-z0-9-]+\.goatcounter\.com$/.test(analyticsSite) ||
      location.hostname !== 'annirrrrrrr.github.io') return;
  const page = location.pathname === '/' ? '/annie/' : location.pathname.replace(/\/?$/, '/');
  const queue: Hit[] = [];
  let ready = false;
  const send = (hit: Hit) => {
   if (ready) window.goatcounter?.count?.(hit);
   else if (queue.length < 100) queue.push(hit);
  };
  const script = document.createElement('script');
  script.src = 'https://gc.zgo.at/count.js';
  script.async = true;
  script.dataset.goatcounter = analyticsSite + '/count';
  script.dataset.goatcounterSettings = JSON.stringify({no_onload: true});
  script.onload = () => {
   ready = true;
   const source = new URLSearchParams(location.search).get('utm_source');
   send({path: page, title: page.split('/')[1], referrer: source || document.referrer});
   queue.splice(0).forEach(send);
  };
  document.head.append(script);

  const click = (event: MouseEvent) => {
   const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
   if (!(link instanceof HTMLAnchorElement)) return;
   const url = new URL(link.href);
   let action = '';
   if (url.pathname.includes('/resume/')) action = 'resume';
   else if (url.hostname === 'www.linkedin.com' || url.hostname === 'linkedin.com') action = 'linkedin';
   else if (url.pathname.startsWith('/euchre')) action = 'play-euchre';
   else if (url.origin === location.origin && url.hash) action = 'project-link-' + url.hash.slice(1);
   else if (url.hostname === 'drive.google.com') action = 'demo-' + url.pathname;
   else if (url.hostname.endsWith('figma.com')) action = 'figma-' + url.pathname;
   else if (/\.pdf$/i.test(url.pathname)) action = 'document-' + url.pathname;
   if (action) send({path: 'click:' + page + ':' + action, title: link.textContent?.trim().slice(0, 100) || action, event: true, referrer: page});
  };
  document.addEventListener('click', click);

  // Count content only after it stays in the central viewport for 2 seconds.
  // A low intersection threshold also works for very tall project articles.
  const seen = new Set<Element>();
  const timers = new Map<Element, ReturnType<typeof setTimeout>>();
  const visible = new Set<Element>();
  const schedule = (element: Element) => {
   if (document.hidden || seen.has(element) || timers.has(element)) return;
   timers.set(element, setTimeout(() => {
    timers.delete(element);
    if (document.hidden || !visible.has(element)) return;
    seen.add(element);
    const title = element.querySelector('h2')?.textContent?.trim() || element.id;
    const id = element.id || title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    send({path: 'view:' + page + ':' + id, title: 'Viewed: ' + title, event: true, referrer: page});
   }, 2000));
  };
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
   if (entry.isIntersecting) {visible.add(entry.target); schedule(entry.target);}
   else {visible.delete(entry.target); clearTimeout(timers.get(entry.target)); timers.delete(entry.target);}
  }), {rootMargin: '-20% 0px -20% 0px', threshold: 0});
  document.querySelectorAll('#mbot, #maglev, #bower, #garbogenius, #euchre, .research-list article, .internship-heading').forEach(element => observer.observe(element));
  const visibility = () => {
   timers.forEach(clearTimeout); timers.clear();
   if (!document.hidden) visible.forEach(schedule);
  };
  document.addEventListener('visibilitychange', visibility);
  return () => {
   script.onload = null; script.remove(); observer.disconnect(); timers.forEach(clearTimeout);
   document.removeEventListener('click', click);
   document.removeEventListener('visibilitychange', visibility);
  };
 }, []);
 return null;
}
