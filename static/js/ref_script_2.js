
(function(){
  const publicRoutes=['home','about','shop','articles','tracking','contact'];
  const routeAliases={home:'home',about:'about',shop:'shop',articles:'articles',tracking:'tracking',contact:'contact',user:'user',admin:'admin'};
  let revealObserver=null;
  const allDashboards=['userDashboard','adminDashboard'];

  function currentRoute(){
    const raw=(location.hash||'#/home').replace(/^#\/?/,'').split('?')[0].split('/')[0].toLowerCase();
    return routeAliases[raw]||'home';
  }
  function setupReveal(root){
    if(!root)return;
    const selectors='h1,h2,h3,.eyebrow,p,.product-card,.article-card,.home-route-card,.review-card,.gallery-tile,.step,.trust-item,.contact-info>div,.dash-panel,.stat-card,.dash-list-item,.dash-form .field,.dash-table-wrap';
    const nodes=[...root.querySelectorAll(selectors)].filter(el=>!el.closest('.site-header'));
    nodes.forEach((el,i)=>{
      if(!el.hasAttribute('data-reveal')) el.setAttribute('data-reveal','');
      el.style.setProperty('--reveal-delay',Math.min((i%9)*48,380)+'ms');
    });
    if(!('IntersectionObserver' in window)){
      nodes.forEach(el=>el.classList.add('is-visible'));
      return;
    }
    if(!revealObserver){
      revealObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{
        if(entry.isIntersecting){entry.target.classList.add('is-visible');revealObserver.unobserve(entry.target)}
      }),{threshold:.08,rootMargin:'0px 0px -35px 0px'});
    }
    nodes.forEach(el=>{if(!el.classList.contains('is-visible'))revealObserver.observe(el)});
  }
  function routeTo(route,opts={}){
    if(!routeAliases[route])route='home';
    const isDashboard=route==='user'||route==='admin';
    document.body.classList.toggle('dashboard-mode',isDashboard);
    document.querySelectorAll('.route-page').forEach(p=>p.classList.toggle('active',p.dataset.routePage===route));
    allDashboards.forEach(id=>{
      const panel=document.getElementById(id);
      if(!panel)return;
      const active=(id==='userDashboard'&&route==='user')||(id==='adminDashboard'&&route==='admin');
      panel.classList.toggle('show',active);
      panel.classList.toggle('route-open',active);
    });
    document.querySelectorAll('.nav-links a,.mobile-nav a').forEach(a=>{
      const target=(a.getAttribute('href')||'').replace('#/','');
      a.classList.toggle('active',target===route);
    });
    document.getElementById('mobileNav')?.classList.remove('show');
    if(route==='user'){
      const dashName=document.getElementById('userDashName');
      if(dashName)dashName.textContent='Hello, '+(account?.name||'Daniyou Friend');
      if(typeof renderUserDashboard==='function')renderUserDashboard(activeUserPage||'overview');
    }
    if(route==='admin'&&typeof renderAdminDashboard==='function')renderAdminDashboard(activeAdminPage||'orders');
    if(!opts.keepScroll)window.scrollTo({top:0,behavior:opts.instant?'auto':'smooth'});
    const targetRoot=isDashboard?document.getElementById(route==='user'?'userDashboard':'adminDashboard'):document.getElementById('page-'+route);
    if(targetRoot)targetRoot.querySelectorAll('[data-reveal]').forEach(el=>{revealObserver?.unobserve(el);el.classList.remove('is-visible')});
    requestAnimationFrame(()=>setupReveal(targetRoot));
  }
  function navigate(route){
    const next='#/'+route;
    if(location.hash===next)routeTo(route);
    else location.hash=next;
  }

  // Make legacy dashboard functions use real, separately addressable dashboard routes.
  window.openUserDashboard=function(){navigate('user')};
  window.openAdminDashboard=function(){navigate('admin')};

  // Route controls that previously scrolled to a section.
  const searchButton=document.getElementById('searchToggle');
  if(searchButton)searchButton.addEventListener('click',e=>{
    e.preventDefault();e.stopImmediatePropagation();navigate('shop');
    setTimeout(()=>document.getElementById('productSearch')?.focus(),500);
  },true);
  const adminButton=document.getElementById('adminAccess');
  if(adminButton)adminButton.addEventListener('click',e=>{
    e.preventDefault();e.stopImmediatePropagation();navigate('admin');
  },true);
  document.querySelectorAll('[data-dashboard-close]').forEach(button=>button.addEventListener('click',e=>{
    e.preventDefault();e.stopImmediatePropagation();navigate('home');
  },true));
  document.getElementById('userAccess')?.addEventListener('click',e=>{
    e.preventDefault();navigate('user');
  });

  // If dashboard content is re-rendered after changing its side navigation, animate it in again.
  ['userDashContent','adminDashContent'].forEach(id=>{
    const target=document.getElementById(id);
    if(target&&'MutationObserver' in window){
      new MutationObserver(()=>requestAnimationFrame(()=>setupReveal(target))).observe(target,{childList:true,subtree:true});
    }
  });
  document.getElementById('userDashNav')?.addEventListener('click',()=>setTimeout(()=>setupReveal(document.getElementById('userDashContent')),60));
  document.getElementById('adminDashNav')?.addEventListener('click',()=>setTimeout(()=>setupReveal(document.getElementById('adminDashContent')),60));

  // Checkout and order tracking now move between pages, not hidden sections.
  document.getElementById('checkoutForm')?.addEventListener('submit',()=>setTimeout(()=>navigate('tracking'),80),true);
  document.addEventListener('click',e=>{
    const orderButton=e.target.closest('[data-view-order]');
    if(orderButton){setTimeout(()=>navigate('tracking'),30)}
  },true);

  window.addEventListener('hashchange',()=>routeTo(currentRoute()));
  // Keep the current page navigation state stable while scrolling within a page.
  window.addEventListener('scroll',()=>{
    const route=currentRoute();
    document.querySelectorAll('.nav-links a,.mobile-nav a').forEach(a=>a.classList.toggle('active',(a.getAttribute('href')||'').replace('#/','')===route));
  },{passive:true});
  // Support the former #home-style links in bookmarks and older links.
  const initial=(location.hash||'').replace(/^#/,'');
  if(initial&&!initial.startsWith('/')){
    const alias=routeAliases[initial.split('?')[0]]||'home';
    history.replaceState(null,'','#/'+alias);
  }else if(!location.hash){history.replaceState(null,'','#/home')}
  routeTo(currentRoute(),{instant:true});
})();
