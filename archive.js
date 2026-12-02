let archiveQuery='',archiveLocation='',archiveCollection='',archiveSort='old';
const bookletPageSize=()=>matchMedia('(max-width:620px)').matches?2:6,bookletPages=new Map();let openBooklet=new URLSearchParams(location.search).get('decade')||'';
const archiveBasis='photo';
function constructionPeriod(r){
 const e=r.constructionReview;
 if(!e || e.status==='unconfirmed' || !Number.isFinite(e.start) || !Number.isFinite(e.end))return 'unconfirmed';
 if(Math.floor(e.start/10)!==Math.floor(e.end/10))return 'range';
 return String(Math.floor(e.start/10)*10);
}
function archiveBookletPeriod(period){return /^\d{4}$/.test(period)&&Number(period)>=1970?'1970-onward':period}
function recordBooklet(r){return archiveBasis==='construction'?constructionPeriod(r):archiveBookletPeriod(r.period)}
function getArchivePeriods(){
 if(archiveBasis==='construction')return [...new Set(records.map(constructionPeriod))].filter(k=>!['range','unconfirmed'].includes(k)).sort().map(k=>[k,`Built in the ${k}s`]).concat([['range','Construction spans decades'],['unconfirmed','Construction date unconfirmed']]);
 const result=periods.filter(([k])=>!/^\d{4}$/.test(k)||Number(k)<1970);
 result.splice(result.length-1,0,['1970-onward','Photographs from the 1970s onward']);return result;
}
if(archiveBasis==='photo')openBooklet=archiveBookletPeriod(openBooklet);
const archiveURL=new URL(location.href);archiveURL.searchParams.delete('basis');if(['range','unconfirmed'].includes(openBooklet)){openBooklet='';archiveURL.searchParams.delete('decade')}history.replaceState(null,'',archiveURL);
function archivePhotoCard(r){return photoCard(r)}
$('#district').innerHTML='<option value="">All recorded locations</option>'+[...new Set(records.map(r=>r.district))].sort().map(x=>`<option value="${escapeHtml(x)}">${escapeHtml(x)}</option>`).join('');
$('#collection').innerHTML='<option value="">All collections</option>'+[...new Set(records.map(r=>r.collection))].sort().map(x=>`<option value="${escapeHtml(x)}">${escapeHtml(x)}</option>`).join('');
$('#archive-total').textContent=`${records.length} photographs · ${new Set(records.map(r=>r.tropyItemId)).size} Tropy items`;
function archiveMatches(){return records.filter(r=>(!archiveLocation||r.district===archiveLocation)&&(!archiveCollection||r.collection===archiveCollection)&&(!archiveQuery||[r.title,r.street,r.location,r.author,r.id,r.collection,r.date,window.archiveZhContent?.[r.title],window.archiveZhContent?.[r.street],window.archiveZhContent?.[r.location],...r.tags].join(' ').toLowerCase().includes(archiveQuery)))}
function bookletPhotos(period){return archiveMatches().filter(r=>recordBooklet(r)===period).sort((a,b)=>archiveSort==='old'?((archiveBasis==='construction'?a.constructionReview?.start:a.year)??9999)-((archiveBasis==='construction'?b.constructionReview?.start:b.year)??9999):((archiveBasis==='construction'?b.constructionReview?.start:b.year)??-1)-((archiveBasis==='construction'?a.constructionReview?.start:a.year)??-1))}
function fillBooklet(period){const host=document.querySelector(`[data-booklet="${period}"] .booklet-inside`);if(!host)return;const photos=bookletPhotos(period),size=bookletPageSize();let page=Math.min(bookletPages.get(period)||0,Math.max(0,Math.ceil(photos.length/size)-1));bookletPages.set(period,page);const count=Math.ceil(photos.length/size);host.innerHTML=`<div class="booklet-reading"><span>${photos.length?`Page ${page+1} of ${count} · Photographs ${page*size+1}–${Math.min((page+1)*size,photos.length)} of ${photos.length}`:'No photographs catalogued yet'}</span><div><button class="outline" data-booklet-page="${period}" data-step="-1" aria-label="Previous ${period} booklet page" ${page===0?'disabled':''}>← Previous</button><button class="outline" data-booklet-page="${period}" data-step="1" aria-label="Next ${period} booklet page" ${page>=count-1?'disabled':''}>Next →</button></div></div><div class="grid">${photos.slice(page*size,(page+1)*size).map(archivePhotoCard).join('')||'<p class="booklet-empty">This booklet has no matching photographs yet. Choose another booklet or adjust your filters.</p>'}</div><div class="booklet-bottom"><span>Open a photograph for its full image, description and source.</span><button class="text-btn" data-close-booklet="${period}">Close folder ↑</button></div>`}
function bookletCover(photos) {
 const preview = photos.slice(0, 3);
 if (!preview.length) return '<span class="booklet-no-cover">A place for future photographs</span>';
 return preview.map((photo, index) => `<span class="booklet-sheet" style="--sheet-index:${index}"><img src="${escapeHtml(photo.thumbnail || recordImage(photo))}" alt="" loading="lazy" decoding="async"></span>`).join('');
}
function renderBooklets(){
 const archivePeriods=getArchivePeriods();const matching=archiveMatches(),hasFilters=!!(archiveQuery||archiveLocation||archiveCollection);let groups=archivePeriods.filter(([key])=>!hasFilters||matching.some(r=>recordBooklet(r)===key));if(archiveSort==='new')groups=groups.filter(p=>!['undated','range','unconfirmed'].includes(p[0])).reverse().concat(groups.filter(p=>['undated','range','unconfirmed'].includes(p[0])));
 $('#count').textContent=`${matching.length} photographs · ${groups.length} photo booklets`;$('#archive-empty').hidden=matching.length>0||!hasFilters;
 $('#archive-booklets').innerHTML=groups.map(([key,label])=>{const photos=bookletPhotos(key);return `<details class="decade-booklet" data-booklet="${key}" ${openBooklet===key?'open':''}><summary aria-label="${escapeHtml(label)} photo folder, ${photos.length} photographs"><span class="booklet-cover" data-preview-count="${Math.min(photos.length, 3)}" aria-hidden="true">${bookletCover(photos)}<span class="booklet-spine"></span></span><span class="booklet-cover-copy"><span class="eyebrow">PHOTO FOLDER</span><strong>${label}</strong><span>${photos.length} ${photos.length===1?'photograph':'photographs'}</span></span><span class="booklet-open-hint"><span class="when-closed">Open folder ↗</span><span class="when-open">Close folder ×</span></span></summary><div class="booklet-inside"></div></details>`}).join('');
 if(openBooklet&&groups.some(([k])=>k===openBooklet))fillBooklet(openBooklet);
}
$('#archive-booklets').addEventListener('toggle',e=>{const book=e.target.closest('[data-booklet]');if(!book||e.target!==book)return;const period=book.dataset.booklet;if(book.open){openBooklet=period;for(const other of document.querySelectorAll('[data-booklet]'))if(other!==book)other.open=false;fillBooklet(period);const url=new URL(location.href);url.searchParams.set('decade',period);url.searchParams.delete('basis');history.replaceState(null,'',url);book.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})}else if(openBooklet===period){openBooklet='';const url=new URL(location.href);url.searchParams.delete('decade');history.replaceState(null,'',url)}},true);
$('#archive-booklets').addEventListener('click',e=>{const page=e.target.closest('[data-booklet-page]');if(page&&!page.disabled){const period=page.dataset.bookletPage,step=page.dataset.step;bookletPages.set(period,(bookletPages.get(period)||0)+Number(step));fillBooklet(period);const target=document.querySelector(`[data-booklet="${period}"] [data-step="${step}"]:not(:disabled)`)||document.querySelector(`[data-booklet="${period}"] [data-step]:not(:disabled)`);target?.focus({preventScroll:true})}const close=e.target.closest('[data-close-booklet]');if(close){const book=document.querySelector(`[data-booklet="${close.dataset.closeBooklet}"]`);book.open=false;book.querySelector('summary').focus({preventScroll:true})}});
function resetBookletPages(){bookletPages.clear();renderBooklets()}
$('#search').oninput=e=>{archiveQuery=e.target.value.trim().toLowerCase();resetBookletPages()};$('#district').onchange=e=>{archiveLocation=e.target.value;resetBookletPages()};$('#collection').onchange=e=>{archiveCollection=e.target.value;resetBookletPages()};$('#sort').onchange=e=>{archiveSort=e.target.value;resetBookletPages()};
$('#clear-filters').onclick=()=>{archiveQuery='';archiveLocation='';archiveCollection='';$('#search').value='';$('#district').value='';$('#collection').value='';resetBookletPages()};
renderBooklets();

addEventListener('resize',()=>{if(openBooklet)fillBooklet(openBooklet)});
