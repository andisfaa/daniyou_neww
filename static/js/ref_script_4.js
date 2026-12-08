
(function(){
  const escValue=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const readList=(key,fallback)=>{try{const value=JSON.parse(localStorage.getItem(key)||'null');return Array.isArray(value)?value:fallback}catch(e){return fallback}};
  // Restore editable content records before re-rendering the public catalog and journal.
  const storedProducts=readList('dys_products_data',null);if(storedProducts)products.splice(0,products.length,...storedProducts);
  const storedArticles=readList('dys_articles_data',null);if(storedArticles)articles.splice(0,articles.length,...storedArticles);
  let reviews=readList('dys_reviews_data',[
    {quote:'Papan bunganya cantik banget, detailnya rapi dan warnanya sesuai request. Penerimanya suka!',name:'Nadia P.',context:'Graduation gift'},
    {quote:'Proses custom-nya mudah dan hasilnya jadi kenang-kenangan yang manis. Thank you!',name:'Alya R.',context:'Birthday surprise'}
  ]);
  let gallery=readList('dys_gallery_data',[
    {label:'Bloom with love',symbol:'❀',bg:'#eee5d7'},
    {label:'A day to remember',symbol:'♡',bg:'#e8e9de'},
    {label:'Made just for you',symbol:'✧',bg:'#f0e4df'},
    {label:'Little celebration',symbol:'For you',bg:'#e9e0d3'}
  ]);
  window.renderReviews=function(){const el=document.getElementById('reviewCards');if(!el)return;el.innerHTML=reviews.map(r=>`<div class="review-card"><div class="stars">★★★★★</div><blockquote>“${escValue(r.quote)}”</blockquote><strong>${escValue(r.name)}</strong><small>${escValue(r.context)}</small></div>`).join('')};
  window.renderGallery=function(){const el=document.getElementById('galleryGrid');if(!el)return;el.innerHTML=gallery.map(g=>`<div class="gallery-tile" style="background:${/^#[0-9a-f]{6}$/i.test(g.bg||'')?g.bg:'#eee5d7'}"><span>${escValue(g.symbol)}<small style="display:block;font:8px var(--sans);letter-spacing:.17em;text-transform:uppercase;margin-top:8px">${escValue(g.label)}</small></span></div>`).join('')};
  if(typeof renderProducts==='function')renderProducts();
  if(typeof renderArticles==='function')renderArticles();
  window.renderReviews();window.renderGallery();

  function recField(label,kind,field,value,id){
    const base=`data-record-field="${field}" data-record-id="${id}"`;
    if(kind==='textarea')return `<div class="field full"><label>${label}</label><textarea ${base} rows="2">${escValue(value)}</textarea></div>`;
    return `<div class="field"><label>${label}</label><input ${base} type="${kind||'text'}" value="${escValue(value)}"></div>`;
  }
  function recordGroup(title,description,rows,kind){
    return `<details class="dys-setting-group"><summary><span>${title}<small>${description}</small></span></summary><div class="dys-setting-body"><div class="dys-record-list">${rows}</div><div class="dys-record-actions"><button type="button" class="btn btn-outline btn-small" data-add-record="${kind}">+ Tambah ${kind==='product'?'produk':kind==='article'?'artikel':kind==='review'?'testimoni':'foto galeri'}</button></div></div></details>`;
  }
  function buildRecordEditors(form){
    let productRows=products.map(p=>`<div class="dys-content-record"><div class="dys-record-head"><strong>${escValue(p.name)}</strong><button type="button" class="dash-action" data-delete-record="product" data-record-id="${p.id}">Hapus</button></div><div class="dys-setting-grid">${recField('Nama produk','text','name',p.name,p.id)}${recField('Kategori','text','category',p.category,p.id)}${recField('Harga (angka)','number','price',p.price,p.id)}${recField('Label / badge','text','badge',p.badge,p.id)}${recField('Nama di desain papan','text','title',p.title,p.id)}${recField('Bentuk (arch / rect / round)','text','shape',p.shape,p.id)}${recField('Caption papan','text','caption',p.caption,p.id)}${recField('Ikon / bunga','text','flower',p.flower,p.id)}${recField('Deskripsi produk','textarea','desc',p.desc,p.id)}</div></div>`).join('');
    let articleRows=articles.map((a,i)=>`<div class="dys-content-record"><div class="dys-record-head"><strong>Artikel ${i+1}</strong><button type="button" class="dash-action" data-delete-record="article" data-record-id="${i}">Hapus</button></div><div class="dys-setting-grid">${recField('Judul','text','title',a.title,i)}${recField('Kategori / durasi baca','text','tag',a.tag,i)}${recField('Simbol','text','symbol',a.symbol,i)}${recField('Aksen bunga','text','petal',a.petal,i)}${recField('Ringkasan','textarea','desc',a.desc,i)}</div></div>`).join('');
    let reviewRows=reviews.map((r,i)=>`<div class="dys-content-record"><div class="dys-record-head"><strong>Testimoni ${i+1}</strong><button type="button" class="dash-action" data-delete-record="review" data-record-id="${i}">Hapus</button></div><div class="dys-setting-grid">${recField('Nama pelanggan','text','name',r.name,i)}${recField('Jenis pesanan','text','context',r.context,i)}${recField('Isi testimoni','textarea','quote',r.quote,i)}</div></div>`).join('');
    let galleryRows=gallery.map((g,i)=>`<div class="dys-content-record"><div class="dys-record-head"><strong>Galeri ${i+1}</strong><button type="button" class="dash-action" data-delete-record="gallery" data-record-id="${i}">Hapus</button></div><div class="dys-setting-grid">${recField('Judul foto','text','label',g.label,i)}${recField('Simbol','text','symbol',g.symbol,i)}${recField('Warna latar (hex)','text','bg',g.bg,i)}</div></div>`).join('');
    const extra=recordGroup('13 · Katalog produk','Edit nama, harga, kategori, badge, desain, dan deskripsi setiap produk.',productRows,'product')+
      recordGroup('14 · Artikel journal','Edit judul, kategori, ringkasan, dan detail visual artikel.',articleRows,'article')+
      recordGroup('15 · Testimoni pelanggan','Atur kutipan, nama pelanggan, dan jenis pesanan yang tampil di Home.',reviewRows,'review')+
      recordGroup('16 · Galeri foto','Atur judul, simbol, dan warna tile galeri di Home.',galleryRows,'gallery');
    const anchor=form.querySelector('.dys-settings-actions');if(anchor)anchor.insertAdjacentHTML('beforebegin',extra);else form.insertAdjacentHTML('beforeend',extra);
    form.querySelectorAll('.dys-content-record').forEach(x=>x.classList.add('dys-content-record'));
    form.addEventListener('click',e=>{
      const add=e.target.closest('[data-add-record]');
      if(add){const kind=add.dataset.addRecord;if(kind==='product'){const id=Math.max(0,...products.map(p=>Number(p.id)||0))+1;products.push({id,name:'New product',category:'Akrilik',price:95000,badge:'',shape:'arch',flower:'✿',title:'For you',caption:'with love',desc:'Deskripsi produk baru.'})}else if(kind==='article'){articles.push({tag:'Inspiration · 3 min read',title:'New story title.',desc:'Tulis ringkasan artikel di sini.',symbol:'♡',petal:'✿'})}else if(kind==='review'){reviews.push({quote:'Tulis pengalaman pelanggan di sini.',name:'Nama pelanggan',context:'Jenis pesanan'})}else if(kind==='gallery'){gallery.push({label:'New gallery moment',symbol:'✧',bg:'#eee5d7'})}persistRecords();window.renderAdminDashboard('settings');return}
      const del=e.target.closest('[data-delete-record]');if(del){const kind=del.dataset.deleteRecord,id=del.dataset.recordId;if(!confirm('Hapus konten ini dari website?'))return;if(kind==='product')products.splice(products.findIndex(p=>String(p.id)===String(id)),1);if(kind==='article')articles.splice(Number(id),1);if(kind==='review')reviews.splice(Number(id),1);if(kind==='gallery')gallery.splice(Number(id),1);persistRecords();window.renderAdminDashboard('settings')}
    });
    form.addEventListener('submit',()=>{
      form.querySelectorAll('[data-record-field]').forEach(el=>{const id=el.dataset.recordId,field=el.dataset.recordField;let value=el.value;if(el.type==='number')value=Number(value||0);const kind=el.closest('[data-add-record]');const record=el.closest('.dys-content-record');if(!record)return;const group=record.closest('.dys-setting-body')?.parentElement?.querySelector('summary')?.textContent||'';if(group.includes('Katalog produk')){const p=products.find(x=>String(x.id)===String(id));if(p)p[field]=value}else if(group.includes('Artikel journal')){if(articles[id])articles[id][field]=value}else if(group.includes('Testimoni pelanggan')){if(reviews[id])reviews[id][field]=value}else if(group.includes('Galeri foto')){if(gallery[id])gallery[id][field]=value}});
      persistRecords();setTimeout(()=>{if(typeof renderProducts==='function')renderProducts();if(typeof renderArticles==='function')renderArticles();window.renderReviews();window.renderGallery();},0);
    });
  }
  function persistRecords(){try{localStorage.setItem('dys_products_data',JSON.stringify(products));localStorage.setItem('dys_articles_data',JSON.stringify(articles));localStorage.setItem('dys_reviews_data',JSON.stringify(reviews));localStorage.setItem('dys_gallery_data',JSON.stringify(gallery))}catch(e){if(typeof toast==='function')toast('Penyimpanan browser penuh.');}}
  const base=window.renderAdminDashboard;
  window.renderAdminDashboard=function(page){base(page);if(page==='settings'){const form=document.getElementById('dysFullSettingsForm');if(form)buildRecordEditors(form)}};
  // The enhancement script runs after the router; render the correct monitoring tab on direct #/admin entry too.
  const route=(location.hash||'').replace(/^#\/?/,'').split('?')[0].toLowerCase();
  if(route==='admin')window.renderAdminDashboard('dashboard');
})();
