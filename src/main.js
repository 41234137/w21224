import './style.css';
import { initTeaBackground } from './bg3d.js';
import { initRacingGame } from './game.js';

initTeaBackground();

const signatureDrinks = [
  {
    name: '焙茶歐蕾',
    price: '$75',
    desc: '炭焙香氣溫潤，尾韻帶有微微堅果香，與鮮乳融合得剛剛好。',
    tag: '人氣第一',
    color: 'linear-gradient(180deg, #b89878 0%, #6d5039 100%)'
  },
  {
    name: '玄米奶綠',
    price: '$70',
    desc: '炒米香與清雅綠茶交織，喝起來清爽不膩，帶有一點暖暖穀香。',
    tag: '清爽推薦',
    color: 'linear-gradient(180deg, #c8c9a8 0%, #8e9168 100%)'
  },
  {
    name: '紅玉鮮奶茶',
    price: '$75',
    desc: '日月潭台茶 18 號搭配鮮乳，茶香厚實，尾韻柔和回甘。',
    tag: '經典不敗',
    color: 'linear-gradient(180deg, #c59b7d 0%, #82523a 100%)'
  },
  {
    name: '黑糖厚乳',
    price: '$80',
    desc: '手炒黑糖融進濃郁厚乳，香甜順口，適合想療癒一下的午後。',
    tag: '濃郁系',
    color: 'linear-gradient(180deg, #a68262 0%, #4b3425 100%)'
  }
];

const menuData = {
  aulait: [
    { name: '焙茶歐蕾', desc: '炭焙香氣溫潤，尾韻帶有微微堅果香。', m: 75, l: 85 },
    { name: '玄米奶綠', desc: '炒米香與清雅綠茶交織，清爽不膩。', m: 70, l: 80 },
    { name: '紅玉鮮奶茶', desc: '日月潭台茶 18 號搭配鮮乳，茶香厚實。', m: 75, l: 85 },
    { name: '黑糖厚乳', desc: '手炒黑糖融進濃郁厚乳，香甜順口。', m: 80, l: 90 },
    { name: '京番茶歐蕾', desc: '帶有淡淡煙燻木質氣息的京都番茶。', m: 75, l: 85 }
  ],
  pure: [
    { name: '靜岡煎茶', desc: '鮮爽甘甜，喝得出乾淨的日式茶湯層次。', m: 50, l: 60 },
    { name: '台灣紅玉', desc: '天然肉桂與薄荷清香，單喝也溫潤順口。', m: 50, l: 60 },
    { name: '炭焙烏龍', desc: '低溫慢焙，茶湯琥珀明亮、韻味悠長。', m: 45, l: 55 },
    { name: '日式玄米茶', desc: '溫和低咖啡因，炒米香氣舒心耐喝。', m: 45, l: 55 }
  ],
  seasonal: [
    { name: '柚香蜂蜜綠', desc: '日本柚子果露搭配花蜜，酸甜清爽。', m: 65, l: 75 },
    { name: '焙茶栗子厚乳', desc: '秋冬限定，綿密栗子泥與焙茶香氣完美結合。', m: 85, l: 95 },
    { name: '桂花烏龍歐蕾', desc: '淡雅桂花蜜襯托烏龍茶香與鮮乳滑順感。', m: 80, l: 90 }
  ]
};

// 渲染招牌飲品
const signatureGrid = document.querySelector('#signature-grid');
if (signatureGrid) {
  signatureGrid.innerHTML = signatureDrinks
    .map(
      (drink) => `
      <article class="drink-card">
        <div class="drink-swatch" style="background: ${drink.color};" aria-hidden="true"></div>
        <div class="drink-body">
          <div class="drink-top">
            <h3>${drink.name}</h3>
            <span class="drink-price">${drink.price}</span>
          </div>
          <p>${drink.desc}</p>
          <span class="drink-tag">${drink.tag}</span>
        </div>
      </article>
    `
    )
    .join('');
}

// 渲染完整價目表與切換分類
const menuList = document.querySelector('#menu-list');
const tabButtons = document.querySelectorAll('.tab-btn');

function renderMenu(category) {
  if (!menuList) return;
  const items = menuData[category] || [];
  menuList.style.animation = 'none';
  // 觸發重繪讓淡入動畫每次切換都生效
  void menuList.offsetWidth;
  menuList.style.animation = '';

  menuList.innerHTML = items
    .map(
      (item) => `
      <div class="menu-item">
        <div class="menu-item-info">
          <h3>${item.name}</h3>
          <p>${item.desc}</p>
        </div>
        <div class="menu-prices">
          <span><small>M</small> $${item.m}</span>
          <span><small>L</small> $${item.l}</span>
        </div>
      </div>
    `
    )
    .join('');
}

tabButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    tabButtons.forEach((other) => {
      other.classList.remove('is-active');
      other.setAttribute('aria-selected', 'false');
    });
    btn.classList.add('is-active');
    btn.setAttribute('aria-selected', 'true');
    renderMenu(btn.dataset.category);
  });
});

renderMenu('aulait');

// 手機版漢堡選單
const menuToggle = document.querySelector('.menu-toggle');
const mainNav = document.querySelector('#main-nav');

if (menuToggle && mainNav) {
  menuToggle.addEventListener('click', () => {
    const isOpen = mainNav.classList.toggle('is-open');
    menuToggle.setAttribute('aria-expanded', String(isOpen));
  });

  mainNav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      mainNav.classList.remove('is-open');
      menuToggle.setAttribute('aria-expanded', 'false');
    });
  });
}

// 啟動 3D 貓狗賽車小遊戲
initRacingGame(document.querySelector('#racing-game'));
