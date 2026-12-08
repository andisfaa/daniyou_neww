
(function(){
  const STORAGE_KEY='dys_site_settings_v1';
  const defaults={
    brandName:'DaniyouStuff',brandTagline:'Flower board & gift service',announcement:'Made with love, for moments that matter ✦ Custom flower board & gift service',seoDescription:'DaniyouStuff — flower board, papan akrilik, dan gift service untuk setiap momen istimewa.',
    email:'hello@daniyoustuff.co',phone:'',location:'Makassar, Indonesia',hours:'Senin – Sabtu · 09.00 – 17.00 WITA',instagram:'@daniyoustuff',whatsapp:'',
    navHome:'Home',navAbout:'About',navShop:'Shop',navArticles:'Artikel',navTracking:'Lacak Pesanan',navContact:'Contact',
    heroEyebrow:'A little thing, a lasting memory',heroLine1:'Make every',heroHighlight:'moment',heroLine3:'special.',heroDescription:'Ubah ucapan sederhana menjadi kenangan yang bisa dipajang. Temukan flower board, papan akrilik, dan hadiah personal yang dibuat khusus untuk cerita istimewamu.',heroPrimaryCta:'Explore collection',heroSecondaryCta:'Buat custom gift',heroNote:'Thoughtfully designed, personally made.',
    homeExploreEyebrow:'A little more to explore',homeExploreTitle:'Find your way to something lovely.',homeExploreDescription:'Kenali cerita kami, temukan hadiah favorit, baca inspirasi, dan kelola pesananmu dalam satu tempat.',
    homeCardAboutTitle:'A little about us.',homeCardAboutDesc:'Cerita di balik setiap papan dan hadiah yang dibuat dengan penuh perhatian.',homeCardAboutCta:'Get to know us',
    homeCardShopTitle:'Find your little something.',homeCardShopDesc:'Jelajahi koleksi flower board, papan akrilik, dan gift set untuk setiap momen.',homeCardShopCta:'Explore the shop',
    homeCardArticlesTitle:'Stories & inspiration.',homeCardArticlesDesc:'Temukan ide hadiah, referensi ucapan, dan inspirasi untuk hari spesial.',homeCardArticlesCta:'Read the journal',
    homeCardTrackingTitle:'Your order, updated.',homeCardTrackingDesc:'Lihat perkembangan pesanan dengan memasukkan kode order milikmu.',homeCardTrackingCta:'Track an order',
    homeCardContactTitle:"Let's make it personal.",homeCardContactDesc:'Punya ide custom atau ingin bertanya? Kami senang mendengar ceritamu.',homeCardContactCta:'Get in touch',
    aboutEyebrow:'A note from us',aboutTitle:'Small details. Beautiful memories.',aboutParagraph1:'DaniyouStuff hadir untuk merayakan momen-momen yang berarti—mulai dari wisuda, ulang tahun, anniversary, pembukaan usaha, hingga apresiasi sederhana untuk orang tersayang.',aboutParagraph2:'Kami percaya hadiah terbaik bukan hanya tentang bentuknya, tetapi juga pesan yang dibawanya. Karena itu, setiap flower board dan papan dekorasi dapat disesuaikan dengan nama, warna, dan ucapan pilihanmu.',
    shopEyebrow:'The collection',shopTitle:'Find your little something.',shopDescription:'Setiap papan punya cerita. Pilih desain favoritmu, lalu personalisasi ucapan agar terasa lebih dekat dan bermakna.',customEyebrow:'Your words, your design',customTitle:'Make it yours.',customDescription:'Punya ucapan sendiri atau referensi desain tertentu? Ceritakan ide yang kamu punya. Pilih model papan, tulis pesan personal, dan biarkan kami bantu mewujudkannya.',
    articlesEyebrow:'The journal',articlesTitle:'Stories & inspiration.',articlesDescription:'Ide kecil, inspirasi hadiah, dan cara merayakan momen dengan sentuhan yang lebih personal.',
    trackingEyebrow:'Where is your order?',trackingTitle:'A little update for you.',trackingDescription:'Masukkan kode pesanan untuk melihat proses pesanan DaniyouStuff-mu. Kode pesanan bisa ditemukan pada detail konfirmasi order.',
    contactEyebrow:"Let's make something lovely",contactTitle:'Have a story to celebrate?',contactDescription:'Ceritakan kebutuhan dan ide hadiahmu. Kami akan bantu menemukan desain yang paling pas untuk momen spesialmu.',
    footerDescription:'Flower board, papan akrilik, dan gift service untuk membuat setiap momen terasa lebih istimewa.',footerSignature:'A little gift, a lasting feeling. ♡',footerConnectText:'Ikuti cerita dan karya terbaru kami.',
    colorInk:'#493727',colorBrown:'#745638',colorCream:'#f7f3e9',colorPaper:'#fcfbf7',colorAccent:'#a18165',
    showHomeExplore:true,showHomeReviews:true,showHomeGallery:true,logoDataUrl:''
  };
  let settings={...defaults};
  try{settings={...defaults,...JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}')}}catch(e){settings={...defaults}}
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const moneyFmt=n=>'Rp'+Number(n||0).toLocaleString('id-ID');
  const q=(sel,root=document)=>root.querySelector(sel);
  const qa=(sel,root=document)=>[...root.querySelectorAll(sel)];
  const defaultLogoSource=q('.brand img')?.src||'';
  function setText(sel,value,root=document){const el=q(sel,root);if(el)el.textContent=value??''}
  function setLinkText(route,value){qa(`.nav-links a[href="#/${route}"],.mobile-nav a[href="#/${route}"]`).forEach(a=>a.textContent=value)}
  function applySettings(){
    document.title=`${settings.brandName} — ${settings.brandTagline}`;
    const meta=q('meta[name="description"]');if(meta)meta.content=settings.seoDescription;
    const ann=q('.announcement');if(ann)ann.textContent=settings.announcement;
    setText('.brand-word strong',settings.brandName);
    setText('.brand-word small',settings.brandTagline);
    setLinkText('home',settings.navHome);setLinkText('about',settings.navAbout);setLinkText('shop',settings.navShop);setLinkText('articles',settings.navArticles);setLinkText('tracking',settings.navTracking);setLinkText('contact',settings.navContact);
    const activeLogo=settings.logoDataUrl||defaultLogoSource;if(activeLogo){qa('.brand img,.footer-brand img,.dash-brand img').forEach(img=>img.src=activeLogo);const icon=q('link[rel="icon"]');if(icon)icon.href=activeLogo}
    const heroTitle=q('.hero-copy h1');if(heroTitle)heroTitle.innerHTML=`${esc(settings.heroLine1)}<br><em>${esc(settings.heroHighlight)}</em><br>${esc(settings.heroLine3)}`;
    setText('.hero-copy .eyebrow',settings.heroEyebrow);setText('.hero-copy>p',settings.heroDescription);
    const heroCtas=qa('.hero-ctas a');if(heroCtas[0])heroCtas[0].innerHTML=`${esc(settings.heroPrimaryCta)} <span>↗</span>`;if(heroCtas[1])heroCtas[1].textContent=settings.heroSecondaryCta;setText('.hero-note',settings.heroNote);
    setText('#homeExploreEyebrow',settings.homeExploreEyebrow);setText('#homeExploreTitle',settings.homeExploreTitle);setText('#homeExploreDescription',settings.homeExploreDescription);
    ['About','Shop','Articles','Tracking','Contact'].forEach(k=>{setText(`#homeCard${k}Title`,settings[`homeCard${k}Title`]);setText(`#homeCard${k}Desc`,settings[`homeCard${k}Desc`]);const c=q(`#homeCard${k}Cta`);if(c)c.innerHTML=`${esc(settings[`homeCard${k}Cta`])} <b>↗</b>`});
    const about=q('#page-about .about-copy');if(about){setText('.eyebrow',settings.aboutEyebrow,about);setText('h2',settings.aboutTitle,about);const ps=qa('p',about);if(ps[0])ps[0].textContent=settings.aboutParagraph1;if(ps[1])ps[1].textContent=settings.aboutParagraph2}
    const shop=q('#page-shop');if(shop){const sec=shop.querySelector('.shop-section');if(sec){setText('.section-head .eyebrow',settings.shopEyebrow,sec);setText('.section-head h2',settings.shopTitle,sec);setText('.section-head p',settings.shopDescription,sec)}const cc=shop.querySelector('.custom-copy');if(cc){setText('.eyebrow',settings.customEyebrow,cc);setText('h2',settings.customTitle,cc);setText('p',settings.customDescription,cc)}}
    const art=q('#page-articles');if(art){setText('.eyebrow',settings.articlesEyebrow,art);setText('h2',settings.articlesTitle,art);setText('.section-head p',settings.articlesDescription,art)}
    const track=q('#page-tracking');if(track){setText('.eyebrow',settings.trackingEyebrow,track);setText('h2',settings.trackingTitle,track);setText('.track-box>p',settings.trackingDescription,track)}
    const contact=q('#page-contact');if(contact){const copy=q('.contact-copy',contact);if(copy){setText('.eyebrow',settings.contactEyebrow,copy);setText('h2',settings.contactTitle,copy);setText('p',settings.contactDescription,copy)}const info=qa('.contact-info span',contact);if(info[0])info[0].textContent=settings.location;if(info[1])info[1].textContent=settings.email;if(info[2])info[2].textContent=settings.hours;const infoBox=q('.contact-info',contact);if(infoBox){let phoneRow=q('.dys-phone-info',infoBox);if(settings.phone){if(!phoneRow){phoneRow=document.createElement('div');phoneRow.className='dys-phone-info';phoneRow.innerHTML='<i>☏</i><span></span>';infoBox.appendChild(phoneRow)}setText('span',settings.phone,phoneRow)}else phoneRow?.remove();let waRow=q('.dys-wa-info',infoBox);if(settings.whatsapp){if(!waRow){waRow=document.createElement('div');waRow.className='dys-wa-info';waRow.innerHTML="<i>↗</i><a target='_blank' rel='noopener'></a>";infoBox.appendChild(waRow)}const raw=settings.whatsapp.trim();const href=/^https?:\/\//i.test(raw)?raw:`https://wa.me/${raw.replace(/\D/g,'')}`;const link=q('a',waRow);link.href=href;link.textContent='WhatsApp · '+(settings.phone||'Chat with us')}else waRow?.remove()}}
    const foot=q('.footer-about');if(foot){const ps=qa('p',foot);if(ps[0])ps[0].textContent=settings.footerDescription;const signature=q('span',foot);if(signature)signature.textContent=settings.footerSignature;const brand=foot.querySelector('.footer-brand strong');if(brand)brand.textContent=settings.brandName}
    const footer=q('.site-footer');if(footer){const paras=qa('.footer-col p',footer);paras.forEach(p=>{if(p.textContent.includes('Ikuti cerita'))p.textContent=settings.footerConnectText});qa('a',footer).forEach(a=>{if(a.textContent.includes('@daniyoustuff')){a.textContent=`Instagram · ${settings.instagram}`;const handle=String(settings.instagram||'').replace(/^@/,'');if(handle)a.href=`https://instagram.com/${encodeURIComponent(handle)}`}if(a.textContent.includes('hello@daniyoustuff.co')){a.textContent=settings.email;a.href=`mailto:${settings.email}`}})}
    const footBottom=q('.footer-bottom');if(footBottom)footBottom.textContent=`© ${new Date().getFullYear()} ${settings.brandName}. Made with love. ${settings.brandTagline} · ${settings.location}`;
    const vars={'--ink':settings.colorInk,'--brown':settings.colorBrown,'--cream':settings.colorCream,'--paper':settings.colorPaper,'--brown-2':settings.colorAccent};Object.entries(vars).forEach(([k,v])=>document.documentElement.style.setProperty(k,v));
    const homeExplore=q('#homeExploreSection');if(homeExplore)homeExplore.hidden=!settings.showHomeExplore;
    const reviews=q('#page-home .review-section');if(reviews)reviews.hidden=!settings.showHomeReviews;
    const gallery=q('#page-home .gallery-section');if(gallery)gallery.hidden=!settings.showHomeGallery;
  }
  function adminOrderRows(){return (typeof adminOrderList==='function'?adminOrderList():[])}
  function dashboardPage(){
    const list=adminOrderRows(),total=list.reduce((n,o)=>n+Number(o.total||0),0),pending=list.filter(o=>o.step===1||o.step===2).length,shipping=list.filter(o=>o.step===3).length,done=list.filter(o=>o.step===4).length;
    const statuses=[{label:'Pesanan diterima',count:list.filter(o=>o.step===1).length},{label:'Sedang diproses',count:list.filter(o=>o.step===2).length},{label:'Dalam pengiriman',count:shipping},{label:'Pesanan selesai',count:done}];
    const max=Math.max(1,...statuses.map(x=>x.count));
    const latest=[...list].slice(0,5);
    return `<div class="dash-heading"><div><div class="eyebrow">Studio overview · Monitoring</div><h1>Good things, in progress.</h1><p>Ringkasan aktivitas DaniyouStuff berdasarkan data pesanan yang tersimpan.</p></div><span class="status green">LOCAL DEMO DATA</span></div>
      <div class="dash-stats"><div class="stat-card"><small>Total pesanan</small><strong>${list.length}</strong><em>Semua order terdata</em></div><div class="stat-card"><small>Perlu perhatian</small><strong>${pending}</strong><em>Baru diterima / diproses</em></div><div class="stat-card"><small>Dalam pengiriman</small><strong>${shipping}</strong><em>On the way</em></div><div class="stat-card"><small>Total penjualan</small><strong style="font-size:22px">${moneyFmt(total)}</strong><em>Akumulasi data demo</em></div></div>
      <div class="dys-monitor-grid"><section class="dash-panel"><div class="dash-panel-head"><h3>Order flow</h3><span class="eyebrow">Status pesanan</span></div><div class="dys-monitor-bars">${statuses.map(x=>`<div class="dys-monitor-bar"><span>${x.label}</span><div class="dys-monitor-track"><span style="width:${Math.round(x.count/max*100)}%"></span></div><strong>${x.count}</strong></div>`).join('')}</div><div class="dys-monitor-mini"><div><small>Pesanan selesai</small><strong>${done}</strong></div><div><small>Total produk</small><strong>${products.length}</strong></div><div><small>Artikel aktif</small><strong>${articles.length}</strong></div></div><p class="dys-monitor-caption">Jumlah order dihitung dari pesanan lokal dan beberapa baris contoh untuk memperlihatkan tampilan monitoring. Data contoh tidak mewakili transaksi bisnis sebenarnya.</p></section>
      <section class="dash-panel"><div class="dash-panel-head"><h3>Sales snapshot</h3><span class="eyebrow">By order</span></div><div class="dys-monitor-list">${[...list].sort((a,b)=>Number(b.total||0)-Number(a.total||0)).slice(0,5).map(o=>`<div class="dys-monitor-list-item"><span>${esc(o.code)}</span><strong>${moneyFmt(o.total)}</strong></div>`).join('')||'<p class="dys-monitor-caption">Belum ada transaksi yang tercatat.</p>'}</div><p class="dys-monitor-caption">Menampilkan lima nilai order tertinggi pada data yang tersedia.</p></section></div>
      <section class="dash-panel"><div class="dash-panel-head"><h3>Recent orders</h3><button class="dash-action" data-admin-shortcut="orders">View all orders →</button></div><div class="dash-table-wrap"><table class="dash-table"><thead><tr><th>Order ID</th><th>Customer</th><th>Date</th><th>Total</th><th>Status</th></tr></thead><tbody>${latest.map(o=>`<tr><td><strong>${esc(o.code)}</strong></td><td>${esc(o.name)}</td><td>${esc(o.date||'Today')}</td><td>${moneyFmt(o.total)}</td><td><span class="status ${o.step===3?'blue':o.step===4?'green':''}">${esc(o.status)}</span></td></tr>`).join('')}</tbody></table></div></section>`;
  }
  function settingsField(label,key,opts={}){
    const value=settings[key]??'';const type=opts.type||'text';
    if(type==='textarea')return `<div class="field ${opts.full?'full':''}"><label for="dys-setting-${key}">${label}</label><textarea id="dys-setting-${key}" data-setting="${key}" rows="${opts.rows||3}">${esc(value)}</textarea></div>`;
    if(type==='color')return `<div class="field"><label for="dys-setting-${key}">${label}</label><div class="dys-color-field"><input id="dys-setting-${key}" type="color" data-setting="${key}" value="${esc(value)}"><span>${esc(value)} · warna brand</span></div></div>`;
    return `<div class="field ${opts.full?'full':''}"><label for="dys-setting-${key}">${label}</label><input id="dys-setting-${key}" data-setting="${key}" type="${type}" value="${esc(value)}" ${opts.placeholder?`placeholder="${esc(opts.placeholder)}"`:''}></div>`;
  }
  function settingGroup(title,subtitle,content,open=false){return `<details class="dys-setting-group" ${open?'open':''}><summary><span>${title}<small>${subtitle}</small></span></summary><div class="dys-setting-body"><div class="dys-setting-grid">${content}</div></div></details>`}
  function settingsPage(){
    const f=(label,key,opts)=>settingsField(label,key,opts||{});
    const identity=f('Nama brand','brandName')+f('Tagline / sub-brand','brandTagline')+f('Pengumuman di bagian atas web','announcement',{full:true})+f('Deskripsi SEO','seoDescription',{type:'textarea',full:true});
    const nav=f('Home','navHome')+f('About','navAbout')+f('Shop','navShop')+f('Artikel','navArticles')+f('Lacak pesanan','navTracking')+f('Contact','navContact');
    const business=f('Email bisnis','email',{type:'email'})+f('Nomor telepon / WhatsApp','phone')+f('Lokasi','location')+f('Jam operasional','hours')+f('Instagram','instagram')+f('Link WhatsApp (opsional)','whatsapp',{placeholder:'https://wa.me/62...'});
    const hero=f('Eyebrow','heroEyebrow')+f('Judul baris pertama','heroLine1')+f('Kata yang diberi aksen','heroHighlight')+f('Judul baris terakhir','heroLine3')+f('Deskripsi hero','heroDescription',{type:'textarea',full:true})+f('CTA utama','heroPrimaryCta')+f('CTA kedua','heroSecondaryCta')+f('Catatan kecil di bawah CTA','heroNote',{full:true});
    const explore=f('Eyebrow section','homeExploreEyebrow')+f('Judul section','homeExploreTitle')+f('Deskripsi section','homeExploreDescription',{type:'textarea',full:true});
    const teaserKeys=['About','Shop','Articles','Tracking','Contact'];
    const teaser=teaserKeys.map(k=>`<div class="field full"><label>${k} · Judul kartu</label><input data-setting="homeCard${k}Title" value="${esc(settings[`homeCard${k}Title`])}"></div><div class="field"><label>${k} · Deskripsi kartu</label><textarea data-setting="homeCard${k}Desc" rows="2">${esc(settings[`homeCard${k}Desc`])}</textarea></div><div class="field"><label>${k} · CTA</label><input data-setting="homeCard${k}Cta" value="${esc(settings[`homeCard${k}Cta`])}"></div>`).join('');
    const about=f('Eyebrow','aboutEyebrow')+f('Judul halaman','aboutTitle')+f('Paragraf pertama','aboutParagraph1',{type:'textarea',full:true})+f('Paragraf kedua','aboutParagraph2',{type:'textarea',full:true});
    const shop=f('Eyebrow katalog','shopEyebrow')+f('Judul katalog','shopTitle')+f('Deskripsi katalog','shopDescription',{type:'textarea',full:true})+f('Eyebrow custom order','customEyebrow')+f('Judul custom order','customTitle')+f('Deskripsi custom order','customDescription',{type:'textarea',full:true});
    const art=f('Eyebrow','articlesEyebrow')+f('Judul halaman','articlesTitle')+f('Deskripsi halaman','articlesDescription',{type:'textarea',full:true});
    const track=f('Eyebrow','trackingEyebrow')+f('Judul halaman','trackingTitle')+f('Deskripsi halaman','trackingDescription',{type:'textarea',full:true});
    const contact=f('Eyebrow','contactEyebrow')+f('Judul halaman','contactTitle')+f('Deskripsi halaman','contactDescription',{type:'textarea',full:true});
    const footer=f('Deskripsi footer','footerDescription',{type:'textarea',full:true})+f('Signature footer','footerSignature')+f('Teks ajakan Instagram','footerConnectText',{full:true});
    const colors=f('Warna teks utama','colorInk',{type:'color'})+f('Warna cokelat brand','colorBrown',{type:'color'})+f('Warna ivory','colorCream',{type:'color'})+f('Warna background','colorPaper',{type:'color'})+f('Warna aksen','colorAccent',{type:'color'});
    return `<div class="dash-heading"><div><div class="eyebrow">Brand control center</div><h1>Website settings.</h1><p>Kelola konten, informasi, navigasi, dan warna website dari satu tempat.</p></div></div><p class="dys-settings-intro">Perubahan akan langsung diterapkan ke halaman publik dan disimpan di browser ini. Pengaturan di sini merupakan kontrol front-end; agar semua pengunjung melihat perubahan yang sama, website perlu dihubungkan ke backend/CMS.</p>
      <form id="dysFullSettingsForm">
        ${settingGroup('01 · Brand & identity','Nama brand, tagline, pengumuman, dan metadata website.',identity,true)}
        ${settingGroup('02 · Navigation & contact','Label menu dan informasi bisnis yang tampil di header/contact/footer.',nav+business)}
        ${settingGroup('03 · Home hero','Teks utama, deskripsi, dan tombol pada halaman Home.',hero)}
        ${settingGroup('04 · Home page directory','Section pengenalan halaman dan kartu CTA untuk setiap halaman.',explore+teaser)}
        ${settingGroup('05 · About page','Konten pengenalan brand.',about)}
        ${settingGroup('06 · Shop page','Judul katalog dan konten custom order.',shop)}
        ${settingGroup('07 · Articles page','Pengenalan halaman artikel.',art)}
        ${settingGroup('08 · Tracking page','Teks pengantar pelacakan pesanan.',track)}
        ${settingGroup('09 · Contact page','Konten ajakan untuk menghubungi brand.',contact)}
        ${settingGroup('10 · Footer','Deskripsi, signature, dan teks sosial media.',footer)}
        ${settingGroup('11 · Appearance','Atur warna brand tanpa mengubah layout dan karakter desain.',colors)}
        ${settingGroup('12 · Logo & homepage sections','Ganti logo/favicon dan tampilkan/sembunyikan section Home.',`<div class="field full"><label>Logo website dan favicon</label><div><img class="dys-logo-preview" id="dysLogoPreview" src="${esc(settings.logoDataUrl||q('.brand img')?.src||'')}" alt="Preview logo"><input type="file" id="dysLogoUpload" accept="image/*"><p class="dys-logo-help">Gunakan file PNG, JPG, atau WebP. Maksimal 1.5 MB. Logo akan diterapkan ke header, footer, dashboard, dan favicon.</p></div></div><div class="field full"><label>Homepage sections</label><label class="dys-check-row"><input type="checkbox" data-setting="showHomeExplore" ${settings.showHomeExplore?'checked':''}> Tampilkan section ringkasan halaman dan CTA</label><label class="dys-check-row"><input type="checkbox" data-setting="showHomeReviews" ${settings.showHomeReviews?'checked':''}> Tampilkan testimoni di Home</label><label class="dys-check-row"><input type="checkbox" data-setting="showHomeGallery" ${settings.showHomeGallery?'checked':''}> Tampilkan galeri di Home</label></div>`)}
        <div class="dys-settings-actions"><button type="button" class="btn btn-outline btn-small" id="dysResetSettings">Reset default</button><button type="submit" class="btn btn-small">Save all settings →</button></div>
      </form>`;
  }
  function renderAdmin(page){
    const target=q('#adminDashContent');if(!target)return;page=page||'dashboard';let html='';
    if(page==='dashboard')html=dashboardPage();
    else if(page==='orders'){
      const list=adminOrderRows();html=`<div class="dash-heading"><div><div class="eyebrow">Order management</div><h1>Order overview.</h1><p>Pantau aktivitas pesanan DaniyouStuff.</p></div><button class="btn btn-small" id="exportOrders">Export data ↓</button></div><div class="dash-stats"><div class="stat-card"><small>Total pesanan</small><strong>${list.length}</strong><em>All recorded orders</em></div><div class="stat-card"><small>Perlu diproses</small><strong>${list.filter(o=>o.step===1||o.step===2).length}</strong><em>Needs attention</em></div><div class="stat-card"><small>Dalam pengiriman</small><strong>${list.filter(o=>o.step===3).length}</strong><em>On the way</em></div><div class="stat-card"><small>Gross sales (demo)</small><strong style="font-size:22px">${moneyFmt(list.reduce((sum,o)=>sum+o.total,0))}</strong><em>Local demo data</em></div></div><div class="dash-panel"><div class="dash-panel-head"><h3>Recent orders</h3><span style="font-size:9px;color:#988774">Local demo + sample rows</span></div><div class="dash-table-wrap"><table class="dash-table"><thead><tr><th>Order ID</th><th>Customer</th><th>Date</th><th>Total</th><th>Status</th><th>Update</th></tr></thead><tbody>${list.map(o=>`<tr><td><strong>${esc(o.code)}</strong></td><td>${esc(o.name)}</td><td>${esc(o.date||'Today')}</td><td>${moneyFmt(o.total)}</td><td><span class="status ${o.step===3?'blue':o.step===4?'green':''}">${esc(o.status)}</span></td><td><button class="dash-action" data-next-status="${esc(o.code)}">Next status →</button></td></tr>`).join('')}</tbody></table></div></div>`;
    }else if(page==='products'){
      html=`<div class="dash-heading"><div><div class="eyebrow">Your collection</div><h1>Products.</h1><p>Kelola daftar produk yang tampil di katalog.</p></div><button class="btn btn-small" id="newProduct">+ Add product</button></div><div class="dash-panel"><div class="dash-table-wrap"><table class="dash-table"><thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Label</th><th>Action</th></tr></thead><tbody>${products.map(p=>`<tr><td><strong>${esc(p.name)}</strong></td><td>${esc(p.category)}</td><td>${moneyFmt(p.price)}</td><td>${esc(p.badge||'—')}</td><td><button class="dash-action" data-edit-product="${p.id}">Edit</button></td></tr>`).join('')}</tbody></table></div></div>`;
    }else if(page==='articles'){
      html=`<div class="dash-heading"><div><div class="eyebrow">The journal</div><h1>Articles.</h1><p>Atur inspirasi dan cerita brand.</p></div><button class="btn btn-small" id="newArticle">+ New article</button></div><div class="dash-panel"><div class="dash-list">${articles.map((a,i)=>`<div class="dash-list-item"><div><strong>${esc(a.title)}</strong><small>${esc(a.tag)}</small></div><button class="dash-action" data-edit-article="${i}">Edit story</button></div>`).join('')}</div></div>`;
    }else if(page==='testimonials'){
      html=`<div class="dash-heading"><div><div class="eyebrow">Kind words</div><h1>Testimonials.</h1><p>Kelola ulasan pelanggan yang tampil di website.</p></div><button class="btn btn-small" id="newReview">+ Add review</button></div><div class="dash-content-grid">${[['Nadia P.','Graduation gift'],['Alya R.','Birthday surprise']].map(x=>`<div class="dash-panel"><div class="stars">★★★★★</div><p style="font:italic 17px Georgia;color:#6e5841">“Thank you for making this moment more special.”</p><strong style="font:16px Georgia">${x[0]}</strong><small style="display:block;color:#958674">${x[1]}</small><button class="dash-action" style="margin-top:12px">Edit testimonial</button></div>`).join('')}</div>`;
    }else if(page==='gallery'){
      html=`<div class="dash-heading"><div><div class="eyebrow">Visual collection</div><h1>Photo gallery.</h1><p>Kelola foto karya dan inspirasi desain.</p></div><button class="btn btn-small" id="uploadGallery">+ Add photo</button></div><div class="gallery-grid" style="grid-template-columns:repeat(3,1fr)">${['Bloom with love','A day to remember','Made just for you','Little celebration','A special note','Sage garden'].map((x,i)=>`<div class="gallery-tile" style="height:180px;background:${['#eee5d7','#e8e9de','#f0e4df','#e9e0d3','#ece8dd','#e3e6db'][i]}"><span>${['❀','♡','✧','For you','✿','Sage'][i]}<small style="display:block;font:8px var(--sans);letter-spacing:.1em;margin-top:7px">${x}</small></span></div>`).join('')}</div>`;
    }else html=settingsPage();
    target.innerHTML=html;
    qa('#adminDashNav [data-adminpage]').forEach(b=>b.classList.toggle('active',b.dataset.adminpage===page));
    if(page==='dashboard')target.querySelectorAll('[data-admin-shortcut]').forEach(b=>b.addEventListener('click',()=>{activeAdminPage='orders';renderAdmin('orders')}));
    if(page==='orders'){
      const exportBtn=q('#exportOrders',target);if(exportBtn)exportBtn.addEventListener('click',()=>{const csv=['Order ID,Customer,Date,Total,Status',...list.map(o=>[o.code,o.name,o.date,o.total,o.status].join(','))].join('\n');if(typeof downloadText==='function')downloadText('daniyoustuff-orders.csv',csv,'text/csv')});
      qa('[data-next-status]',target).forEach(b=>b.addEventListener('click',()=>{const order=orders.find(o=>o.code===b.dataset.nextStatus);if(!order){toast('Sample order — status hanya simulasi');return}order.step=Math.min(4,(order.step||1)+1);order.status=['','Pesanan diterima','Sedang diproses','Dalam pengiriman','Pesanan selesai'][order.step];localStorage.setItem('dys_orders',JSON.stringify(orders));renderAdmin('orders');toast('Status pesanan diperbarui')}));
    }
    if(page==='products'){q('#newProduct',target)?.addEventListener('click',()=>toast('Form tambah produk demo siap diintegrasikan ke backend.'));qa('[data-edit-product]',target).forEach(b=>b.addEventListener('click',()=>{const p=products.find(x=>x.id===+b.dataset.editProduct);toast(`Edit ${p?.name||'produk'}: editor produk dapat dihubungkan ke backend.`)}))}
    if(page==='articles')q('#newArticle',target)?.addEventListener('click',()=>toast('Editor artikel demo siap diintegrasikan ke backend.'));
    if(page==='testimonials')q('#newReview',target)?.addEventListener('click',()=>toast('Editor testimoni demo siap diintegrasikan ke backend.'));
    if(page==='gallery')q('#uploadGallery',target)?.addEventListener('click',()=>toast('Upload galeri memerlukan penyimpanan file / backend.'));
    if(page==='settings')wireSettingsForm();
  }
  function wireSettingsForm(){
    const form=q('#dysFullSettingsForm');if(!form)return;
    const upload=q('#dysLogoUpload');if(upload)upload.addEventListener('change',()=>{const file=upload.files?.[0];if(!file)return;if(!file.type.startsWith('image/')){toast('Pilih file gambar.');upload.value='';return}if(file.size>1.5*1024*1024){toast('Ukuran logo maksimal 1.5 MB.');upload.value='';return}const reader=new FileReader();reader.onload=()=>{settings.logoDataUrl=String(reader.result||'');const preview=q('#dysLogoPreview');if(preview)preview.src=settings.logoDataUrl};reader.readAsDataURL(file)});
    form.addEventListener('submit',e=>{e.preventDefault();qa('[data-setting]',form).forEach(el=>{const key=el.dataset.setting;if(!key)return;settings[key]=el.type==='checkbox'?el.checked:el.value.trim()});try{localStorage.setItem(STORAGE_KEY,JSON.stringify(settings));applySettings();toast('Semua pengaturan website berhasil disimpan di browser ini.')}catch(err){toast('Penyimpanan penuh. Kurangi ukuran logo lalu coba lagi.')}});
    q('#dysResetSettings',form)?.addEventListener('click',()=>{if(!confirm('Kembalikan seluruh pengaturan website ke nilai awal?'))return;settings={...defaults};try{localStorage.removeItem(STORAGE_KEY)}catch(e){}applySettings();renderAdmin('settings');toast('Pengaturan dikembalikan ke default.')});
  }
  // Override the existing renderer while retaining its routes, visual shell, and side navigation.
  window.renderAdminDashboard=renderAdmin;
  // Keep the new overview as the default landing tab when opening Admin.
  activeAdminPage='dashboard';
  // Apply saved settings as soon as the enhancement is loaded.
  applySettings();
  // Make sure the default selected admin tab reflects the monitoring dashboard.
  qa('#adminDashNav [data-adminpage]').forEach(b=>b.classList.toggle('active',b.dataset.adminpage==='dashboard'));
  window.dysApplySiteSettings=applySettings;
})();
