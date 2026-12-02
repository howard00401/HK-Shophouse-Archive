// A chronological selection of two or three photographs per available dated period.
const featuredIds=['TPY-16','TPY-42','TPY-26','TPY-30','TPY-34','TPY-52','TPY-56','TPY-48','TPY-64','TPY-68','TPY-70','TPY-84','TPY-86','TPY-92','TPY-108','TPY-114','TPY-132','HKSA-006','HKSA-008','TPY-192','TPY-14','TPY-230','TPY-238','TPY-390','TPY-404','TPY-528','TPY-312','TPY-318','TPY-476','TPY-604','TPY-608','TPY-610','TPY-620','TPY-654','TPY-684','TPY-694','TPY-696','TPY-688','TPY-706','TPY-708','TPY-710'];
const featuredPhotos=featuredIds.map(id=>records.find(r=>r.id===id)).filter(Boolean);
const featuredPeriods=periods.filter(([key])=>featuredPhotos.some(r=>r.period===key));
const slideshow=$('#featured-slideshow');
let slideIndex=0,slidePlaying=!window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const slideHolds=new Set();
$('#slide-decade').innerHTML=featuredPeriods.map(([key,label])=>`<option value="${key}">${label} · ${featuredPhotos.filter(r=>r.period===key).length} photographs</option>`).join('');
$('#slide-span').textContent=`1870s–2020s · ${featuredPhotos.length} photographs`;
function updateSlide(manual=false){
 const p=featuredPhotos[slideIndex];$('#slide-image').src=p.image;$('#slide-image').alt=`${p.title}, ${p.location}, ${p.date}`;
 $('#slide-title').textContent=p.title;$('#slide-location').textContent=p.location.toUpperCase();$('#slide-year').textContent=p.date;
 $('#slide-caption').setAttribute('aria-live',manual?'polite':'off');$('#slide-count').textContent=`${String(slideIndex+1).padStart(2,'0')} / ${featuredPhotos.length}`;$('#slide-count').setAttribute('aria-label',`Slide ${slideIndex+1} of ${featuredPhotos.length}`);
 $('#slide-decade').value=p.period;
 const siblings=featuredPhotos.map((r,i)=>({r,i})).filter(x=>x.r.period===p.period);
 $('.slide-dots').innerHTML=siblings.map(({r,i})=>`<button data-slide="${i}" aria-label="Show ${escapeHtml(r.title)}, ${escapeHtml(r.date)}" aria-pressed="${i===slideIndex}"><span></span></button>`).join('');
 $('#slide-play').setAttribute('aria-label',slidePlaying?'Pause slideshow':'Play slideshow');$('#slide-play').innerHTML=slidePlaying?'Ⅱ <span>Pause</span>':'▶ <span>Play</span>';
 $('#slide-details').setAttribute('aria-label',`Open ${p.title} photo details`);
 // Preload only the next image rather than the complete collection.
 const next=new Image();next.src=featuredPhotos[(slideIndex+1)%featuredPhotos.length].image;
}
function moveSlide(delta){slidePlaying=false;slideIndex=(slideIndex+delta+featuredPhotos.length)%featuredPhotos.length;updateSlide(true)}
$('#slide-prev').onclick=()=>moveSlide(-1);$('#slide-next').onclick=()=>moveSlide(1);
$('.slide-dots').onclick=e=>{const b=e.target.closest('[data-slide]');if(b){slidePlaying=false;slideIndex=+b.dataset.slide;updateSlide(true)}};
$('#slide-decade').onchange=e=>{slidePlaying=false;slideIndex=featuredPhotos.findIndex(r=>r.period===e.target.value);updateSlide(true)};
$('#slide-details').onclick=()=>{slidePlaying=false;updateSlide();openPhotoRecord(featuredPhotos[slideIndex])};
$('#slide-play').onclick=()=>{slidePlaying=!slidePlaying;updateSlide()};
slideshow.onmouseenter=()=>slideHolds.add('hover');slideshow.onmouseleave=()=>slideHolds.delete('hover');slideshow.onfocusin=()=>slideHolds.add('focus');slideshow.onfocusout=e=>{if(!slideshow.contains(e.relatedTarget))slideHolds.delete('focus')};
slideshow.onkeydown=e=>{if(e.target.tagName==='SELECT')return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();moveSlide(e.key==='ArrowRight'?1:-1)}};
setInterval(()=>{if(slidePlaying&&!slideHolds.size&&!document.hidden&&!modal.open){slideIndex=(slideIndex+1)%featuredPhotos.length;updateSlide()}},7000);
updateSlide();


document.querySelectorAll('[data-browse-period]').forEach(b=>b.onclick=()=>{location.href='archive.html?decade='+encodeURIComponent(b.dataset.browsePeriod)});
