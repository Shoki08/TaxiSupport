// アプリケーション状態
let rides = [];
let editingId = null;
let currentTab = 'list';

// DOM要素
const elements = {
  // タブ
  listTab: document.getElementById('listTab'),
  searchTab: document.getElementById('searchTab'),
  
  // ボタン
  addBtn: document.getElementById('addBtn'),
  cancelBtn: document.getElementById('cancelBtn'),
  exportBtn: document.getElementById('exportBtn'),
  importFile: document.getElementById('importFile'),
  submitBtn: document.getElementById('submitBtn'),
  
  // コンテナ
  formContainer: document.getElementById('formContainer'),
  searchContainer: document.getElementById('searchContainer'),
  ridesList: document.getElementById('ridesList'),
  statsContainer: document.getElementById('statsContainer'),
  
  // フォーム要素
  rideForm: document.getElementById('rideForm'),
  formTitle: document.getElementById('formTitle'),
  pickupLocation: document.getElementById('pickupLocation'),
  dropoffLocation: document.getElementById('dropoffLocation'),
  rideDate: document.getElementById('rideDate'),
  pickupTime: document.getElementById('pickupTime'),
  dropoffTime: document.getElementById('dropoffTime'),
  durationDisplay: document.getElementById('durationDisplay'),
  durationText: document.getElementById('durationText'),
  
  // 検索
  searchTime: document.getElementById('searchTime'),
  searchResult: document.getElementById('searchResult'),
  
  // 統計
  totalCount: document.getElementById('totalCount'),
  goCount: document.getElementById('goCount'),
  streetCount: document.getElementById('streetCount'),
  
  // iOS プロンプト
  iosPrompt: document.getElementById('ios-install-prompt'),
  closePrompt: document.getElementById('closePrompt')
};

// 初期化
function init() {
  loadRides();
  setupEventListeners();
  setTodayDate();
  showIOSPrompt();
  renderRides();
}

// LocalStorageからデータを読み込み
function loadRides() {
  const saved = localStorage.getItem('taxiRides');
  if (saved) {
    try {
      rides = JSON.parse(saved);
    } catch (e) {
      console.error('データの読み込みに失敗:', e);
      rides = [];
    }
  }
}

// LocalStorageにデータを保存
function saveRides() {
  localStorage.setItem('taxiRides', JSON.stringify(rides));
}

// 今日の日付をセット
function setTodayDate() {
  const today = new Date().toISOString().split('T')[0];
  elements.rideDate.value = today;
}

// イベントリスナーをセットアップ
function setupEventListeners() {
  // タブ切り替え
  elements.listTab.addEventListener('click', () => switchTab('list'));
  elements.searchTab.addEventListener('click', () => switchTab('search'));
  
  // ボタン
  elements.addBtn.addEventListener('click', showForm);
  elements.cancelBtn.addEventListener('click', hideForm);
  elements.exportBtn.addEventListener('click', exportData);
  elements.importFile.addEventListener('change', importData);
  
  // フォーム送信
  elements.rideForm.addEventListener('submit', handleSubmit);
  
  // 時刻変更時に所要時間を計算
  elements.pickupTime.addEventListener('change', updateDuration);
  elements.dropoffTime.addEventListener('change', updateDuration);
  
  // 検索
  elements.searchTime.addEventListener('change', handleSearch);
  
  // iOS プロンプト
  elements.closePrompt.addEventListener('click', () => {
    elements.iosPrompt.classList.remove('show');
  });
}

// タブ切り替え
function switchTab(tab) {
  currentTab = tab;
  
  if (tab === 'list') {
    elements.listTab.classList.add('tab-active');
    elements.listTab.classList.remove('text-gray-600');
    elements.searchTab.classList.remove('tab-active');
    elements.searchTab.classList.add('text-gray-600');
    elements.searchContainer.classList.add('hidden');
    renderRides();
  } else {
    elements.searchTab.classList.add('tab-active');
    elements.searchTab.classList.remove('text-gray-600');
    elements.listTab.classList.remove('tab-active');
    elements.listTab.classList.add('text-gray-600');
    elements.searchContainer.classList.remove('hidden');
    handleSearch();
  }
}

