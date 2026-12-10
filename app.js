'use strict';
/* 小猪记账本 PWA —— 数据全部存在手机本地 localStorage */

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

const CATS = {
  expense: [
    { name: '餐饮', emoji: '🍜' },
    { name: '交通', emoji: '🚌' },
    { name: '购物', emoji: '🛍️' },
    { name: '日用', emoji: '🧴' },
    { name: '娱乐', emoji: '🎮' },
    { name: '医疗', emoji: '💊' },
    { name: '住房', emoji: '🏠' },
    { name: '学习', emoji: '📚' },
    { name: '其他', emoji: '✨' },
  ],
  income: [
    { name: '工资', emoji: '💰' },
    { name: '兼职', emoji: '💼' },
    { name: '红包', emoji: '🧧' },
    { name: '理财', emoji: '📈' },
    { name: '其他', emoji: '✨' },
  ],
};

const KEY = 'jizhang_records_v1';
let records = load();
let viewMonth = ym(new Date());      // 'YYYY-MM'
let addType = 'expense';
let pickedCat = CATS.expense[0].name;

/* ---------- 工具 ---------- */
function load() {
  try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v : []; }
  catch (e) { return []; }
}
function persist() { localStorage.setItem(KEY, JSON.stringify(records)); }
function pad(n) { return String(n).padStart(2, '0'); }
function ym(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1); }
function todayStr() { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function fmt(n) { return Number(n).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function catInfo(type, name) { return CATS[type].find(c => c.name === name) || { name, emoji: '✨' }; }
function weekCN(d) { return '周' + '日一二三四五六'[d.getDay()]; }
function escapeHtml(s) {
  return (s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* ---------- 渲染 ---------- */
function monthRecords() { return records.filter(r => (r.date || '').startsWith(viewMonth)); }

function render() {
  const [y, m] = viewMonth.split('-');
  $('#monthLabel').textContent = `${y}年${+m}月`;
  const list = monthRecords();
  let exp = 0, inc = 0;
  list.forEach(r => r.type === 'expense' ? exp += r.amount : inc += r.amount);
  $('#sumExpense').textContent = fmt(exp);
  $('#sumIncome').textContent = fmt(inc);
  const bal = inc - exp;
  $('#sumBalance').textContent = (bal < 0 ? '-' : '') + fmt(Math.abs(bal));
  renderStats(list, exp);
  renderList(list);
}

function renderStats(list, totalExp) {
  const card = $('#statsCard');
  if (totalExp <= 0) { card.classList.add('hidden'); return; }
  card.classList.remove('hidden');
  const sums = {};
  list.forEach(r => { if (r.type === 'expense') sums[r.category] = (sums[r.category] || 0) + r.amount; });
  const arr = Object.entries(sums).sort((a, b) => b[1] - a[1]);
  $('#statsList').innerHTML = arr.map(([name, v]) => {
    const info = catInfo('expense', name);
    const pct = Math.max(4, Math.round(v / totalExp * 100));
    return `<div class="stat"><div class="l"><span>${info.emoji} ${info.name}</span><span>¥${fmt(v)} · ${pct}%</span></div><div class="bar"><i style="width:${pct}%"></i></div></div>`;
  }).join('');
}

function renderList(list) {
  const wrap = $('#listWrap');
  if (!list.length) {
    wrap.innerHTML = `<div class="empty"><div class="big">📭</div>这个月还没有记录<br>点下面的「＋ 记一笔」开始吧</div>`;
    return;
  }
  const byDate = {};
  list.forEach(r => (byDate[r.date] = byDate[r.date] || []).push(r));
  const dates = Object.keys(byDate).sort().reverse();
  wrap.innerHTML = dates.map(d => {
    const [y, m, dd] = d.split('-').map(Number);
    const wk = weekCN(new Date(y, m - 1, dd));
    const dayExp = byDate[d].filter(r => r.type === 'expense').reduce((s, r) => s + r.amount, 0);
    const dayInc = byDate[d].filter(r => r.type === 'income').reduce((s, r) => s + r.amount, 0);
    let total;
    if (dayExp && dayInc) total = `支 ${fmt(dayExp)} / 收 ${fmt(dayInc)}`;
    else if (dayExp) total = `支 ${fmt(dayExp)}`;
    else total = `收 ${fmt(dayInc)}`;
    const rows = byDate[d].sort((a, b) => (b.created || 0) - (a.created || 0)).map(r => {
      const info = catInfo(r.type, r.category);
      const sign = r.type === 'expense' ? '-' : '+';
      const cls = r.type === 'expense' ? 'exp' : 'inc';
      return `<div class="rec" data-id="${r.id}"><div class="emo">${info.emoji}</div><div class="info"><div class="cat">${escapeHtml(info.name)}</div><div class="note">${escapeHtml(r.note) || '&nbsp;'}</div></div><div class="amt ${cls}">${sign}¥${fmt(r.amount)}</div></div>`;
    }).join('');
    return `<div class="day-head"><span>${m}月${dd}日 ${wk}</span><span>${total}</span></div>${rows}`;
  }).join('');
}

/* ---------- 删除记录（点一下记录） ---------- */
$('#listWrap').addEventListener('click', (e) => {
  const el = e.target.closest('.rec');
  if (!el) return;
  const r = records.find(x => x.id === el.dataset.id);
  if (!r) return;
  const info = catInfo(r.type, r.category);
  if (confirm(`删除「${info.name} ¥${fmt(r.amount)}」这条记录？`)) {
    records = records.filter(x => x.id !== r.id);
    persist(); render(); toast('已删除');
  }
});

/* ---------- 月份切换 ---------- */
$('#prevMonth').addEventListener('click', () => {
  const [y, m] = viewMonth.split('-').map(Number);
  viewMonth = ym(new Date(y, m - 2, 1)); render();
});
$('#nextMonth').addEventListener('click', () => {
  const [y, m] = viewMonth.split('-').map(Number);
  viewMonth = ym(new Date(y, m, 1)); render();
});

/* ---------- 记一笔 ---------- */
const overlay = $('#overlay');
const addSheet = $('#addSheet');
const setSheet = $('#setSheet');

function renderCats() {
  $('#catChips').innerHTML = CATS[addType].map(c =>
    `<button data-cat="${c.name}" class="${c.name === pickedCat ? 'on' : ''}">${c.emoji} ${c.name}</button>`
  ).join('');
}
function setSeg() {
  $('#segExpense').classList.toggle('on', addType === 'expense');
  $('#segIncome').classList.toggle('on', addType === 'income');
}
function openAdd() {
  addType = 'expense'; pickedCat = CATS.expense[0].name;
  $('#fAmount').value = ''; $('#fNote').value = ''; $('#fDate').value = todayStr();
  renderCats(); setSeg();
  overlay.classList.add('show'); addSheet.classList.add('show');
  setTimeout(() => $('#fAmount').focus(), 300);
}
function closeSheets() {
  overlay.classList.remove('show');
  $$('.sheet').forEach(s => s.classList.remove('show'));
}
$('#fab').addEventListener('click', openAdd);
overlay.addEventListener('click', closeSheets);
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheets(); });

$('#segExpense').addEventListener('click', () => { addType = 'expense'; pickedCat = CATS.expense[0].name; renderCats(); setSeg(); });
$('#segIncome').addEventListener('click', () => { addType = 'income'; pickedCat = CATS.income[0].name; renderCats(); setSeg(); });
$('#catChips').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  pickedCat = b.dataset.cat; renderCats();
});

