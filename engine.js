/* CappyPasta - GDevelop: silnik zdarzeń, wyrażeń i sceny.
   Zdarzenie = warunki (lewa kolumna) + akcje (prawa) + podzdarzenia.
   Warunki wybierają („pickują”) instancje obiektów, a akcje działają tylko na wybranych — jak w GDevelop. */
(function (root) {
  'use strict';
  const W = 640, H = 400;

  /* ---------- wyrażenia ---------- */
  class GError extends Error { constructor(msg) { super(msg); this.gmsg = msg; } }
  const ID = /[A-Za-z_À-ſ]/, IDC = /[A-Za-z0-9_À-ſ]/;
  function tokenize(src) {
    const t = []; let i = 0;
    while (i < src.length) {
      const c = src[i];
      if (/\s/.test(c)) { i++; continue; }
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
        let j = i; while (j < src.length && /[0-9.]/.test(src[j])) j++;
        const s = src.slice(i, j); if ((s.match(/\./g) || []).length > 1) throw new GError('Niepoprawna liczba „' + s + '”.');
        t.push({ k: 'num', v: parseFloat(s) }); i = j; continue;
      }
      if (c === '"') {
        let j = i + 1, s = '';
        while (j < src.length && src[j] !== '"') { if (src[j] === '\\' && j + 1 < src.length) { s += src[j + 1] === 'n' ? '\n' : src[j + 1]; j += 2; } else s += src[j++]; }
        if (j >= src.length) throw new GError('Brakuje zamykającego cudzysłowu " w tekście.');
        t.push({ k: 'str', v: s }); i = j + 1; continue;
      }
      if (c === '“' || c === '”' || c === '„') throw new GError('Użyj zwykłego cudzysłowu " zamiast „ lub ”.');
      if (ID.test(c)) { let j = i; while (j < src.length && IDC.test(src[j])) j++; t.push({ k: 'id', v: src.slice(i, j) }); i = j; continue; }
      if ('+-*/%(),.'.includes(c)) { t.push({ k: c }); i++; continue; }
      throw new GError('Nieznany znak „' + c + '” w wyrażeniu.');
    }
    t.push({ k: 'end' });
    return t;
  }
  function parseExpr(src) {
    if (!String(src).trim()) throw new GError('Pole jest puste — wpisz wartość.');
    const t = tokenize(String(src)); let p = 0;
    const peek = () => t[p], next = () => t[p++];
    const expect = (k, msg) => { if (peek().k !== k) throw new GError(msg); return next(); };
    function args() {
      expect('(', 'Brakuje nawiasu (.'); const a = [];
      if (peek().k !== ')') { a.push(add()); while (peek().k === ',') { next(); a.push(add()); } }
      expect(')', 'Brakuje nawiasu zamykającego ).'); return a;
    }
    function prim() {
      const k = peek();
      if (k.k === 'num') { next(); return { k: 'num', v: k.v }; }
      if (k.k === 'str') { next(); return { k: 'str', v: k.v }; }
      if (k.k === '(') { next(); const e = add(); expect(')', 'Brakuje nawiasu zamykającego ).'); return e; }
      if (k.k === '-') { next(); return { k: 'neg', e: prim() }; }
      if (k.k === 'id') {
        next();
        if (peek().k === '(') return { k: 'call', fn: k.v, args: args() };
        if (peek().k === '.') {
          next(); const m = expect('id', 'Po kropce wpisz nazwę, np. Kapibara.X().');
          if (peek().k === '(') return { k: 'ocall', obj: k.v, fn: m.v, args: args() };
          return { k: 'ovar', obj: k.v, name: m.v };
        }
        return { k: 'var', name: k.v };
      }
      if (k.k === 'end') throw new GError('Wyrażenie urywa się — czegoś brakuje na końcu.');
      throw new GError('Nie spodziewałem się „' + k.k + '” w tym miejscu.');
    }
    function mul() { let a = prim(); while (['*', '/', '%'].includes(peek().k)) { const op = next().k; a = { k: 'bin', op, a, b: prim() }; } return a; }
    function add() { let a = mul(); while (['+', '-'].includes(peek().k)) { const op = next().k; a = { k: 'bin', op, a, b: mul() }; } return a; }
    const e = add();
    if (peek().k !== 'end') throw new GError('Nadmiarowy fragment po wyrażeniu. Brakuje operatora, np. + ?');
    return e;
  }
  const exprCache = new Map();
  function compile(src) {
    const key = String(src);
    if (!exprCache.has(key)) { try { exprCache.set(key, { ast: parseExpr(key) }); } catch (e) { exprCache.set(key, { err: e.gmsg || e.message }); } }
    const c = exprCache.get(key); if (c.err) throw new GError(c.err); return c.ast;
  }
  const fmtNum = (n) => Number.isInteger(n) ? String(n) : String(Math.round(n * 1000) / 1000);
  const toStr = (v) => typeof v === 'number' ? fmtNum(v) : String(v);

  /* ---------- wygląd obiektów ---------- */
  const LOOKS = {
    capy: { w: 44, h: 30, label: 'Kapibara' }, leaf: { w: 26, h: 22, label: 'liść' }, rock: { w: 40, h: 34, label: 'kamień' },
    pond: { w: 150, h: 116, label: 'staw', inset: 16 }, caiman: { w: 66, h: 24, label: 'kajman' }, melon: { w: 28, h: 24, label: 'melon' },
    flag: { w: 22, h: 40, label: 'flaga' }, bush: { w: 46, h: 34, label: 'krzak' },
    ground: { w: 80, h: 24, label: 'ziemia', inset: 0 }, spikes: { w: 40, h: 16, label: 'kolce', inset: 2 }, coin: { w: 18, h: 18, label: 'moneta' },
    bullet: { w: 12, h: 12, label: 'pocisk', inset: 1 }, gem: { w: 14, h: 14, label: 'kryształ' }, wall: { w: 32, h: 32, label: 'ściana', inset: 0 },
    key: { w: 22, h: 14, label: 'klucz' }, door: { w: 32, h: 32, label: 'drzwi', inset: 0 }, fire: { w: 30, h: 34, label: 'ognisko' },
    knight: { w: 34, h: 40, label: 'rycerz' }, bat: { w: 30, h: 20, label: 'nietoperz' }, orb: { w: 16, h: 16, label: 'kula', inset: 2 }
  };

  /* ---------- katalog instrukcji ---------- */
  const KEYS = ['Left', 'Right', 'Up', 'Down', 'Space'];
  const KEYNAME = { Left: 'Strzałka w lewo', Right: 'Strzałka w prawo', Up: 'Strzałka w górę', Down: 'Strzałka w dół', Space: 'Spacja' };
  const CMP = ['=', '≠', '<', '>', '≤', '≥'];
  const SETOP = { '=': 'ustaw na', '+': 'dodaj', '-': 'odejmij', '*': 'pomnóż przez', '/': 'podziel przez' };
  const P = {
    obj: (label, kind) => ({ t: 'obj', label: label || 'Obiekt', kind }),
    expr: (label, def) => ({ t: 'expr', label, def: def ?? '0' }),
    str: (label, def) => ({ t: 'str', label, def: def ?? '""' }),
    key: () => ({ t: 'key', label: 'Klawisz', def: 'Right' }),
    cmp: () => ({ t: 'cmp', label: 'Porównanie', def: '=' }),
    setop: () => ({ t: 'setop', label: 'Działanie', def: '=' }),
    vname: (label, scope) => ({ t: 'var', label: label || 'Nazwa zmiennej', scope }),
    tname: () => ({ t: 'timer', label: 'Nazwa timera', def: 'zegar' }),
    sname: (label, def) => ({ t: 'timer', label, def }),
    yesno: (label) => ({ t: 'yesno', label, def: 'tak' }),
    choice: (label, opts) => ({ t: 'choice', label, opts, def: opts[0] }),
    beh: () => ({ t: 'beh', label: 'Zachowanie' }),
    prop: () => ({ t: 'prop', label: 'Właściwość' })
  };
  const CONDS = {
    SceneStart: { g: 'Scena', n: 'Na początku sceny', d: 'Prawdziwy tylko w pierwszej klatce gry. Tu ustawia się stan początkowy.', p: [], s: 'Na początku sceny', i: 'scene' },
    KeyPressed: { g: 'Klawiatura', n: 'Klawisz jest wciśnięty', d: 'Prawdziwy w każdej klatce, w której klawisz jest przytrzymany.', p: [P.key()], s: 'Klawisz {0} jest wciśnięty', i: 'key' },
    KeyJustPressed: { g: 'Klawiatura', n: 'Klawisz został właśnie wciśnięty', d: 'Prawdziwy tylko w klatce, w której klawisz został naciśnięty.', p: [P.key()], s: 'Klawisz {0} został właśnie wciśnięty', i: 'key' },
    Collision: { g: 'Kolizje', n: 'Kolizja', d: 'Sprawdza, czy obiekty na siebie nachodzą. Wybiera tylko te instancje, które się stykają.', p: [P.obj('Obiekt', 'sprite'), P.obj('Drugi obiekt', 'sprite')], s: '{0} jest w kolizji z {1}', i: 'coll' },
    Distance: { g: 'Pozycja', n: 'Odległość między obiektami', d: 'Prawdziwy, gdy środki obiektów są bliżej niż podana liczba pikseli.', p: [P.obj('Obiekt', 'sprite'), P.obj('Drugi obiekt', 'sprite'), P.expr('Odległość (px)', '100')], s: '{0} jest bliżej niż {2} px od {1}', i: 'pos' },
    PosX: { g: 'Pozycja', n: 'Porównaj pozycję X', d: 'Porównuje pozycję X (lewą krawędź) obiektu.', p: [P.obj(), P.cmp(), P.expr('Wartość', '0')], s: 'Pozycja X obiektu {0} {1} {2}', i: 'pos' },
    PosY: { g: 'Pozycja', n: 'Porównaj pozycję Y', d: 'Porównuje pozycję Y (górną krawędź) obiektu. Y rośnie w dół ekranu.', p: [P.obj(), P.cmp(), P.expr('Wartość', '0')], s: 'Pozycja Y obiektu {0} {1} {2}', i: 'pos' },
    SceneVar: { g: 'Zmienne', n: 'Porównaj zmienną sceny', d: 'Porównuje wartość zmiennej sceny z liczbą albo tekstem.', p: [P.vname('Zmienna', 'scene'), P.cmp(), P.expr('Wartość', '0')], s: 'Zmienna sceny {0} {1} {2}', i: 'var' },
    ObjVar: { g: 'Zmienne', n: 'Porównaj zmienną obiektu', d: 'Każda instancja ma własne zmienne. Wybiera instancje spełniające warunek.', p: [P.obj(), P.vname('Zmienna', 'object'), P.cmp(), P.expr('Wartość', '0')], s: 'Zmienna {1} obiektu {0} {2} {3}', i: 'var' },
    GlobalVar: { g: 'Zmienne', n: 'Porównaj zmienną globalną', d: 'Zmienne globalne przetrwają restart sceny i zmianę poziomu.', p: [P.vname('Zmienna', 'global'), P.cmp(), P.expr('Wartość', '0')], s: 'Zmienna globalna {0} {1} {2}', i: 'var' },
    Compare: { g: 'Wspólne', n: 'Porównaj dwie liczby', d: 'Porównuje dwa dowolne wyrażenia.', p: [P.expr('Pierwsza wartość', '0'), P.cmp(), P.expr('Druga wartość', '0')], s: '{0} {1} {2}', i: 'cmp' },
    Once: { g: 'Wspólne', n: 'Wyzwól raz', d: 'Przepuszcza zdarzenie tylko raz, w pierwszej klatce, gdy pozostałe warunki stają się prawdziwe. Kolejny raz — dopiero gdy przestaną i znów zaczną być spełnione.', p: [], s: 'Wyzwól raz', i: 'once' },
    Timer: { g: 'Timery', n: 'Wartość timera', d: 'Prawdziwy, gdy od uruchomienia timera minęło co najmniej tyle sekund. Timer trzeba najpierw uruchomić akcją.', p: [P.expr('Sekundy', '1'), P.tname()], s: 'Upłynęło {0} s na timerze {1}', i: 'timer' },
    Count: { g: 'Obiekty', n: 'Liczba obiektów', d: 'Porównuje, ile instancji obiektu jest na scenie.', p: [P.obj('Obiekt', 'sprite'), P.cmp(), P.expr('Liczba', '0')], s: 'Liczba obiektów {0} {1} {2}', i: 'obj' },
    BProp: { g: 'Zachowania własne', n: 'Porównaj właściwość zachowania', d: 'Porównuje właściwość własnego zachowania wybranych instancji, np. HP z zachowania Zdrowie.', p: [P.obj('Obiekt', 'sprite'), P.beh(), P.prop(), P.cmp(), P.expr('Wartość', '0')], s: 'Właściwość {2} zachowania {1} obiektu {0} {3} {4}', i: 'beh' },
    BCreated: { g: 'Wewnątrz zachowania', n: 'Przy utworzeniu obiektu', d: 'Tylko w edytorze zachowania. Prawdziwy w pierwszej klatce życia obiektu — tu zapamiętuje się stan początkowy.', p: [], s: 'Przy utworzeniu obiektu', i: 'scene', inBeh: true },
    PropCmp: { g: 'Wewnątrz zachowania', n: 'Porównaj właściwość', d: 'Tylko w edytorze zachowania. Porównuje właściwość tego zachowania.', p: [P.prop(), P.cmp(), P.expr('Wartość', '0')], s: 'Właściwość {0} {1} {2}', i: 'var', inBeh: true },
    PointInside: { g: 'Kolizje', n: 'Punkt wewnątrz obiektu', d: 'Wybiera instancje, które zawierają punkt (X; Y). Przydatne do sprawdzania, czy przed postacią jest ściana.', p: [P.obj('Obiekt', 'sprite'), P.expr('X punktu', '0'), P.expr('Y punktu', '0')], s: 'Punkt {1}; {2} jest wewnątrz {0}', i: 'coll' },
    Nearest: { g: 'Obiekty', n: 'Wybierz najbliższy obiekt', d: 'Z instancji obiektu zostawia tylko jedną — najbliższą punktowi. Kolejne akcje działają tylko na nią.', p: [P.obj('Obiekt', 'sprite'), P.expr('X punktu', '0'), P.expr('Y punktu', '0')], s: 'Wybierz {0} najbliższy punktowi {1}; {2}', i: 'obj' },
    OnFloor: { g: 'Platformówka', n: 'Stoi na podłożu', d: 'Prawdziwy, gdy postać z zachowaniem Platformer stoi na platformie.', p: [P.obj('Obiekt', 'sprite')], s: '{0} stoi na podłożu', i: 'beh' },
    Falling: { g: 'Platformówka', n: 'Spada', d: 'Prawdziwy, gdy postać leci w dół i nie stoi na platformie.', p: [P.obj('Obiekt', 'sprite')], s: '{0} spada', i: 'beh' },
    StoreExists: { g: 'Zapis gry', n: 'Wartość istnieje w magazynie', d: 'Sprawdza, czy w magazynie zapisu (Storage) jest już zapisana wartość. Magazyn przetrwa zamknięcie gry.', p: [P.sname('Magazyn', 'zapis'), P.sname('Klucz', 'rekord')], s: 'W magazynie {0} istnieje {1}', i: 'save' },
    IsMoving: { g: 'Zachowania', n: 'Obiekt się porusza (top-down)', d: 'Prawdziwy, gdy zachowanie ruchu top-down porusza obiekt.', p: [P.obj('Obiekt', 'sprite')], s: '{0} się porusza', i: 'beh' }
  };
  const ACTS = {
    SetText: { g: 'Tekst', n: 'Zmień tekst', d: 'Ustawia napis wyświetlany przez obiekt tekstowy. Tekst wpisuje się w cudzysłowie: "Cześć".', p: [P.obj('Obiekt tekstowy', 'text'), P.str('Tekst', '"Cześć!"')], s: 'Zmień tekst {0} na {1}', i: 'text' },
    SetPos: { g: 'Pozycja', n: 'Ustaw pozycję', d: 'Przenosi obiekt w podane miejsce. X i Y to lewy górny róg obiektu.', p: [P.obj('Obiekt', 'sprite'), P.expr('X', '0'), P.expr('Y', '0')], s: 'Ustaw pozycję {0} na {1}; {2}', i: 'pos' },
    ChangeX: { g: 'Pozycja', n: 'Zmień pozycję X', d: 'Ustawia albo zmienia pozycję X obiektu.', p: [P.obj('Obiekt', 'sprite'), P.setop(), P.expr('Wartość', '0')], s: 'Pozycja X obiektu {0}: {1} {2}', i: 'pos' },
    ChangeY: { g: 'Pozycja', n: 'Zmień pozycję Y', d: 'Ustawia albo zmienia pozycję Y obiektu. Y rośnie w dół.', p: [P.obj('Obiekt', 'sprite'), P.setop(), P.expr('Wartość', '0')], s: 'Pozycja Y obiektu {0}: {1} {2}', i: 'pos' },
    Force: { g: 'Ruch', n: 'Dodaj siłę', d: 'Siła porusza obiekt (piksele na sekundę). Chwilowa działa tylko w tej klatce, stała — aż do zatrzymania.', p: [P.obj('Obiekt', 'sprite'), P.expr('Prędkość X (px/s)', '0'), P.expr('Prędkość Y (px/s)', '0'), P.choice('Rodzaj siły', ['chwilowa', 'stała'])], s: 'Dodaj do {0} siłę X: {1}, Y: {2} ({3})', i: 'force' },
    ForceToward: { g: 'Ruch', n: 'Dodaj siłę w stronę punktu', d: 'Porusza obiekt w stronę punktu z daną prędkością (siła chwilowa).', p: [P.obj('Obiekt', 'sprite'), P.expr('X celu', '0'), P.expr('Y celu', '0'), P.expr('Prędkość (px/s)', '100')], s: 'Dodaj do {0} siłę {3} px/s w stronę punktu {1}; {2}', i: 'force' },
    Stop: { g: 'Ruch', n: 'Zatrzymaj obiekt', d: 'Usuwa wszystkie siły działające na obiekt.', p: [P.obj('Obiekt', 'sprite')], s: 'Zatrzymaj {0}', i: 'force' },
    Separate: { g: 'Kolizje', n: 'Odsuń obiekty', d: 'Wypycha pierwszy obiekt z drugiego, żeby na siebie nie nachodziły. Tak robi się ściany i przeszkody.', p: [P.obj('Obiekt', 'sprite'), P.obj('Przeszkoda', 'sprite')], s: 'Odsuń {0} od {1}', i: 'coll' },
    Create: { g: 'Obiekty', n: 'Utwórz obiekt', d: 'Tworzy nową instancję obiektu. Kolejne akcje w tym zdarzeniu działają na nowo utworzoną.', p: [P.obj('Obiekt', 'sprite'), P.expr('X', '0'), P.expr('Y', '0')], s: 'Utwórz {0} w punkcie {1}; {2}', i: 'obj' },
    Delete: { g: 'Obiekty', n: 'Usuń obiekt', d: 'Usuwa wybrane instancje obiektu ze sceny.', p: [P.obj('Obiekt', 'sprite')], s: 'Usuń {0}', i: 'obj' },
    SceneVarSet: { g: 'Zmienne', n: 'Zmień zmienną sceny', d: 'Ustawia, zwiększa albo zmniejsza zmienną sceny.', p: [P.vname('Zmienna', 'scene'), P.setop(), P.expr('Wartość', '0')], s: 'Zmienna sceny {0}: {1} {2}', i: 'var' },
    ObjVarSet: { g: 'Zmienne', n: 'Zmień zmienną obiektu', d: 'Zmienia zmienną wybranych instancji obiektu.', p: [P.obj(), P.vname('Zmienna', 'object'), P.setop(), P.expr('Wartość', '0')], s: 'Zmienna {1} obiektu {0}: {2} {3}', i: 'var' },
    GlobalVarSet: { g: 'Zmienne', n: 'Zmień zmienną globalną', d: 'Zmienna globalna przetrwa restart sceny.', p: [P.vname('Zmienna', 'global'), P.setop(), P.expr('Wartość', '0')], s: 'Zmienna globalna {0}: {1} {2}', i: 'var' },
    ResetTimer: { g: 'Timery', n: 'Uruchom timer od zera', d: 'Uruchamia timer albo zeruje go, jeśli już działa.', p: [P.tname()], s: 'Uruchom od zera timer {0}', i: 'timer' },
    FlipX: { g: 'Wygląd', n: 'Odwróć w poziomie', d: 'Odbija obrazek obiektu w poziomie, np. żeby patrzył w stronę ruchu.', p: [P.obj('Obiekt', 'sprite'), P.yesno('Odwrócić?')], s: 'Odwróć {0} w poziomie: {1}', i: 'look' },
    Visible: { g: 'Wygląd', n: 'Pokaż lub ukryj', d: 'Ukryty obiekt dalej istnieje i koliduje, tylko go nie widać.', p: [P.obj(), P.yesno('Widoczny?')], s: 'Widoczny {0}: {1}', i: 'look' },
    TopDownSpeed: { g: 'Zachowania', n: 'Maks. prędkość ruchu top-down', d: 'Zmienia maksymalną prędkość zachowania „Ruch top-down”.', p: [P.obj('Obiekt', 'sprite'), P.expr('Prędkość (px/s)', '200')], s: 'Ustaw maks. prędkość ruchu {0} na {1}', i: 'beh' },
    ForceAngle: { g: 'Ruch', n: 'Dodaj siłę pod kątem', d: 'Siła o danej prędkości w kierunku kąta: 0° w prawo, 90° w dół, 180° w lewo, 270° w górę.', p: [P.obj('Obiekt', 'sprite'), P.expr('Kąt (°)', '0'), P.expr('Prędkość (px/s)', '100'), P.choice('Rodzaj siły', ['chwilowa', 'stała'])], s: 'Dodaj do {0} siłę {2} px/s pod kątem {1}° ({3})', i: 'force' },
    PfJump: { g: 'Platformówka', n: 'Wykonaj skok', d: 'Natychmiast wybija postać z zachowaniem Platformer w górę — także w powietrzu (np. podwójny skok).', p: [P.obj('Obiekt', 'sprite')], s: 'Niech {0} skoczy', i: 'beh' },
    PfJumpSpeed: { g: 'Platformówka', n: 'Siła skoku', d: 'Zmienia prędkość wybicia zachowania Platformer.', p: [P.obj('Obiekt', 'sprite'), P.expr('Prędkość skoku (px/s)', '500')], s: 'Ustaw siłę skoku {0} na {1}', i: 'beh' },
    StoreSave: { g: 'Zapis gry', n: 'Zapisz wartość', d: 'Zapisuje liczbę albo tekst w magazynie (Storage). Wartość zostaje po zamknięciu i ponownym uruchomieniu gry.', p: [P.sname('Magazyn', 'zapis'), P.sname('Klucz', 'rekord'), P.expr('Wartość', '0')], s: 'Zapisz {2} jako {1} w magazynie {0}', i: 'save' },
    StoreLoad: { g: 'Zapis gry', n: 'Wczytaj wartość do zmiennej', d: 'Wczytuje zapisaną wartość do zmiennej sceny. Gdy nic nie zapisano, zmienna się nie zmienia.', p: [P.sname('Magazyn', 'zapis'), P.sname('Klucz', 'rekord'), P.vname('Zmienna sceny', 'scene')], s: 'Wczytaj {1} z magazynu {0} do zmiennej {2}', i: 'save' },
    StoreClear: { g: 'Zapis gry', n: 'Usuń magazyn', d: 'Kasuje wszystkie wartości z magazynu, np. przy „Nowej grze”.', p: [P.sname('Magazyn', 'zapis')], s: 'Usuń magazyn {0}', i: 'save' },
    BPropSet: { g: 'Zachowania własne', n: 'Zmień właściwość zachowania', d: 'Zmienia właściwość własnego zachowania wybranych instancji, np. odejmuje HP.', p: [P.obj('Obiekt', 'sprite'), P.beh(), P.prop(), P.setop(), P.expr('Wartość', '0')], s: 'Właściwość {2} zachowania {1} obiektu {0}: {3} {4}', i: 'beh' },
    PropSet: { g: 'Wewnątrz zachowania', n: 'Zmień właściwość', d: 'Tylko w edytorze zachowania. Właściwości to zmienne zachowania — każda instancja ma własne.', p: [P.prop(), P.setop(), P.expr('Wartość', '0')], s: 'Właściwość {0}: {1} {2}', i: 'var', inBeh: true },
    Restart: { g: 'Scena', n: 'Zrestartuj scenę', d: 'Wczytuje scenę od nowa. Zmienne sceny wracają do wartości początkowych, globalne zostają.', p: [], s: 'Zrestartuj scenę', i: 'scene' }
  };
  const BEHAVIORS = {
    TopDown: { n: 'Ruch top-down (4/8 kierunków)', d: 'Steruje obiektem strzałkami. Ma przyspieszenie i hamowanie.', props: { maxSpeed: ['Maks. prędkość (px/s)', 200], accel: ['Przyspieszenie', 400], decel: ['Hamowanie', 800] } },
    Platformer: { n: 'Postać platformówki', d: 'Grawitacja, bieg strzałkami i skok (strzałka w górę lub spacja). Stoi na obiektach z zachowaniem Platforma.', props: { maxSpeed: ['Maks. prędkość (px/s)', 220], gravity: ['Grawitacja', 1100], jumpSpeed: ['Siła skoku', 520], accel: ['Przyspieszenie', 1200], decel: ['Hamowanie', 1500] } },
    Platform: { n: 'Platforma', d: 'Obiekt, na którym może stanąć postać platformówki i przez który nie przejdzie.', props: {} }
  };

  /* ---------- scena ---------- */
  let UID = 1;
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  const cmp = (a, op, b) => {
    if (typeof a === 'string' || typeof b === 'string') { a = toStr(a); b = toStr(b); }
    switch (op) { case '=': return typeof a === 'number' ? Math.abs(a - b) < 1e-9 : a === b; case '≠': return typeof a === 'number' ? Math.abs(a - b) >= 1e-9 : a !== b; case '<': return a < b; case '>': return a > b; case '≤': return a <= b; case '≥': return a >= b; }
    throw new GError('Nieznane porównanie ' + op);
  };
  function applyOp(cur, op, v, what) {
    if (op === '=') return v;
    if (op === '+') return (typeof cur === 'string' || typeof v === 'string') ? toStr(cur) + toStr(v) : cur + v;
    if (typeof cur !== 'number' || typeof v !== 'number') throw new GError(what + ': działania ' + op + ' można używać tylko na liczbach.');
    if (op === '-') return cur - v; if (op === '*') return cur * v;
    if (op === '/') { if (v === 0) throw new GError(what + ': dzielenie przez zero.'); return cur / v; }
    throw new GError('Nieznane działanie ' + op);
  }

  class Scene {
    constructor(project, opts = {}) {
      this.proj = project; this.opts = opts; this.rand = rng(opts.seed || 7);
      this.globals = {}; Object.entries(project.globals || {}).forEach(([k, v]) => { this.globals[k] = v; });
      this.store = opts.storage || {}; this.saves = 0;
      this.err = null; this.logs = []; this.restarts = 0; this.t = 0; this.frame = 0; this.dt = 1 / 60; this.totalT = 0;
      this.objs = {}; (project.objects || []).forEach(o => { this.objs[o.name] = o; });
      this.validate();
      this.load();
    }
    validate() {
      const walk = (list, path) => list.forEach((ev, i) => {
        const pth = path.concat(i);
        const chk = (ins, kind, j) => {
          const def = (kind === 'cond' ? CONDS : ACTS)[ins.id];
          if (!def) return this.fail('Nieznana instrukcja ' + ins.id, pth, kind, j);
          if (def.inBeh && !this.vbeh) return this.fail('„' + def.n + '” działa tylko w edytorze zachowania. W zdarzeniach sceny użyj „Zmień właściwość zachowania”.', pth, kind, j);
          def.p.forEach((p, k) => {
            const v = ins.params[k];
            try {
              if (p.t === 'obj') { const o = this.objs[v]; if (!o) throw new GError('Na scenie nie ma obiektu „' + v + '”.'); if (p.kind && (o.kind || 'sprite') !== p.kind) throw new GError(p.kind === 'text' ? '„' + v + '” nie jest obiektem tekstowym.' : '„' + v + '” to obiekt tekstowy — tu potrzebny jest obiekt-sprite.'); }
              else if (p.t === 'str') { try { compile(v); } catch (e) { if (!/"/.test(String(v))) throw new GError('Tekst wpisuje się w cudzysłowie, np. "' + String(v).trim() + '".'); throw e; } }
              else if (p.t === 'expr') compile(v);
              else if (p.t === 'beh') { if (!(this.proj.behaviors || {})[v]) throw new GError('Nie ma własnego zachowania „' + v + '”.'); }
              else if (p.t === 'prop') {
                const bn = this.vbeh || ins.params[def.p.findIndex(q => q.t === 'beh')], b = (this.proj.behaviors || {})[bn];
                if (b && !(v in b.props)) throw new GError('Zachowanie ' + bn + ' nie ma właściwości „' + v + '”. Dostępne: ' + Object.keys(b.props).join(', ') + '.');
              }
              else if ((p.t === 'var' || p.t === 'timer') && !/^[A-Za-z_][A-Za-z0-9_]*$/.test(String(v || ''))) throw new GError('Nazwa „' + (v || '') + '” jest niepoprawna: tylko litery bez polskich znaków, cyfry i _.');
            } catch (e) { if (!this.err) this.fail((p.label ? p.label + ': ' : '') + (e.gmsg || e.message), pth, kind, j); }
          });
        };
        (ev.conds || []).forEach((c, j) => chk(c, 'cond', j));
        (ev.acts || []).forEach((a, j) => chk(a, 'act', j));
        if (ev.type === 'repeat') { try { compile(ev.count); } catch (e) { if (!this.err) this.fail('Liczba powtórzeń: ' + e.gmsg, pth, 'head', 0); } }
        if (ev.type === 'foreach' && !this.objs[ev.obj]) { if (!this.err) this.fail('Na scenie nie ma obiektu „' + ev.obj + '”.', pth, 'head', 0); }
        if (ev.subs) walk(ev.subs, pth);
      });
      const saved = this.objs.Obiekt;
      Object.entries(this.proj.behaviors || {}).forEach(([bn, b]) => {
        this.objs.Obiekt = { name: 'Obiekt', look: 'capy' }; this.vbeh = bn;
        walk(b.events || [], ['b:' + bn]);
      });
      this.vbeh = null; if (saved) this.objs.Obiekt = saved; else delete this.objs.Obiekt;
      walk(this.proj.events || [], []);
      this.walkCheck = true;
    }
    load() {
      this.inst = []; this.vars = {}; this.timers = {}; this.once = new Map(); this.first = true;
      this.keys = {}; this.prevKeys = {};
      Object.entries(this.proj.vars || {}).forEach(([k, v]) => { this.vars[k] = v; });
      (this.proj.instances || []).forEach(([name, x, y, size]) => this.spawn(name, x, y, size));
    }
    spawn(name, x, y, size) {
      const o = this.objs[name];
      if (this.inst.length >= 300) throw new GError('Za dużo obiektów na scenie (limit 300). Czy tworzysz je w każdej klatce?');
      const lk = LOOKS[o.look] || { w: 10, h: 10 };
      const td = o.behaviors && o.behaviors.TopDown && o.behaviors.TopDown.enabled ? Object.assign({}, o.behaviors.TopDown) : null;
      const i = { id: UID++, name, x, y, w: o.kind === 'text' ? 0 : lk.w, h: o.kind === 'text' ? 0 : lk.h, look: o.look, kind: o.kind || 'sprite', text: o.text || '', size: o.size || 20, color: o.color || '#ffffff', vars: Object.assign({}, o.vars || {}), forces: [], perm: [], vx: 0, vy: 0, moving: false, flip: false, visible: true, td, tdv: { x: 0, y: 0 }, born: this.t };
      if (size) { i.w = size.w || i.w; i.h = size.h || i.h; if (size.vars) Object.assign(i.vars, size.vars); if (size.props) i.propOv = size.props; }
      const pfb = o.behaviors && o.behaviors.Platformer;
      i.pf = pfb && pfb.enabled ? Object.assign({ maxSpeed: 220, gravity: 1100, jumpSpeed: 520, accel: 1200, decel: 1500 }, pfb, { vx: 0, vy: 0, onFloor: false, jumps: 0 }) : null;
      if (i.pf) i.td = null;
      i.plat = !!(o.behaviors && o.behaviors.Platform && o.behaviors.Platform.enabled);
      i.cb = {}; i.cbNew = {};
      Object.entries(o.behaviors || {}).forEach(([bn, cfg]) => {
        const b = (this.proj.behaviors || {})[bn];
        if (b && cfg && cfg.enabled) { i.cb[bn] = Object.assign({}, b.props, cfg.props || {}, (i.propOv || {})[bn] || {}); i.cbNew[bn] = true; }
      });
      this.inst.push(i); return i;
    }
    fail(msg, path, kind, idx) { if (!this.err) this.err = { msg, path: path || null, kind: kind || null, idx: idx ?? null }; }
    log(s) { if (this.logs.length < 300) this.logs.push({ t: this.t, s }); }
    all(name) { if (name === 'Obiekt' && this.bctx) return this.bctx.inst.dead ? [] : [this.bctx.inst]; return this.inst.filter(i => i.name === name && !i.dead); }
    pick(picks, name) { return picks[name] ? picks[name] : this.all(name); }
    first1(picks, name) { const l = this.pick(picks, name); return l[0] || null; }
    hit(a, b) {
      const ia = (LOOKS[a.look] || {}).inset || 3, ib = (LOOKS[b.look] || {}).inset || 3;
      return a.x + ia < b.x + b.w - ib && a.x + a.w - ia > b.x + ib && a.y + ia < b.y + b.h - ib && a.y + a.h - ia > b.y + ib;
    }
    cx(i) { return i.x + i.w / 2; } cy(i) { return i.y + i.h / 2; }
    /* --- wyrażenia --- */
    ev(src, picks) { return this.evalA(compile(src), picks); }
    num(src, picks, what) { const v = this.ev(src, picks); if (typeof v !== 'number' || !Number.isFinite(v)) throw new GError((what || 'Wartość') + ' musi być liczbą, a jest ' + (typeof v === 'string' ? 'tekstem "' + v + '". Użyj ToNumber() albo usuń cudzysłów.' : 'niepoprawna.')); return v; }
    evalA(e, picks) {
      switch (e.k) {
        case 'num': case 'str': return e.v;
        case 'neg': { const v = this.evalA(e.e, picks); if (typeof v !== 'number') throw new GError('Minus przed tekstem nie ma sensu.'); return -v; }
        case 'bin': {
          const a = this.evalA(e.a, picks), b = this.evalA(e.b, picks);
          if (e.op === '+') { if (typeof a === 'string' || typeof b === 'string') { if (typeof a !== typeof b) throw new GError('Nie można dodać tekstu i liczby. Zamień liczbę na tekst: ToString(' + (typeof a === 'number' ? 'liczba' : 'Punkty') + ').'); return a + b; } return a + b; }
          if (typeof a !== 'number' || typeof b !== 'number') throw new GError('Działanie ' + e.op + ' działa tylko na liczbach.');
          if (e.op === '-') return a - b; if (e.op === '*') return a * b;
          if (e.op === '/') { if (b === 0) throw new GError('Dzielenie przez zero.'); return a / b; }
          if (e.op === '%') return a % b;
          break;
        }
        case 'var': {
          if (this.bctx && e.name in this.bctx.inst.cb[this.bctx.beh]) return this.bctx.inst.cb[this.bctx.beh][e.name];
          if (e.name in this.vars) return this.vars[e.name];
          if (e.name in this.globals) return this.globals[e.name];
          if (this.objs[e.name]) throw new GError('„' + e.name + '” to obiekt. Użyj np. ' + e.name + '.X() albo ' + e.name + '.NazwaZmiennej.');
          const known = Object.keys(this.vars).concat(Object.keys(this.globals));
          throw new GError('Nie ma zmiennej „' + e.name + '”.' + (known.length ? ' Dostępne: ' + known.join(', ') + '.' : ' Dodaj ją w panelu Zmienne.') + ' Jeśli to tekst, wpisz go w cudzysłowie: "' + e.name + '".');
        }
        case 'ovar': {
          if (!this.objs[e.obj]) throw new GError('Nie ma obiektu „' + e.obj + '”.');
          const i = this.first1(picks, e.obj); if (!i) return 0;
          if (!(e.name in i.vars)) throw new GError('Obiekt ' + e.obj + ' nie ma zmiennej „' + e.name + '”.' + (/^[A-Z][a-zA-Z]*$/.test(e.name) && ['X', 'Y', 'Width', 'Height'].includes(e.name) ? ' Może chodziło o ' + e.obj + '.' + e.name + '() z nawiasami?' : ''));
          return i.vars[e.name];
        }
        case 'ocall': {
          if (!this.objs[e.obj]) throw new GError('Nie ma obiektu „' + e.obj + '”.');
          const i = this.first1(picks, e.obj), lazy = ['AngleToObject', 'Distance', 'AngleToPosition'].includes(e.fn), a = lazy ? [] : e.args.map(x => this.evalA(x, picks));
          const M = { X: () => i.x, Y: () => i.y, CenterX: () => this.cx(i), CenterY: () => this.cy(i), Width: () => i.w, Height: () => i.h, Count: () => this.pick(picks, e.obj).length };
          if (e.fn === 'AngleToObject') {
            const other = e.args[0] && e.args[0].k === 'var' ? e.args[0].name : null;
            if (!other || !this.objs[other]) throw new GError('AngleToObject() potrzebuje nazwy obiektu, np. ' + e.obj + '.AngleToObject(Kajman).');
            const j = this.first1(picks, other); if (!i || !j) return 0;
            return Math.atan2(this.cy(j) - this.cy(i), this.cx(j) - this.cx(i)) * 180 / Math.PI;
          }
          if (e.fn === 'AngleToPosition') { const a2 = e.args.map(x => this.evalA(x, picks)); if (a2.length !== 2) throw new GError('AngleToPosition(x, y) przyjmuje dwie liczby.'); if (!i) return 0; return Math.atan2(a2[1] - this.cy(i), a2[0] - this.cx(i)) * 180 / Math.PI; }
          if (e.fn === 'Distance') {
            const other = e.args[0] && e.args[0].k === 'var' ? e.args[0].name : null;
            if (!other || !this.objs[other]) throw new GError('Distance() potrzebuje nazwy obiektu, np. ' + e.obj + '.Distance(Kajman).');
            const j = this.first1(picks, other); if (!i || !j) return 0;
            return Math.hypot(this.cx(i) - this.cx(j), this.cy(i) - this.cy(j));
          }
          if (!M[e.fn]) throw new GError('Obiekt nie ma funkcji ' + e.fn + '(). Dostępne: X(), Y(), CenterX(), CenterY(), Width(), Height(), Distance(Obiekt), AngleToObject(Obiekt), AngleToPosition(x, y).');
          if (!i) return 0;
          return M[e.fn](...a);
        }
        case 'call': {
          if (e.fn === 'Count') { const o = e.args[0] && e.args[0].k === 'var' ? e.args[0].name : null; if (!o || !this.objs[o]) throw new GError('Count() potrzebuje nazwy obiektu, np. Count(Lisc).'); return this.pick(picks, o).length; }
          const a = e.args.map(x => this.evalA(x, picks));
          const need = (n, what) => { if (a.length !== n) throw new GError(e.fn + '() przyjmuje ' + n + ' ' + (n === 1 ? 'wartość' : 'wartości') + '.'); a.forEach(v => { if (what !== 'any' && typeof v !== 'number') throw new GError(e.fn + '() potrzebuje liczb.'); }); };
          const F = {
            ToString: () => { need(1, 'any'); return toStr(a[0]); },
            ToNumber: () => { need(1, 'any'); const n = parseFloat(a[0]); return Number.isFinite(n) ? n : 0; },
            Random: () => { need(1); return Math.floor(this.rand() * (Math.floor(a[0]) + 1)); },
            RandomInRange: () => { need(2); return Math.floor(a[0] + this.rand() * (Math.floor(a[1]) - Math.floor(a[0]) + 1)); },
            RandomFloatInRange: () => { need(2); return a[0] + this.rand() * (a[1] - a[0]); },
            abs: () => { need(1); return Math.abs(a[0]); }, round: () => { need(1); return Math.round(a[0]); }, floor: () => { need(1); return Math.floor(a[0]); }, ceil: () => { need(1); return Math.ceil(a[0]); },
            min: () => { need(2); return Math.min(a[0], a[1]); }, max: () => { need(2); return Math.max(a[0], a[1]); },
            clamp: () => { need(3); return Math.min(Math.max(a[0], a[1]), a[2]); }, sqrt: () => { need(1); return Math.sqrt(a[0]); },
            sin: () => { need(1); return Math.sin(a[0]); }, cos: () => { need(1); return Math.cos(a[0]); }, ToRad: () => { need(1); return a[0] * Math.PI / 180; }, ToDeg: () => { need(1); return a[0] * 180 / Math.PI; },
            TimeDelta: () => { need(0); return this.dt; }, TimeFromStart: () => { need(0); return this.t; },
            TimerElapsedTime: () => { need(1, 'any'); const tm = this.timers[toStr(a[0])]; return tm ? tm : 0; }
          };
          if (!F[e.fn]) {
            const low = Object.keys(F).find(k => k.toLowerCase() === e.fn.toLowerCase());
            throw new GError('Nie znam funkcji ' + e.fn + '().' + (low ? ' Może ' + low + '()? Wielkość liter ma znaczenie.' : ''));
          }
          return F[e.fn]();
        }
      }
      throw new GError('Niepoprawne wyrażenie.');
    }
    /* --- warunki --- */
    cond(c, picks, key) {
      const d = CONDS[c.id], p = c.params, inv = !!c.inv;
      const filt = (name, pred) => { const l = this.pick(picks, name).filter(i => inv ? !pred(i) : pred(i)); picks[name] = l; return l.length > 0; };
      switch (c.id) {
        case 'SceneStart': return this.first !== inv;
        case 'KeyPressed': return !!this.keys[p[0]] !== inv;
        case 'KeyJustPressed': return (!!this.keys[p[0]] && !this.prevKeys[p[0]]) !== inv;
        case 'Collision': {
          const A = this.pick(picks, p[0]), B = this.pick(picks, p[1]);
          if (inv) { const na = A.filter(a => !B.some(b => a !== b && this.hit(a, b))); picks[p[0]] = na; return na.length > 0; }
          const na = A.filter(a => B.some(b => a !== b && this.hit(a, b))), nb = B.filter(b => na.some(a => a !== b && this.hit(a, b)));
          picks[p[0]] = na; if (p[1] !== p[0]) picks[p[1]] = nb; return na.length > 0;
        }
        case 'Distance': {
          const dmax = this.num(p[2], picks, 'Odległość'), B = this.pick(picks, p[1]);
          const near = (a) => B.some(b => a !== b && Math.hypot(this.cx(a) - this.cx(b), this.cy(a) - this.cy(b)) < dmax);
          const r = filt(p[0], near);
          if (!inv && p[1] !== p[0]) picks[p[1]] = B.filter(b => picks[p[0]].some(a => a !== b && Math.hypot(this.cx(a) - this.cx(b), this.cy(a) - this.cy(b)) < dmax));
          return r;
        }
        case 'PosX': { const v = this.num(p[2], picks); return filt(p[0], i => cmp(i.x, p[1], v)); }
        case 'PosY': { const v = this.num(p[2], picks); return filt(p[0], i => cmp(i.y, p[1], v)); }
        case 'SceneVar': { if (!(p[0] in this.vars)) throw new GError('Nie ma zmiennej sceny „' + p[0] + '”. Dodaj ją w panelu Zmienne.'); return cmp(this.vars[p[0]], p[1], this.ev(p[2], picks)) !== inv; }
        case 'GlobalVar': { if (!(p[0] in this.globals)) throw new GError('Nie ma zmiennej globalnej „' + p[0] + '”.'); return cmp(this.globals[p[0]], p[1], this.ev(p[2], picks)) !== inv; }
        case 'ObjVar': { const v = this.ev(p[3], picks); return filt(p[0], i => { if (!(p[1] in i.vars)) throw new GError('Obiekt ' + p[0] + ' nie ma zmiennej „' + p[1] + '”.'); return cmp(i.vars[p[1]], p[2], v); }); }
        case 'Compare': return cmp(this.ev(p[0], picks), p[1], this.ev(p[2], picks)) !== inv;
        case 'Once': { const last = this.once.get(key); this.once.set(key, this.frame); return (last !== this.frame - 1) !== inv; }
        case 'Timer': { const s = this.num(p[0], picks, 'Sekundy'), tm = this.timers[p[1]]; return (tm !== undefined && tm >= s) !== inv; }
        case 'Count': return cmp(this.all(p[0]).length, p[1], this.num(p[2], picks)) !== inv;
        case 'IsMoving': return filt(p[0], i => !!i.td && Math.hypot(i.tdv.x, i.tdv.y) > 1);
        case 'PointInside': { const x = this.num(p[1], picks, 'X'), y = this.num(p[2], picks, 'Y'); return filt(p[0], i => x >= i.x && x < i.x + i.w && y >= i.y && y < i.y + i.h); }
        case 'Nearest': {
          const x = this.num(p[1], picks, 'X'), y = this.num(p[2], picks, 'Y'), l = this.pick(picks, p[0]);
          if (!l.length) return inv; let b = l[0], bd = 1e18;
          l.forEach(i => { const d = (this.cx(i) - x) ** 2 + (this.cy(i) - y) ** 2; if (d < bd) { bd = d; b = i; } });
          picks[p[0]] = inv ? l.filter(i => i !== b) : [b]; return picks[p[0]].length > 0;
        }
        case 'OnFloor': return filt(p[0], i => !!i.pf && i.pf.onFloor);
        case 'Falling': return filt(p[0], i => !!i.pf && !i.pf.onFloor && i.pf.vy > 0);
        case 'StoreExists': { const st = this.store[p[0]]; return (!!st && p[1] in st) !== inv; }
        case 'BCreated': return !!this.bctx && this.bctx.inst.cbNew[this.bctx.beh] !== inv;
        case 'PropCmp': { const pr = this.bctx.inst.cb[this.bctx.beh]; if (!(p[0] in pr)) throw new GError('Nie ma właściwości „' + p[0] + '”.'); return cmp(pr[p[0]], p[1], this.ev(p[2], picks)) !== inv; }
        case 'BProp': { const v = this.ev(p[4], picks); return filt(p[0], i => { const pr = i.cb[p[1]]; if (!pr) throw new GError(p[0] + ' nie ma zachowania „' + p[1] + '”. Włącz je w panelu Obiekty.'); return cmp(pr[p[2]], p[3], v); }); }
      }
      throw new GError('Nieznany warunek ' + (d ? d.n : c.id));
    }
    /* --- akcje --- */
    act(a, picks) {
      const p = a.params, each = (name, fn) => this.pick(picks, name).forEach(fn);
      switch (a.id) {
        case 'SetText': { const v = this.ev(p[1], picks); if (typeof v !== 'string') throw new GError('Tekst musi być tekstem. Liczbę zamień przez ToString(), a słowa wpisz w cudzysłowie.'); each(p[0], i => { i.text = v; }); return; }
        case 'SetPos': each(p[0], i => { i.x = this.num(p[1], picks, 'X'); i.y = this.num(p[2], picks, 'Y'); }); return;
        case 'ChangeX': each(p[0], i => { i.x = applyOp(i.x, p[1], this.num(p[2], picks), 'Pozycja X'); }); return;
        case 'ChangeY': each(p[0], i => { i.y = applyOp(i.y, p[1], this.num(p[2], picks), 'Pozycja Y'); }); return;
        case 'Force': each(p[0], i => { const f = { x: this.num(p[1], picks, 'Prędkość X'), y: this.num(p[2], picks, 'Prędkość Y') }; (p[3] === 'stała' ? i.perm : i.forces).push(f); }); return;
        case 'ForceToward': each(p[0], i => { const tx = this.num(p[1], picks, 'X celu'), ty = this.num(p[2], picks, 'Y celu'), sp = this.num(p[3], picks, 'Prędkość'); const dx = tx - i.x, dy = ty - i.y, L = Math.hypot(dx, dy); if (L > 0.01) i.forces.push({ x: dx / L * sp, y: dy / L * sp }); }); return;
        case 'Stop': each(p[0], i => { i.forces = []; i.perm = []; i.tdv = { x: 0, y: 0 }; }); return;
        case 'Separate': {
          const B = this.pick(picks, p[1]);
          each(p[0], i => B.forEach(b => {
            if (i === b || !this.hit(i, b)) return;
            const ia = (LOOKS[i.look] || {}).inset || 3, ib = (LOOKS[b.look] || {}).inset || 3;
            const L = (b.x + ib) - (i.x + i.w - ia), R = (b.x + b.w - ib) - (i.x + ia), U = (b.y + ib) - (i.y + i.h - ia), D = (b.y + b.h - ib) - (i.y + ia);
            const mx = Math.abs(L) < Math.abs(R) ? L : R, my = Math.abs(U) < Math.abs(D) ? U : D;
            if (Math.abs(mx) < Math.abs(my)) i.x += mx; else i.y += my;
            i.blocked = true;
          }));
          return;
        }
        case 'Create': { if (p[0] === 'Obiekt' && this.bctx) throw new GError('W zachowaniu nie można utworzyć „Obiekt”. Utwórz konkretny obiekt sceny.'); const x = this.num(p[1], picks, 'X'), y = this.num(p[2], picks, 'Y'); const n = this.spawn(p[0], x, y); picks[p[0]] = [n]; return; }
        case 'Delete': each(p[0], i => { i.dead = true; }); this.inst = this.inst.filter(i => !i.dead); picks[p[0]] = []; return;
        case 'SceneVarSet': { const v = this.ev(p[2], picks); if (!(p[0] in this.vars)) { if (p[1] !== '=') throw new GError('Nie ma zmiennej sceny „' + p[0] + '”. Dodaj ją w panelu Zmienne.'); } this.vars[p[0]] = applyOp(this.vars[p[0]] ?? 0, p[1], v, 'Zmienna ' + p[0]); return; }
        case 'GlobalVarSet': { const v = this.ev(p[2], picks); this.globals[p[0]] = applyOp(this.globals[p[0]] ?? 0, p[1], v, 'Zmienna ' + p[0]); return; }
        case 'ObjVarSet': { const v = this.ev(p[3], picks); each(p[0], i => { if (!(p[1] in i.vars) && p[1] !== '=' && p[2] !== '=') throw new GError('Obiekt ' + p[0] + ' nie ma zmiennej „' + p[1] + '”.'); i.vars[p[1]] = applyOp(i.vars[p[1]] ?? 0, p[2], v, 'Zmienna ' + p[1]); }); return; }
        case 'ResetTimer': this.timers[p[0]] = 0; return;
        case 'FlipX': each(p[0], i => { i.flip = p[1] === 'tak'; }); return;
        case 'Visible': each(p[0], i => { i.visible = p[1] === 'tak'; }); return;
        case 'TopDownSpeed': { const v = this.num(p[1], picks, 'Prędkość'); each(p[0], i => { if (!i.td) throw new GError(p[0] + ' nie ma zachowania „Ruch top-down”. Włącz je w panelu Obiekty.'); i.td.maxSpeed = v; }); return; }
        case 'Restart': this.wantRestart = true; return;
        case 'ForceAngle': each(p[0], i => { const a = this.num(p[1], picks, 'Kąt') * Math.PI / 180, sp = this.num(p[2], picks, 'Prędkość'); (p[3] === 'stała' ? i.perm : i.forces).push({ x: Math.cos(a) * sp, y: Math.sin(a) * sp }); }); return;
        case 'PfJump': each(p[0], i => { if (!i.pf) throw new GError(p[0] + ' nie ma zachowania „Postać platformówki”.'); i.pf.vy = -i.pf.jumpSpeed; i.pf.onFloor = false; i.pf.jumps++; }); return;
        case 'PfJumpSpeed': { const v = this.num(p[1], picks, 'Siła skoku'); each(p[0], i => { if (!i.pf) throw new GError(p[0] + ' nie ma zachowania „Postać platformówki”.'); i.pf.jumpSpeed = v; }); return; }
        case 'StoreSave': { const v = this.ev(p[2], picks); (this.store[p[0]] = this.store[p[0]] || {})[p[1]] = v; this.saves++; return; }
        case 'StoreLoad': { const st = this.store[p[0]]; if (st && p[1] in st) this.vars[p[2]] = st[p[1]]; return; }
        case 'StoreClear': delete this.store[p[0]]; return;
        case 'PropSet': { const pr = this.bctx.inst.cb[this.bctx.beh]; if (!(p[0] in pr)) throw new GError('Nie ma właściwości „' + p[0] + '”.'); pr[p[0]] = applyOp(pr[p[0]], p[1], this.ev(p[2], picks), 'Właściwość ' + p[0]); return; }
        case 'BPropSet': { const v = this.ev(p[4], picks); each(p[0], i => { const pr = i.cb[p[1]]; if (!pr) throw new GError(p[0] + ' nie ma zachowania „' + p[1] + '”. Włącz je w panelu Obiekty.'); pr[p[2]] = applyOp(pr[p[2]], p[3], v, 'Właściwość ' + p[2]); }); return; }
      }
      throw new GError('Nieznana akcja ' + a.id);
    }
    runList(list, picks, path) {
      for (let i = 0; i < list.length && !this.err && !this.wantRestart; i++) this.runEvent(list[i], picks, path.concat(i));
    }
    runEvent(ev, picks0, path) {
      if (ev.type === 'comment' || ev.disabled) return;
      const key = path.join('.') + (this.bctx ? '@' + this.bctx.inst.id : '');
      if (ev.type === 'repeat') {
        let n; try { n = Math.floor(this.num(ev.count, picks0, 'Liczba powtórzeń')); } catch (e) { return this.fail(e.gmsg || e.message, path, 'head', 0); }
        if (n > 1000) return this.fail('Za dużo powtórzeń (limit 1000).', path, 'head', 0);
        for (let r = 0; r < n && !this.err; r++) this.runBody(ev, Object.assign({}, picks0), path, key);
        return;
      }
      if (ev.type === 'foreach') {
        const list = this.pick(picks0, ev.obj).slice();
        for (const inst of list) { if (this.err) break; if (inst.dead) continue; const pk = Object.assign({}, picks0); pk[ev.obj] = [inst]; this.runBody(ev, pk, path, key + '#' + inst.id); }
        return;
      }
      this.runBody(ev, Object.assign({}, picks0), path, key);
    }
    runBody(ev, picks, path, key) {
      const conds = ev.conds || [];
      for (let j = 0; j < conds.length; j++) {
        let ok;
        try { ok = this.cond(conds[j], picks, key + ':' + j); } catch (e) { if (e instanceof GError) return this.fail(e.gmsg, path, 'cond', j); throw e; }
        if (!ok) return;
      }
      const acts = ev.acts || [];
      for (let j = 0; j < acts.length; j++) {
        try { this.act(acts[j], picks); } catch (e) { if (e instanceof GError) return this.fail(e.gmsg, path, 'act', j); throw e; }
        if (this.err || this.wantRestart) return;
      }
      if (ev.subs && ev.subs.length) this.runList(ev.subs, picks, path);
    }
    step(dt, keys) {
      if (this.err) return;
      this.dt = dt; this.prevKeys = this.keys; this.keys = Object.assign({}, keys || {});
      this.inst.forEach(i => { i.blocked = false; });
      const B = this.proj.behaviors || {};
      for (const inst of this.inst.slice()) {
        for (const bn of Object.keys(inst.cb)) {
          if (this.err || inst.dead) break;
          const def = this.objs[inst.name]; this.objs.Obiekt = def; this.bctx = { inst, beh: bn };
          this.runList(B[bn].events || [], { Obiekt: [inst] }, ['b:' + bn]);
          this.bctx = null; delete this.objs.Obiekt;
          inst.cbNew[bn] = false;
        }
      }
      this.inst = this.inst.filter(i => !i.dead);
      if (this.err) return;
      this.runList(this.proj.events || [], {}, []);
      if (this.err) return;
      if (this.wantRestart) { this.wantRestart = false; this.restarts++; this.load(); this.t = 0; this.frame = 0; return; }
      this.first = false;
      for (const i of this.inst) {
        if (i.kind === 'text') continue;
        let vx = 0, vy = 0;
        if (i.pf) {
          const k = this.keys, pf = i.pf, dir = (k.Right ? 1 : 0) - (k.Left ? 1 : 0);
          const rate = (dir ? pf.accel : pf.decel) * dt, t = dir * pf.maxSpeed;
          pf.vx = Math.abs(t - pf.vx) <= rate ? t : pf.vx + Math.sign(t - pf.vx) * rate;
          if ((k.Up || k.Space) && pf.onFloor) { pf.vy = -pf.jumpSpeed; pf.jumps++; }
          pf.vy = Math.min(pf.vy + pf.gravity * dt, 900);
          let fx = 0, fy = 0; i.forces.concat(i.perm).forEach(f => { fx += f.x; fy += f.y; }); i.forces = [];
          const plats = this.inst.filter(q => q.plat && q !== i);
          const ov = (q) => i.x < q.x + q.w && i.x + i.w > q.x && i.y < q.y + q.h && i.y + i.h > q.y;
          i.x += (pf.vx + fx) * dt;
          for (const q of plats) if (ov(q)) { if (pf.vx + fx > 0) i.x = q.x - i.w; else if (pf.vx + fx < 0) i.x = q.x + q.w; pf.vx = 0; }
          i.y += (pf.vy + fy) * dt; pf.onFloor = false;
          for (const q of plats) if (ov(q)) { if (pf.vy + fy > 0) { i.y = q.y - i.h; pf.onFloor = true; } else i.y = q.y + q.h; pf.vy = 0; }
          if (!pf.onFloor) { i.y += 1; if (plats.some(ov)) pf.onFloor = pf.vy >= 0; i.y -= 1; }
          i.vx = pf.vx; i.vy = pf.vy; i.moving = Math.abs(pf.vx) > 1;
          if (Math.abs(pf.vx) > 1) i.flipAuto = pf.vx < 0;
          continue;
        }
        if (i.td) {
          const k = this.keys, dx = (k.Right ? 1 : 0) - (k.Left ? 1 : 0), dy = (k.Down ? 1 : 0) - (k.Up ? 1 : 0);
          const L = Math.hypot(dx, dy), tx = L ? dx / L * i.td.maxSpeed : 0, ty = L ? dy / L * i.td.maxSpeed : 0;
          const rate = (L ? i.td.accel : i.td.decel) * dt;
          const mv = (c, t) => Math.abs(t - c) <= rate ? t : c + Math.sign(t - c) * rate;
          i.tdv = { x: mv(i.tdv.x, tx), y: mv(i.tdv.y, ty) };
          vx += i.tdv.x; vy += i.tdv.y;
        }
        i.forces.concat(i.perm).forEach(f => { vx += f.x; vy += f.y; });
        i.forces = [];
        i.vx = vx; i.vy = vy; i.x += vx * dt; i.y += vy * dt;
        i.moving = Math.hypot(vx, vy) > 1;
        if (Math.abs(vx) > 1 && i.td) i.flipAuto = vx < 0;
      }
      Object.keys(this.timers).forEach(k => { this.timers[k] += dt; });
      this.t += dt; this.totalT += dt; this.frame++;
    }
  }
  function run(project, o = {}) {
    const fps = o.fps || 60, dt = 1 / fps, s = new Scene(project, o), n = Math.ceil((o.maxT || 5) * fps);
    for (let f = 0; f < n && !s.err; f++) {
      const k = typeof o.keys === 'function' ? o.keys(f * dt, s) : o.keys;
      s.step(dt, k);
      if (o.each) o.each(s);
      if (o.until && o.until(s)) break;
    }
    return s;
  }
  function sentence(ins, kind) {
    const d = (kind === 'cond' ? CONDS : ACTS)[ins.id]; if (!d) return [{ t: '?' + ins.id }];
    const parts = []; let rest = d.s, m;
    const re = /\{(\d)\}/g; let last = 0;
    while ((m = re.exec(d.s))) {
      if (m.index > last) parts.push({ t: d.s.slice(last, m.index) });
      const k = +m[1], p = d.p[k]; let v = ins.params[k];
      if (p.t === 'key') v = KEYNAME[v] || v; else if (p.t === 'setop') v = SETOP[v] || v;
      parts.push({ t: String(v ?? ''), p: p.t });
      last = m.index + m[0].length;
    }
    if (last < d.s.length) parts.push({ t: d.s.slice(last) });
    return parts;
  }
  const api = { W, H, GError, parseExpr, compile, toStr, LOOKS, KEYS, KEYNAME, CMP, SETOP, CONDS, ACTS, BEHAVIORS, Scene, run, sentence };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.GDV = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
