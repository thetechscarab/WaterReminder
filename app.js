(() => {
'use strict';

/* =====================================================================
   PIXEL WATER - tiny offline water tracker (English + Arabic)
   Everything is stored in localStorage on the phone. No accounts, no server.
   ===================================================================== */

const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

/* ---------- constants (hydration "best practice" limits) ---------- */
const TARGET_DOSE = 250;   // ml: default single serving
const MIN_DOSE    = 150;   // ml
const MAX_DOSE    = 300;   // ml: never recommend more than this in one go
const MIN_GAP_MIN = 45;    // minutes between reminders, at the very least
const HOUR_LIMIT  = 800;   // ml: warn if more than this is logged within 60 minutes
const KEY = 'pixelwater.v1';

const DEFAULTS = {
  lang: null,             // 'en' | 'ar' (null = pick from phone language on first run)
  goalMl: 2500,
  wake: '08:00',
  sleep: '23:00',
  hotExtra: [500, 1000],  // extra ml on HOT / VERY HOT days (adjustable in Setup)
  hot: {},                // { 'YYYY-MM-DD': 1 | 2 }  (0/absent = normal day)
  log: {},                // { 'YYYY-MM-DD': [{t: epochMs, ml: 250}, ...] }
  notified: {},
  alerts: false,
  custom: 250,
  hideHint: false
};

/* ---------- translations ---------- */
const T = {
  en: {
    appName: 'PIXEL WATER', nextSip: 'NEXT SIP', dose: 'DOSE', weather: 'WEATHER TODAY',
    wxNormal: 'NORMAL', wxHot: 'HOT', wxVeryHot: 'VERY HOT',
    add: 'ADD', undo: 'UNDO LAST', log: "TODAY'S LOG", ok: 'OK',
    installHint: 'INSTALL ME: tap the Share button in Safari, then "Add to Home Screen".',
    last7: 'LAST 7 DAYS', legendGoal: '= YOUR GOAL', average: 'AVERAGE', streak: 'GOAL STREAK', best: 'BEST DAY',
    dailyGoal: 'DAILY GOAL', wake: 'WAKE UP', bed: 'BED TIME',
    hotExtra: 'HOT DAY EXTRA WATER',
    hotExplain: 'Pick HOT or VERY HOT on the Today screen and your goal goes up by these amounts for that day only. These are rough starting values, not medical rules.',
    yourPlan: 'YOUR PLAN',
    planWhy: 'Small, regular sips are used so your body can actually absorb the water instead of passing it straight through. The last reminder comes 1 hour before bed.',
    reminders: 'REMINDERS', getCal: 'GET CALENDAR REMINDERS',
    calNote: 'Calendar reminders are the reliable option on iPhone: they ring even when this app is closed. Open the file, choose "Add All", and pick a calendar. They use your normal-day plan.',
    data: 'DATA', erase: 'ERASE ALL DATA', dataNote: 'Everything is stored only on this phone.',
    tabToday: 'TODAY', tabStats: 'STATS', tabSetup: 'SETUP',
    ml: 'ML', L: 'L', day: 'DAY', days: 'DAYS',
    pctGoal: '{p}% OF GOAL',
    plan: '{n} SIPS x {d} ML', every: 'EVERY ~{m} MIN',
    done: 'DONE!', tomorrow: '{t} TMRW',
    statusDone: 'GOAL REACHED! You can stop here. No need to drink more today.',
    statusStart: 'Fresh start. Have a normal sip when your first reminder comes.',
    statusOk: 'ON TRACK. Nice and steady.',
    statusLate: "A bit behind (about {x} ML). Don't chug to catch up: take a normal sip, then keep to the schedule.",
    empty: 'NOTHING YET',
    alertsOff: 'ALERTS: OFF', alertsOn: 'ALERTS: ON',
    alertUnsupported: "This browser can't show notifications. On iPhone (iOS 16.4+), install the app to your Home Screen first, then open it from there. Use the calendar reminders below in the meantime.",
    alertDenied: 'Notifications are blocked. Enable them in iPhone Settings > Notifications > Pixel Water. Use the calendar reminders below as a backup.',
    alertOn: "You'll get a sip reminder while the app is running. Closed apps can't be woken up on iPhone, so also add the calendar reminders.",
    alertAsk: 'Tap to allow notifications. They only work while the app is open or recently used.',
    alertTest: 'Alerts are on. Stay hydrated!',
    remind: 'Time to drink! Sip about {d} ML now. ({t}/{g} ML so far)',
    bigGulp: "That's a big gulp ({ml} ML). Your body can only absorb so much at once, so much of it may just pass straight through. Next time try {min}-{max} ML at a time.",
    hourLimit: "You've had over {x} ML in the last hour. Slow down and space it out. Very large amounts in a short time are not good for you.",
    goalReached: 'GOAL REACHED! Great job. You can stop here for today.',
    pastGoal: "You're already well past your goal. No need to drink more today.",
    warnHigh: "This goal is high for your waking hours. Drinking more than about 300 ml at a time is not recommended, so you may fall short. Lower the goal or widen your wake/bed window. If you need this much water for medical reasons, follow your doctor's advice.",
    hot0: 'Normal day: your usual goal.',
    hot1: 'Hot day: goal +{x} ML for today. You will get more reminders, but each sip stays small.',
    hot2: 'Very hot or heavy sweating: goal +{x} ML for today. If you sweat a lot you may also need salts (electrolytes), not just plain water. See a doctor if you feel dizzy or unwell.',
    hotMsg: 'Hot day mode on. Goal is now {g} ML.',
    hotOff: 'Back to a normal day. Goal is {g} ML.',
    resetConfirm: 'Erase all water data and settings on this phone?',
    icsSummary: 'Drink {d} ml of water',
    icsDesc: 'Sip about {d} ml. Small regular sips are better than one big gulp.',
    icsAlarm: 'Water time', icsShare: 'Pixel Water reminders',
    icsFallback: 'If nothing opened, tap the downloaded file in your Files app and choose "Add All".',
    dayLetters: ['S', 'M', 'T', 'W', 'T', 'F', 'S'], langBtn: 'عربي'
  },
  ar: {
    appName: 'ماء بيكسل', nextSip: 'الشربة القادمة', dose: 'الكمية', weather: 'طقس اليوم',
    wxNormal: 'عادي', wxHot: 'حار', wxVeryHot: 'حار جداً',
    add: 'إضافة', undo: 'تراجع عن الأخير', log: 'سجل اليوم', ok: 'حسناً',
    installHint: 'ثبّتني: اضغط زر المشاركة في سفاري ثم «إضافة إلى الشاشة الرئيسية».',
    last7: 'آخر 7 أيام', legendGoal: '= هدفك', average: 'المتوسط', streak: 'أيام تحقيق الهدف', best: 'أفضل يوم',
    dailyGoal: 'الهدف اليومي', wake: 'وقت الاستيقاظ', bed: 'وقت النوم',
    hotExtra: 'ماء إضافي للأيام الحارة',
    hotExplain: 'اختر «حار» أو «حار جداً» في شاشة اليوم، وسيزيد هدفك بهذه الكميات لذلك اليوم فقط. هذه قيم تقريبية للبدء وليست قواعد طبية.',
    yourPlan: 'خطتك',
    planWhy: 'نستخدم رشفات صغيرة ومنتظمة ليستفيد جسمك من الماء بدل أن يطرحه سريعاً. آخر تذكير يأتي قبل النوم بساعة.',
    reminders: 'التذكيرات', getCal: 'احصل على تذكيرات التقويم',
    calNote: 'تذكيرات التقويم هي الخيار الموثوق على الآيفون: تعمل حتى لو كان التطبيق مغلقاً. افتح الملف واختر «إضافة الكل» ثم اختر تقويماً. وهي تعتمد على خطة اليوم العادي.',
    data: 'البيانات', erase: 'مسح كل البيانات', dataNote: 'كل شيء محفوظ على هذا الهاتف فقط.',
    tabToday: 'اليوم', tabStats: 'الإحصاءات', tabSetup: 'الإعدادات',
    ml: 'مل', L: 'لتر', day: 'يوم', days: 'أيام',
    pctGoal: '{p}% من الهدف',
    plan: '{n} رشفات × {d} مل', every: 'كل ~{m} دقيقة',
    done: 'تم!', tomorrow: '{t} غداً',
    statusDone: 'تم تحقيق الهدف! يمكنك التوقف الآن، لا داعي لشرب المزيد اليوم.',
    statusStart: 'بداية جديدة. اشرب رشفة عادية عند أول تذكير.',
    statusOk: 'على المسار الصحيح. استمر هكذا.',
    statusLate: 'متأخر قليلاً (حوالي {x} مل). لا تشرب كمية كبيرة دفعة واحدة للتعويض: اشرب رشفة عادية ثم التزم بالجدول.',
    empty: 'لا شيء بعد',
    alertsOff: 'التنبيهات: مغلقة', alertsOn: 'التنبيهات: مفعّلة',
    alertUnsupported: 'هذا المتصفح لا يدعم الإشعارات. على الآيفون (iOS 16.4 أو أحدث) ثبّت التطبيق على الشاشة الرئيسية وافتحه منها. استخدم تذكيرات التقويم في الأثناء.',
    alertDenied: 'الإشعارات محظورة. فعّلها من إعدادات الآيفون > الإشعارات > Pixel Water. استخدم تذكيرات التقويم كبديل.',
    alertOn: 'ستصلك تذكيرات الشرب أثناء عمل التطبيق. لا يمكن إيقاظ التطبيق المغلق على الآيفون، لذا أضف تذكيرات التقويم أيضاً.',
    alertAsk: 'اضغط للسماح بالإشعارات. تعمل فقط أثناء فتح التطبيق أو استخدامه مؤخراً.',
    alertTest: 'تم تفعيل التنبيهات. حافظ على ترطيب جسمك!',
    remind: 'حان وقت الشرب! اشرب حوالي {d} مل الآن. (حتى الآن {t}/{g} مل)',
    bigGulp: 'هذه كمية كبيرة دفعة واحدة ({ml} مل). جسمك يمتص كمية محدودة في المرة الواحدة، وقد يطرح الباقي سريعاً. في المرة القادمة جرّب {min}-{max} مل.',
    hourLimit: 'شربت أكثر من {x} مل خلال الساعة الأخيرة. خفّف السرعة ووزّع الشرب. الكميات الكبيرة جداً في وقت قصير ليست جيدة لك.',
    goalReached: 'تم تحقيق الهدف! عمل رائع. يمكنك التوقف اليوم.',
    pastGoal: 'تجاوزت هدفك بكثير. لا داعي لشرب المزيد اليوم.',
    warnHigh: 'هذا الهدف مرتفع بالنسبة لساعات يقظتك. لا يُنصح بشرب أكثر من 300 مل دفعة واحدة، لذلك قد لا تصل إلى الهدف. خفّض الهدف أو وسّع فترة اليقظة. وإذا كنت تحتاج هذه الكمية لأسباب طبية فاتبع نصيحة طبيبك.',
    hot0: 'يوم عادي: هدفك المعتاد.',
    hot1: 'يوم حار: الهدف +{x} مل لهذا اليوم. ستصلك تذكيرات أكثر، لكن تبقى كل رشفة صغيرة.',
    hot2: 'حر شديد أو تعرّق كثير: الهدف +{x} مل لهذا اليوم. مع التعرّق الكثير قد تحتاج أيضاً إلى أملاح (إلكتروليتات) وليس الماء وحده. راجع الطبيب إذا شعرت بدوار أو تعب.',
    hotMsg: 'تم تفعيل وضع اليوم الحار. الهدف الآن {g} مل.',
    hotOff: 'عدنا إلى يوم عادي. الهدف {g} مل.',
    resetConfirm: 'مسح كل بيانات الماء والإعدادات على هذا الهاتف؟',
    icsSummary: 'اشرب {d} مل من الماء',
    icsDesc: 'اشرب حوالي {d} مل. الرشفات الصغيرة المنتظمة أفضل من كوب كبير دفعة واحدة.',
    icsAlarm: 'وقت الماء', icsShare: 'تذكيرات ماء بيكسل',
    icsFallback: 'إذا لم يفتح شيء، اضغط على الملف الذي تم تنزيله في تطبيق «الملفات» واختر «إضافة الكل».',
    dayLetters: ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'], langBtn: 'EN'
  }
};

/* ---------- state ---------- */
let S = load();
function load() {
  let o = {};
  try { o = JSON.parse(localStorage.getItem(KEY) || 'null') || {}; } catch (e) {}
  const s = Object.assign(JSON.parse(JSON.stringify(DEFAULTS)), o);
  if (s.lang !== 'ar' && s.lang !== 'en') {
    s.lang = (navigator.language || '').toLowerCase().startsWith('ar') ? 'ar' : 'en';
  }
  if (!Array.isArray(s.hotExtra) || s.hotExtra.length !== 2) s.hotExtra = [500, 1000];
  return s;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

const t = (k, v) => {
  let s = (T[S.lang] && T[S.lang][k]) != null ? T[S.lang][k] : T.en[k];
  if (v) for (const x in v) s = s.split('{' + x + '}').join(v[x]);
  return s;
};
const mlTxt = n => `${n} ${t('ml')}`;

/* ---------- helpers ---------- */
const pad = n => String(n).padStart(2, '0');
const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toMin = hhmm => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
const fmt = min => `${pad(Math.floor(min / 60) % 24)}:${pad(min % 60)}`;
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const todayLog = () => S.log[dayKey()] || [];
const totalOf = arr => arr.reduce((a, e) => a + e.ml, 0);
const todayTotal = () => totalOf(todayLog());
const hotLevel = (key = dayKey()) => S.hot[key] || 0;
const goalFor = (key = dayKey()) => S.goalMl + (hotLevel(key) ? S.hotExtra[hotLevel(key) - 1] : 0);

/* =====================================================================
   PLAN: how much to drink per sip, and when
   - aim for ~250 ml per sip (range 150-300 ml)
   - spread over waking hours, last reminder 1 hour before bed
   - never more than 300 ml per reminder, never closer than 45 min apart
   - hot days raise the goal; the extra comes as MORE sips, not bigger sips
   ===================================================================== */
function computePlan(goalMl, wake, sleep) {
  const w = toMin(wake);
  let awake = toMin(sleep) - w;
  if (awake <= 0) awake += 1440;
  const span = Math.max(60, awake - 60);            // wake -> 1 hour before bed
  const maxN = Math.floor(span / MIN_GAP_MIN) + 1;  // most reminders that fit

  let n = Math.ceil(goalMl / TARGET_DOSE);
  let warn = false;
  if (n > maxN) n = maxN;

  let dose = Math.ceil(goalMl / n / 25) * 25;       // round up to nearest 25 ml
  if (dose > MAX_DOSE) {
    dose = MAX_DOSE;
    n = Math.min(maxN, Math.ceil(goalMl / dose));
    if (n * dose < goalMl) warn = true;
  }
  if (dose < MIN_DOSE) { dose = MIN_DOSE; n = Math.max(1, Math.ceil(goalMl / dose)); }

  const times = [];
  const step = n > 1 ? span / (n - 1) : 0;
  for (let i = 0; i < n; i++) times.push(Math.round((w + i * step) / 5) * 5);
  return { dose, n, times, step: Math.round(step), warn };
}
const plan = () => computePlan(goalFor(), S.wake, S.sleep);

/* =====================================================================
   PIXEL SPRITES
   ===================================================================== */
const PAL = { o: '#050818', b: '#3ec6ff', d: '#1a7fd1', l: '#bff0ff', w: '#ffffff' };
const SPR = {
  drop: [
    '.......oo.......', '.......oo.......', '......olbo......', '......olbo......',
    '.....olbbbo.....', '.....olbbbo.....', '....olwbbbdo....', '....olwbbbdo....',
    '...olwbbbbbdo...', '...olwbbbbbdo...', '..olwbbbbbbddo..', '..olbbbbbbbddo..',
    '..obbbbbbbdddo..', '..obbbbbbddddo..', '...oddddddddo...', '....oooooooo....'
  ],
  plus:  ['........', '...xx...', '...xx...', '.xxxxxx.', '.xxxxxx.', '...xx...', '...xx...', '........'],
  minus: ['........', '........', '........', '.xxxxxx.', '.xxxxxx.', '........', '........', '........'],
  undo:  ['........', '...x....', '..xx....', '.xxxxxx.', '.xxxxxx.', '..xx....', '...x....', '........'],
  bell:  ['...xx...', '..xxxx..', '..xxxx..', '.xxxxxx.', '.xxxxxx.', 'xxxxxxxx', '........', '...xx...'],
  home:  ['...xx...', '...xx...', '..xxxx..', '.xxxxxx.', '.xxxxxx.', '.xxxxxx.', '..xxxx..', '........'],
  bars:  ['........', '......xx', '......xx', '...xx.xx', '...xx.xx', 'xx.xx.xx', 'xx.xx.xx', 'xxxxxxxx'],
  gear:  ['...xx...', '.x.xx.x.', '..xxxx..', 'xxx..xxx', 'xxx..xxx', '..xxxx..', '.x.xx.x.', '...xx...'],
  sun:   ['...xx...', 'x.xxxx.x', '.xxxxxx.', 'xxxxxxxx', 'xxxxxxxx', '.xxxxxx.', 'x.xxxx.x', '...xx...'],
  cloud: ['........', '...xx...', '..xxxx.x', '.xxxxxxx', 'xxxxxxxx', 'xxxxxxxx', '.xxxxxx.', '........']
};
const spriteCache = {};
function spriteURL(name, ink) {
  const key = name + '|' + (ink || '');
  if (spriteCache[key]) return spriteCache[key];
  const rows = SPR[name];
  const c = document.createElement('canvas');
  c.width = rows[0].length; c.height = rows.length;
  const g = c.getContext('2d');
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    g.fillStyle = ch === 'x' ? (ink || '#e8f4ff') : PAL[ch];
    g.fillRect(x, y, 1, 1);
  }));
  return (spriteCache[key] = c.toDataURL());
}
function paintSprites() {
  $$('img[data-sprite]').forEach(img => {
    const name = img.dataset.sprite, scale = +img.dataset.scale || 2;
    const tab = img.closest('.tab');
    const ink = tab ? (tab.classList.contains('on') ? '#050818' : '#9aa7d9') : img.dataset.ink;
    img.src = spriteURL(name, ink);
    const rows = SPR[name];
    img.width = rows[0].length * scale;
    img.height = rows.length * scale;
  });
}

