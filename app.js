// 酒精路跑日記 — Firestore + Storage 版
const app = {
  bars: [],
  drinks: [],
  theme: localStorage.getItem('theme') || 'blue',
  GOOGLE_API_KEY: localStorage.getItem('google_api_key') || 'AIzaSyC_QEtGRmjhysPWMr_Ex7DxXvZM51dU2po',
  db: null,
  storage: null,
  ready: false,
  placesService: null,

  firebaseConfig: {
    apiKey: "AIzaSyAZ2GXfNcaQbeOFUW9NavQJlDDPTwLy2vM",
    authDomain: "bar-trail-ff1d2.firebaseapp.com",
    projectId: "bar-trail-ff1d2",
    storageBucket: "bar-trail-ff1d2.firebasestorage.app",
    messagingSenderId: "475597418401",
    appId: "1:475597418401:web:a86d3af111b6044193e5e0"
  },

  async init() {
    this.applyTheme();
    this.setupNav();
    this.registerSW();

    if (typeof firebase === 'undefined') {
      console.error('Firebase SDK 未載入');
      this.render('bars');
      return;
    }

    try {
      firebase.initializeApp(this.firebaseConfig);
      this.db = firebase.firestore();
      this.storage = firebase.storage();
      await this.loadData();
      this.ready = true;
    } catch (e) {
      console.error('Firebase 初始化失敗', e);
    }
    this.render('bars');
  },

  initGoogleMaps() {
    if (window.google && google.maps && google.maps.places) {
      this.placesService = new google.maps.places.PlacesService(document.createElement('div'));
    }
  },

  async loadData() {
    try {
      const barsSnap = await this.db.collection('bars').get();
      this.bars = barsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      const drinksSnap = await this.db.collection('drinks').get();
      this.drinks = drinksSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (e) {
      console.error('讀取資料失敗', e);
    }
  },

  applyTheme() {
    document.documentElement.setAttribute('data-theme', this.theme);
  },

  setupNav() {
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.render(btn.dataset.tab);
      });
    });
  },

  render(tab) {
    const content = document.getElementById('content');
    switch(tab) {
      case 'bars': content.innerHTML = this.renderBars(); break;
      case 'route': content.innerHTML = this.renderRoute(); break;
      case 'gallery': content.innerHTML = this.renderGallery(); break;
      case 'add': content.innerHTML = this.renderAdd(); break;
      case 'settings': content.innerHTML = this.renderSettings(); break;
    }
  },

  renderBars() {
    if (!this.ready && this.bars.length === 0) return `<div class="empty">載入中...</div>`;
    if (this.bars.length === 0) return `<div class="empty">還沒有酒吧<br>點「新增」開始記錄吧</div>`;
    return this.bars.map(bar => `
      <div class="card">
        <h3>${bar.name}</h3>
        <p style="color:var(--text-light);font-size:0.9rem;margin:0.5rem 0">${bar.address || '地址未填'}</p>
        <div style="margin-top:0.75rem">
          <button class="btn btn-secondary" onclick="app.markVisited('${bar.id}')">${bar.visited ? '已造訪 ✓' : '標記已去'}</button>
          <button class="btn" onclick="app.addDrink('${bar.id}')" style="margin-left:0.5rem">記錄飲品</button>
        </div>
      </div>
    `).join('');
  },

  renderRoute() {
    const unvisited = this.bars.filter(b => !b.visited && b.address);
    if (unvisited.length < 2) return `<div class="card"><p>至少需要 2 間有地址的酒吧才能規劃路線</p></div>`;
    return `
      <div class="card">
        <h3>智慧路線優化</h3>
        <button class="btn" onclick="app.optimizeRoute()">重新計算最優順序</button>
        <div id="route-list" style="margin-top:1rem"></div>
        <button class="btn btn-secondary" style="margin-top:1rem" onclick="app.openInMaps()">在 Google Maps 開啟</button>
      </div>
    `;
  },

  renderGallery() {
    const visitedDrinks = this.drinks.filter(d => d.barName);
    if (visitedDrinks.length === 0) return `<div class="empty">還沒有回憶<br>去酒吧後記錄飲品吧</div>`;
    return `
      <div class="gallery-grid">
        ${visitedDrinks.map(d => `
          <div class="gallery-card">
            <img src="${d.photo || 'https://placehold.co/400x300/E8F4FC/5BA3D0?text=飲品'}" alt="${d.name}">
            <div class="gallery-info">
              <strong>${d.name}</strong><br>
              ${d.barName}<br>
              $${d.price || '-'}
            </div>
          </div>
        `).join('')}
      </div>
      <button class="btn" style="margin-top:1rem;width:100%" onclick="app.shareGallery()">分享</button>
    `;
  },

  renderAdd() {
    return `
      <div class="card">
        <h3>新增酒吧</h3>
        <input id="search" placeholder="用 Google Places 搜尋酒吧..." oninput="app.searchPlaces(this.value)">
        <div id="search-results" style="margin-bottom:1rem;"></div>
        <hr style="margin:1rem 0;border:none;border-top:1px solid var(--border)">
        <input id="name" placeholder="酒吧名稱">
        <input id="address" placeholder="地址">
        <input id="phone" placeholder="電話">
        <input id="hours" placeholder="營業時間">
        <button class="btn" onclick="app.saveBar()">手動儲存</button>
      </div>
      <div class="card">
        <h3>一鍵匯入 Google Takeout</h3>
        <p style="font-size:0.85rem;color:var(--text-light);margin-bottom:0.75rem">上傳 Saved Places.json 或清單 CSV</p>
        <input type="file" id="takeout-file" accept=".json,.csv" onchange="app.importTakeout(this)">
        <div id="import-status" style="margin-top:0.5rem;font-size:0.85rem;"></div>
      </div>
    `;
  },

  renderSettings() {
    return `
      <div class="card">
        <h3>設定</h3>
        <label>Google API Key（Places）</label>
        <div class="password-wrap">
          <input id="api-key" type="password" value="${this.GOOGLE_API_KEY}" placeholder="貼上你的 API Key">
          <button class="eye-btn" onclick="app.toggleApiKey()" title="顯示/隱藏">
            <svg id="eye-icon" viewBox="0 0 24 24" width="20" height="20"><path fill="currentColor" d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/></svg>
          </button>
        </div>
        <button class="btn" onclick="app.saveApiKey()">儲存</button>
        <hr style="margin:1rem 0;border:none;border-top:1px solid var(--border)">
        <h4>主題</h4>
        <button class="btn" onclick="app.setTheme('blue')">淡藍</button>
        <button class="btn btn-secondary" onclick="app.setTheme('white')">純白</button>
        <button class="btn" style="background:#4A90E2" onclick="app.setTheme('sky')">天空藍</button>
      </div>
    `;
  },

  async searchPlaces(query) {
    if (!query || query.length < 2) return;
    const resultsEl = document.getElementById('search-results');
    resultsEl.innerHTML = '搜尋中...';

    if (!this.placesService) {
      resultsEl.innerHTML = 'Google Maps 尚未載入，請稍候再試';
      return;
    }

    const request = {
      query: query + ' bar'
    };

    this.placesService.textSearch(request, (results, status) => {
      if (status === google.maps.places.PlacesServiceStatus.OK && results) {
        resultsEl.innerHTML = results.slice(0, 5).map(p => `
          <div style="padding:0.5rem;border-bottom:1px solid var(--border);cursor:pointer" onclick="app.selectPlace('${p.name.replace(/'/g, "\\'")}', '${(p.formatted_address||'').replace(/'/g, "\\'")}')">
            <strong>${p.name}</strong><br><small>${p.formatted_address || ''}</small>
          </div>
        `).join('');
      } else {
        resultsEl.innerHTML = '找不到結果或搜尋失敗';
      }
    });
  },

  async importTakeout(input) {
    const file = input.files[0];
    if (!file) return;
    const status = document.getElementById('import-status');
    status.textContent = '讀取中...';
    try {
      const text = await file.text();
      let places = [];
      if (file.name.endsWith('.json')) {
        const data = JSON.parse(text);
        places = (data.features || data.places || []).map(p => ({
          name: p.properties?.name || p.name || '未命名',
          address: p.properties?.address || p.address || '',
          phone: p.properties?.phone || ''
        })).filter(p => p.name && p.name !== '未命名');
      } else if (file.name.endsWith('.csv')) {
        const lines = text.split('\n').slice(1);
        places = lines.map(line => {
          const [name, address] = line.split(',').map(s => s?.trim().replace(/^"|"$/g, ''));
          return name ? { name, address: address || '' } : null;
        }).filter(Boolean);
      }
      if (places.length === 0) { status.textContent = '找不到可匯入的地點'; return; }
      status.textContent = `找到 ${places.length} 個地點，正在匯入...`;
      let imported = 0;
      for (const p of places) {
        if (this.bars.some(b => b.name === p.name)) continue;
        const data = { name: p.name, address: p.address, phone: p.phone || '', hours: '', visited: false, createdAt: firebase.firestore.FieldValue.serverTimestamp() };
        const docRef = await this.db.collection('bars').add(data);
        this.bars.push({ id: docRef.id, ...data });
        imported++;
      }
      status.textContent = `成功匯入 ${imported} 間酒吧！`;
      setTimeout(() => this.render('bars'), 800);
    } catch (e) {
      status.textContent = '匯入失敗：' + e.message;
    }
    input.value = '';
  },

  selectPlace(name, address) {
    document.getElementById('name').value = name;
    document.getElementById('address').value = address;
    document.getElementById('search-results').innerHTML = '';
  },

  toggleApiKey() {
    const input = document.getElementById('api-key');
    const icon = document.getElementById('eye-icon');
    if (input.type === 'password') {
      input.type = 'text';
      icon.innerHTML = '<path fill="currentColor" d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78l3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z"/>';
    } else {
      input.type = 'password';
      icon.innerHTML = '<path fill="currentColor" d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/>';
    }
  },

  saveApiKey() {
    this.GOOGLE_API_KEY = document.getElementById('api-key').value.trim();
    localStorage.setItem('google_api_key', this.GOOGLE_API_KEY);
    alert('API Key 已儲存');
  },

  async saveBar() {
    const name = document.getElementById('name').value.trim();
    if (!name) return alert('請填寫名稱');
    if (!this.db) return alert('Firestore 未連線');
    const data = {
      name,
      address: document.getElementById('address').value,
      phone: document.getElementById('phone').value,
      hours: document.getElementById('hours').value,
      visited: false,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    try {
      const docRef = await this.db.collection('bars').add(data);
      this.bars.push({ id: docRef.id, ...data });
      this.render('bars');
      document.querySelector('[data-tab="bars"]').click();
    } catch (e) {
      alert('儲存失敗：' + e.message);
    }
  },

  async markVisited(id) {
    const bar = this.bars.find(b => b.id === id);
    if (!bar || !this.db) return;
    const newVal = !bar.visited;
    try {
      await this.db.collection('bars').doc(id).update({ visited: newVal });
      bar.visited = newVal;
      this.render('bars');
    } catch (e) {
      alert('更新失敗');
    }
  },

  async addDrink(barId) {
    const bar = this.bars.find(b => b.id === barId);
    if (!bar) return;
    const name = prompt('飲品名稱');
    if (!name) return;
    const flavour = prompt('風味／口味') || '';
    const price = prompt('價格') || '';
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.capture = 'environment';
    input.onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const fileName = `drinks/${Date.now()}_${file.name}`;
        const storageRef = this.storage.ref(fileName);
        const snapshot = await storageRef.put(file);
        const photoURL = await snapshot.ref.getDownloadURL();
        const data = { barName: bar.name, name, flavour, price, photo: photoURL, date: new Date().toLocaleDateString('zh-Hant'), createdAt: firebase.firestore.FieldValue.serverTimestamp() };
        const docRef = await this.db.collection('drinks').add(data);
        this.drinks.push({ id: docRef.id, ...data });
        alert('已記錄！');
        this.render('gallery');
      } catch (err) {
        alert('上傳失敗：' + err.message);
      }
    };
    input.click();
  },

  optimizeRoute() {
    const list = this.bars.filter(b => b.address && !b.visited);
    if (list.length < 2) return;
    const optimized = this.nearestNeighbor(list);
    document.getElementById('route-list').innerHTML = optimized.map((b, i) => `<div>${i+1}. ${b.name}</div>`).join('');
  },

  nearestNeighbor(bars) {
    if (bars.length <= 1) return bars;
    const result = [bars[0]];
    const remaining = bars.slice(1);
    while (remaining.length) {
      remaining.sort((a, b) => a.name.length - b.name.length);
      result.push(remaining.shift());
    }
    return result;
  },

  openInMaps() {
    const addresses = this.bars.filter(b => b.address).map(b => encodeURIComponent(b.address)).join('/');
    if (addresses) window.open(`https://www.google.com/maps/dir/${addresses}`, '_blank');
  },

  setTheme(theme) {
    this.theme = theme;
    this.applyTheme();
    localStorage.setItem('theme', theme);
  },

  shareGallery() {
    if (navigator.share) {
      navigator.share({ title: '我的酒精路跑回憶', text: '看看我最近去過的酒吧', url: window.location.href });
    } else {
      navigator.clipboard.writeText(window.location.href);
      alert('已複製連結');
    }
  },

  registerSW() {
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js');
  }
};

window.app = app;
window.initGoogleMaps = () => app.initGoogleMaps();
app.init();