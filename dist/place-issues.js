/* The home cover, back issues and ingredient links use the same published editions. */
(function (root) {
  'use strict';

  const published = [{
    publishedOn: '2026-12-01',
    year: 2026,
    term: '小雪',
    title: '晋江东石的头水紫菜',
    location: '福建晋江 · 东石镇塔头刘村',
    lead: '跟着养殖户到围头湾收头水，看看紫菜怎样长成，鲜菜上岸后又到了哪里。',
    path: 'places/2026-xiaoxue-dongshi.html',
    cover: 'assets/dongshi-bay.webp',
    foodId: 'jinjiang-toushui-zicai'
  }, {
    publishedOn: '2026-12-09',
    year: 2026,
    term: '大雪',
    title: '冬田里挖银条',
    location: '河南洛阳 · 偃师岳滩村',
    lead: '跟着岳滩农户翻开一垄沙土，找横着长的白茎。十二月中下旬到次年一月上旬，最值得问一声有没有新挖的银条。',
    path: 'places/2026-daxue-yanshi.html',
    cover: 'assets/yanshi-winter-field.webp',
    coverAlt: '冬田剖面插画，细白的银条在沙土里横着生长',
    foodId: 'yanshi-fresh-yintiao'
  }];

  function newestFirst() {
    return [...published].sort((a, b) => b.publishedOn.localeCompare(a.publishedOn));
  }

  function coverHtml(year, term) {
    const [issue] = newestFirst();
    const label = issue.year === year && issue.term === term ? '本期' : '最近一期';
    return `<div class="place-cover-panel">
      <div class="place-cover-copy">
        <p class="place-label">节气产地 <span>${label} · ${issue.year} ${issue.term}</span></p>
        <h2><a href="${issue.path}">${issue.title}</a></h2>
        <p class="place-deck">${issue.lead}</p>
        <div class="place-actions"><a class="place-primary" href="${issue.path}">读这一期 <span aria-hidden="true">→</span></a><a class="place-text-link" href="places.html">翻往期</a></div>
      </div>
      <img class="place-cover-map" src="${issue.cover}" alt="${issue.coverAlt || issue.location + '位置图'}" width="1152" height="768" loading="lazy">
    </div>`;
  }

  function archiveHtml() {
    return newestFirst().map(issue => `<li><a class="place-archive-entry" href="${issue.path}">
      <img src="${issue.cover}" alt="" width="1152" height="768">
      <div><p class="place-label">${issue.year} · ${issue.term}</p><h2>${issue.title}</h2>
      <p>${issue.location}</p><time datetime="${issue.publishedOn}">${issue.publishedOn.replaceAll('-', '.')} 出刊</time></div>
      <span class="place-entry-arrow" aria-hidden="true">↗</span></a></li>`).join('');
  }

  function forFood(id) {
    return newestFirst().find(issue => issue.foodId === id);
  }

  root.PlaceIssues = {published, coverHtml, archiveHtml, forFood};
})(window);