// フォームを表示
function showForm() {
  elements.formContainer.classList.remove('hidden');
  elements.addBtn.classList.add('hidden');
  setTodayDate();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// フォームを非表示
function hideForm() {
  elements.formContainer.classList.add('hidden');
  elements.addBtn.classList.remove('hidden');
  elements.rideForm.reset();
  editingId = null;
  elements.formTitle.textContent = '新しい乗車記録';
  elements.submitBtn.textContent = '登録';
  elements.durationDisplay.classList.add('hidden');
  setTodayDate();
}

// 所要時間を計算して表示
function updateDuration() {
  const pickup = elements.pickupTime.value;
  const dropoff = elements.dropoffTime.value;
  
  if (pickup && dropoff) {
    const duration = calculateDuration(pickup, dropoff);
    elements.durationText.textContent = duration;
    elements.durationDisplay.classList.remove('hidden');
  } else {
    elements.durationDisplay.classList.add('hidden');
  }
}

// 所要時間を計算
function calculateDuration(pickup, dropoff) {
  const [ph, pm] = pickup.split(':').map(Number);
  const [dh, dm] = dropoff.split(':').map(Number);
  const pickupMinutes = ph * 60 + pm;
  const dropoffMinutes = dh * 60 + dm;
  let duration = dropoffMinutes - pickupMinutes;
  if (duration < 0) duration += 24 * 60;
  const hours = Math.floor(duration / 60);
  const minutes = duration % 60;
  return `${hours}時間${minutes}分`;
}

// フォーム送信処理
function handleSubmit(e) {
  e.preventDefault();
  
  const method = document.querySelector('input[name="method"]:checked').value;
  const duration = calculateDuration(elements.pickupTime.value, elements.dropoffTime.value);
  
  const ride = {
    id: editingId || Date.now(),
    pickupLocation: elements.pickupLocation.value,
    dropoffLocation: elements.dropoffLocation.value,
    date: elements.rideDate.value,
    pickupTime: elements.pickupTime.value,
    dropoffTime: elements.dropoffTime.value,
    method: method,
    duration: duration
  };
  
  if (editingId) {
    rides = rides.map(r => r.id === editingId ? ride : r);
  } else {
    rides.push(ride);
  }
  
  saveRides();
  hideForm();
  renderRides();
}

// 編集
function editRide(id) {
  const ride = rides.find(r => r.id === id);
  if (!ride) return;
  
  editingId = id;
  elements.pickupLocation.value = ride.pickupLocation;
  elements.dropoffLocation.value = ride.dropoffLocation;
  elements.rideDate.value = ride.date;
  elements.pickupTime.value = ride.pickupTime;
  elements.dropoffTime.value = ride.dropoffTime;
  document.querySelector(`input[name="method"][value="${ride.method}"]`).checked = true;
  
  elements.formTitle.textContent = '乗車記録を編集';
  elements.submitBtn.textContent = '更新';
  updateDuration();
  showForm();
}

// 削除
function deleteRide(id) {
  if (confirm('この記録を削除しますか?')) {
    rides = rides.filter(r => r.id !== id);
    saveRides();
    renderRides();
  }
}

// 15分幅に丸める
function roundToQuarter(time) {
  const [h, m] = time.split(':').map(Number);
  const totalMinutes = h * 60 + m;
  return Math.floor(totalMinutes / 15) * 15;
}

// 検索処理
function handleSearch() {
  const searchTime = elements.searchTime.value;
  
  if (!searchTime) {
    elements.searchResult.classList.add('hidden');
    renderRides();
    return;
  }
  
  const searchMinutes = roundToQuarter(searchTime);
  const filtered = rides.filter(ride => {
    const rideMinutes = roundToQuarter(ride.pickupTime);
    return rideMinutes === searchMinutes;
  });
  
  elements.searchResult.textContent = `${searchTime} 前後15分の記録を表示中（${filtered.length}件）`;
  elements.searchResult.classList.remove('hidden');
  
  renderRides(filtered);
}

// 乗車記録を描画
function renderRides(ridesToRender = null) {
  const displayRides = ridesToRender || rides;
  
  if (displayRides.length === 0) {
    elements.ridesList.innerHTML = `
      <div class="bg-white rounded-lg shadow p-8 text-center text-gray-500">
        ${currentTab === 'search' && elements.searchTime.value 
          ? '該当する記録がありません' 
          : 'まだ記録がありません。新しい乗車記録を追加してください。'}
      </div>
    `;
    elements.statsContainer.classList.add('hidden');
    return;
  }
  
  // 新しい順にソート
  const sorted = [...displayRides].sort((a, b) => {
    const dateA = new Date(a.date + ' ' + a.pickupTime);
    const dateB = new Date(b.date + ' ' + b.pickupTime);
    return dateB - dateA;
  });
  
  elements.ridesList.innerHTML = sorted.map(ride => createRideCard(ride)).join('');
  
  // 統計を更新
  updateStats(displayRides);
}

// 乗車カードを作成
function createRideCard(ride) {
  const date = new Date(ride.date);
  const dateStr = `${date.getMonth() + 1}/${date.getDate()} (${['日', '月', '火', '水', '木', '金', '土'][date.getDay()]})`;
  const methodClass = ride.method === 'go' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800';
  const methodText = ride.method === 'go' ? 'Go' : '手挙げ';
  
  return `
    <div class="bg-white rounded-lg shadow p-4 hover:shadow-md transition">
      <div class="flex justify-between items-start mb-3">
        <div class="flex-1">
          <div class="flex items-center gap-2 mb-2 flex-wrap">
            <span class="text-xs bg-gray-200 px-2 py-1 rounded">${dateStr}</span>
            <span class="text-xs px-2 py-1 rounded ${methodClass}">${methodText}</span>
          </div>
          <div class="space-y-1">
            <div class="flex items-start gap-2">
              <span class="text-blue-600">📍</span>
              <span class="font-semibold">${ride.pickupLocation}</span>
            </div>
            <div class="flex items-center gap-2 ml-6 text-gray-400">
              <span>↓</span>
            </div>
            <div class="flex items-start gap-2">
              <span class="text-red-600">📍</span>
              <span class="font-semibold">${ride.dropoffLocation}</span>
            </div>
          </div>
        </div>
        <div class="flex gap-2">
          <button onclick="editRide(${ride.id})" class="text-blue-600 hover:bg-blue-50 active:bg-blue-100 p-2 rounded transition">
            ✏️
          </button>
          <button onclick="deleteRide(${ride.id})" class="text-red-600 hover:bg-red-50 active:bg-red-100 p-2 rounded transition">
            🗑️
          </button>
        </div>
      </div>
      <div class="flex items-center gap-4 text-sm text-gray-600 border-t pt-3 flex-wrap">
        <div class="flex items-center gap-1">
          <span>🕐</span>
          <span>${ride.pickupTime} → ${ride.dropoffTime}</span>
        </div>
        <div class="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-semibold">
          ${ride.duration}
        </div>
      </div>
    </div>
  `;
}

// 統計を更新
function updateStats(displayRides) {
  const total = displayRides.length;
  const goCount = displayRides.filter(r => r.method === 'go').length;
  const streetCount = displayRides.filter(r => r.method === 'street').length;
  
  elements.totalCount.textContent = total;
  elements.goCount.textContent = goCount;
  elements.streetCount.textContent = streetCount;
  elements.statsContainer.classList.remove('hidden');
}

// データをエクスポート
function exportData() {
  const dataStr = JSON.stringify(rides, null, 2);
  const dataBlob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(dataBlob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `taxi-rides-${new Date().toISOString().split('T')[0]}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

// データをインポート
function importData(e) {
  const file = e.target.files[0];
  if (!file) return;
  
  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const imported = JSON.parse(event.target.result);
      rides = imported;
      saveRides();
      renderRides();
      alert('データを読み込みました！');
    } catch (error) {
      alert('ファイルの読み込みに失敗しました');
    }
  };
  reader.readAsText(file);
  
  // リセット（同じファイルを再度選択できるように）
  e.target.value = '';
}

// iOS用インストールプロンプトを表示
function showIOSPrompt() {
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
  const isStandalone = window.navigator.standalone === true;
  const hasSeenPrompt = localStorage.getItem('hasSeenInstallPrompt');
  
  if (isIOS && !isStandalone && !hasSeenPrompt) {
    setTimeout(() => {
      elements.iosPrompt.classList.add('show');
      localStorage.setItem('hasSeenInstallPrompt', 'true');
    }, 2000);
  }
}

// グローバル関数として公開（HTMLから呼び出せるように）
window.editRide = editRide;
window.deleteRide = deleteRide;

// ページ読み込み時に初期化
document.addEventListener('DOMContentLoaded', init);
