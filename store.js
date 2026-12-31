// 소원 저장소. DB_URL이 있으면 모두가 함께 쓰고, 없으면 이 기기(localStorage)에만 저장한다.
const Store = (() => {
  const KEY = 'wishboard.v2', url = DB_URL.replace(/\/+$/, ''), shared = !!url;
  let mem = { wishes: [], liked: {}, keys: {}, hidden: {}, next: 1, adm: '' };
  try { localStorage.removeItem('wishboard.v1'); mem = { ...mem, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch {} };
  if (!shared) {
    const view = w => ({ ...w, likes: mem.liked[w.id] ? 1 : 0, liked: !!mem.liked[w.id], mine: true });
    return {
      shared, all: async () => mem.wishes.map(view), next: () => mem.next,
      add: async (text, name) => { const w = { id: 'w' + Date.now(), no: mem.next++, text, name }; mem.wishes.unshift(w); save(); return view(w); },
      like: async w => { mem.liked[w.id] = !w.liked; save(); return view(w); },
      remove: async id => { mem.wishes = mem.wishes.filter(w => w.id !== id); delete mem.liked[id]; save(); },
      report: async () => {}, admin: () => false, setAdmin: async () => false,
    };
  }
  const call = async (path, method = 'GET', body) => {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 10000);
    try {
      const r = await fetch(url + path, { method, signal: stop.signal, body: body === undefined ? undefined : JSON.stringify(body) });
      if (!r.ok) throw Object.assign(new Error('db ' + r.status), { status: r.status });
      return await r.json();
    } finally { clearTimeout(t); }
  };
  const rand = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
  const view = (id, w) => ({ id, no: w.no, text: String(w.t), name: String(w.n), at: w.at, likes: w.likes || 0, liked: !!mem.liked[id], mine: !!mem.keys[id] });
  let cache = [], when = 0, count = 0;
  const bump = async (id, field, d) => { // 여러 명이 동시에 눌러도 하나씩 더해진다
    await call(`/wishes/${id}/${field}.json`, 'PUT', { '.sv': { increment: d } });
  };
  return {
    shared, next: () => count + 1,
    all: async fresh => {
      if (fresh || Date.now() - when > 20000) {
        const [ws, c] = await Promise.all([call('/wishes.json?orderBy=%22at%22&limitToLast=300'), call('/count.json')]);
        count = c || 0; when = Date.now();
        cache = Object.entries(ws || {}).filter(([id, w]) => w && w.t && !mem.hidden[id] && (mem.adm || mem.keys[id] || (w.reports || 0) < 3)).map(([id, w]) => view(id, w)).sort((a, b) => b.at - a.at);
      }
      return cache.map(w => ({ ...w }));
    },
    add: async (text, name) => {
      const id = Date.now().toString(36) + rand(5), key = rand(16);
      for (let i = 0; ; i++) {
        const no = ((await call('/count.json')) || 0) + 1;
        try { await call('/.json', 'PATCH', { [`wishes/${id}`]: { t: text, n: name, no, at: { '.sv': 'timestamp' } }, count: no, [`keys/${id}`]: key }); }
        catch (e) { if (e.status === 401 && i < 4) { await new Promise(r => setTimeout(r, 150 + Math.random() * 400)); continue; } throw e; }
        mem.keys[id] = key; save(); when = 0; count = no;
        return view(id, { t: text, n: name, no, at: Date.now() });
      }
    },
    like: async w => {
      const on = !mem.liked[w.id]; await bump(w.id, 'likes', on ? 1 : -1);
      if (on) mem.liked[w.id] = 1; else delete mem.liked[w.id]; save();
      const c = cache.find(q => q.id === w.id); if (c) { c.liked = on; c.likes = Math.max(0, c.likes + (on ? 1 : -1)); }
      return { ...w, liked: on, likes: Math.max(0, w.likes + (on ? 1 : -1)) };
    },
    remove: async id => {
      await call('/.json', 'PATCH', { [`wishes/${id}`]: null, [`del/${id}`]: mem.keys[id] || mem.adm });
      delete mem.keys[id]; save(); when = 0;
    },
    report: async id => { await bump(id, 'reports', 1); mem.hidden[id] = 1; save(); when = 0; },
    admin: () => !!mem.adm, 
    // 암호가 맞는지는 Firebase 규칙이 판단한다. 맞을 때만 이 쓰기가 통과하므로, 통과한 뒤에만 관리 기능을 켠다
    setAdmin: async s => {
      if (s) {
        try { await call(`/del/check-${rand(8)}.json`, 'PUT', s); }
        catch (e) { if (e.status === 401) return false; throw e; }
      }
      mem.adm = s; delete mem.admin; save(); when = 0; return true;
    },
  };
})();
