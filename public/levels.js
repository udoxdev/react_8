// Рівні уроку: один список для сторінки учня, панелі адміна і сервера.
// type: "quiz" — бали ставляться автоматично за тест;
//       "photo" — учень надсилає скрін або фото, бали ставить адмін.
(function (root) {
  var LESSON = {
    course: 'Frontend · Модуль React',
    title: 'Вхід і захищені сторінки',
    num: 8,
    kahoot: ''
  };
  var LEVELS = [
    { id: 'l1', icon: '📦', title: 'Каркас і запуск',               tag: 'Разом',    type: 'photo', points: 5 },
    { id: 'l2', icon: '🎟', title: 'Як працює вхід',                tag: 'Теорія',   type: 'quiz',  points: 10 },
    { id: 'l3', icon: '🔑', title: 'Практика 1. Вхід на сервері',   tag: 'Практика', type: 'photo', points: 15 },
    { id: 'l4', icon: '🛡', title: 'Практика 2. Охоронець і /api/me', tag: 'Практика', type: 'photo', points: 15 },
    { id: 'l5', icon: '⚛️', title: 'Токен у React',                 tag: 'Теорія',   type: 'quiz',  points: 10 },
    { id: 'l6', icon: '📝', title: 'Практика 3. Форма входу',       tag: 'Практика', type: 'photo', points: 15 },
    { id: 'l7', icon: '🚪', title: 'Практика 4. Захищені сторінки', tag: 'Практика', type: 'photo', points: 15 },
    { id: 'l8', icon: '🏆', title: 'Фінальний тест',                tag: 'Фінал',    type: 'quiz',  points: 15 }
  ];
  // Бали за тест: без помилок — усі; кожна помилка −2; але не менше половини.
  function quizPoints(max, mistakes) {
    return Math.max(Math.ceil(max / 2), max - 2 * Math.max(0, mistakes | 0));
  }
  var api = { LESSON: LESSON, LEVELS: LEVELS, quizPoints: quizPoints,
    MAX: LEVELS.reduce(function (a, l) { return a + l.points; }, 0) };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CREATOR = api;
})(this);
