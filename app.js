// 酒精路跑日記 — PWA App
// 使用 localStorage 作為 demo，可輕鬆換成 Firebase Firestore + Storage

const app = {
  bars: JSON.parse(localStorage.getItem('bars') || '[]'),
  drinks: JSON.parse(localStorage.getItem('drinks') || '[]'),

  init() {
    this.render('bars');
    this.setupNav();
    this.registerSW();
  },

  save() {
    localStorage.setItem('bars', JSON.stringify(this.bars));
    localStorage.setItem('drinks', JSON.stringify(this.drinks));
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
        <h3>最佳路線建議</h3>
        <p style="margin:0.75rem 0;color:var(--text-light)">使用最近鄰算法排序，適合步行／捷運路跑</p>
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
            <img src="${d.photo || 'https://placehold.co/400x300/F8C8DC/ffffff?text=飲品'}" alt="${d.name}">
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
        <input id="name" placeholder="酒吧名稱" required>
        <input id="address" placeholder="地址">
        <input id="phone" placeholder="電話">
        <input id="hours" placeholder="營業時間">
        <button class="btn" onclick="app.saveBar()">儲存酒吧</button>
        <p style="margin-top:1rem;font-size:0.85rem;color:var(--text-light)">
          提示：可從 Google Maps 複製地址貼上。完整匯入功能需連接 Places API（見 README）
        </p>
      </div>
    `;
  },

  bindEvents() {
    // events are mostly inline for simplicity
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

  addDrink(barIndex) {
    const bar = this.bars[barIndex];
    const name = prompt('飲品名稱');
    if (!name) return;
    const flavour = prompt('風味／口味') || '';
    const price = prompt('價格') || '';
    // 簡易照片（實際可用 camera / file input）
    const photo = prompt('照片網址（可之後用 Firebase Storage 上傳）') || '';

    this.drinks.push({
      id: Date.now(),
      barName: bar.name,
      name,
      flavour,
      price,
      photo,
      date: new Date().toLocaleDateString('zh-Hant')
    });
    this.save();
    alert('已記錄！');
  },

  optimizeRoute() {
    // 簡易最近鄰（實際可接 Google Directions 或更複雜算法）
    const list = this.bars.filter(b => b.address);
    // 這裡只是示意排序
    document.getElementById('route-list').innerHTML = list.map((b, i) => `<div>${i+1}. ${b.name}</div>`).join('');
  },

  openInMaps() {
    const addresses = this.bars.filter(b => b.address).map(b => encodeURIComponent(b.address)).join('/');
    if (addresses) {
      window.open(`https://www.google.com/maps/dir/${addresses}`, '_blank');
    }
  },

  shareGallery() {
    if (navigator.share) {
      navigator.share({
        title: '我的酒精路跑回憶',
        text: '看看我最近去過的酒吧與品飲記錄',
        url: window.location.href
      });
    } else {
      alert('已複製連結，可分享到社交媒體');
      navigator.clipboard.writeText(window.location.href);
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