/* =====================================================================
   BOTTLE (pixel canvas, 36 x 60 logical pixels)
   ===================================================================== */
const BW = 36, BH = 60;
const bottleMask = (() => {
  const m = [];
  for (let y = 0; y < BH; y++) {
    let r = null;
    if (y >= 4 && y <= 9) r = [14, 21];
    else if (y === 10) r = [12, 23];
    else if (y === 11) r = [10, 25];
    else if (y === 12) r = [8, 27];
    else if (y === 13) r = [7, 28];
    else if (y === 14) r = [6, 29];
    else if (y === 15) r = [5, 30];
    else if (y >= 16 && y <= 55) r = [5, 30];
    else if (y === 56) r = [6, 29];
    else if (y === 57) r = [8, 27];
    m.push(r);
  }
  return m;
})();
const inMask = (x, y) => y >= 0 && y < BH && bottleMask[y] && x >= bottleMask[y][0] && x <= bottleMask[y][1];
const BOTTLE_TOP = 8, BOTTLE_BOTTOM = 57;
const bubbles = [{ x: 10, s: 3 }, { x: 17, s: 17 }, { x: 24, s: 9 }, { x: 14, s: 30 }, { x: 21, s: 24 }];

function drawBottle(frac, frame) {
  const cv = $('#bottle');
  cv.width = BW; cv.height = BH;
  const g = cv.getContext('2d');
  g.clearRect(0, 0, BW, BH);
  const px = (x, y, c) => { g.fillStyle = c; g.fillRect(x, y, 1, 1); };

  const level = Math.max(0, Math.min(1, frac));
  const waterTop = Math.round(BOTTLE_BOTTOM - level * (BOTTLE_BOTTOM - BOTTLE_TOP));
  const hot = hotLevel() > 0;

  for (let y = 0; y < BH; y++) {
    const r = bottleMask[y]; if (!r) continue;
    for (let x = r[0]; x <= r[1]; x++) {
      let c = (x - r[0] < 2) ? '#1d2a6b' : '#10183f';
      if (level > 0 && y >= waterTop) {
        c = '#3ec6ff';
        if (x >= r[1] - 2) c = '#1a7fd1';
        if (x === r[0] + 2 && y > waterTop + 2 && y % 6 < 3) c = '#bff0ff';
        if (y <= waterTop + 1) c = (((x + frame) % 4) < 2) ? '#bff0ff' : '#7fdcff';
      }
      px(x, y, c);
    }
  }
  if (level > 0.08) {
    bubbles.forEach(b => {
      const span = BOTTLE_BOTTOM - waterTop - 4;
      if (span < 4) return;
      const y = BOTTLE_BOTTOM - 2 - ((b.s + frame * 2) % span);
      if (inMask(b.x, y) && y > waterTop + 1) px(b.x, y, '#bff0ff');
    });
  }
  [0.25, 0.5, 0.75, 1].forEach(f => {
    const y = Math.round(BOTTLE_BOTTOM - f * (BOTTLE_BOTTOM - BOTTLE_TOP));
    const r = bottleMask[y]; if (!r) return;
    for (let x = r[1] - 4; x <= r[1]; x++) px(x, y, '#e8f4ff');
  });
  for (let y = -1; y <= BH; y++) for (let x = 0; x < BW; x++) {
    if (inMask(x, y)) continue;
    if (inMask(x + 1, y) || inMask(x - 1, y) || inMask(x, y + 1) || inMask(x, y - 1)) px(x, y, hot ? '#ffd23f' : '#e8f4ff');
  }
  for (let y = 0; y <= 2; y++) for (let x = 13; x <= 22; x++) px(x, y, y === 2 ? '#d49a00' : '#ffd23f');
  for (let y = 0; y <= 2; y++) { px(13, y, '#050818'); px(22, y, '#050818'); }
  px(14, 0, '#fff2b0'); px(15, 0, '#fff2b0');
}

