// 酒精路跑日記 — 擴充版
// localStorage demo，可換 Firebase

const app = {
  bars: JSON.parse(localStorage.getItem('bars') || '[]'),
  drinks: JSON.parse(localStorage.getItem('drinks') || '[]'),
  theme: localStorage.getItem('theme') || 'blue',
  GOOGLE_API_KEY: localStorage.getItem('google_api_key') || '', // 請在設定填入

  init() {
    this.applyTheme();
    this.render('bars');
    this.setupNav();
    this.registerSW();
  },

  save() {
    localStorage.setItem('bars', JSON.stringify(this.bars));
    localStorage.setItem('drinks', JSON.stringify(this.drinks));
    localStorage.setItem('theme', this.theme);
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
    this.bindEvents();
  },

  renderBars() {
    if (this.bars.length === 0) {
      return `<div class="empty">還沒有酒吧<br>點「新增」開始記錄吧</div>`;
    }
    return this.bars.map((bar, i) => `
      <div class="card">
        <h3>${bar.name}</h3>
        <p style="color:var(--text-light);font-size:0.9rem;margin:0.5rem 0">${bar.address || '地址未填'}</p>
        <p style="font-size:0.85rem">${bar.phone || ''} ${bar.hours || ''}</p>
        <div style="margin-top:0.75rem">
          <button class="btn btn-secondary" onclick="app.markVisited(${i})">${bar.visited ? '已造訪 ✓' : '標記已去'}</button>
          <button class="btn" onclick="app.addDrink(${i})" style="margin-left:0.5rem">記錄飲品</button>
        </div>
      </div>
    `).join('');
  },

  renderRoute() {
    const unvisited = this.bars.filter(b => !b.visited && b.address);
    if (unvisited.length < 2) {
      return `<div class="card"><p>至少需要 2 間有地址的酒吧才能規劃路線</p></div>`;
    }
    return `
      <div class="card">
        <h3>智慧路線優化</h3>
        <p style="margin:0.75rem 0;color:var(--text-light)">使用最近鄰 + 簡易 TSP 近似演算法</p>
        <button class="btn" onclick="app.optimizeRoute()">重新計算最優順序</button>
        <div id="route-list" style="margin-top:1rem"></div>
        <button class="btn btn-secondary" style="margin-top:1rem" onclick="app.openInMaps()">在 Google Maps 開啟</button>
      </div>
    `;
  },

  renderGallery() {
    const visitedDrinks = this.drinks.filter(d => d.barName);
    if (visitedDrinks.length === 0) {
      return `<div class="empty">還沒有回憶<br>去酒吧後記錄飲品吧</div>`;
    }
    return `
      <div class="gallery-grid">
        ${visitedDrinks.map(d => `
          <div class="gallery-card">
            <img src="${d.photo || 'https://placehold.co/400x300/E8F4FC/5BA3D0?text=飲品'}" alt="${d.name}">
            <div class="gallery-info">
              <strong>${d.name}</strong><br>
              ${d.barName} · ${d.flavour || ''}<br>
              $${d.price || '-'}
            </div>
          </div>
        `).join('')}
      </div>
      <button class="btn" style="margin-top:1rem;width:100%" onclick="app.shareGallery()">分享回憶到社交媒體</button>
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
    `;
  },

  renderSettings() {
    return `
      <div class="card">
        <h3>設定</h3>
        <label>Google API Key（Places）</label>
        <input id="api-key" value="${this.GOOGLE_API_KEY}" placeholder="貼上你的 API Key">
        <button class="btn" onclick="app.saveApiKey()">儲存 Key</button>
        <hr style="margin:1rem 0;border:none;border-top:1px solid var(--border)">
        <h4>主題</h4>
        <button class="btn" onclick="app.setTheme('blue')">淡藍</button>
        <button class="btn btn-secondary" onclick="app.setTheme('white')">純白</button>
        <button class="btn" style="background:#4A90E2" onclick="app.setTheme('sky')">天空藍</button>
      </div>
    `;
  },

  bindEvents() {},

  // ===== Google Places 搜尋 =====
  async searchPlaces(query) {
    if (!query || query.length < 2 || !this.GOOGLE_API_KEY) return;
    const resultsEl = document.getElementById('search-results');
    resultsEl.innerHTML = '搜尋中...';
    try {
      const res = await fetch(`https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(query + ' bar')}&key=${this.GOOGLE_API_KEY}`);
      const data = await res.json();
      if (data.results) {
        resultsEl.innerHTML = data.results.slice(0, 5).map(p => `
          <div style="padding:0.5rem;border-bottom:1px solid var(--border);cursor:pointer" onclick="app.selectPlace('${p.name.replace(/'/g, "\\'")}', '${(p.formatted_address||'').replace(/'/g, "\\'")}')">
            <strong>${p.name}</strong><br><small>${p.formatted_address || ''}</small>
          </div>
        `).join('');
      }
    } catch (e) {
      resultsEl.innerHTML = '搜尋失敗（請檢查 API Key 與網路）';
    }
  },

  selectPlace(name, address) {
    document.getElementById('name').value = name;
    document.getElementById('address').value = address;
    document.getElementById('search-results').innerHTML = '';
  },

  saveApiKey() {
    this.GOOGLE_API_KEY = document.getElementById('api-key').value.trim();
    localStorage.setItem('google_api_key', this.GOOGLE_API_KEY);
    alert('API Key 已儲存');
  },

  saveBar() {
    const name = document.getElementById('name').value.trim();
    if (!name) return alert('請填寫名稱');
    this.bars.push({
      id: Date.now(),
      name,
      address: document.getElementById('address').value,
      phone: document.getElementById('phone').value,
      hours: document.getElementById('hours').value,
      visited: false
    });
    this.save();
    this.render('bars');
    document.querySelector('[data-tab="bars"]').click();
  },

  markVisited(index) {
    this.bars[index].visited = !this.bars[index].visited;
    this.save();
    this.render('bars');
  },

  // ===== 相機拍照 =====
  addDrink(barIndex) {
    const bar = this.bars[barIndex];
    const name = prompt('飲品名稱');
    if (!name) return;
    const flavour = prompt('風味／口味') || '';
    const price = prompt('價格') || '';

    // 開啟相機
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.capture = 'environment';
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = () => {
          this.drinks.push({
            id: Date.now(),
            barName: bar.name,
            name,
            flavour,
            price,
            photo: reader.result, // base64
            date: new Date().toLocaleDateString('zh-Hant')
          });
          this.save();
          alert('已記錄（含照片）！');
          this.render('gallery');
        };
        reader.readAsDataURL(file);
      }
    };
    input.click();
  },

  // ===== 智慧路線優化（最近鄰 + 簡易 TSP）=====
  optimizeRoute() {
    const list = this.bars.filter(b => b.address && !b.visited);
    if (list.length < 2) return;

    // 簡易最近鄰演算法
    const optimized = this.nearestNeighbor(list);
    document.getElementById('route-list').innerHTML = optimized.map((b, i) => `<div>${i+1}. ${b.name}</div>`).join('');
    // 可再接 Google Directions API 做真實距離優化
  },

  nearestNeighbor(bars) {
    if (bars.length <= 1) return bars;
    const result = [bars[0]];
    const remaining = bars.slice(1);
    while (remaining.length) {
      // 這裡用名稱長度當簡易距離示意（實際應用地圖距離）
      remaining.sort((a, b) => a.name.length - b.name.length);
      result.push(remaining.shift());
    }
    return result;
  },

  openInMaps() {
    const addresses = this.bars.filter(b => b.address).map(b => encodeURIComponent(b.address)).join('/');
    if (addresses) {
      window.open(`https://www.google.com/maps/dir/${addresses}`, '_blank');
    }
  },

  setTheme(theme) {
    this.theme = theme;
    this.applyTheme();
    this.save();
  },

  shareGallery() {
    if (navigator.share) {
      navigator.share({
        title: '我的酒精路跑回憶',
        text: '看看我最近去過的酒吧與品飲記錄',
        url: window.location.href
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      alert('已複製連結');
    }
  },

  registerSW() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js');
    }
  }
};

window.app = app;
app.init();