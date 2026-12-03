/* Keep article fragments native while making the same chapter list work at both widths. */
(() => {
  const menu = document.querySelector('.issue-menu');
  const links = [...menu.querySelectorAll('nav a')];
  const compact = window.matchMedia('(max-width: 640px)');
  const syncMenu = () => { menu.open = !compact.matches; };
  function markChapter() {
    const selected = links.find(link => link.hash === location.hash);
    for (const link of links) {
      if (link === selected) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
  syncMenu();
  markChapter();
  compact.addEventListener('change', syncMenu);
  window.addEventListener('hashchange', markChapter);
  for (const link of links) {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      if (compact.matches) menu.open = false;
      document.getElementById(link.hash.slice(1)).focus({preventScroll:true});
    });
  }

  const address = document.querySelector('link[rel="canonical"]').href;
  const status = document.getElementById('copy-result');
  const field = document.getElementById('issue-address');
  document.getElementById('copy-issue').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(address);
      field.hidden = true;
      status.textContent = '本期链接已复制';
    } catch {
      field.hidden = false;
      field.value = address;
      field.focus();
      field.select();
      status.textContent = '可复制这个网址';
    }
  });
})();