/* =====================================================================
   RENDER
   ===================================================================== */
let frame = 0;

function applyStatic() {
  const html = document.documentElement;
  html.lang = S.lang;
  html.dir = S.lang === 'ar' ? 'rtl' : 'ltr';
  $$('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  $('#langBtn').textContent = t('langBtn');
}

function render() {
  const goal = goalFor();
  const total = todayTotal();
  const frac = goal ? total / goal : 0;
  const p = plan();

  $('#amount').textContent = `${total} / ${goal} ${t('ml')}`;
  $('#pct').textContent = t('pctGoal', { p: Math.round(frac * 100) });
  const seg = $('#seg');
  if (!seg.children.length) for (let i = 0; i < 20; i++) seg.appendChild(document.createElement('i'));
  const on = Math.floor(Math.min(1, frac) * 20 + 0.0001);
  $$('#seg i').forEach((el, i) => el.classList.toggle('on', i < on));
  seg.classList.toggle('done', frac >= 1);
  drawBottle(frac, frame);

  // weather buttons
  const lvl = hotLevel();
  $$('[data-hot]').forEach(b => b.classList.toggle('sel', +b.dataset.hot === lvl));
  $('#hotNote').textContent = t('hot' + lvl, { x: lvl ? S.hotExtra[lvl - 1] : 0 });
  document.body.classList.toggle('hotday', lvl > 0);

  // next sip + status
  const nm = nowMin();
  const next = p.times.find(t2 => t2 >= nm);
  const passed = p.times.filter(t2 => t2 <= nm).length;
  const expected = Math.min(goal, passed * p.dose);
  const delta = total - expected;
  const st = $('#status');
  st.className = 'status';

  if (frac >= 1) {
    $('#nextTime').textContent = t('done');
    st.textContent = t('statusDone');
    st.classList.add('done');
  } else {
    $('#nextTime').textContent = next != null ? fmt(next) : t('tomorrow', { t: S.wake });
    if (passed === 0) {
      st.textContent = t('statusStart');
    } else if (delta >= -p.dose / 2) {
      st.textContent = t('statusOk');
      st.classList.add('ok');
    } else {
      st.textContent = t('statusLate', { x: Math.round(-delta / 25) * 25 });
      st.classList.add('late');
    }
  }
  $('#doseNow').textContent = mlTxt(p.dose);
  $('#addDoseLbl').textContent = mlTxt(p.dose);

  const log = todayLog();
  const ul = $('#log');
  ul.innerHTML = '';
  if (!log.length) {
    ul.innerHTML = `<li class="empty">${t('empty')}</li>`;
  } else {
    log.slice(-6).reverse().forEach(e => {
      const d = new Date(e.t);
      const li = document.createElement('li');
      li.innerHTML = `<span class="num">${pad(d.getHours())}:${pad(d.getMinutes())}</span><span class="hl num">+${e.ml} ${t('ml')}</span>`;
      ul.appendChild(li);
    });
  }

  $('#cVal').textContent = mlTxt(S.custom);
  renderSetup(p);
  renderStats();
  renderHint();
}

function renderSetup(p) {
  $('#gVal').textContent = `${(S.goalMl / 1000).toFixed(2).replace(/0$/, '')} ${t('L')}`;
  $('#wVal').textContent = S.wake;
  $('#sVal').textContent = S.sleep;
  $('#hot1Val').textContent = `+${S.hotExtra[0]} ${t('ml')}`;
  $('#hot2Val').textContent = `+${S.hotExtra[1]} ${t('ml')}`;
  const sum = $('#planSummary');
  sum.textContent = t('plan', { n: p.n, d: p.dose }) + (p.n > 1 ? '\n' + t('every', { m: p.step }) : '');
  sum.style.whiteSpace = 'pre-line';
  const nm = nowMin();
  $('#planTimes').innerHTML = p.times.map(x => `<span class="${x < nm ? 'past' : ''}">${fmt(x)}</span>`).join('');
  const w = $('#planWarn');
  w.hidden = !p.warn;
  w.textContent = p.warn ? t('warnHigh') : '';
  updateAlertUI();
}

function renderStats() {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const key = dayKey(d);
    days.push({ d, key, ml: totalOf(S.log[key] || []), goal: goalFor(key) });
  }
  const max = Math.max(S.goalMl * 1.25, ...days.map(x => x.ml), ...days.map(x => x.goal), 1);
  const H = 120;
  const chart = $('#chart');
  chart.innerHTML = '';
  days.forEach(x => {
    const col = document.createElement('div'); col.className = 'col';
    const h = Math.max(x.ml ? 4 : 0, Math.round(x.ml / max * H / 4) * 4);
    col.innerHTML = `<div class="num">${x.ml ? (x.ml / 1000).toFixed(1) : ''}</div><div class="bar ${x.ml >= x.goal ? 'hit' : ''}" style="height:${h}px"></div><div class="lbl">${t('dayLetters')[x.d.getDay()]}${hotLevel(x.key) ? '*' : ''}</div>`;
    chart.appendChild(col);
  });
  const line = document.createElement('div');
  line.className = 'goalline';
  line.style.bottom = `${Math.round(S.goalMl / max * H / 4) * 4 + 22}px`;
  chart.appendChild(line);

  const logged = days.filter(x => x.ml > 0);
  const avg = logged.length ? Math.round(logged.reduce((a, x) => a + x.ml, 0) / logged.length) : 0;
  $('#stAvg').textContent = mlTxt(avg);
  $('#stBest').textContent = mlTxt(Math.max(0, ...days.map(x => x.ml)));
  let streak = 0, i = days.length - 1;
  if (days[i].ml < days[i].goal) i--;
  for (; i >= 0 && days[i].ml >= days[i].goal; i--) streak++;
  $('#stStreak').textContent = `${streak} ${t(streak === 1 ? 'day' : 'days')}`;
}

