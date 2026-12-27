// Passed to Playwright page.evaluate. Keep this function self-contained.
export default function inspect(atlas) {
  const kiosk = document.querySelector('#kiosk-root');
  const frame = kiosk.getBoundingClientRect();
  const issues = [];
  const rect = el => el.getBoundingClientRect();
  const overlap = (a,b) => Math.max(0, Math.min(a.right,b.right) - Math.max(a.left,b.left)) *
    Math.max(0, Math.min(a.bottom,b.bottom) - Math.max(a.top,b.top));
  const label = el => el.dataset.actionId || el.getAttribute('aria-label') ||
    el.innerText?.trim().slice(0,35) || String(el.className).slice(0,35);
  const visible = el => el && el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}) &&
    overlap(rect(el),frame) > 0;
  const buttons = Array.from(kiosk.querySelectorAll('button, [role=button]')).filter(visible);
  const content = el => {
    const r = rect(el);
    const result = {left:r.left, right:r.right, top:r.top, bottom:r.bottom};
    for (let parent = el.parentElement; parent; parent = parent.parentElement) {
      const style = getComputedStyle(parent);
      const p = rect(parent);
      if (style.overflowY !== 'visible') {
        result.top = Math.max(p.top,result.top);
        result.bottom = Math.min(p.bottom,result.bottom);
      }
      if (style.overflowX !== 'visible') {
        result.left = Math.max(p.left,result.left);
        result.right = Math.min(p.right,result.right);
      }
    }
    return result;
  };
  if(frame.left < -1 || frame.top < -1 || frame.right > innerWidth+1 || frame.bottom > innerHeight+1)
    issues.push('kiosk outside viewport');
  for (const image of kiosk.querySelectorAll('img')) {
    if (visible(image) && overlap(content(image),frame) > 0 && !image.naturalWidth)
      issues.push('image failed: '+image.getAttribute('src'));
  }
  const dialog = kiosk.querySelector('[role="dialog"], dialog[open]');
  const active = buttons.filter(el => (!dialog || !visible(dialog) || dialog.contains(el)) &&
    overlap(content(el),frame) > 0);
  for (const [i, button] of active.entries()) {
    const r = rect(button);
    if (r.left < frame.left-2 || r.right > frame.right+2) {
      if (!button.closest('[class*="overflow-x-auto"]')) issues.push('partially outside: '+label(button));
    }
    for (const other of active.slice(i+1)) {
      if (button.contains(other) || other.contains(button)) continue;
      if (overlap(content(button),content(other)) > 12)
        issues.push('overlap: '+label(button)+' / '+label(other));
    }
  }
  const texts = kiosk.querySelectorAll('h1,h2,h3,p,span,strong,button,div');
  for (const el of texts) {
    if (!el.clientWidth || !visible(el) || !el.textContent.trim()) continue;
    const style = getComputedStyle(el);
    if ((el.scrollWidth>el.clientWidth+2 && ['hidden','clip'].includes(style.overflowX)) ||
        (el.scrollHeight>el.clientHeight+2 && ['hidden','clip'].includes(style.overflowY))) {
      if ([...el.childNodes].some(n=>n.nodeType===3 && n.textContent.trim()) || style.webkitLineClamp !== 'none')
        issues.push('text clipped: '+label(el));
    }
  }
  const caption = kiosk.querySelector('.on-guide__caption:not([hidden])');
  if (visible(caption)) {
    if (overlap(rect(caption),frame) < rect(caption).width*rect(caption).height-2) issues.push('caption clipped');
    for (const button of active) {
      if (overlap(content(button),rect(caption))>12) issues.push('caption overlap: '+label(button));
    }
  }
  const actor = kiosk.querySelector('.on-guide__actor img');
  const pose = actor?.src.split('/').at(-1).split('.')[0];
  const ring = kiosk.querySelector('.on-guide__focus');
  const meta = atlas?.[pose];
  let contact;
  if (meta && actor) {
    const r = rect(actor);
    const position = ([x,y]) => [r.x+x*r.width,r.y+y*r.height];
    for (const part of ['feet','face','fingertip']) {
      if (!meta[part]) continue;
      const [x,y] = position(meta[part]);
      if (x<frame.left || x>frame.right || y<frame.top || y>frame.bottom) issues.push(part+' outside');
      if (ring && part==='fingertip') {
        const target = rect(ring);
        contact = Math.round(Math.hypot(Math.max(target.left-x,0,x-target.right),
          Math.max(target.top-y,0,y-target.bottom)));
        if (contact>5) issues.push('fingertip misses by '+contact+'px');
      }
    }
  }
  return {
    frame:[Math.round(frame.width),Math.round(frame.height)],
    buttons:active.map(label), pose, contact, issues:[...new Set(issues)],
  };
}