$('#saveBtn').addEventListener('click', () => {
  const v = parseFloat($('#fAmount').value);
  if (!v || v <= 0) return toast('请输入正确的金额');
  if (v > 99999999) return toast('金额太大了');
  const date = $('#fDate').value || todayStr();
  records.push({
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    type: addType,
    amount: Math.round(v * 100) / 100,
    category: pickedCat,
    note: $('#fNote').value.trim(),
    date,
    created: Date.now(),
  });
  persist();
  viewMonth = date.slice(0, 7);
  closeSheets(); render();
  toast(addType === 'expense' ? '已记一笔支出 ✅' : '已记一笔收入 ✅');
});

/* ---------- 设置 ---------- */
$('#settingsBtn').addEventListener('click', () => {
  overlay.classList.add('show'); setSheet.classList.add('show');
});
$('#closeSet').addEventListener('click', closeSheets);

$('#exportBtn').addEventListener('click', () => {
  if (!records.length) return toast('还没有数据可以导出');
  const blob = new Blob(
    [JSON.stringify({ app: 'jizhang-pwa', exportedAt: new Date().toISOString(), records }, null, 2)],
    { type: 'application/json' }
  );
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `记账本备份_${todayStr()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('已导出备份文件');
});

$('#importBtn').addEventListener('click', () => $('#importFile').click());
$('#importFile').addEventListener('change', (e) => {
  const f = e.target.files[0];
  if (!f) return;
  const rd = new FileReader();
  rd.onload = () => {
    try {
      const data = JSON.parse(rd.result);
      const arr = Array.isArray(data) ? data : data.records;
      if (!Array.isArray(arr)) throw new Error('bad');
      const clean = arr.filter(r => r && r.date && r.amount && (r.type === 'expense' || r.type === 'income'));
      if (records.length && !confirm(`导入 ${clean.length} 条记录将覆盖现有 ${records.length} 条，继续？`)) return;
      records = clean;
      persist(); render(); closeSheets(); toast('导入成功 ✅');
    } catch (err) { toast('文件格式不对哦'); }
    e.target.value = '';
  };
  rd.readAsText(f);
});

$('#clearBtn').addEventListener('click', () => {
  if (confirm('确定清空所有记账数据吗？') && confirm('真的要清空吗？此操作不可恢复！')) {
    records = []; persist(); render(); closeSheets(); toast('已清空');
  }
});

/* ---------- 提示 ---------- */
let toastTimer;
function toast(msg) {
  let t = $('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; document.body.appendChild(t); }
  t.textContent = msg;
  requestAnimationFrame(() => t.classList.add('show'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
}

/* ---------- PWA ---------- */
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => { /* 非 HTTPS 环境下注册失败不影响使用 */ });
}

render();
