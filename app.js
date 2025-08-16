// Concept Kits Lab — localStorage app
(function(){
  const $$ = (sel,root=document)=>root.querySelector(sel);
  const $$$ = (sel,root=document)=>Array.from(root.querySelectorAll(sel));
  const storeKey = 'concept-kits.v1';

  const els = {
    form: $$('#kit-form'),
    id: $$('#kit-id'),
    country: $$('#country'),
    team: $$('#team'),
    theme: $$('#theme'),
    symbols: $$('#symbols'),
    palette: $$('#palette'),
    style: $$('#style'),
    pattern: $$('#pattern'),
    cut: $$('#cut'),
    sponsor: $$('#sponsor'),
    notes: $$('#notes'),
    imageUrl: $$('#imageUrl'),
    prompt: $$('#prompt'),
    generate: $$('#btn-generate'),
    copy: $$('#btn-copy'),
    download: $$('#btn-download'),
    newBtn: $$('#btn-new'),
    exportJson: $$('#btn-export-json'),
    importJson: $$('#input-import-json'),
    grid: $$('#grid'),
    empty: $$('#empty'),
    search: $$('#search'),
    filterCountry: $$('#filter-country'),
    filterColor: $$('#filter-color'),
    clearFilters: $$('#btn-clear-filters'),
    cardTpl: $$('#card-template')
  };

  // Utilities
  function uid(){ return crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now() + '-' + Math.random().toString(16).slice(2); }
  function nowISO(){ return new Date().toISOString(); }
  function saveAll(list){ localStorage.setItem(storeKey, JSON.stringify(list)); }
  function loadAll(){ try{ return JSON.parse(localStorage.getItem(storeKey)||'[]'); } catch(e){ return []; } }
  function download(filename, text){
    const blob = new Blob([text], {type:'text/plain;charset=utf-8'});
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    setTimeout(()=>{ URL.revokeObjectURL(link.href); link.remove(); }, 0);
  }
  function copyToClipboard(text){
    navigator.clipboard?.writeText(text).then(()=>toast('Copié !')).catch(()=>{
      // fallback
      const t=document.createElement('textarea'); t.value=text; document.body.appendChild(t); t.select();
      try{ document.execCommand('copy'); toast('Copié !'); } catch(e){ alert('Impossible de copier automatiquement'); }
      t.remove();
    });
  }
  function toast(msg){
    const el = document.createElement('div');
    el.textContent = msg;
    Object.assign(el.style, {
      position:'fixed',bottom:'16px',left:'50%',transform:'translateX(-50%)',
      background:'#1b2330',color:'#e9eef7',padding:'10px 14px',borderRadius:'10px',
      border:'1px solid #2b3b55',zIndex:9999
    });
    document.body.appendChild(el);
    setTimeout(()=>el.remove(),1500);
  }

  // Prompt generator (English as per user's preference)
  function buildPrompt(d){
    const parts = [];
    const title = [d.country, d.team].filter(Boolean).join(' — ');
    parts.push(`Design a modern football kit concept for ${d.team||'the national team'} of ${d.country}.`);
    if(d.theme) parts.push(`Theme: ${d.theme}.`);
    if(d.symbols) parts.push(`Use symbols/motifs from national identity: ${d.symbols}.`);
    if(d.palette) parts.push(`Color palette: ${d.palette} (balanced, high contrast where needed).`);
    if(d.pattern) parts.push(`Pattern/texture: ${d.pattern}.`);
    if(d.style) parts.push(`Style: ${d.style} — innovative but wearable; no busy clutter.`);
    if(d.cut) parts.push(`Cut & details: ${d.cut}.`);
    if(d.sponsor) parts.push(`Branding/sponsor: ${d.sponsor}.`);
    parts.push("Front/back views if possible, realistic fabric shading, subtle lighting, clean background.");
    parts.push("Avoid national flag clichés unless symbolically integrated. Typography legible. Respect cultural symbols.");
    if(d.notes) parts.push(`Notes: ${d.notes}`);
    return `# ${title || 'Football Kit Concept'}\n` + parts.join(' ');
  }

  // State
  let data = loadAll();

  // Render filters
  function refreshFilters(){
    const countries = Array.from(new Set(data.map(x=>x.country).filter(Boolean))).sort();
    const colors = Array.from(new Set(data.flatMap(x=> (x.palette||'').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean)))).sort();
    els.filterCountry.innerHTML = '<option value="">Tous les pays</option>' + countries.map(c=>`<option>${c}</option>`).join('');
    els.filterColor.innerHTML = '<option value="">Toutes les couleurs</option>' + colors.map(c=>`<option value="${c}">${c}</option>`).join('');
  }

  // Render grid
  function render(){
    const q = els.search.value.trim().toLowerCase();
    const fCountry = els.filterCountry.value;
    const fColor = els.filterColor.value;

    let list = data.slice().sort((a,b)=> new Date(b.updatedAt||b.createdAt) - new Date(a.updatedAt||a.createdAt));

    if(q){
      list = list.filter(x=> JSON.stringify(x).toLowerCase().includes(q));
    }
    if(fCountry){
      list = list.filter(x=> (x.country||'') === fCountry);
    }
    if(fColor){
      list = list.filter(x=> (x.palette||'').toLowerCase().split(',').map(s=>s.trim()).includes(fColor));
    }

    els.grid.innerHTML='';
    list.forEach(item=>{
      const node = els.cardTpl.content.firstElementChild.cloneNode(true);
      const title = [item.country, item.team].filter(Boolean).join(' — ') || 'Kit Concept';
      $$('.title', node).textContent = title;
      $$('.meta', node).textContent = `${item.theme||'—'} • ${new Date(item.updatedAt||item.createdAt).toLocaleDateString()}`;
      $$('.snippet', node).textContent = (item.prompt||'').replace(/^#.*\n/,'').slice(0,280);
      const img = $$('.thumb', node);
      if(item.imageUrl){
        img.src = item.imageUrl;
        img.alt = title;
        img.onerror = ()=>{ img.src='data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 60"><rect width="100" height="60" fill="%230b111a"/><text x="50" y="35" font-size="10" fill="%2399a2b2" text-anchor="middle">no preview</text></svg>'; };
      } else {
        img.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 60"><rect width="100" height="60" fill="%230b111a"/><text x="50" y="35" font-size="10" fill="%2399a2b2" text-anchor="middle">no preview</text></svg>';
      }

      // actions
      $$('.card-actions', node).addEventListener('click', (e)=>{
        const btn = e.target.closest('button');
        if(!btn) return;
        const action = btn.dataset.action;
        if(action === 'copy'){
          copyToClipboard(item.prompt);
        } else if(action === 'export'){
          const filename = `${(item.country||'kit').toLowerCase().replace(/\s+/g,'-')}-${(item.team||'concept').toLowerCase().replace(/\s+/g,'-')}.txt`;
          download(filename, item.prompt);
        } else if(action === 'edit'){
          loadIntoForm(item);
          window.scrollTo({top:0,behavior:'smooth'});
        } else if(action === 'delete'){
          if(confirm('Supprimer cette fiche ?')){
            data = data.filter(x=>x.id !== item.id);
            saveAll(data);
            refreshFilters();
            render();
            toast('Supprimé');
          }
        }
      });

      els.grid.appendChild(node);
    });

    els.empty.style.display = list.length ? 'none' : 'block';
  }

  function clearForm(){
    els.form.reset();
    els.id.value = '';
    els.prompt.value = '';
  }

  function loadIntoForm(item){
    els.id.value = item.id;
    els.country.value = item.country||'';
    els.team.value = item.team||'';
    els.theme.value = item.theme||'';
    els.symbols.value = item.symbols||'';
    els.palette.value = item.palette||'';
    els.style.value = item.style||'';
    els.pattern.value = item.pattern||'';
    els.cut.value = item.cut||'';
    els.sponsor.value = item.sponsor||'';
    els.notes.value = item.notes||'';
    els.imageUrl.value = item.imageUrl||'';
    els.prompt.value = item.prompt||'';
  }

  // Events
  els.generate.addEventListener('click', ()=>{
    const d = {
      country: els.country.value.trim(),
      team: els.team.value.trim(),
      theme: els.theme.value.trim(),
      symbols: els.symbols.value.trim(),
      palette: els.palette.value.trim(),
      style: els.style.value.trim(),
      pattern: els.pattern.value.trim(),
      cut: els.cut.value.trim(),
      sponsor: els.sponsor.value.trim(),
      notes: els.notes.value.trim()
    };
    els.prompt.value = buildPrompt(d);
    toast('Prompt généré');
  });

  els.copy.addEventListener('click', ()=>{
    if(!els.prompt.value) return;
    copyToClipboard(els.prompt.value);
  });

  els.download.addEventListener('click', ()=>{
    if(!els.prompt.value) return;
    const f = (els.country.value||'kit').toLowerCase().replace(/\s+/g,'-') + '-' + (els.team.value||'concept').toLowerCase().replace(/\s+/g,'-') + '.txt';
    download(f, els.prompt.value);
  });

  els.form.addEventListener('submit', (e)=>{
    e.preventDefault();
    const item = {
      id: els.id.value || uid(),
      country: els.country.value.trim(),
      team: els.team.value.trim(),
      theme: els.theme.value.trim(),
      symbols: els.symbols.value.trim(),
      palette: els.palette.value.trim(),
      style: els.style.value.trim(),
      pattern: els.pattern.value.trim(),
      cut: els.cut.value.trim(),
      sponsor: els.sponsor.value.trim(),
      notes: els.notes.value.trim(),
      imageUrl: els.imageUrl.value.trim(),
      prompt: els.prompt.value.trim(),
      createdAt: els.id.value ? undefined : nowISO(),
      updatedAt: nowISO()
    };
    if(!item.prompt){
      alert('Génère le prompt ou écris-en un avant d\'enregistrer.');
      return;
    }
    // Create or update
    const idx = data.findIndex(x=>x.id===item.id);
    if(idx>=0){
      item.createdAt = data[idx].createdAt || nowISO();
      data[idx] = item;
      toast('Mise à jour');
    } else {
      data.push(item);
      toast('Enregistré');
    }
    saveAll(data);
    refreshFilters();
    render();
    clearForm();
  });

  els.newBtn.addEventListener('click', ()=>{
    clearForm();
    els.country.focus();
  });

  els.search.addEventListener('input', render);
  els.filterCountry.addEventListener('change', render);
  els.filterColor.addEventListener('change', render);
  els.clearFilters.addEventListener('click', ()=>{
    els.search.value = '';
    els.filterCountry.value = '';
    els.filterColor.value = '';
    render();
  });

  // Export / Import JSON
  els.exportJson.addEventListener('click', ()=>{
    download('concept-kits.json', JSON.stringify(data, null, 2));
  });
  els.importJson.addEventListener('change', async (e)=>{
    const file = e.target.files?.[0];
    if(!file) return;
    const text = await file.text();
    try{
      const incoming = JSON.parse(text);
      if(!Array.isArray(incoming)) throw new Error('Format invalide');
      // merge by id or title hash
      const byId = new Map(data.map(x=>[x.id,x]));
      incoming.forEach(x=>{
        if(!x.id) x.id = uid();
        x.createdAt = x.createdAt || nowISO();
        x.updatedAt = nowISO();
        byId.set(x.id, x);
      });
      data = Array.from(byId.values());
      saveAll(data);
      refreshFilters();
      render();
      toast('Import réussi');
    } catch(err){
      alert('Import échoué: ' + err.message);
    } finally {
      e.target.value = '';
    }
  });

  // init
  refreshFilters();
  render();
})();