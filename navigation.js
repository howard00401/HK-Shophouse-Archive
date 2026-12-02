const archiveHeader=$('.archive-header'),menuToggle=$('#menu-toggle');
function closeArchiveMenu(){archiveHeader.classList.remove('menu-open');menuToggle.setAttribute('aria-expanded','false');menuToggle.setAttribute('aria-label','Open navigation menu')}
menuToggle.onclick=()=>{const expanded=menuToggle.getAttribute('aria-expanded')!=='true';archiveHeader.classList.toggle('menu-open',expanded);menuToggle.setAttribute('aria-expanded',String(expanded));menuToggle.setAttribute('aria-label',expanded?'Close navigation menu':'Open navigation menu')};
for(const link of document.querySelectorAll('#site-navigation a')){if(link.dataset.page===document.body.dataset.page)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current')}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&archiveHeader.classList.contains('menu-open')){closeArchiveMenu();menuToggle.focus()}});addEventListener('resize',()=>{if(innerWidth>1180)closeArchiveMenu()});
