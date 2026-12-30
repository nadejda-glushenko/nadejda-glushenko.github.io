/* Управление контентом сайта Надежды Глущенко.
   Контракт content.json: schemaVersion=1, fields, services, programs.
   Данные загружаются при открытии страницы. При сетевой ошибке остаётся исходный HTML.
   Google Apps Script будет публиковать content.json отдельно.
*/
(() => {
  'use strict';
  const contentUrl = new URL('./content.json', document.currentScript.src);
  const qs = (selector, root = document) => root.querySelector(selector);
  const qsa = (selector, root = document) => [...root.querySelectorAll(selector)];
  const must = (selector, root = document) => {
    const node = qs(selector, root);
    if (!node) throw new Error('Не найден элемент: ' + selector);
    return node;
  };
  const clean = text => String(text).replace(/\r\n?/g, '\n');
  const norm = text => clean(text).replace(/[\s\u00a0•]+/g, '');
  const same = (a, b) => norm(a) === norm(b);
  const make = (tag, text) => {const e=document.createElement(tag); if (text !== undefined) e.textContent=text; return e;};
  const multiline = (node, text) => {
    node.replaceChildren();
    clean(text).split('\n').forEach((line,i) => { if(i) node.append(make('br')); node.append(document.createTextNode(line)); });
  };
  const nodeText = node => {
    const clone = node.cloneNode(true);
    qsa('br', clone).forEach(n => n.replaceWith('\n'));
    return clone.textContent;
  };
  const escapeHtml = text => {const e=make('span',text);return e.innerHTML;};
  const validUrl = value => {
    try {const u=new URL(value);return ['https:','http:'].includes(u.protocol) && u.hostname && !u.username && !u.password ? u.href : null;}
    catch {return null;}
  };
  const safeId = /^[a-zA-Z0-9_-]{1,80}$/;
  const has = (o,k) => Object.prototype.hasOwnProperty.call(o,k);

  // Field editors keep original nodes and styling when the value has not changed.
  const bindings = new Map();
  function add(key, setter) { if(bindings.has(key))throw new Error('Дубликат поля '+key);bindings.set(key,setter); }
  function bind(key, selector, root=document) {
    const node=must(selector,root);
    add(key, value => {if(!same(nodeText(node),value)) multiline(node,value);});
  }
  function bindDirectText(key, selector, root=document) {
    const node=must(selector,root);
    add(key,value => {
      const nodes=[...node.childNodes].filter(n=>n.nodeType===Node.TEXT_NODE);
      if(same(nodes.map(n=>n.textContent).join(''),value))return;
      nodes.forEach(n=>n.remove());
      node.prepend(document.createTextNode(value));
    });
  }
  function paragraphs(value, singleLineParagraphs=false) {
    const val=clean(value);
    if(!val)return [];
    return val.split(singleLineParagraphs?/\n+/:/\n{2,}/).filter(s=>s.length>0).map(s=>{const p=make('p');multiline(p,s);return p;});
  }
  function replaceGroup(nodes, anchor, value, options={}) {
    if(!options.force && same(nodes.map(nodeText).join('\n'),value))return;
    if(!anchor) throw new Error('Отсутствует граница текстовой группы');
    const replacements=paragraphs(value,options.single);
    // Retain original paragraph-level styling, including the audio-intro class.
    replacements.forEach((p,i)=>{
      const old=nodes[i];
      if(old && old.className) p.className=old.className;
      if(options.firstEm && i===0){const em=make('em');em.append(...p.childNodes);p.append(em);}
    });
    anchor.before(...replacements);nodes.forEach(n=>n.remove());
  }
  function group(key, selector, root, anchor, options={}) {
    const nodes=qsa(selector,root);const end=typeof anchor==='string'?must(anchor,root):anchor;
    add(key,value=>replaceGroup(nodes,end,value,options));
  }
  function bindFields() {
    bind('hero.name','#hero-name');
    bind('hero.specialty','.hero-copy .specialty');
    bind('hero.tagline','.hero-copy .tagline');
    qsa('#about .fact').forEach((node,i)=>{
      bind('about.fact'+(i+1)+'.number','strong',node);
      bind('about.fact'+(i+1)+'.caption','span',node);
    });
    bindDirectText('about.title','#about .acc-toggle');
    const about=must('#about-panel .acc-inner');
    group('about.body',':scope > p',about,'#diploma-module',{single:true});
    bind('approach.title','#approach > h2');
    bind('approach.quote','#approach .quote');
    const approach=must('#approach .approach-copy');
    const approachEnd=document.createComment('content: approach.body');approach.append(approachEnd);
    group('approach.body',':scope > p',approach,approachEnd);
    bind('audience.title','.audience h2');
    qsa('.audience > p').forEach((node,i)=>add('audience.text.'+(i+1),v=>{if(!same(nodeText(node),v))multiline(node,v);}));
    bind('requests.title','#requests > h2');
    qsa('#requests .request').forEach((node,i)=>{
      bind('requests.'+(i+1)+'.title','h3',node);
      bind('requests.'+(i+1)+'.body','p',node);
    });
    const methods=must('.method-grid').parentElement;
    bind('methods.title',':scope > h2',methods);bind('methods.intro',':scope > .lede',methods);
    qsa('.method',methods).forEach((node,i)=>{
      bind('methods.'+(i+1)+'.title','h3',node);bind('methods.'+(i+1)+'.body','p',node);
    });
    bind('goals.title','#goals > h2');
    qsa('#goals .goal > span').forEach((node,i)=>add('goals.item.'+(i+1),v=>{if(!same(nodeText(node),v))multiline(node,v);}));
    bind('practice.eyebrow','#program .eyebrow');
    bind('practice.title','#program > h2');
    bind('practice.status','#program .program-status');
    bind('practice.intro','#program > p');
    bind('practice.cover','#program .program-cover strong');
    const headings=qsa('#program-panel .acc-inner > h3');
    headings.forEach((node,i)=>add('practice.'+(i+1)+'.title',v=>{if(!same(nodeText(node),v))multiline(node,v);}));
    const h1=headings[0].nextElementSibling,h2=headings[1].nextElementSibling;
    add('practice.1.body1',v=>{if(!same(nodeText(h1),v))multiline(h1,v);});
    add('practice.2.body1',v=>{if(!same(nodeText(h2),v))multiline(h2,v);});
    const list=headings[2].nextElementSibling;
    add('practice.3.body1',v=>{
      if(same(nodeText(list),v))return;
      list.replaceChildren(...clean(v).split('\n').map(l=>l.trim()).filter(Boolean).map(l=>make('li',l.replace(/^\s*[•-]\s*/,''))));
    });
    const price=must('strong',headings[3].nextElementSibling);
    add('practice.4.body1',v=>{if(!same(nodeText(price),v))multiline(price,v);});
    const access=headings[3].nextElementSibling.nextElementSibling;
    add('practice.4.body2',v=>{if(!same(nodeText(access),v))multiline(access,v);});
    const join=headings[4].nextElementSibling;
    add('practice.5.body1',v=>{if(!same(nodeText(join),v))multiline(join,v);});
    bind('free.title','#free > h2');
    bind('free.featured.badge','#free .featured-free .material-badge');
    bind('free.featured.title','#free .featured-free h3');
    const featured=must('#free .featured-free');
    group('free.featured.body',':scope > p',featured,'.audio-player');
    bindDirectText('free.wholeness.title','[aria-controls="wholeness-panel"]');
    group('free.wholeness.body',':scope > p',must('#wholeness-panel .acc-inner'),'.audio-player');
    bindDirectText('free.cheat.title','#free .cheat-code summary > span');
    bind('free.cheat.subtitle','#free .cheat-code summary small');
    qsa('#free .cheat-code-copy > p').forEach((node,i)=>add('free.cheat.body.'+(i+1),v=>{if(!same(nodeText(node),v))multiline(node,v);}));
    bindDirectText('free.mirror.title','[aria-controls="mirror-panel"]');
    const mirror=must('#mirror-panel .acc-inner');
    const mirrorEnd=document.createComment('content: mirror.body');mirror.append(mirrorEnd);
    group('free.mirror.body',':scope > p',mirror,mirrorEnd,{firstEm:true});
    bind('socials.title','#socials > h2');
    bind('socials.description','#socials > .lede');
    ['maxChannel','tgChannel'].forEach((name,i)=>{
      const a=must('#socials [data-url="'+name+'"]');
      bind('socials.'+(i+1)+'.label','.social-channel > strong',a);
      bind('socials.'+(i+1)+'.caption','.social-channel > small',a);
      add('socials.'+(i+1)+'.url',v=>{const url=validUrl(v); if(url){a.href=url;a.hidden=false;}else{a.removeAttribute('href');a.hidden=true;}});
    });
    const closing=must('#contact > h2');
    add('closing.title',v=>{
      if(same(nodeText(closing),v))return;
      closing.replaceChildren(...clean(v).split('\n').map(line=>{const span=make('span',line);span.className='closing-line';return span;}));
    });
    bind('closing.body','#contact > p');
  }

  // Existing service cards retain their original individual formats.
  const originalServices=['diagnostic','consult','transformation','day'];
  function serviceNodes(card,id) {
    const panel=must('.acc-panel',card);
    return {title:must('#'+id+'-panel-heading',card),summary:must('.summary,.service-caption',card),inner:must('.acc-inner',panel),button:must('[data-contact]',panel)};
  }
  function updateService(card, row, id, fresh) {
    const parts=serviceNodes(card,id);
    const oldTitle=nodeText(parts.title);
    if(!same(oldTitle,row.title))multiline(parts.title,row.title);
    if(!same(nodeText(parts.summary),row.summary))multiline(parts.summary,row.summary);
    const ps=qsa(':scope > p',parts.inner);
    const priceHeading=qs(':scope > h4',parts.inner);
    const count=id==='transformation'?2:id==='diagnostic'?0:1;
    const bodyNodes=priceHeading?ps:ps.slice(0,ps.length-count);
    const priceNodes=priceHeading?[priceHeading]:ps.slice(ps.length-count);
    if(!same(bodyNodes.map(nodeText).join('\n'),row.body)||fresh){
      const anchor=bodyNodes[0]||priceNodes[0]||parts.button;
      anchor.before(...paragraphs(row.body));
      bodyNodes.forEach(n=>n.remove());
    }
    if(!same(priceNodes.map(nodeText).join('\n'),row.price)||fresh){
      if(priceHeading)multiline(priceHeading,row.price);
      else{
        const anchor=priceNodes[0]||parts.button;
        anchor.before(...paragraphs(row.price));priceNodes.forEach(n=>n.remove());
      }
    }
    if(fresh){
      parts.button.textContent='ЗАПИСАТЬСЯ';
      parts.button.dataset.contact=row.title;
      parts.button.setAttribute('data-contact-plain','');
    }else if(!same(oldTitle,row.title)){parts.button.dataset.contact=row.title;}
  }
  function renderServices(rows) {
    const section=must('#services');
    const originals=new Map(originalServices.map(id=>[id,must('#'+id+'-panel').closest('.accordion')]));
    const template=originals.get('day').cloneNode(true);
    originals.forEach((card,id)=>{
      const row=rows.find(r=>r.id===id);
      if(!row||!row.enabled||!row.title.trim()){card.remove();return;}
      updateService(card,row,id,false);
    });
    rows.filter(row=>row.enabled&&row.title.trim()&&!originals.has(row.id)).forEach(row=>{
      const card=template.cloneNode(true),id='content-service-'+row.id;
      const panel=must('.acc-panel',card),title=must('#day-panel-heading',card),heading=must('h3',card),toggle=must('.acc-toggle',card);
      panel.id=id+'-panel';title.id=id+'-panel-heading';
      heading.setAttribute('aria-labelledby',title.id);toggle.setAttribute('aria-controls',panel.id);
      card.classList.remove('open','sr-v2-pending');
      toggle.setAttribute('aria-expanded','false');panel.inert=true;panel.style.height='0px';panel.style.visibility='hidden';
      updateService(card,row,id,true);
      section.append(card);
    });
    section.hidden=!qs('.accordion',section);
  }

  // Program texts from the table are plain text. Escape every editable value.
  // Existing headings, lists, and the fixed video are retained, even for an edited program.
  function bodyMarkup(value, originalHtml='') {
    const t=make('template');t.innerHTML=originalHtml;
    const root=t.content;
    if(same(root.textContent,value))return originalHtml;
    const oldLines=[],oldTags=new Map(),fixed=[];
    [...root.children].forEach(n=>{
      if(n.matches('button[data-video],video,audio,iframe,img')){fixed.push(n.outerHTML);return;}
      if(n.matches('ul,ol')){
        qsa('li',n).forEach(li=>{oldLines.push({tag:'li',text:nodeText(li)});});
      }else{
        const tag=/^H[34]$/.test(n.tagName)?n.tagName.toLowerCase():'p';
        clean(nodeText(n)).split('\n').forEach(text=>oldLines.push({tag,text}));
      }
    });
    oldLines.forEach(x=>oldTags.set(norm(x.text),x.tag));
    const lines=clean(value).split('\n').filter(l=>l.trim());
    let result='',inList=false,inserted=false;
    const closeList=()=>{if(inList){result+='</ul>';inList=false;}};
    lines.forEach((line,i)=>{
      const isBullet=/^\s*[•-]\s+/.test(line);
      const text=isBullet?line.replace(/^\s*[•-]\s+/,''):line;
      const tag=isBullet?'li':oldTags.get(norm(text))||(lines.length===oldLines.length?oldLines[i]?.tag:'')||'p';
      if(tag==='li'){if(!inList){result+='<ul>';inList=true;}result+='<li>'+escapeHtml(text)+'</li>';}
      else {closeList();result+='<'+tag+'>'+escapeHtml(text)+'</'+tag+'>';}
      if(!inserted&&fixed.length&&norm(text)===norm('Видео отрывок')){closeList();result+=fixed.join('');inserted=true;}
    });
    closeList();if(!inserted)result+=fixed.join('');
    return result;
  }
  function renderPrograms(rows) {
    const section=must('#courses');
    const primary=must(':scope > .tile-grid',section);
    const materials=must('.course-materials',section),secondary=must(':scope > .tile-grid',materials);
    const tileTemplate=must('[data-product="aquarius"]',secondary).cloneNode(true);
    const cards=new Map(qsa('[data-product]',section).map(button=>[button.dataset.product,button]));
    const originals=new Map(Object.entries(PRODUCTS));
    // Keep original positions/styles for existing tiles, compact the grid as cards are removed.
    cards.forEach((button,id)=>{
      const row=rows.find(r=>r.id===id);
      if(!row||!row.enabled||!row.title.trim()){(id==='unique'?button.closest('.workbook'):button).remove();return;}
      if(id==='unique'){
        const card=button.closest('.workbook');
        if(!same(nodeText(must('h3',card)),row.title))multiline(must('h3',card),row.title);
        if(!same(nodeText(must('.days',card)),row.tag))multiline(must('.days',card),row.tag);
      }else{
        const title=must('.tile-title',button); if(!same(nodeText(title),row.title))multiline(title,row.title);
      }
    });
    rows.forEach(row=>{
      if(!row.enabled||!row.title.trim()){delete PRODUCTS[row.id];return;}
      const old=originals.get(row.id);
      const product={
        title:escapeHtml(row.title),tag:escapeHtml(row.tag),
        body:bodyMarkup(row.body,old?.body||''),
        cta:row.buttonLabel||'Подробнее',
        ctaSentenceCase:old?.ctaSentenceCase||false
      };
      if(row.buttonAction==='link'&&validUrl(row.buttonUrl))product.url=validUrl(row.buttonUrl);
      else product.context=old&&same(old.title,row.title)&&old.context?old.context:row.title;
      PRODUCTS[row.id]=product;
      if(!cards.has(row.id)){
        const tile=tileTemplate.cloneNode(true);tile.dataset.product=row.id;
        tile.classList.remove('sr-v2-pending');
        multiline(must('.tile-title',tile),row.title);
        // Neutral icon for new programs: no arbitrary semantic icon choice in the table.
        const icon=qs('svg use',tile);
        if(icon)icon.setAttribute('href','#i-circle');
        secondary.append(tile);
      }
    });
    primary.hidden=!qs('.tile',primary);
    secondary.hidden=!qs('.tile',secondary);
    materials.hidden=!qs('.tile,.workbook',materials);
    section.hidden=primary.hidden&&materials.hidden;
  }

  function validate(data) {
    if(!data||data.schemaVersion!==1||!data.fields||typeof data.fields!=='object'||Array.isArray(data.fields))throw new Error('Некорректный формат content.json');
    for(const key of bindings.keys())if(!has(data.fields,key)||typeof data.fields[key]!=='string')throw new Error('Некорректное поле '+key);
    const ids=new Set();
    function check(rows,keys,program) {
      if(!Array.isArray(rows))throw new Error('Некорректный список');
      for(const row of rows){
        if(!row||typeof row.id!=='string'||!safeId.test(row.id)||ids.has(row.id)||['__proto__','constructor','prototype'].includes(row.id)||typeof row.enabled!=='boolean')throw new Error('Некорректный код карточки');
        ids.add(row.id);
        keys.forEach(key=>{if(typeof row[key]!=='string')throw new Error('Некорректное поле карточки '+row.id+'/'+key);});
        if(program&&(!['contact','link'].includes(row.buttonAction)||(row.enabled&&row.title.trim()&&row.buttonAction==='link'&&!validUrl(row.buttonUrl))))throw new Error('Некорректное действие кнопки: '+row.id);
      }
    }
    check(data.services,['title','summary','body','price'],false);
    check(data.programs,['title','tag','body','buttonLabel','buttonAction','buttonUrl'],true);
    ['socials.1.url','socials.2.url'].forEach(key=>{if(data.fields[key]&&!validUrl(data.fields[key]))throw new Error('Некорректная ссылка: '+key);});
  }

  async function loadContent() {
    try {
      // No interval here. The publishing schedule belongs to Apps Script.
      const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),8000);
      let data;
      try{
        const response=await fetch(contentUrl,{cache:'no-store',signal:controller.signal});
        if(!response.ok)throw new Error('HTTP '+response.status);
        data=await response.json();
      }finally{clearTimeout(timeout);}
      bindFields();validate(data);
      for(const [key,apply] of bindings)apply(data.fields[key]);
      renderServices(data.services);renderPrograms(data.programs);
      document.documentElement.dataset.contentStatus='loaded';
    }catch(error){
      document.documentElement.dataset.contentStatus='fallback';
      console.warn('Контент сайта: используется исходная версия.',error);
    }
  }
  loadContent();
})();