function renderHint() {
  const standalone = window.navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
  $('#installHint').hidden = standalone || S.hideHint;
}

/* =====================================================================
   ACTIONS
   ===================================================================== */
let msgTimer;
function showMsg(text, kind) {
  const m = $('#msg');
  m.textContent = text;
  m.className = 'box msg' + (kind ? ' ' + kind : '');
  m.hidden = false;
  clearTimeout(msgTimer);
  msgTimer = setTimeout(() => { m.hidden = true; }, 9000);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function addWater(ml) {
  const before = todayTotal();
  const goal = goalFor();
  const now = Date.now();
  const k = dayKey();
  (S.log[k] = S.log[k] || []).push({ t: now, ml });
  pruneOld();
  save();

  const lastHour = todayLog().filter(e => e.t > now - 3600e3).reduce((a, e) => a + e.ml, 0);
  const total = before + ml;
  if (ml > MAX_DOSE) {
    showMsg(t('bigGulp', { ml, min: MIN_DOSE, max: MAX_DOSE }), 'bad');
  } else if (lastHour > HOUR_LIMIT) {
    showMsg(t('hourLimit', { x: HOUR_LIMIT }), 'bad');
  } else if (before < goal && total >= goal) {
    showMsg(t('goalReached'), 'good');
  } else if (total > goal + 500) {
    showMsg(t('pastGoal'), '');
  }
  render();
}

function pruneOld() {
  const cutoff = Date.now() - 90 * 864e5;
  [S.log, S.hot].forEach(obj => Object.keys(obj).forEach(k => {
    if (new Date(k + 'T00:00:00').getTime() < cutoff) delete obj[k];
  }));
  Object.keys(S.notified).forEach(k => { if (k.slice(0, 10) !== dayKey()) delete S.notified[k]; });
}

function undoLast() {
  const k = dayKey();
  if (S.log[k] && S.log[k].length) { S.log[k].pop(); save(); render(); }
}

function setGoal(ml) { S.goalMl = Math.max(500, Math.min(6000, ml)); save(); render(); }

function setHot(level) {
  const was = hotLevel();
  if (level === was) return;
  if (level) S.hot[dayKey()] = level; else delete S.hot[dayKey()];
  save(); render();
  showMsg(level ? t('hotMsg', { g: goalFor() }) : t('hotOff', { g: goalFor() }), level ? '' : 'good');
}

function adjustHot(i, d) {
  S.hotExtra[i] = Math.max(100, Math.min(2000, S.hotExtra[i] + d));
  if (S.hotExtra[1] < S.hotExtra[0]) S.hotExtra[1] = S.hotExtra[0];
  save(); render();
}

function setLang(l) { S.lang = l; save(); $('#msg').hidden = true; applyStatic(); render(); }

/* =====================================================================
   REMINDERS
   ===================================================================== */
const notifSupported = () => 'Notification' in window;

function updateAlertUI() {
  const note = $('#alertNote');
  let key = 'alertsOff', msg;
  if (!notifSupported()) msg = 'alertUnsupported';
  else if (Notification.permission === 'denied') msg = 'alertDenied';
  else if (S.alerts && Notification.permission === 'granted') { key = 'alertsOn'; msg = 'alertOn'; }
  else msg = 'alertAsk';
  $('#alertLbl').textContent = t(key);
  note.textContent = t(msg);
}

async function toggleAlerts() {
  if (S.alerts) { S.alerts = false; save(); updateAlertUI(); return; }
  if (!notifSupported()) { updateAlertUI(); return; }
  try {
    const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    S.alerts = perm === 'granted';
  } catch (e) { S.alerts = false; }
  save(); updateAlertUI();
  if (S.alerts) fireAlert(t('alertTest'), true);
}

function fireAlert(body, test) {
  showMsg(body, 'good');
  if (S.alerts && notifSupported() && Notification.permission === 'granted') {
    const opts = { body, icon: 'icons/icon-192.png', badge: 'icons/favicon-32.png', tag: test ? 'pw-test' : 'pw-reminder', lang: S.lang, dir: S.lang === 'ar' ? 'rtl' : 'ltr' };
    const title = S.lang === 'ar' ? 'ماء بيكسل' : 'Pixel Water';
    if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) {
      navigator.serviceWorker.getRegistration().then(r => {
        if (r) r.showNotification(title, opts); else new Notification(title, opts);
      }).catch(() => { try { new Notification(title, opts); } catch (e) {} });
    } else { try { new Notification(title, opts); } catch (e) {} }
  }
}

