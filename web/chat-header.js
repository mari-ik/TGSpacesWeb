export function setupChatHeader(header, {scale = 1, win = window} = {}) {
  if (!header) return null;
  const expanded = header.querySelector('.chat-header-expanded');
  const stories = expanded.querySelector('.story-strip');
  const search = expanded.querySelector('.chat-header-search');
  const compact = header.querySelector('.chat-header-stack');
  const searchButton = header.querySelector('.chat-compact-search');
  const page = header.closest('.page');
  const previousMinHeight = page?.style.minHeight;
  const sprites = [...stories.children].slice(0, 3).map((story, index) => ({
    source: story.querySelector('.story-profile-avatar, .story-ring'),
    target: compact.children[index],
  })).filter(pair => pair.source && pair.target);
  let range = 0, storyHeight = 0, searchStart = 0, searchHeight = 0, frame = 0;
  const clamp = value => Math.max(0, Math.min(1, value));
  const offset = element => {
    let left = 0, top = 0;
    for (let node = element; node && node !== header; node = node.offsetParent) {
      left += node.offsetLeft;
      top += node.offsetTop;
    }
    return {left, top};
  };
  const update = () => {
    frame = 0;
    const travel = Math.max(0, Math.min(range, win.scrollY / scale));
    const storyFold = clamp(travel / Math.max(1, Math.min(96, storyHeight * .8)));
    const searchFold = search ? clamp((travel - searchStart + 18) / Math.max(1, searchHeight + 18)) : 0;
    header.style.setProperty('--chat-header-travel', travel + 'px');
    header.style.setProperty('--chat-header-fold', String(range ? travel / range : 0));
    header.style.setProperty('--chat-story-fold', String(storyFold));
    header.style.setProperty('--chat-stack-opacity', String(clamp((storyFold - .8) / .2)));
    header.style.setProperty('--chat-search-fold', String(searchFold));
    header.style.setProperty('--chat-search-mask', 22 * searchFold + 'px');
    header.dataset.collapsed = String(range > 0 && travel >= range - 1);
    stories.style.overflow = storyFold > 0 ? 'visible' : '';
    for (const pair of sprites) {
      const dx = pair.to.left - pair.from.left;
      const dy = pair.to.top + travel - pair.from.top;
      pair.source.style.transform = `translate(${dx * storyFold}px, ${dy * storyFold}px) scale(${1 + (pair.ratio - 1) * storyFold})`;
      pair.source.style.opacity = String(1 - clamp((storyFold - .8) / .2));
    }
    stories.inert = storyFold > .98;
    compact.inert = storyFold < .8;
    if (search) search.inert = searchFold > .98;
    if (searchButton) searchButton.inert = searchFold < .6;
  };
  const schedule = () => { if (!frame) frame = win.requestAnimationFrame(update); };
  const measure = () => {
    if (frame) win.cancelAnimationFrame(frame);
    range = expanded.offsetHeight;
    if (page) page.style.minHeight = `calc(var(--chat-layout-height, ${Math.ceil(win.innerHeight / scale)}px) + ${range}px)`;
    storyHeight = stories.offsetHeight;
    searchHeight = search?.offsetHeight || 0;
    searchStart = search ? offset(search).top - header.querySelector('.section-header').offsetHeight : 0;
    for (const pair of sprites) {
      pair.from = offset(pair.source);
      pair.to = offset(pair.target);
      pair.ratio = pair.target.offsetWidth / pair.source.offsetWidth;
    }
    header.style.setProperty('--chat-header-range', range + 'px');
    update();
  };
  const observer = new ResizeObserver(measure);
  observer.observe(expanded);
  win.addEventListener('scroll', schedule, {passive: true});
  win.addEventListener('resize', measure);
  measure();
  return {
    expand() {
      win.scrollTo({top: 0, behavior: win.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
    },
    search() {
      win.scrollTo({top: 0, behavior: 'instant'});
      update();
      search?.querySelector('input')?.focus({preventScroll: true});
    },
    destroy() {
      observer.disconnect();
      win.removeEventListener('scroll', schedule);
      win.removeEventListener('resize', measure);
      if (page) page.style.minHeight = previousMinHeight;
      if (frame) win.cancelAnimationFrame(frame);
    },
  };
}