function checkReminders() {
  const nm = nowMin();
  const total = todayTotal();
  const goal = goalFor();
  if (total >= goal) return;
  const p = plan();
  p.times.forEach(tm => {
    const id = `${dayKey()}@${tm}`;
    if (nm >= tm && nm < tm + 20 && !S.notified[id]) {
      S.notified[id] = true; save();
      fireAlert(t('remind', { d: p.dose, t: total, g: goal }));
    }
  });
}

/* ---------- calendar export (normal-day plan, repeats daily) ---------- */
function buildICS(p) {
  const d = new Date();
  const date = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const hhmm = m => `${pad(Math.floor(m / 60) % 24)}${pad(m % 60)}00`;
  const out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PixelWater//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:' + (S.lang === 'ar' ? 'ماء بيكسل' : 'Pixel Water')];
  p.times.forEach((tm, i) => {
    out.push(
      'BEGIN:VEVENT',
      `UID:pixelwater-${i}-${tm}-${p.dose}@pixelwater.local`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${date}T${hhmm(tm)}`,
      `DTEND:${date}T${hhmm(tm + 5)}`,
      'RRULE:FREQ=DAILY',
      `SUMMARY:${t('icsSummary', { d: p.dose })}`,
      `DESCRIPTION:${t('icsDesc', { d: p.dose })}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${t('icsAlarm')}`, 'TRIGGER:PT0M', 'END:VALARM',
      'END:VEVENT'
    );
  });
  out.push('END:VCALENDAR');
  return out.join('\r\n');
}

async function exportICS() {
  const normal = computePlan(S.goalMl, S.wake, S.sleep);
  const blob = new Blob([buildICS(normal)], { type: 'text/calendar' });
  const name = 'pixel-water-reminders.ics';
  try {
    const file = new File([blob], name, { type: 'text/calendar' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: t('icsShare') });
      return;
    }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  showMsg(t('icsFallback'), '');
}

/* =====================================================================
   WIRING
   ===================================================================== */
function setTab(name) {
  ['today', 'stats', 'setup'].forEach(x => { $('#screen-' + x).hidden = x !== name; });
  $$('.tab').forEach(b => b.classList.toggle('on', b.dataset.tab === name));
  paintSprites();
  window.scrollTo(0, 0);
}

function init() {
  applyStatic();
  paintSprites();
  $$('.tab').forEach(b => b.addEventListener('click', () => setTab(b.dataset.tab)));

  $('#langBtn').addEventListener('click', () => setLang(S.lang === 'ar' ? 'en' : 'ar'));
  $$('[data-hot]').forEach(b => b.addEventListener('click', () => setHot(+b.dataset.hot)));

  $('#addDose').addEventListener('click', () => addWater(plan().dose));
  $$('[data-add]').forEach(b => b.addEventListener('click', () => addWater(+b.dataset.add)));
  $('#undo').addEventListener('click', undoLast);

  $('#cMinus').addEventListener('click', () => { S.custom = Math.max(50, S.custom - 50); save(); render(); });
  $('#cPlus').addEventListener('click',  () => { S.custom = Math.min(1000, S.custom + 50); save(); render(); });
  $('#cAdd').addEventListener('click', () => addWater(S.custom));

  $('#gMinus').addEventListener('click', () => setGoal(S.goalMl - 250));
  $('#gPlus').addEventListener('click',  () => setGoal(S.goalMl + 250));
  const shift = (key, d) => { S[key] = fmt((toMin(S[key]) + d + 1440) % 1440); save(); render(); };
  $('#wMinus').addEventListener('click', () => shift('wake', -30));
  $('#wPlus').addEventListener('click',  () => shift('wake', 30));
  $('#sMinus').addEventListener('click', () => shift('sleep', -30));
  $('#sPlus').addEventListener('click',  () => shift('sleep', 30));
  $('#h1Minus').addEventListener('click', () => adjustHot(0, -100));
  $('#h1Plus').addEventListener('click',  () => adjustHot(0, 100));
  $('#h2Minus').addEventListener('click', () => adjustHot(1, -100));
  $('#h2Plus').addEventListener('click',  () => adjustHot(1, 100));

  $('#enableAlerts').addEventListener('click', toggleAlerts);
  $('#icsBtn').addEventListener('click', exportICS);
  $('#hideHint').addEventListener('click', () => { S.hideHint = true; save(); renderHint(); });
  $('#resetBtn').addEventListener('click', () => {
    if (confirm(t('resetConfirm'))) {
      const lang = S.lang;
      localStorage.removeItem(KEY); S = load(); S.lang = lang; save();
      applyStatic(); render(); setTab('today');
    }
  });

  pruneOld();
  render();
  checkReminders();

  setInterval(() => { frame++; drawBottle(goalFor() ? todayTotal() / goalFor() : 0, frame); }, 450);
  setInterval(() => { checkReminders(); render(); }, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { checkReminders(); render(); } });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
}

document.addEventListener('DOMContentLoaded', init);

/* tiny test hook (used by automated checks only) */
window.__pw = { computePlan, buildICS, setLang: l => setLang(l), setHot: l => setHot(l) };
})();
