/* CappyPasta - GDevelop: lekcje.
   Każda lekcja: scena (obiekty, instancje, zmienne, własne zachowania), stan startowy ucznia,
   rozwiązanie wzorcowe i test, który uruchamia grę i sprawdza ZACHOWANIE, a nie treść zdarzeń. */
(function (root) {
  'use strict';
  const G = root.GDV || (typeof require !== 'undefined' ? require('./engine.js') : null);

  /* ---------- skróty do zapisu zdarzeń ---------- */
  const C = (id, ...params) => ({ id, params });
  const NC = (id, ...params) => ({ id, params, inv: true });
  const A = (id, ...params) => ({ id, params });
  const E = (conds, acts, subs) => ({ type: 'std', conds: conds || [], acts: acts || [], subs: subs || [] });
  const CM = (text) => ({ type: 'comment', text });
  const REP = (count, conds, acts, subs) => ({ type: 'repeat', count: String(count), conds: conds || [], acts: acts || [], subs: subs || [] });
  const EACH = (obj, conds, acts, subs) => ({ type: 'foreach', obj, conds: conds || [], acts: acts || [], subs: subs || [] });
  const clone = (x) => JSON.parse(JSON.stringify(x));

  /* ---------- obiekty ---------- */
  const O = (name, look, extra) => Object.assign({ name, look }, extra || {});
  const TXT = (name, extra) => Object.assign({ name, kind: 'text', text: '', size: 22, color: '#ffffff' }, extra || {});
  const TD = (on, extra) => ({ TopDown: Object.assign({ enabled: on !== false, maxSpeed: 200, accel: 400, decel: 800 }, extra || {}) });
  const PF = (on) => ({ Platformer: { enabled: on !== false, maxSpeed: 220, gravity: 1100, jumpSpeed: 520, accel: 1200, decel: 1500 } });
  const PL = (on) => ({ Platform: { enabled: on !== false } });
  const NAPIS = TXT('Napis');

  const CATS = [
    ['start', 'Pierwsze kroki'], ['ruch', 'Ruch i sterowanie'], ['obiekty', 'Obiekty i kolizje'], ['zmienne', 'Zmienne i tekst'],
    ['czas', 'Czas i timery'], ['logika', 'Podzdarzenia i pętle'], ['wlasne', 'Własne zachowania'], ['mech', 'Mechaniki gier'],
    ['plat', 'Prototyp: platformówka'], ['bh', 'Prototyp: bullet hell'], ['bv', 'Prototyp: bullet heaven'],
    ['dc', 'Prototyp: dungeon crawler'], ['sl', 'Prototyp: soulslike 3D']
  ];

  /* ---------- projekt z lekcji i stanu ucznia ---------- */
  function objCfg(scene) { const o = {}; (scene.objects || []).forEach(x => { if (x.behaviors) o[x.name] = clone(x.behaviors); }); return o; }
  function initState(L, which) {
    const src = which === 'solution' ? Object.assign({}, L.starter, L.solution, { beh: Object.assign({}, L.starter.beh, L.solution.beh), obj: Object.assign({}, L.starter.obj, L.solution.obj) }) : L.starter;
    const st = { events: clone(src.events || []), beh: {}, obj: objCfg(L.scene), vars: clone(L.scene.vars || {}) };
    Object.keys(L.scene.behaviors || {}).forEach(bn => { st.beh[bn] = clone(((src.beh || {})[bn]) || L.scene.behaviors[bn].events || []); });
    Object.entries(src.obj || {}).forEach(([on, cfg]) => { st.obj[on] = clone(cfg); });
    return st;
  }
  function makeProject(L, st, mod) {
    const p = clone(L.scene);
    p.events = clone(st.events || []);
    p.behaviors = p.behaviors || {};
    Object.entries(st.beh || {}).forEach(([bn, evs]) => { if (p.behaviors[bn]) p.behaviors[bn].events = clone(evs); });
    (p.objects || []).forEach(o => { if (st.obj && st.obj[o.name]) o.behaviors = clone(st.obj[o.name]); });
    if (st.vars) p.vars = clone(st.vars);
    if (mod) mod(p);
    return p;
  }
  function errItem(err) {
    if (!err || !err.path) return '';
    const p = err.path.slice(), where = [];
    if (typeof p[0] === 'string' && p[0].startsWith('b:')) where.push('Zachowanie ' + p.shift().slice(2) + ',');
    if (p.length) where.push('zdarzenie ' + p.map(n => n + 1).join('.'));
    if (err.kind === 'cond') where.push('· warunek ' + (err.idx + 1));
    else if (err.kind === 'act') where.push('· akcja ' + (err.idx + 1));
    else if (err.kind === 'head') where.push('· nagłówek');
    return where.join(' ');
  }

  /* ---------- pomocnicze do testów ---------- */
  const ok = (msg) => ({ ok: true, msg: msg || 'Działa!' });
  const no = (msg) => ({ ok: false, msg });
  const bad = (s) => s.err ? ({ ok: false, msg: s.err.msg, err: s.err }) : null;
  const one = (s, name) => s.inst.find(i => i.name === name) || null;
  const txt = (s, name) => { const i = one(s, name || 'Napis'); return i ? i.text : ''; };
  const norm = (t) => String(t).toLowerCase().replace(/[^a-ząćęłńóśźż0-9]+/g, ' ').trim();
  const pulse = (period, on) => (t) => (t % period) < (on || period / 2);
  function R(L, st, o) { o = o || {}; return G.run(makeProject(L, st, o.mod), Object.assign({ maxT: L.maxT || 5 }, o)); }

  const L = [];
  const lesson = (x) => { L.push(x); };

  /* =================================================================== START */
  lesson({
    id: 'pierwsze', cat: 'start', title: 'Pierwsze zdarzenie', topics: 'zdarzenie, warunek, akcja',
    goal: 'Gdy gra się zaczyna, obiekt tekstowy <b>Napis</b> ma pokazać: <code>Cześć, kapibaro!</code>',
    concepts: [
      ['Zdarzenie', 'Wiersz arkusza: po lewej warunki, po prawej akcje. Akcje wykonują się, gdy wszystkie warunki są prawdziwe.'],
      ['Pętla gry', 'Arkusz jest czytany od góry do dołu w każdej klatce, około 60 razy na sekundę.'],
      ['Tekst w cudzysłowie', 'Napisy wpisuje się w zwykłym cudzysłowie: "Cześć". Bez niego GDevelop szuka zmiennej o takiej nazwie.']
    ],
    examples: [
      ['Napis przy starcie gry', [E([C('SceneStart')], [A('SetText', 'Napis', '"Start!"')])]],
      ['Zdarzenie bez warunków działa w każdej klatce', [E([], [A('ChangeX', 'Kapibara', '+', '1')])]]
    ],
    tasks: ['Zmień tekst na własne powitanie i uruchom podgląd.', 'Dodaj drugą akcję, która przenosi kapibarę na środek ekranu (320; 200).', 'Sprawdź, co się stanie, gdy usuniesz cudzysłów z tekstu.'],
    hints: ['Kliknij „Dodaj akcję” w zdarzeniu z warunkiem „Na początku sceny”.', 'Wybierz z grupy Tekst akcję „Zmień tekst”, obiekt Napis, a w polu Tekst wpisz "Cześć, kapibaro!".'],
    scene: { view: 'meadow', objects: [O('Kapibara', 'capy'), NAPIS], instances: [['Kapibara', 298, 200], ['Napis', 20, 18]] },
    starter: { events: [CM('Warunek „Na początku sceny” jest prawdziwy tylko w pierwszej klatce gry.'), E([C('SceneStart')], [])] },
    solution: { events: [E([C('SceneStart')], [A('SetText', 'Napis', '"Cześć, kapibaro!"')])] },
    maxT: 2,
    check(st) {
      const s = R(this, st, { maxT: 0.3 }); const b = bad(s); if (b) return b;
      const t = txt(s);
      if (!t) return no('Napis jest pusty. Dodaj akcję „Zmień tekst” dla obiektu Napis.');
      if (norm(t) !== norm('Cześć, kapibaro!')) return no('Napis pokazuje „' + t + '”, a powinien „Cześć, kapibaro!”.');
      return ok('Napis wita kapibarę. Tak działa każde zdarzenie: warunek → akcja.');
    }
  });

  lesson({
    id: 'pozycja', cat: 'start', title: 'Pozycja X i Y', topics: 'X, Y, układ współrzędnych',
    goal: 'Na początku gry przenieś kapibarę do stawu. Staw zajmuje mniej więcej X od 470 do 600 i Y od 135 do 225.',
    concepts: [
      ['Punkt (0; 0)', 'Lewy górny róg sceny. X rośnie w prawo, Y rośnie w dół — odwrotnie niż na lekcji matematyki.'],
      ['Pozycja obiektu', 'X i Y obiektu to jego lewy górny róg, a nie środek.'],
      ['Wymiary sceny', 'Ta scena ma 640 × 400 pikseli.']
    ],
    examples: [
      ['Kapibara w lewym górnym rogu', [E([C('SceneStart')], [A('SetPos', 'Kapibara', '0', '0')])]],
      ['Pozycja liczona wyrażeniem', [E([C('SceneStart')], [A('SetPos', 'Kapibara', '640 - 44', '400 - 30')])]]
    ],
    tasks: ['Postaw kapibarę w prawym dolnym rogu sceny.', 'Postaw ją dokładnie na środku: pamiętaj, że X i Y to lewy górny róg.', 'Dodaj akcję „Zmień pozycję Y” z działaniem „odejmij 50” — w którą stronę się przesunie?'],
    hints: ['Wystarczy zmienić liczby w akcji „Ustaw pozycję”.', 'Spróbuj X = 510 i Y = 165.'],
    scene: { view: 'meadow', objects: [O('Kapibara', 'capy'), O('Staw', 'pond')], instances: [['Staw', 460, 120], ['Kapibara', 40, 300]] },
    starter: { events: [E([C('SceneStart')], [A('SetPos', 'Kapibara', '40', '300')])] },
    solution: { events: [E([C('SceneStart')], [A('SetPos', 'Kapibara', '510', '165')])] },
    maxT: 2,
    check(st) {
      const s = R(this, st, { maxT: 0.2 }); const b = bad(s); if (b) return b;
      const k = one(s, 'Kapibara'), w = one(s, 'Staw'); if (!k) return no('Kapibara zniknęła ze sceny.');
      if (!s.hit(k, w)) return no('Kapibara stoi na (' + Math.round(k.x) + '; ' + Math.round(k.y) + ') i nie dotyka stawu. Staw: X 470–600, Y 135–225.');
      return ok('Kapibara pływa. Zapamiętaj: Y rośnie w dół.');
    }
  });

  lesson({
    id: 'klatki', cat: 'start', title: 'Klatki i TimeDelta()', topics: 'klatka, FPS, TimeDelta()',
    goal: 'Kapibara ma iść w prawo z prędkością <b>120 pikseli na sekundę</b> — tak samo szybko na słabym komputerze (30 FPS) i na mocnym (144 FPS).',
    concepts: [
      ['Klatka', 'Jedno przejście przez cały arkusz. Liczba klatek na sekundę (FPS) zależy od komputera.'],
      ['TimeDelta()', 'Czas trwania ostatniej klatki w sekundach, np. 0,016 przy 60 FPS.'],
      ['Ruch zależny od czasu', 'prędkość × TimeDelta() daje tyle pikseli, ile trzeba przejść w tej klatce.']
    ],
    examples: [
      ['Ruch zależny od FPS (źle)', [E([], [A('ChangeX', 'Kapibara', '+', '2')])]],
      ['Ruch w dół: 30 px/s', [E([], [A('ChangeY', 'Kapibara', '+', '30 * TimeDelta()')])]]
    ],
    tasks: ['Zmień prędkość na 60 px/s. Ile sekund kapibara idzie teraz do stawu?', 'Dodaj ruch w dół z prędkością 20 px/s.', 'Zamiast ChangeX użyj akcji „Dodaj siłę” (chwilowa, X = 120). Czy też działa niezależnie od FPS?'],
    hints: ['Liczba 2 oznacza „2 piksele na klatkę”, więc przy 144 FPS kapibara jest prawie 5 razy szybsza niż przy 30 FPS.', 'Wpisz w polu wartości: 120 * TimeDelta()'],
    scene: { view: 'meadow', objects: [O('Kapibara', 'capy'), O('Staw', 'pond')], instances: [['Staw', 460, 120], ['Kapibara', 40, 170]] },
    starter: { events: [CM('Ten ruch zależy od liczby klatek na sekundę.'), E([], [A('ChangeX', 'Kapibara', '+', '2')])] },
    solution: { events: [E([], [A('ChangeX', 'Kapibara', '+', '120 * TimeDelta()')])] },
    maxT: 6,
    check(st) {
      const t = {};
      for (const fps of [30, 144]) {
        let when = null;
        const s = R(this, st, { fps, maxT: 6, each: (sc) => { const k = one(sc, 'Kapibara'), w = one(sc, 'Staw'); if (when === null && k && w && sc.hit(k, w)) when = sc.t; } });
        const b = bad(s); if (b) return b; t[fps] = when;
      }
      if (t[30] === null && t[144] === null) return no('Kapibara nie dochodzi do stawu w 6 sekund ani przy 30, ani przy 144 FPS.');
      if (t[30] === null || t[144] === null || Math.abs(t[30] - t[144]) > 0.12) return no('Czas dojścia do stawu: ' + (t[30] === null ? 'ponad 6 s' : t[30].toFixed(2) + ' s') + ' przy 30 FPS i ' + (t[144] === null ? 'ponad 6 s' : t[144].toFixed(2) + ' s') + ' przy 144 FPS. Powinien być taki sam — użyj TimeDelta().');
      if (t[30] < 3.0 || t[30] > 3.6) return no('Ruch nie zależy już od FPS, ale kapibara idzie do stawu ' + t[30].toFixed(2) + ' s. Przy 120 px/s powinno to trwać około 3,3 s.');
      return ok('Przy 30 i 144 FPS kapibara dochodzi do stawu w ' + t[30].toFixed(2) + ' s.');
    }
  });

  /* =================================================================== RUCH */
  lesson({
    id: 'klawiatura', cat: 'ruch', title: 'Sterowanie klawiaturą', topics: 'klawisz, siła chwilowa',
    goal: 'Kapibara ma chodzić w <b>czterech</b> kierunkach strzałkami. Strzałka w prawo już działa — dodaj lewo, górę i dół.',
    concepts: [
      ['Klawisz jest wciśnięty', 'Prawdziwy w każdej klatce, w której trzymasz klawisz.'],
      ['Siła chwilowa', 'Działa tylko w tej klatce. Gdy puścisz klawisz, siła znika i kapibara staje.'],
      ['Kierunki', 'W lewo: X ujemne. W górę: Y ujemne (Y rośnie w dół).']
    ],
    examples: [
      ['Ruch w prawo', [E([C('KeyPressed', 'Right')], [A('Force', 'Kapibara', '150', '0', 'chwilowa')])]],
      ['Bieg ze spacją', [E([C('KeyPressed', 'Right'), C('KeyPressed', 'Space')], [A('Force', 'Kapibara', '300', '0', 'chwilowa')])]]
    ],
    tasks: ['Dodaj bieg: ze spacją kapibara idzie dwa razy szybciej.', 'Sprawdź, co się dzieje przy dwóch strzałkach naraz. Czy ruch po skosie jest szybszy?', 'Zmień siłę w prawo na „stała”. Co się dzieje po puszczeniu klawisza?'],
    hints: ['Skopiuj zdarzenie ze strzałką w prawo trzy razy i zmień klawisz oraz siłę.', 'Lewo: X = -150. Góra: Y = -150. Dół: Y = 150.'],
    scene: { view: 'meadow', objects: [O('Kapibara', 'capy')], instances: [['Kapibara', 298, 185]] },
    starter: { events: [E([C('KeyPressed', 'Right')], [A('Force', 'Kapibara', '150', '0', 'chwilowa')])] },
    solution: { events: [
      E([C('KeyPressed', 'Right')], [A('Force', 'Kapibara', '150', '0', 'chwilowa')]),
      E([C('KeyPressed', 'Left')], [A('Force', 'Kapibara', '-150', '0', 'chwilowa')]),
      E([C('KeyPressed', 'Up')], [A('Force', 'Kapibara', '0', '-150', 'chwilowa')]),
      E([C('KeyPressed', 'Down')], [A('Force', 'Kapibara', '0', '150', 'chwilowa')])
    ] },
    input: 'Strzałki',
    check(st) {
      const dirs = { Right: [1, 0, 'w prawo'], Left: [-1, 0, 'w lewo'], Up: [0, -1, 'w górę'], Down: [0, 1, 'w dół'] };
      for (const [k, [dx, dy, nm]] of Object.entries(dirs)) {
        const s = R(this, st, { maxT: 0.6, keys: { [k]: true } }); const b = bad(s); if (b) return b;
        const i = one(s, 'Kapibara'); const mx = i.x - 298, my = i.y - 185;
        if (mx * dx + my * dy < 40) return no('Po wciśnięciu strzałki ' + nm + ' kapibara nie idzie ' + nm + '.');
        if (Math.abs(dx ? my : mx) > 5) return no('Strzałka ' + nm + ' przesuwa kapibarę też w innym kierunku. Sprawdź znaki X i Y.');
      }
      const s = R(this, st, { maxT: 0.5, keys: (t) => t < 0.2 ? { Right: true } : {} }); const i = one(s, 'Kapibara');
      if (i.x - 298 > 60) return no('Kapibara idzie dalej po puszczeniu klawisza. Użyj siły chwilowej.');
      return ok('Wszystkie cztery strzałki działają.');
    }
  });

  lesson({
    id: 'zachowanie', cat: 'ruch', title: 'Zachowanie: ruch top-down', topics: 'zachowanie, właściwości',
    goal: 'Zamiast pisać zdarzenia, włącz kapibarze zachowanie <b>Ruch top-down</b> i ustaw maksymalną prędkość na <b>150</b>.',
    concepts: [
      ['Zachowanie', 'Gotowy kawałek logiki, który dodajesz obiektowi. Ruch top-down sam obsługuje strzałki.'],
      ['Właściwości', 'Liczby, które dostosowują zachowanie: prędkość, przyspieszenie, hamowanie.'],
      ['Przyspieszenie', 'Postać nie rusza od razu z pełną prędkością — jak prawdziwe zwierzę.']
    ],
    examples: [
      ['Zwolnienie w wodzie', [E([C('Collision', 'Kapibara', 'Staw')], [A('TopDownSpeed', 'Kapibara', '80')]), E([NC('Collision', 'Kapibara', 'Staw')], [A('TopDownSpeed', 'Kapibara', '150')])]],
      ['Czy się porusza?', [E([C('IsMoving', 'Kapibara')], [A('SetText', 'Napis', '"Idę!"')])]]
    ],
    tasks: ['Ustaw hamowanie na 100. Jak to wygląda? Do jakiej gry by pasowało?', 'Ustaw przyspieszenie na 5000 i porównaj z wartością 400.', 'Dodaj zdarzenie: w stawie maks. prędkość 80, poza nim 150.'],
    hints: ['W panelu Obiekty po prawej kliknij Kapibara i zaznacz „Ruch top-down”.', 'W polu „Maks. prędkość” wpisz 150.'],
    scene: { view: 'meadow', objects: [O('Kapibara', 'capy', { behaviors: TD(false) }), O('Staw', 'pond'), NAPIS], instances: [['Staw', 460, 120], ['Kapibara', 60, 185], ['Napis', 20, 18]] },
    starter: { events: [CM('Tutaj nie piszesz zdarzeń. Otwórz panel Obiekty → Kapibara → Zachowania.')] },
    solution: { events: [CM('Tutaj nie piszesz zdarzeń. Otwórz panel Obiekty → Kapibara → Zachowania.')], obj: { Kapibara: TD(true, { maxSpeed: 150 }) } },
    input: 'Strzałki',
    check(st) {
      const s = R(this, st, { maxT: 1.5, keys: { Right: true } }); const b = bad(s); if (b) return b;
      const i = one(s, 'Kapibara');
      if (Math.abs(i.x - 60) < 5) return no('Kapibara stoi. Włącz zachowanie „Ruch top-down” w panelu Obiekty.');
      const v = i.td ? i.td.maxSpeed : 0;
      if (Math.abs(i.tdv.x - 150) > 3) return no('Kapibara idzie z prędkością ' + Math.round(i.tdv.x) + ' px/s, a powinna 150. Zmień „Maks. prędkość”.');
      return ok('Kapibara chodzi z prędkością ' + v + ' px/s bez ani jednego zdarzenia.');
    }
  });

  lesson({
    id: 'odwracanie', cat: 'ruch', title: 'Patrz w stronę ruchu', topics: 'odwróć w poziomie',
    goal: 'Gdy kapibara idzie w lewo, ma patrzeć w lewo. Gdy idzie w prawo — w prawo.',
    concepts: [
      ['Odwróć w poziomie', 'Lustrzane odbicie obrazka. Obiekt nadal ma te same X i Y.'],
      ['Stan zostaje', 'Odwrócenie trwa, dopóki go nie cofniesz. Dlatego trzeba też zdarzenie „w prawo → nie odwracaj”.'],
      ['Mały szczegół, duży efekt', 'Gracz od razu widzi, że postać go „słucha”.']
    ],
    examples: [
      ['Kajman patrzy w stronę kapibary', [E([C('Compare', 'Kajman.X()', '>', 'Kapibara.X()')], [A('FlipX', 'Kajman', 'tak')])]],
      ['Ukryj, gdy nie stoi', [E([C('IsMoving', 'Kapibara')], [A('Visible', 'Napis', 'nie')])]]
    ],
    tasks: ['Dodaj krzak i sprawdź, czy kapibara patrzy w dobrą stronę, gdy go omija.', 'Spraw, by kajman zawsze patrzył w stronę kapibary.', 'Co się stanie, gdy wciśniesz obie strzałki naraz? Popraw to.'],
    hints: ['Jedno zdarzenie już jest: strzałka w lewo → odwróć: tak. Brakuje drugiego.', 'Dodaj zdarzenie: strzałka w prawo → Odwróć Kapibara w poziomie: nie.'],
    scene: { view: 'meadow', objects: [O('Kapibara', 'capy', { behaviors: TD() }), O('Kajman', 'caiman')], instances: [['Kajman', 470, 300], ['Kapibara', 298, 185]] },
    starter: { events: [E([C('KeyPressed', 'Left')], [A('FlipX', 'Kapibara', 'tak')])] },
    solution: { events: [E([C('KeyPressed', 'Left')], [A('FlipX', 'Kapibara', 'tak')]), E([C('KeyPressed', 'Right')], [A('FlipX', 'Kapibara', 'nie')])] },
    input: 'Strzałki',
    check(st) {
      let fl = null;
      const s = R(this, st, { maxT: 1, keys: (t) => t < 0.4 ? { Left: true } : (t > 0.6 ? { Right: true } : {}), each: (sc) => { if (sc.t > 0.35 && sc.t < 0.4) fl = one(sc, 'Kapibara').flip; } });
      const b = bad(s); if (b) return b;
      if (!fl) return no('Po wciśnięciu strzałki w lewo kapibara nadal patrzy w prawo.');
      if (one(s, 'Kapibara').flip) return no('Po wciśnięciu strzałki w prawo kapibara wciąż patrzy w lewo. Dodaj zdarzenie, które cofa odwrócenie.');
      return ok('Kapibara patrzy tam, dokąd idzie.');
    }
  });

  lesson({
    id: 'sila-stala', cat: 'ruch', title: 'Siła stała i zatrzymanie', topics: 'siła stała, zatrzymaj',
    goal: 'Kajman ma <b>sam</b> płynąć w prawo (80 px/s) od początku gry i zatrzymać się, gdy jego X dojdzie do <b>500</b>.',
    concepts: [
      ['Siła stała', 'Dodana raz działa do odwołania. Dobra na pociski, chmury i przeciwników.'],
      ['Siła chwilowa', 'Działa jedną klatkę. Dodana raz — przesunie obiekt o ułamek piksela.'],
      ['Zatrzymaj obiekt', 'Usuwa wszystkie siły. Bez tego kajman płynąłby w nieskończoność.']
    ],
    examples: [
      ['Chmura płynie cały czas', [E([C('SceneStart')], [A('Force', 'Chmura', '20', '0', 'stała')])]],
      ['Zawróć na krawędzi', [E([C('PosX', 'Kajman', '>', '560')], [A('Stop', 'Kajman'), A('Force', 'Kajman', '-80', '0', 'stała')])]]
    ],
    tasks: ['Zamiast zatrzymania niech kajman zawróci i płynie w lewo.', 'Dodaj drugą siłę stałą w dół (20 px/s). W którą stronę płynie teraz?', 'Zatrzymaj kajmana, gdy dotknie kapibary.'],
    hints: ['W akcji „Dodaj siłę” zmień rodzaj z „chwilowa” na „stała”.', 'Dodaj zdarzenie: Pozycja X obiektu Kajman ≥ 500 → Zatrzymaj Kajman.'],
    scene: { view: 'meadow', objects: [O('Kajman', 'caiman'), O('Kapibara', 'capy')], instances: [['Kajman', 40, 250], ['Kapibara', 560, 120]] },
    starter: { events: [E([C('SceneStart')], [A('Force', 'Kajman', '80', '0', 'chwilowa')])] },
    solution: { events: [E([C('SceneStart')], [A('Force', 'Kajman', '80', '0', 'stała')]), E([C('PosX', 'Kajman', '≥', '500')], [A('Stop', 'Kajman')])] },
    maxT: 8,
    check(st) {
      const s = R(this, st, { maxT: 7.5 }); const b = bad(s); if (b) return b;
      const k = one(s, 'Kajman');
      if (k.x < 60) return no('Kajman prawie stoi (X = ' + Math.round(k.x) + '). Siła chwilowa działa tylko w jednej klatce — użyj siły stałej.');
      if (k.x > 520) return no('Kajman przepłynął X = 500 i płynie dalej. Dodaj zdarzenie, które go zatrzyma.');
      if (k.x < 495) return no('Kajman stanął za wcześnie, na X = ' + Math.round(k.x) + '.');
      if (k.moving) return no('Kajman nadal się porusza.');
      return ok('Kajman przepłynął scenę i stanął na X = ' + Math.round(k.x) + '.');
    }
  });

  /* =================================================================== OBIEKTY */
  lesson({
    id: 'zbieranie', cat: 'obiekty', title: 'Zbieranie liści', topics: 'kolizja, usuń obiekt, wybieranie',
    goal: 'Gdy kapibara dotknie liścia, <b>ten jeden</b> liść ma zniknąć. Pozostałe zostają na miejscu.',
    concepts: [
      ['Kolizja', 'Warunek prawdziwy, gdy obiekty na siebie nachodzą.'],
      ['Wybieranie instancji', 'Warunek kolizji „wybiera” tylko te liście, których dotyka kapibara. Akcja „Usuń” działa tylko na nie.'],
      ['Instancja', 'Każdy liść na scenie to osobna instancja tego samego obiektu Lisc.']
    ],
    examples: [
      ['Kajman zjada liście', [E([C('Collision', 'Kajman', 'Lisc')], [A('Delete', 'Lisc')])]],
      ['Usuń wszystkie liście (bez warunku)', [E([C('KeyJustPressed', 'Space')], [A('Delete', 'Lisc')])]]
    ],
    tasks: ['Dodaj Napis „Mniam!” po zjedzeniu liścia.', 'Spraw, by po zjedzeniu liścia w innym miejscu pojawił się nowy.', 'Co się stanie, gdy zamiast Lisc usuniesz Kapibara?'],
    hints: ['Warunek jest gotowy. Dodaj akcję z grupy Obiekty.', 'Akcja: Usuń Lisc.'],
    scene: { view: 'meadow', objects: [O('Kapibara', 'capy', { behaviors: TD() }), O('Lisc', 'leaf')], instances: [['Lisc', 150, 192], ['Lisc', 260, 192], ['Lisc', 370, 192], ['Lisc', 480, 60], ['Kapibara', 40, 188]] },
    starter: { events: [E([C('Collision', 'Kapibara', 'Lisc')], [])] },
    solution: { events: [E([C('Collision', 'Kapibara', 'Lisc')], [A('Delete', 'Lisc')])] },
    input: 'Strzałki',
    check(st) {
      const s = R(this, st, { maxT: 3, keys: (t, sc) => { const k = one(sc, 'Kapibara'); return k && k.x < 420 ? { Right: true } : {}; } }); const b = bad(s); if (b) return b;
      if (!one(s, 'Kapibara')) return no('Zniknęła kapibara zamiast liścia. Usuń obiekt Lisc.');
      const n = s.all('Lisc').length;
      if (n === 4) return no('Kapibara przeszła po trzech liściach, a wszystkie zostały. Dodaj akcję „Usuń obiekt”.');
      if (n === 0) return no('Zniknęły wszystkie liście, także ten, którego kapibara nie dotknęła. Akcja musi być w zdarzeniu z warunkiem kolizji.');
      if (n !== 1) return no('Zostało ' + n + ' liści, a powinien jeden.');
      return ok('Kapibara zjadła 3 liście, a ten na górze został.');
    }
  });

  lesson({
    id: 'przeszkody', cat: 'obiekty', title: 'Przeszkody', topics: 'odsuń obiekty',
    goal: 'Kapibara nie może przejść przez kamień. Gdy na niego wejdzie, ma się zatrzymać przed nim.',
    concepts: [
      ['Odsuń obiekty', 'Wypycha pierwszy obiekt z drugiego. Tak w GDevelop robi się ściany w grach z widokiem z góry.'],
      ['Kolejność ma znaczenie', '„Odsuń Kapibara od Kamien” przesuwa kapibarę. Odwrotnie — przesunęłaby kamień.'],
      ['Wiele przeszkód', 'Jedno zdarzenie działa dla wszystkich kamieni na scenie.']
    ],
    examples: [
      ['Kapibara pcha melona', [E([C('Collision', 'Melon', 'Kapibara')], [A('Separate', 'Melon', 'Kapibara')])]],
      ['Krzaki też są przeszkodą', [E([C('Collision', 'Kapibara', 'Krzak')], [A('Separate', 'Kapibara', 'Krzak')])]]
    ],
    tasks: ['Postaw w panelu dwa kolejne kamienie — czy trzeba nowych zdarzeń?', 'Zrób melona, którego kapibara może pchać.', 'Pokaż Napis „Au!”, gdy kapibara uderzy w kamień.'],
    hints: ['Dodaj akcję z grupy Kolizje.', 'Akcja: Odsuń Kapibara od Kamien.'],
    scene: { view: 'meadow', objects: [O('Kapibara', 'capy', { behaviors: TD() }), O('Kamien', 'rock')], instances: [['Kamien', 300, 180], ['Kamien', 300, 60], ['Kamien', 300, 300], ['Kapibara', 40, 186]] },
    starter: { events: [E([C('Collision', 'Kapibara', 'Kamien')], [])] },
    solution: { events: [E([C('Collision', 'Kapibara', 'Kamien')], [A('Separate', 'Kapibara', 'Kamien')])] },
    input: 'Strzałki',
    check(st) {
      const s = R(this, st, { maxT: 3, keys: { Right: true } }); const b = bad(s); if (b) return b;
      const k = one(s, 'Kapibara'), r = s.all('Kamien').find(i => i.y === 180);
      if (!r || r.x !== 300) return no('Kamień się przesunął. Odsuwać trzeba kapibarę od kamienia, a nie odwrotnie.');
      if (k.x > 300) return no('Kapibara przeszła przez kamień.');
      if (k.x < 200) return no('Kapibara nie dochodzi do kamienia.');
      return ok('Kapibara zatrzymała się przy kamieniu na X = ' + Math.round(k.x) + '.');
    }
  });

  lesson({
    id: 'tworzenie', cat: 'obiekty', title: 'Tworzenie obiektów', topics: 'utwórz obiekt',
    goal: 'Na początku gry utwórz <b>trzy</b> melony w rzędzie: w punktach (100; 300), (200; 300) i (300; 300).',
    concepts: [
      ['Utwórz obiekt', 'Dodaje nową instancję w czasie gry — np. pocisk, monetę, wroga.'],
      ['Kiedy tworzyć', 'Bez warunku „Na początku sceny” obiekt powstanie w każdej klatce: 60 melonów na sekundę!'],
      ['Nowa instancja jest wybrana', 'Akcje po „Utwórz” w tym samym zdarzeniu działają na nowy obiekt.']
    ],
    examples: [
      ['Melon pod kapibarą', [E([C('KeyJustPressed', 'Space')], [A('Create', 'Melon', 'Kapibara.X()', 'Kapibara.Y() + 40')])]],
      ['Nowy melon od razu płynie', [E([C('SceneStart')], [A('Create', 'Melon', '0', '200'), A('Force', 'Melon', '50', '0', 'stała')])]]
    ],
    tasks: ['Utwórz melona w losowym miejscu: RandomInRange(0, 600).', 'Twórz melona pod kapibarą po wciśnięciu spacji.', 'Usuń warunek „Na początku sceny” i zobacz komunikat o limicie.'],
    hints: ['Jedna akcja „Utwórz obiekt” już jest. Dodaj jeszcze dwie.', 'X: 200 i 300, Y w każdej: 300.'],
    scene: { view: 'meadow', objects: [O('Melon', 'melon'), O('Kapibara', 'capy', { behaviors: TD() })], instances: [['Kapibara', 300, 150]] },
    starter: { events: [E([C('SceneStart')], [A('Create', 'Melon', '100', '300')])] },
    solution: { events: [E([C('SceneStart')], [A('Create', 'Melon', '100', '300'), A('Create', 'Melon', '200', '300'), A('Create', 'Melon', '300', '300')])] },
    check(st) {
      const s = R(this, st, { maxT: 0.5 }); const b = bad(s); if (b) return /Za dużo/.test(b.msg) ? no('Melony powstają w każdej klatce. Dodaj warunek „Na początku sceny”.') : b;
      const m = s.all('Melon');
      if (m.length > 3) return no('Na scenie jest ' + m.length + ' melonów. Czy tworzysz je w każdej klatce?');
      if (m.length < 3) return no('Na scenie ' + (m.length === 1 ? 'jest 1 melon' : 'są ' + m.length + ' melony') + ', a powinny być 3.');
      const want = [100, 200, 300], xs = m.map(i => Math.round(i.x)).sort((a, c) => a - c);
      if (xs.join() !== want.join() || m.some(i => Math.round(i.y) !== 300)) return no('Melony stoją w punktach ' + m.map(i => '(' + Math.round(i.x) + '; ' + Math.round(i.y) + ')').join(', ') + '.');
      return ok('Trzy melony stoją w rzędzie.');
    }
  });

  lesson({
    id: 'kajman', cat: 'obiekty', title: 'Koniec gry', topics: 'przegrana, kolizja z wrogiem',
    goal: 'Kajman płynie w stronę kapibary. Gdy jej dotknie: usuń kapibarę i pokaż w Napisie <code>Koniec gry</code>.',
    concepts: [
      ['Przegrana', 'To zwykłe zdarzenie: kolizja z wrogiem → akcje końca gry.'],
      ['Kilka akcji', 'Akcje wykonują się po kolei, od góry do dołu.'],
      ['Restart', 'W prawdziwej grze dodaje się często „Zrestartuj scenę” po kilku sekundach.']
    ],
    examples: [
      ['Restart po kolizji', [E([C('Collision', 'Kapibara', 'Kajman')], [A('Restart')])]],
      ['Ukryj zamiast usuwać', [E([C('Collision', 'Kapibara', 'Kajman')], [A('Visible', 'Kapibara', 'nie'), A('TopDownSpeed', 'Kapibara', '0')])]]
    ],
    tasks: ['Uciekaj kapibarą — czy da się przeżyć?', 'Po przegranej uruchom timer i zrestartuj scenę po 2 sekundach.', 'Dodaj drugiego kajmana płynącego z góry.'],
    hints: ['Dodaj do zdarzenia z kolizją dwie akcje.', 'Usuń Kapibara, a potem Zmień tekst Napis na "Koniec gry".'],
    scene: { view: 'meadow', objects: [O('Kapibara', 'capy', { behaviors: TD() }), O('Kajman', 'caiman'), NAPIS], instances: [['Kajman', 560, 190], ['Kapibara', 300, 186], ['Napis', 20, 18]] },
    starter: { events: [E([C('SceneStart')], [A('Force', 'Kajman', '-90', '0', 'stała')]), E([C('Collision', 'Kapibara', 'Kajman')], [])] },
    solution: { events: [E([C('SceneStart')], [A('Force', 'Kajman', '-90', '0', 'stała')]), E([C('Collision', 'Kapibara', 'Kajman')], [A('Delete', 'Kapibara'), A('SetText', 'Napis', '"Koniec gry"')])] },
    input: 'Strzałki',
    maxT: 6,
    check(st) {
      const s = R(this, st, { maxT: 4 }); const b = bad(s); if (b) return b;
      if (one(s, 'Kapibara')) return no('Kajman przepłynął przez kapibarę, a ona nadal jest na scenie.');
      if (!norm(txt(s)).includes('koniec gry')) return no('Kapibara zniknęła, ale Napis nie pokazuje „Koniec gry”.');
      if (!one(s, 'Kajman')) return no('Zniknął też kajman. Usuń tylko kapibarę.');
      return ok('Kajman dopadł kapibarę i gra pokazała koniec.');
    }
  });

  /* =================================================================== ZMIENNE */
  lesson({
    id: 'punkty', cat: 'zmienne', title: 'Punkty i ToString()', topics: 'zmienna sceny, ToString()',
    goal: 'Liczenie punktów już działa. Spraw, by Napis zawsze pokazywał wynik, np. <code>Punkty: 2</code>.',
    concepts: [
      ['Zmienna sceny', 'Pudełko na wartość, np. liczbę punktów. Dodajesz ją w panelu Zmienne.'],
      ['ToString()', 'Zamienia liczbę na tekst. Tekstu i liczby nie da się dodać bez zamiany.'],
      ['Łączenie tekstów', '"Punkty: " + ToString(Punkty) daje np. Punkty: 2.']
    ],
    examples: [
      ['Wynik na ekranie', [E([], [A('SetText', 'Napis', '"Wynik: " + ToString(Punkty)')])]],
      ['Bonus za melona', [E([C('Collision', 'Kapibara', 'Melon')], [A('Delete', 'Melon'), A('SceneVarSet', 'Punkty', '+', '5')])]]
    ],
    tasks: ['Dodaj melony warte 5 punktów.', 'Pokazuj też, ile liści zostało: Count(Lisc).', 'Spróbuj napisać "Punkty: " + Punkty bez ToString i przeczytaj błąd.'],
    hints: ['Dodaj nowe zdarzenie bez warunków z akcją „Zmień tekst”.', 'Tekst: "Punkty: " + ToString(Punkty)'],
    scene: { view: 'meadow', vars: { Punkty: 0 }, objects: [O('Kapibara', 'capy', { behaviors: TD() }), O('Lisc', 'leaf'), TXT('Napis', { text: 'Punkty: 0' })], instances: [['Lisc', 160, 192], ['Lisc', 300, 192], ['Lisc', 450, 40], ['Kapibara', 40, 188], ['Napis', 20, 18]] },
    starter: { events: [E([C('Collision', 'Kapibara', 'Lisc')], [A('Delete', 'Lisc'), A('SceneVarSet', 'Punkty', '+', '1')])] },
    solution: { events: [E([C('Collision', 'Kapibara', 'Lisc')], [A('Delete', 'Lisc'), A('SceneVarSet', 'Punkty', '+', '1')]), E([], [A('SetText', 'Napis', '"Punkty: " + ToString(Punkty)')])] },
    input: 'Strzałki',
    check(st) {
      const s = R(this, st, { maxT: 3, keys: (t, sc) => { const k = one(sc, 'Kapibara'); return k && k.x < 380 ? { Right: true } : {}; } }); const b = bad(s); if (b) return b;
      if (s.vars.Punkty !== 2) return no('Po zjedzeniu dwóch liści zmienna Punkty = ' + s.vars.Punkty + ', a powinna 2.');
      if (norm(txt(s)) !== norm('Punkty: 2')) return no('Napis pokazuje „' + txt(s) + '”, a powinien „Punkty: 2”.');
      return ok('Napis pokazuje aktualny wynik.');
    }
  });

  lesson({
    id: 'zmienne-obiektu', cat: 'zmienne', title: 'Zmienne obiektu', topics: 'zmienna instancji, Lisc.Kalorie',
    goal: 'Każdy liść ma własną zmienną <b>Kalorie</b> (5, 10 i 20). Po zjedzeniu dodaj do <b>Energia</b> kalorie <b>tego</b> liścia.',
    concepts: [
      ['Zmienna obiektu', 'Każda instancja ma własną kopię. Liść może być mały albo duży.'],
      ['Lisc.Kalorie', 'W wyrażeniu odczytuje zmienną liścia wybranego przez warunek.'],
      ['Kolejność akcji', 'Najpierw odczytaj kalorie, potem usuń liść. Usunięty liść nie ma już zmiennych.']
    ],
    examples: [
      ['Kajman z życiem', [E([C('Collision', 'Pocisk', 'Kajman')], [A('ObjVarSet', 'Kajman', 'Zycie', '-', '1')])]],
      ['Usuń tylko „puste” liście', [E([C('ObjVar', 'Lisc', 'Kalorie', '≤', '0')], [A('Delete', 'Lisc')])]]
    ],
    tasks: ['Dodaj czwarty liść z 50 kaloriami (instancja ze zmienioną zmienną).', 'Pokaż energię w Napisie.', 'Zamień kolejność akcji: najpierw usuń, potem dodaj. Co się zmieniło?'],
    hints: ['Zamiast stałej liczby 5 wpisz wyrażenie, które odczyta zmienną liścia.', 'Wartość: Lisc.Kalorie — i zostaw tę akcję przed „Usuń”.'],
    scene: { view: 'meadow', vars: { Energia: 0 }, objects: [O('Kapibara', 'capy', { behaviors: TD() }), O('Lisc', 'leaf', { vars: { Kalorie: 5 } }), NAPIS], instances: [['Lisc', 150, 192, { vars: { Kalorie: 5 } }], ['Lisc', 260, 190, { vars: { Kalorie: 10 }, w: 32, h: 27 }], ['Lisc', 370, 186, { vars: { Kalorie: 20 }, w: 40, h: 34 }], ['Kapibara', 40, 188], ['Napis', 20, 18]] },
    starter: { events: [E([C('Collision', 'Kapibara', 'Lisc')], [A('SceneVarSet', 'Energia', '+', '5'), A('Delete', 'Lisc')]), E([], [A('SetText', 'Napis', '"Energia: " + ToString(Energia)')])] },
    solution: { events: [E([C('Collision', 'Kapibara', 'Lisc')], [A('SceneVarSet', 'Energia', '+', 'Lisc.Kalorie'), A('Delete', 'Lisc')]), E([], [A('SetText', 'Napis', '"Energia: " + ToString(Energia)')])] },
    input: 'Strzałki',
    check(st) {
      const s = R(this, st, { maxT: 3.5, keys: (t, sc) => { const k = one(sc, 'Kapibara'); return k && k.x < 440 ? { Right: true } : {}; } }); const b = bad(s); if (b) return b;
      if (s.all('Lisc').length) return no('Kapibara przeszła po liściach, ale nie wszystkie zniknęły.');
      if (s.vars.Energia === 15) return no('Energia = 15: każdy liść daje 5. Odczytaj kalorie liścia: Lisc.Kalorie.');
      if (s.vars.Energia === 0) return no('Energia = 0. Czy odczytujesz Lisc.Kalorie dopiero po usunięciu liścia?');
      if (s.vars.Energia !== 35) return no('Energia = ' + s.vars.Energia + ', a powinna 5 + 10 + 20 = 35.');
      return ok('Energia = 35. Każdy liść dał tyle, ile miał.');
    }
  });

  lesson({
    id: 'wyzwol-raz', cat: 'zmienne', title: 'Wyzwól raz', topics: 'wyzwól raz, właśnie wciśnięty',
    goal: 'Każde wciśnięcie spacji ma dodać do <b>Skoki</b> dokładnie 1 — nawet gdy trzymasz spację długo.',
    concepts: [
      ['Problem', '„Klawisz jest wciśnięty” jest prawdziwy w każdej klatce. Pół sekundy trzymania = 30 skoków.'],
      ['Wyzwól raz', 'Warunek, który przepuszcza zdarzenie tylko w pierwszej klatce, w której reszta warunków stała się prawdziwa.'],
      ['Właśnie wciśnięty', 'Inny sposób: warunek „Klawisz został właśnie wciśnięty”.']
    ],
    examples: [
      ['Dźwięk raz przy wejściu do wody', [E([C('Collision', 'Kapibara', 'Staw'), C('Once')], [A('SceneVarSet', 'Plusk', '+', '1')])]],
      ['Pauza przełączana spacją', [E([C('KeyJustPressed', 'Space')], [A('SceneVarSet', 'Pauza', '=', '1 - Pauza')])]]
    ],
    tasks: ['Rozwiąż zadanie dwoma sposobami: „Wyzwól raz” i „Klawisz został właśnie wciśnięty”.', 'Policz, ile razy kapibara weszła do stawu.', 'Wypisz w Napisie liczbę skoków.'],
    hints: ['Do zdarzenia ze spacją dodaj jeszcze jeden warunek z grupy Wspólne.', 'Warunek „Wyzwól raz” albo zmiana warunku na „Klawisz został właśnie wciśnięty”.'],
    scene: { view: 'meadow', vars: { Skoki: 0 }, objects: [O('Kapibara', 'capy'), NAPIS], instances: [['Kapibara', 298, 200], ['Napis', 20, 18]] },
    starter: { events: [E([C('KeyPressed', 'Space')], [A('SceneVarSet', 'Skoki', '+', '1')]), E([], [A('SetText', 'Napis', '"Skoki: " + ToString(Skoki)')])] },
    solution: { events: [E([C('KeyPressed', 'Space'), C('Once')], [A('SceneVarSet', 'Skoki', '+', '1')]), E([], [A('SetText', 'Napis', '"Skoki: " + ToString(Skoki)')])] },
    input: 'Spacja',
    check(st) {
      const s = R(this, st, { maxT: 2, keys: (t) => ((t > 0.2 && t < 0.8) || (t > 1.2 && t < 1.8)) ? { Space: true } : {} }); const b = bad(s); if (b) return b;
      const v = s.vars.Skoki;
      if (v > 2) return no('Spację wciśnięto 2 razy (każdy po 0,6 s), a Skoki = ' + v + '. Zdarzenie działa w każdej klatce.');
      if (v !== 2) return no('Spację wciśnięto 2 razy, a Skoki = ' + v + '.');
      return ok('Dwa wciśnięcia — dwa skoki.');
    }
  });

  lesson({
    id: 'warunki', cat: 'zmienne', title: 'Wygrana', topics: 'porównanie zmiennej, kilka akcji',
    goal: 'Gdy <b>Punkty ≥ 3</b>: Napis ma pokazać <code>Wygrana!</code>, a kapibara ma się zatrzymać (maks. prędkość 0).',
    concepts: [
      ['Porównanie zmiennej', 'Warunek sprawdza wartość zmiennej: =, ≠, <, >, ≤, ≥.'],
      ['Zatrzymanie gracza', 'Akcja zmienia maks. prędkość ruchu top-down na 0. Strzałki przestają działać.'],
      ['Stan gry', 'Zmienne opisują, co się w grze dzieje: wynik, życie, czy gra trwa.']
    ],
    examples: [
      ['Gra trwa tylko, gdy Stan = 0', [E([C('SceneVar', 'Stan', '=', '0'), C('KeyPressed', 'Right')], [A('Force', 'Kapibara', '150', '0', 'chwilowa')])]],
      ['Zmiana koloru wyniku', [E([C('SceneVar', 'Punkty', '≥', '10')], [A('SetText', 'Napis', '"Mistrz!"')])]]
    ],
    tasks: ['Zwiększ próg do 4 i dodaj liść.', 'Po wygranej usuń wszystkie pozostałe liście.', 'Dodaj przegraną: kajman i Napis „Przegrana”.'],
    hints: ['Zdarzenie z warunkiem Punkty ≥ 3 już jest — brakuje akcji.', 'Akcje: Zmień tekst Napis na "Wygrana!" oraz Maks. prędkość ruchu top-down Kapibara: 0.'],
    scene: { view: 'meadow', vars: { Punkty: 0 }, objects: [O('Kapibara', 'capy', { behaviors: TD() }), O('Lisc', 'leaf'), NAPIS], instances: [['Lisc', 150, 192], ['Lisc', 250, 192], ['Lisc', 350, 192], ['Lisc', 520, 192], ['Kapibara', 40, 188], ['Napis', 20, 18]] },
    starter: { events: [E([C('Collision', 'Kapibara', 'Lisc')], [A('Delete', 'Lisc'), A('SceneVarSet', 'Punkty', '+', '1')]), E([C('SceneVar', 'Punkty', '≥', '3')], [])] },
    solution: { events: [E([C('Collision', 'Kapibara', 'Lisc')], [A('Delete', 'Lisc'), A('SceneVarSet', 'Punkty', '+', '1')]), E([C('SceneVar', 'Punkty', '≥', '3')], [A('SetText', 'Napis', '"Wygrana!"'), A('TopDownSpeed', 'Kapibara', '0')])] },
    input: 'Strzałki',
    check(st) {
      const s = R(this, st, { maxT: 4, keys: { Right: true } }); const b = bad(s); if (b) return b;
      if (s.vars.Punkty > 3) return no('Kapibara szła dalej i zjadła czwarty liść. Zatrzymaj ją: maks. prędkość 0.');
      if (s.vars.Punkty < 3) return no('Kapibara zebrała tylko ' + s.vars.Punkty + ' liście.');
      if (norm(txt(s)) !== norm('Wygrana!')) return no('Napis pokazuje „' + txt(s) + '”, a powinien „Wygrana!”.');
      if (one(s, 'Kapibara').moving) return no('Kapibara nadal idzie.');
      return ok('Trzy liście, napis „Wygrana!” i kapibara stoi.');
    }
  });

  /* =================================================================== CZAS */
  lesson({
    id: 'timer', cat: 'czas', title: 'Timer: liść co sekundę', topics: 'timer, uruchom od zera',
    goal: 'Co <b>1 sekundę</b> ma pojawiać się jeden liść w losowym miejscu. Po 5,5 s na scenie ma być 5 liści.',
    concepts: [
      ['Timer', 'Stoper z nazwą. Uruchamiasz go akcją, a warunek sprawdza, ile sekund minęło.'],
      ['Od zera', 'Po upływie czasu trzeba timer wyzerować. Inaczej warunek jest prawdziwy w każdej kolejnej klatce.'],
      ['Losowość', 'RandomInRange(20, 600) daje losową liczbę całkowitą z tego zakresu.']
    ],
    examples: [
      ['Chmura co 3 s', [E([C('Timer', '3', 'chmury')], [A('Create', 'Melon', '0', 'RandomInRange(20, 200)'), A('ResetTimer', 'chmury')])]],
      ['Napis znika po 2 s', [E([C('SceneStart')], [A('ResetTimer', 'napis')]), E([C('Timer', '2', 'napis')], [A('Visible', 'Napis', 'nie')])]]
    ],
    tasks: ['Zmień odstęp na 0,5 s.', 'Twórz liść tylko w górnej połowie ekranu.', 'Niech kapibara zbiera liście — dodaj zachowanie i kolizję.'],
    hints: ['Liść powstaje, ale timer liczy dalej — i od 1. sekundy warunek jest ciągle prawdziwy.', 'Dodaj po „Utwórz” akcję: Uruchom od zera timer spawn.'],
    scene: { view: 'meadow', objects: [O('Lisc', 'leaf'), O('Kapibara', 'capy', { behaviors: TD() })], instances: [['Kapibara', 298, 185]] },
    starter: { events: [E([C('SceneStart')], [A('ResetTimer', 'spawn')]), E([C('Timer', '1', 'spawn')], [A('Create', 'Lisc', 'RandomInRange(20, 600)', 'RandomInRange(60, 360)')])] },
    solution: { events: [E([C('SceneStart')], [A('ResetTimer', 'spawn')]), E([C('Timer', '1', 'spawn')], [A('Create', 'Lisc', 'RandomInRange(20, 600)', 'RandomInRange(60, 360)'), A('ResetTimer', 'spawn')])] },
    maxT: 6,
    check(st) {
      const s = R(this, st, { maxT: 5.5 }); const b = bad(s); if (b) return /Za dużo/.test(b.msg) ? no('Po 1 sekundzie liść powstaje w każdej klatce. Wyzeruj timer po utworzeniu liścia.') : b;
      const n = s.all('Lisc').length;
      if (n !== 5) return no('Po 5,5 s na scenie ' + (n === 1 ? 'jest 1 liść' : 'jest ' + n + ' liści') + ', a powinno być 5.');
      return ok('Liść co sekundę — po 5,5 s jest ich 5.');
    }
  });

  lesson({
    id: 'odliczanie', cat: 'czas', title: 'Odliczanie czasu', topics: 'licznik, timer, zmienna',
    goal: 'Zmienna <b>Czas</b> zaczyna od 10 i co sekundę maleje o 1. Napis pokazuje <code>Czas: 6</code> itd., a przy zerze — <code>Koniec czasu!</code>',
    concepts: [
      ['Licznik', 'Zmienna, którą zmniejszasz co sekundę. Timer odmierza sekundę, zmienna pamięta, ile zostało.'],
      ['Ostatnie słowo', 'Dwie akcje zmieniają ten sam Napis? Wygrywa ta niżej w arkuszu.'],
      ['Koniec odliczania', 'Warunek Czas ≤ 0 to dobre miejsce na koniec rundy.']
    ],
    examples: [
      ['Sekunda = 1 punkt', [E([C('Timer', '1', 'sekunda')], [A('SceneVarSet', 'Punkty', '+', '1'), A('ResetTimer', 'sekunda')])]],
      ['Czas z zegara', [E([], [A('SetText', 'Napis', '"Gra trwa: " + ToString(round(TimeFromStart()))')])]]
    ],
    tasks: ['Zatrzymaj licznik na zerze — niech nie schodzi poniżej.', 'Dodaj 3 sekundy za każdy zjedzony liść.', 'Po końcu czasu zrestartuj scenę.'],
    hints: ['W zdarzeniu z timerem dodaj „Zmień zmienną sceny: Czas odejmij 1”. Potem dodaj zdarzenie z napisem.', 'Napis: "Czas: " + ToString(Czas). Na końcu: Czas ≤ 0 → Zmień tekst na "Koniec czasu!".'],
    scene: { view: 'meadow', vars: { Czas: 10 }, objects: [O('Kapibara', 'capy', { behaviors: TD() }), TXT('Napis', { text: 'Czas: 10' })], instances: [['Kapibara', 298, 185], ['Napis', 20, 18]] },
    starter: { events: [E([C('SceneStart')], [A('ResetTimer', 'sekunda')]), E([C('Timer', '1', 'sekunda')], [A('ResetTimer', 'sekunda')])] },
    solution: { events: [
      E([C('SceneStart')], [A('ResetTimer', 'sekunda')]),
      E([C('Timer', '1', 'sekunda')], [A('SceneVarSet', 'Czas', '-', '1'), A('ResetTimer', 'sekunda')]),
      E([], [A('SetText', 'Napis', '"Czas: " + ToString(Czas)')]),
      E([C('SceneVar', 'Czas', '≤', '0')], [A('SetText', 'Napis', '"Koniec czasu!"')])
    ] },
    maxT: 12,
    check(st) {
      let mid = null;
      const s = R(this, st, { maxT: 10.5, each: (sc) => { if (mid === null && sc.t >= 4.5) mid = { v: sc.vars.Czas, t: txt(sc) }; } }); const b = bad(s); if (b) return b;
      if (mid.v !== 6) return no('Po 4,5 s Czas = ' + mid.v + ', a powinien 6.');
      if (!norm(mid.t).includes('6')) return no('Po 4,5 s Napis pokazuje „' + mid.t + '” — brakuje aktualnego czasu.');
      if (!norm(txt(s)).includes('koniec czasu')) return no('Po 10 s Napis pokazuje „' + txt(s) + '”, a powinien „Koniec czasu!”.');
      return ok('Licznik odlicza od 10 do zera.');
    }
  });

  lesson({
    id: 'cooldown', cat: 'czas', title: 'Cooldown: zryw co 1 s', topics: 'czas odnowienia, timer',
    goal: 'Spacja daje zryw (+40 px w prawo), ale nie częściej niż <b>raz na sekundę</b>. Trzymanie spacji przez 3 s ma dać 3 zrywy.',
    concepts: [
      ['Cooldown', 'Czas odnowienia umiejętności. Bez niego gracz spamuje najsilniejszy atak.'],
      ['Dwa warunki', 'Klawisz wciśnięty I timer ≥ 1 s. Oba muszą być prawdziwe.'],
      ['Wyzerowanie przy użyciu', 'Po zrywie timer liczy od nowa — to jest właśnie „odnowienie”.']
    ],
    examples: [
      ['Strzał co 0,3 s', [E([C('KeyPressed', 'Space'), C('Timer', '0.3', 'strzal')], [A('Create', 'Pocisk', 'Kapibara.X()', 'Kapibara.Y()'), A('ResetTimer', 'strzal')])]],
      ['Pasek odnowienia', [E([], [A('SetText', 'Napis', '"Gotowe za: " + ToString(round(max(0, 1 - TimerElapsedTime("zryw")) * 10) / 10)')])]]
    ],
    tasks: ['Skróć cooldown do 0,5 s.', 'Pokaż w Napisie „Gotowe!”, gdy zryw jest dostępny.', 'Pierwszy zryw ma być możliwy od razu, bez czekania.'],
    hints: ['Timer trzeba uruchomić na początku sceny, dodać warunek „Upłynęło 1 s” i wyzerować timer przy zrywie.', 'Zdarzenia: Na początku sceny → Uruchom timer zryw. Spacja wciśnięta + Upłynęło 1 s na timerze zryw → zryw + Uruchom od zera timer zryw.'],
    scene: { view: 'meadow', vars: { Zrywy: 0 }, objects: [O('Kapibara', 'capy'), NAPIS], instances: [['Kapibara', 40, 190], ['Napis', 20, 18]] },
    starter: { events: [E([C('KeyPressed', 'Space')], [A('ChangeX', 'Kapibara', '+', '40'), A('SceneVarSet', 'Zrywy', '+', '1')]), E([], [A('SetText', 'Napis', '"Zrywy: " + ToString(Zrywy)')])] },
    solution: { events: [
      E([C('SceneStart')], [A('ResetTimer', 'zryw')]),
      E([C('KeyPressed', 'Space'), C('Timer', '1', 'zryw')], [A('ChangeX', 'Kapibara', '+', '40'), A('SceneVarSet', 'Zrywy', '+', '1'), A('ResetTimer', 'zryw')]),
      E([], [A('SetText', 'Napis', '"Zrywy: " + ToString(Zrywy)')])
    ] },
    input: 'Spacja',
    check(st) {
      const s = R(this, st, { maxT: 3.2, keys: { Space: true } }); const b = bad(s); if (b) return b;
      const v = s.vars.Zrywy;
      if (v > 4) return no('Przez 3,2 s trzymania spacji było ' + v + ' zrywów. Brakuje cooldownu.');
      if (v < 3) return no('Przez 3,2 s trzymania spacji ' + (v === 0 ? 'nie było ani jednego zrywu' : 'były tylko ' + v + ' zrywy') + '. Czy timer jest uruchomiony na początku sceny?');
      return ok(v + ' zrywy w 3,2 s — cooldown działa.');
    }
  });


  /* =================================================================== LOGIKA */
  lesson({
    id: 'podzdarzenia', cat: 'logika', title: 'Podzdarzenia', topics: 'podzdarzenie, zagnieżdżanie',
    goal: 'Spacja ma liczyć <b>Plusk</b> tylko wtedy, gdy kapibara jest w stawie. Poza stawem spacja nic nie robi.',
    concepts: [
      ['Podzdarzenie', 'Zdarzenie wcięte pod innym. Sprawdzane jest tylko wtedy, gdy warunki rodzica są prawdziwe.'],
      ['Wspólny warunek', 'Zamiast powtarzać „Kapibara w stawie” w pięciu zdarzeniach, piszesz go raz jako rodzica.'],
      ['Wybór przechodzi w dół', 'Instancje wybrane przez rodzica są wybrane też w podzdarzeniach.']
    ],
    examples: [
      ['Wszystko, co dzieje się w wodzie', [E([C('Collision', 'Kapibara', 'Staw')], [A('TopDownSpeed', 'Kapibara', '90')], [E([C('KeyJustPressed', 'Space')], [A('SceneVarSet', 'Plusk', '+', '1')])])]],
      ['Gra trwa → sterowanie', [E([C('SceneVar', 'Stan', '=', '0')], [], [E([C('KeyPressed', 'Left')], [A('Force', 'Kapibara', '-150', '0', 'chwilowa')]), E([C('KeyPressed', 'Right')], [A('Force', 'Kapibara', '150', '0', 'chwilowa')])])]]
    ],
    tasks: ['Dodaj do rodzica akcję spowalniającą kapibarę w wodzie.', 'Dodaj drugie podzdarzenie: w wodzie strzałka w górę daje „nurkowanie” (ukryj kapibarę).', 'Przeciągnij podzdarzenie na najwyższy poziom i sprawdź różnicę.'],
    hints: ['Utwórz zdarzenie z warunkiem kolizji Kapibara–Staw, zaznacz je i kliknij „Dodaj podzdarzenie”.', 'Przenieś do podzdarzenia warunek spacji i akcję Plusk + 1. Stare zdarzenie usuń.'],
    scene: { view: 'meadow', vars: { Plusk: 0 }, objects: [O('Kapibara', 'capy', { behaviors: TD() }), O('Staw', 'pond'), NAPIS], instances: [['Staw', 380, 130], ['Kapibara', 40, 190], ['Napis', 20, 18]] },
    starter: { events: [E([C('KeyJustPressed', 'Space')], [A('SceneVarSet', 'Plusk', '+', '1')]), E([], [A('SetText', 'Napis', '"Plusk: " + ToString(Plusk)')])] },
    solution: { events: [E([C('Collision', 'Kapibara', 'Staw')], [], [E([C('KeyJustPressed', 'Space')], [A('SceneVarSet', 'Plusk', '+', '1')])]), E([], [A('SetText', 'Napis', '"Plusk: " + ToString(Plusk)')])] },
    input: 'Strzałki, spacja',
    check(st) {
      let before = null;
      const keys = (t, sc) => {
        if (t < 0.6) return (t % 0.2) < 0.1 ? { Space: true } : {};
        const k = one(sc, 'Kapibara');
        if (k.x < 430) return { Right: true };
        return (t % 0.2) < 0.1 ? { Space: true } : {};
      };
      const s = R(this, st, { maxT: 4, keys, each: (sc) => { if (before === null && sc.t >= 0.6) before = sc.vars.Plusk; } }); const b = bad(s); if (b) return b;
      if (before > 0) return no('Kapibara stała na trawie, a spacja dodała ' + before + ' do Plusk. Licz tylko w stawie.');
      if (s.vars.Plusk < 2) return no('Kapibara w stawie, spacja wciśnięta kilka razy, a Plusk = ' + s.vars.Plusk + '.');
      return ok('Plusk liczy się tylko w wodzie.');
    }
  });

  lesson({
    id: 'odwrocone', cat: 'logika', title: 'Warunek odwrócony', topics: 'NIE, odwróć warunek',
    goal: 'W krzaku kapibara jest niewidoczna. Gdy z niego wyjdzie, ma <b>znów być widoczna</b>.',
    concepts: [
      ['Odwrócenie', 'Każdy warunek można odwrócić (zaznacz „Odwróć”). Wtedy znaczy: NIE jest w kolizji.'],
      ['Para zdarzeń', 'Często pisze się dwa zdarzenia: „jest” i „nie jest”. To odpowiednik if / else.'],
      ['Ukryty obiekt', 'Niewidoczny obiekt dalej istnieje i koliduje.']
    ],
    examples: [
      ['Poza wodą normalna prędkość', [E([NC('Collision', 'Kapibara', 'Staw')], [A('TopDownSpeed', 'Kapibara', '200')])]],
      ['Gdy nie ma już liści', [E([C('Count', 'Lisc', '=', '0')], [A('SetText', 'Napis', '"Brak liści"')])]]
    ],
    tasks: ['Dodaj drugi krzak — czy zdarzenia trzeba zmieniać?', 'W krzaku pokaż Napis „Ukryta”, poza nim — pusty tekst.', 'Kajman goni kapibarę tylko, gdy NIE jest w krzaku.'],
    hints: ['Dodaj drugie zdarzenie z tą samą kolizją i zaznacz „Odwróć warunek”.', 'Akcja: Pokaż lub ukryj Kapibara, Widoczny: tak.'],
    scene: { view: 'meadow', objects: [O('Kapibara', 'capy', { behaviors: TD() }), O('Krzak', 'bush', { }), NAPIS], instances: [['Krzak', 260, 186, { w: 70, h: 44 }], ['Kapibara', 40, 192], ['Napis', 20, 18]] },
    starter: { events: [E([C('Collision', 'Kapibara', 'Krzak')], [A('Visible', 'Kapibara', 'nie')])] },
    solution: { events: [E([C('Collision', 'Kapibara', 'Krzak')], [A('Visible', 'Kapibara', 'nie')]), E([NC('Collision', 'Kapibara', 'Krzak')], [A('Visible', 'Kapibara', 'tak')])] },
    input: 'Strzałki',
    check(st) {
      let hid = false;
      const s = R(this, st, { maxT: 3, keys: (t, sc) => one(sc, 'Kapibara').x < 450 ? { Right: true } : {}, each: (sc) => { const k = one(sc, 'Kapibara'); if (k && !k.visible) hid = true; } }); const b = bad(s); if (b) return b;
      if (!hid) return no('Kapibara nie znika w krzaku.');
      if (!one(s, 'Kapibara').visible) return no('Kapibara wyszła z krzaka, ale nadal jest niewidoczna. Dodaj zdarzenie z odwróconą kolizją.');
      return ok('Kapibara chowa się w krzaku i wychodzi z niego widoczna.');
    }
  });

  lesson({
    id: 'powtorz', cat: 'logika', title: 'Powtórz N razy', topics: 'pętla powtórz, licznik',
    goal: 'Na początku gry utwórz <b>5 liści</b> w rzędzie, co 100 px: X = 100, 200, 300, 400, 500 (Y = 200). Użyj pętli „Powtórz”.',
    concepts: [
      ['Pętla „Powtórz”', 'Wykonuje akcje podaną liczbę razy w JEDNEJ klatce.'],
      ['Licznik', 'Zmienna Indeks rośnie o 1 przy każdym powtórzeniu, więc każdy liść dostaje inne X.'],
      ['Wyrażenie', 'X = 100 + Indeks * 100.']
    ],
    examples: [
      ['Kolumna kamieni', [E([C('SceneStart')], [], [REP(4, [], [A('Create', 'Kamien', '560', '40 + Indeks * 80'), A('SceneVarSet', 'Indeks', '+', '1')])])]],
      ['Pierścień pocisków', [REP(12, [], [A('Create', 'Pocisk', '320', '200'), A('ForceAngle', 'Pocisk', 'Kat', '100', 'stała'), A('SceneVarSet', 'Kat', '+', '30')])]]
    ],
    tasks: ['Zrób dwa rzędy po 5 liści (pętla w pętli albo dwie pętle).', 'Zmień odstęp na 60 px i liczbę liści na 8.', 'Usuń warunek „Na początku sceny”. Ile liści powstaje?'],
    hints: ['Zaznacz zdarzenie „Na początku sceny”, kliknij „Powtórz” — pętla doda się jako podzdarzenie. Przenieś do niej akcję tworzenia.', 'W pętli: Utwórz Lisc w punkcie 100 + Indeks * 100; 200 i Indeks + 1. Liczba powtórzeń: 5.'],
    scene: { view: 'meadow', vars: { Indeks: 0 }, objects: [O('Lisc', 'leaf'), O('Kapibara', 'capy', { behaviors: TD() })], instances: [['Kapibara', 40, 300]] },
    starter: { events: [E([C('SceneStart')], [A('Create', 'Lisc', '100', '200')])] },
    solution: { events: [E([C('SceneStart')], [], [REP(5, [], [A('Create', 'Lisc', '100 + Indeks * 100', '200'), A('SceneVarSet', 'Indeks', '+', '1')])])] },
    check(st) {
      const s = R(this, st, { maxT: 0.5 }); const b = bad(s); if (b) return /Za dużo/.test(b.msg) ? no('Liście powstają w każdej klatce. Pętla ma działać tylko na początku sceny.') : b;
      const m = s.all('Lisc'), xs = m.map(i => Math.round(i.x)).sort((a, c) => a - c);
      if (m.length !== 5) return no('Na scenie jest ' + m.length + ' liści, a powinno być 5.');
      if (xs.join() !== '100,200,300,400,500') return no('Liście stoją na X: ' + xs.join(', ') + '. Powinny na 100, 200, 300, 400, 500.');
      if (m.some(i => Math.round(i.y) !== 200)) return no('Wszystkie liście mają mieć Y = 200.');
      return ok('Pięć liści co 100 px.');
    }
  });

  lesson({
    id: 'dla-kazdego', cat: 'logika', title: 'Dla każdego obiektu', topics: 'pętla dla każdego',
    goal: 'Pod <b>każdym</b> liściem (40 px niżej) utwórz melona. Liści jest 4, więc melonów też ma być 4.',
    concepts: [
      ['Problem', 'W zwykłym zdarzeniu Lisc.X() odczytuje pozycję jednego, pierwszego liścia.'],
      ['Dla każdego', 'Pętla, która powtarza akcje osobno dla każdej instancji. W środku wybrany jest zawsze jeden liść.'],
      ['Kiedy używać', 'Gdy akcja tworzy obiekt albo liczy coś osobno dla każdej instancji.']
    ],
    examples: [
      ['Każdy kajman strzela', [EACH('Kajman', [C('Timer', '2', 'salwa')], [A('Create', 'Pocisk', 'Kajman.X()', 'Kajman.Y()')])]],
      ['Numer dla każdego liścia', [EACH('Lisc', [C('SceneStart')], [A('SceneVarSet', 'Nr', '+', '1'), A('ObjVarSet', 'Lisc', 'Numer', '=', 'Nr')])]]
    ],
    tasks: ['Dodaj piąty liść na scenie — czy powstanie piąty melon?', 'Melon ma powstać nad liściem, a nie pod nim.', 'Policz liście zmienną w pętli i porównaj z Count(Lisc).'],
    hints: ['Zamień zwykłe zdarzenie na pętlę „Dla każdego” obiektu Lisc (przycisk „Dla każdego”).', 'Pętla Dla każdego Lisc, warunek: Na początku sceny, akcja: Utwórz Melon w punkcie Lisc.X(); Lisc.Y() + 40.'],
    scene: { view: 'meadow', objects: [O('Lisc', 'leaf'), O('Melon', 'melon')], instances: [['Lisc', 80, 100], ['Lisc', 220, 160], ['Lisc', 360, 90], ['Lisc', 500, 200]] },
    starter: { events: [E([C('SceneStart')], [A('Create', 'Melon', 'Lisc.X()', 'Lisc.Y() + 40')])] },
    solution: { events: [EACH('Lisc', [C('SceneStart')], [A('Create', 'Melon', 'Lisc.X()', 'Lisc.Y() + 40')])] },
    check(st) {
      const s = R(this, st, { maxT: 0.5 }); const b = bad(s); if (b) return /Za dużo/.test(b.msg) ? no('Melony powstają w każdej klatce. Dodaj warunek „Na początku sceny”.') : b;
      const m = s.all('Melon'), l = s.all('Lisc');
      if (m.length === 1) return no('Powstał tylko 1 melon — pod pierwszym liściem. Użyj pętli „Dla każdego”.');
      if (m.length !== 4) return no('Powstało ' + m.length + ' melonów, a liście są 4.');
      const miss = l.filter(x => !m.some(q => Math.abs(q.x - x.x) < 1 && Math.abs(q.y - (x.y + 40)) < 1));
      if (miss.length) return no(miss.length + ' liście nie mają melona 40 px niżej.');
      return ok('Każdy liść ma swojego melona.');
    }
  });

  /* =================================================================== WŁASNE ZACHOWANIA */
  const OFFLINE = 'W GDevelop wiele zachowań (np. Falowanie, Miganie, Zdrowie, Zawijanie ekranu) to rozszerzenia pobierane z internetu. Bez sieci możesz zrobić własne: Projekt → Rozszerzenia → Utwórz zachowanie. Tu robisz to w zakładce zachowania nad arkuszem.';
  lesson({
    id: 'zach-falowanie', cat: 'wlasne', title: 'Zachowanie: Falowanie', topics: 'własne zachowanie, właściwości, sin()',
    goal: 'Dokończ zachowanie <b>Falowanie</b>: obiekt ma unosić się w górę i w dół wokół pozycji startowej. Melony już je mają — jeden z amplitudą 40, drugi 20.',
    offline: OFFLINE,
    concepts: [
      ['Własne zachowanie', 'Zdarzenia zapisane raz i doczepiane do dowolnego obiektu. „Obiekt” oznacza tę instancję, która je ma.'],
      ['Właściwości', 'Zmienne zachowania. Każda instancja ma własne, więc jeden melon może falować mocniej.'],
      ['sin()', 'Funkcja, która płynnie przechodzi od -1 do 1 i z powrotem. Pomnożona przez amplitudę daje falowanie.']
    ],
    examples: [
      ['Zachowanie „Obrót”: zapamiętaj start', [E([C('BCreated')], [A('PropSet', 'StartY', '=', 'Obiekt.Y()')])]],
      ['Ruch po okręgu', [E([], [A('PropSet', 'Czas', '+', 'TimeDelta()'), A('SetPos', 'Obiekt', 'StartX + cos(Czas) * 50', 'StartY + sin(Czas) * 50')])]]
    ],
    tasks: ['Dodaj Falowanie liściom w panelu Obiekty.', 'Dodaj właściwość falowania w poziomie (ChangeX z cos()).', 'Ustaw w instancji prędkość 6 — jak teraz wygląda ruch?'],
    hints: ['W zakładce „Zachowanie: Falowanie” zapamiętaj przy utworzeniu StartY = Obiekt.Y(). Potem w każdej klatce ustawiaj Y.', 'Akcja w zdarzeniu bez warunków: Zmień pozycję Y obiektu Obiekt, ustaw na: StartY + sin(Czas * Predkosc) * Amplituda'],
    scene: {
      view: 'meadow',
      behaviors: { Falowanie: { d: 'Unosi obiekt w górę i w dół wokół pozycji startowej.', props: { StartY: 0, Czas: 0, Amplituda: 40, Predkosc: 3 }, events: [] } },
      objects: [O('Melon', 'melon', { behaviors: { Falowanie: { enabled: true } } }), O('Lisc', 'leaf', { behaviors: { Falowanie: { enabled: false } } }), O('Kapibara', 'capy', { behaviors: TD() })],
      instances: [['Melon', 180, 180], ['Melon', 400, 180, { props: { Falowanie: { Amplituda: 20 } } }], ['Lisc', 300, 320], ['Kapibara', 40, 300]]
    },
    edit: { beh: ['Falowanie'] },
    starter: { events: [CM('Tutaj nic nie trzeba. Otwórz zakładkę „Zachowanie: Falowanie”.')], beh: { Falowanie: [CM('Zapamiętaj pozycję startową, a potem w każdej klatce licz czas i ustawiaj Y.'), E([C('BCreated')], []), E([], [A('PropSet', 'Czas', '+', 'TimeDelta()')])] } },
    solution: { events: [CM('Tutaj nic nie trzeba. Otwórz zakładkę „Zachowanie: Falowanie”.')], beh: { Falowanie: [E([C('BCreated')], [A('PropSet', 'StartY', '=', 'Obiekt.Y()')]), E([], [A('PropSet', 'Czas', '+', 'TimeDelta()'), A('ChangeY', 'Obiekt', '=', 'StartY + sin(Czas * Predkosc) * Amplituda')])] } },
    check(st) {
      const r = [[1e9, -1e9], [1e9, -1e9]];
      const s = R(this, st, { maxT: 4, each: (sc) => { sc.all('Melon').forEach((m, k) => { if (k < 2) { r[k][0] = Math.min(r[k][0], m.y); r[k][1] = Math.max(r[k][1], m.y); } }); } }); const b = bad(s); if (b) return b;
      const [a, c] = r;
      if (a[1] - a[0] < 2) return no('Melony stoją w miejscu. Ustawiaj w zachowaniu pozycję Y obiektu w każdej klatce.');
      if (a[0] < 100 || a[1] > 260) return no('Melon odlatuje z miejsca: Y od ' + Math.round(a[0]) + ' do ' + Math.round(a[1]) + '. Czy zapamiętujesz StartY = Obiekt.Y() przy utworzeniu i dodajesz go do sin()?');
      if (Math.abs((a[1] - a[0]) - 80) > 4) return no('Pierwszy melon faluje od ' + Math.round(a[0]) + ' do ' + Math.round(a[1]) + ', czyli o ±' + Math.round((a[1] - a[0]) / 2) + ' px. Powinien o ±40 (Amplituda).');
      if (Math.abs((c[1] - c[0]) - 40) > 4) return no('Drugi melon ma Amplitudę 20, a faluje o ±' + Math.round((c[1] - c[0]) / 2) + ' px. Użyj właściwości Amplituda, a nie stałej liczby.');
      return ok('Oba melony falują — każdy z własną amplitudą.');
    }
  });

  lesson({
    id: 'zach-miganie', cat: 'wlasne', title: 'Zachowanie: Miganie', topics: 'własne zachowanie, nietykalność',
    goal: 'Po ugryzieniu przez kajmana kapibara ma <b>migać przez 1,5 s</b> (widoczna / niewidoczna), a potem zostać widoczna.',
    offline: OFFLINE,
    concepts: [
      ['Miganie', 'Klasyczny znak nietykalności po trafieniu. Gracz widzi, że przez chwilę jest bezpieczny.'],
      ['Właściwość Pozostalo', 'Ile sekund jeszcze migać. Zdarzenia sceny ustawiają ją na 1,5, a zachowanie odlicza do zera.'],
      ['floor() i %', 'floor(Pozostalo * 8) % 2 co 1/8 sekundy zmienia się z 0 na 1 i z powrotem.']
    ],
    examples: [
      ['Scena włącza miganie', [E([C('Collision', 'Kapibara', 'Kajman'), C('Once')], [A('BPropSet', 'Kapibara', 'Miganie', 'Pozostalo', '=', '1.5')])]],
      ['Nietykalna, gdy miga', [E([C('Collision', 'Kapibara', 'Kajman'), C('BProp', 'Kapibara', 'Miganie', 'Pozostalo', '≤', '0')], [A('SceneVarSet', 'Zycie', '-', '1')])]]
    ],
    tasks: ['Odejmuj życie tylko wtedy, gdy kapibara nie miga.', 'Dodaj Miganie kajmanowi i niech miga po zjedzeniu liścia.', 'Dodaj właściwość „Szybkosc” zamiast stałej 8.'],
    hints: ['Pod zdarzeniem „Pozostalo > 0” dodaj dwa podzdarzenia z warunkiem „Porównaj dwie liczby”: floor(Pozostalo * 8) % 2 = 0 → ukryj, = 1 → pokaż.', 'Na końcu: Właściwość Pozostalo ≤ 0 → Pokaż Obiekt (Widoczny: tak).'],
    scene: {
      view: 'meadow',
      behaviors: { Miganie: { d: 'Miga obiektem przez podany czas.', props: { Pozostalo: 0 }, events: [] } },
      objects: [O('Kapibara', 'capy', { behaviors: Object.assign(TD(), { Miganie: { enabled: true } }) }), O('Kajman', 'caiman'), NAPIS],
      instances: [['Kajman', 150, 190], ['Kapibara', 40, 187], ['Napis', 20, 18]]
    },
    edit: { beh: ['Miganie'] },
    starter: {
      events: [E([C('Collision', 'Kapibara', 'Kajman'), C('Once')], [A('BPropSet', 'Kapibara', 'Miganie', 'Pozostalo', '=', '1.5'), A('SetText', 'Napis', '"Au!"')])],
      beh: { Miganie: [E([C('PropCmp', 'Pozostalo', '>', '0')], [A('PropSet', 'Pozostalo', '-', 'TimeDelta()')])] }
    },
    solution: {
      events: [E([C('Collision', 'Kapibara', 'Kajman'), C('Once')], [A('BPropSet', 'Kapibara', 'Miganie', 'Pozostalo', '=', '1.5'), A('SetText', 'Napis', '"Au!"')])],
      beh: { Miganie: [
        E([C('PropCmp', 'Pozostalo', '>', '0')], [A('PropSet', 'Pozostalo', '-', 'TimeDelta()')], [
          E([C('Compare', 'floor(Pozostalo * 8) % 2', '=', '0')], [A('Visible', 'Obiekt', 'nie')]),
          E([C('Compare', 'floor(Pozostalo * 8) % 2', '=', '1')], [A('Visible', 'Obiekt', 'tak')])
        ]),
        E([C('PropCmp', 'Pozostalo', '≤', '0')], [A('Visible', 'Obiekt', 'tak')])
      ] }
    },
    input: 'Strzałki',
    check(st) {
      let flips = 0, last = true, hitT = null;
      const s = R(this, st, { maxT: 4, keys: (t) => t < 0.8 ? { Right: true } : {}, each: (sc) => { const k = one(sc, 'Kapibara'); if (!k) return; if (hitT === null && k.cb.Miganie && k.cb.Miganie.Pozostalo > 0) hitT = sc.t; if (k.visible !== last) { flips++; last = k.visible; } } }); const b = bad(s); if (b) return b;
      if (hitT === null) return no('Po ugryzieniu właściwość Pozostalo nie została ustawiona.');
      if (flips < 6) return no('Kapibara zmieniła widoczność tylko ' + flips + ' razy w 1,5 s. Powinna migać — co najmniej 6 zmian.');
      if (!one(s, 'Kapibara').visible) return no('Miganie skończyło się, a kapibara została niewidoczna. Pokaż obiekt, gdy Pozostalo ≤ 0.');
      return ok('Kapibara miga ' + flips + ' razy i wraca do normalnego wyglądu.');
    }
  });

  lesson({
    id: 'zach-zdrowie', cat: 'wlasne', title: 'Zachowanie: Zdrowie', topics: 'HP, usuń przy zerze',
    goal: 'Dokończ zachowanie <b>Zdrowie</b>: gdy właściwość HP spadnie do 0, obiekt ma zniknąć. Górny kajman ma 2 HP, dolny 4 HP; każdy dostaje 3 pociski.',
    offline: OFFLINE,
    concepts: [
      ['Logika w jednym miejscu', 'Zasadę „HP ≤ 0 → zniknij” piszesz raz. Działa dla kajmanów, nietoperzy i skrzyń.'],
      ['Różne wartości', 'W instancji można zmienić HP — górny kajman jest słabszy.'],
      ['Scena a zachowanie', 'Scena zadaje obrażenia (BPropSet), a zachowanie decyduje, co się dzieje przy zerze.']
    ],
    examples: [
      ['Leczenie przy ognisku', [E([C('Collision', 'Rycerz', 'Ognisko')], [A('BPropSet', 'Rycerz', 'Zdrowie', 'HP', '=', '5')])]],
      ['W zachowaniu: maks. HP', [E([C('PropCmp', 'HP', '>', 'MaksHP')], [A('PropSet', 'HP', '=', 'MaksHP')])]]
    ],
    tasks: ['Dodaj nietoperza z Zdrowiem 1 HP.', 'Przy zerze HP utwórz kryształ w miejscu obiektu, a potem go usuń.', 'Dodaj właściwość MaksHP i nie pozwól leczyć ponad nią.'],
    hints: ['Otwórz zakładkę „Zachowanie: Zdrowie”. Zdarzenie z warunkiem HP ≤ 0 nie ma akcji.', 'Akcja: Usuń Obiekt.'],
    scene: {
      view: 'meadow', vars: { Strzaly: 0 },
      behaviors: { Zdrowie: { d: 'Punkty życia. Przy zerze obiekt znika.', props: { HP: 3 }, events: [] } },
      objects: [O('Kajman', 'caiman', { behaviors: { Zdrowie: { enabled: true } } }), O('Pocisk', 'bullet'), O('Kapibara', 'capy')],
      instances: [['Kajman', 480, 100, { props: { Zdrowie: { HP: 2 } } }], ['Kajman', 480, 260, { props: { Zdrowie: { HP: 4 } } }], ['Kapibara', 20, 180]]
    },
    edit: { beh: ['Zdrowie'] },
    starter: {
      events: [
        E([C('SceneStart')], [A('ResetTimer', 'strzal')]),
        E([C('Timer', '0.5', 'strzal'), C('SceneVar', 'Strzaly', '<', '3')], [A('Create', 'Pocisk', '70', '106'), A('Force', 'Pocisk', '300', '0', 'stała'), A('Create', 'Pocisk', '70', '266'), A('Force', 'Pocisk', '300', '0', 'stała'), A('SceneVarSet', 'Strzaly', '+', '1'), A('ResetTimer', 'strzal')]),
        E([C('Collision', 'Pocisk', 'Kajman')], [A('Delete', 'Pocisk'), A('BPropSet', 'Kajman', 'Zdrowie', 'HP', '-', '1')])
      ],
      beh: { Zdrowie: [CM('Gdy HP spadnie do zera, obiekt ma zniknąć.'), E([C('PropCmp', 'HP', '≤', '0')], [])] }
    },
    solution: { beh: { Zdrowie: [E([C('PropCmp', 'HP', '≤', '0')], [A('Delete', 'Obiekt')])] } },
    check(st) {
      const s = R(this, st, { maxT: 3.5 }); const b = bad(s); if (b) return b;
      const k = s.all('Kajman');
      if (k.length === 2) return no('Oba kajmany przeżyły, choć górny ma ' + k[0].cb.Zdrowie.HP + ' HP. Dodaj akcję „Usuń Obiekt”.');
      if (k.length === 0) return no('Zniknęły oba kajmany, a dolny powinien przeżyć z 1 HP. Usuwaj tylko przy HP ≤ 0.');
      if (k[0].y !== 260 || k[0].cb.Zdrowie.HP !== 1) return no('Przeżył zły kajman albo ma złe HP (' + k[0].cb.Zdrowie.HP + ').');
      return ok('Słabszy kajman zniknął, silniejszy przeżył z 1 HP.');
    }
  });

  lesson({
    id: 'zach-zawijanie', cat: 'wlasne', title: 'Zachowanie: Zawijanie ekranu', topics: 'screen wrap, Obiekt.Width()',
    goal: 'Dokończ zachowanie <b>Zawijanie</b>: obiekt, który wyjdzie za prawą krawędź, wraca z lewej — i <b>odwrotnie</b>. Nietoperz leci w prawo, kajman płynie w lewo.',
    offline: OFFLINE,
    concepts: [
      ['Screen wrap', 'Znany z gier typu Asteroids: plansza nie ma ścian, tylko zawija się w kółko.'],
      ['Obiekt.Width()', 'Szerokość obiektu. Obiekt znika całkowicie, gdy X < -szerokość.'],
      ['Jedno zachowanie, wiele obiektów', 'To samo Zawijanie działa dla nietoperza i kajmana.']
    ],
    examples: [
      ['Zawijanie w pionie', [E([C('PosY', 'Obiekt', '>', '400')], [A('ChangeY', 'Obiekt', '=', '-Obiekt.Height()')])]],
      ['W scenie: nadaj prędkość', [E([C('SceneStart')], [A('Force', 'Nietoperz', '150', '0', 'stała')])]]
    ],
    tasks: ['Dodaj zawijanie w pionie (góra–dół).', 'Dodaj Zawijanie kapibarze.', 'Dodaj właściwość Margines, by obiekt wracał trochę później.'],
    hints: ['Jedno zdarzenie jest: prawa krawędź. Brakuje lewej.', 'Pozycja X obiektu Obiekt < -Obiekt.Width() → Zmień pozycję X: ustaw na 640.'],
    scene: {
      view: 'meadow',
      behaviors: { Zawijanie: { d: 'Obiekt wychodzący za krawędź wraca z drugiej strony.', props: { Margines: 0 }, events: [] } },
      objects: [O('Nietoperz', 'bat', { behaviors: { Zawijanie: { enabled: true } } }), O('Kajman', 'caiman', { behaviors: { Zawijanie: { enabled: true } } })],
      instances: [['Nietoperz', 300, 80], ['Kajman', 300, 280]]
    },
    edit: { beh: ['Zawijanie'] },
    starter: {
      events: [E([C('SceneStart')], [A('Force', 'Nietoperz', '160', '0', 'stała'), A('Force', 'Kajman', '-120', '0', 'stała')])],
      beh: { Zawijanie: [E([C('PosX', 'Obiekt', '>', '640')], [A('ChangeX', 'Obiekt', '=', '-Obiekt.Width()')])] }
    },
    solution: {
      events: [E([C('SceneStart')], [A('Force', 'Nietoperz', '160', '0', 'stała'), A('Force', 'Kajman', '-120', '0', 'stała')])],
      beh: { Zawijanie: [E([C('PosX', 'Obiekt', '>', '640')], [A('ChangeX', 'Obiekt', '=', '-Obiekt.Width()')]), E([C('PosX', 'Obiekt', '<', '-Obiekt.Width()')], [A('ChangeX', 'Obiekt', '=', '640')])] }
    },
    maxT: 9,
    check(st) {
      const wraps = { Nietoperz: 0, Kajman: 0 }, prev = {};
      const s = R(this, st, { maxT: 9, each: (sc) => { sc.inst.forEach(i => { if (prev[i.name] !== undefined && Math.abs(i.x - prev[i.name]) > 300) wraps[i.name]++; prev[i.name] = i.x; }); } }); const b = bad(s); if (b) return b;
      const n = one(s, 'Nietoperz'), k = one(s, 'Kajman');
      if (!wraps.Nietoperz) return no('Nietoperz nie wrócił z lewej strony.');
      if (k.x < -k.w - 5) return no('Kajman wypłynął za lewą krawędź (X = ' + Math.round(k.x) + ') i już nie wrócił. Dodaj drugie zdarzenie dla lewej krawędzi.');
      if (!wraps.Kajman) return no('Kajman nie zawinął się ani razu.');
      if (n.x > 645) return no('Nietoperz został za prawą krawędzią.');
      return ok('Nietoperz i kajman krążą w kółko po ekranie.');
    }
  });

  /* =================================================================== MECHANIKI */
  lesson({
    id: 'zycie', cat: 'mech', title: 'Życie i obrażenia', topics: 'życie, wyzwól raz',
    goal: 'Każdy kajman, którego dotknie kapibara, odbiera <b>1 życie</b> — raz, a nie w każdej klatce. Po przejściu obok dwóch kajmanów: Zycie = 1.',
    concepts: [
      ['Obrażenia', 'Kolizja trwa wiele klatek. Bez „Wyzwól raz” jedno dotknięcie zabiera całe życie.'],
      ['Wyzwól raz + kolizja', 'Najprostszy sposób na „jedno trafienie = jedno życie”.'],
      ['Lepiej: nietykalność', 'W prawdziwych grach po trafieniu postać miga i jest chwilę nietykalna (lekcja Miganie).']
    ],
    examples: [
      ['Śmierć przy zerze', [E([C('SceneVar', 'Zycie', '≤', '0')], [A('Restart')])]],
      ['Leczenie melonem', [E([C('Collision', 'Kapibara', 'Melon')], [A('Delete', 'Melon'), A('SceneVarSet', 'Zycie', '=', 'min(3, Zycie + 1)')])]]
    ],
    tasks: ['Zrestartuj scenę, gdy życie spadnie do zera.', 'Dodaj melony leczące (max 3 życia).', 'Pokaż życie jako serduszka: "♥" powtórzone — użyj trzech zdarzeń z porównaniem.'],
    hints: ['Dodaj do zdarzenia z kolizją drugi warunek z grupy Wspólne.', 'Warunek: Wyzwól raz.'],
    scene: { view: 'meadow', vars: { Zycie: 3 }, objects: [O('Kapibara', 'capy', { behaviors: TD() }), O('Kajman', 'caiman'), TXT('Napis', { text: 'Życie: 3' })], instances: [['Kajman', 200, 190], ['Kajman', 400, 190], ['Kapibara', 40, 186], ['Napis', 20, 18]] },
    starter: { events: [E([C('Collision', 'Kapibara', 'Kajman')], [A('SceneVarSet', 'Zycie', '-', '1')]), E([], [A('SetText', 'Napis', '"Życie: " + ToString(Zycie)')])] },
    solution: { events: [E([C('Collision', 'Kapibara', 'Kajman'), C('Once')], [A('SceneVarSet', 'Zycie', '-', '1')]), E([], [A('SetText', 'Napis', '"Życie: " + ToString(Zycie)')])] },
    input: 'Strzałki',
    check(st) {
      const s = R(this, st, { maxT: 3.5, keys: (t, sc) => one(sc, 'Kapibara').x < 520 ? { Right: true } : {} }); const b = bad(s); if (b) return b;
      const z = s.vars.Zycie;
      if (z < 0) return no('Po dwóch kajmanach Zycie = ' + z + '. Kolizja odbiera życie w każdej klatce.');
      if (z !== 1) return no('Po dwóch kajmanach Zycie = ' + z + ', a powinno 1.');
      return ok('Dwa kajmany — dwa życia mniej.');
    }
  });

  lesson({
    id: 'spawner', cat: 'mech', title: 'Spawner z limitem', topics: 'Count(), limit obiektów',
    goal: 'Co 0,5 s powstaje liść, ale na scenie może być naraz <b>najwyżej 3</b> liście.',
    concepts: [
      ['Spawner', 'Miejsce lub zdarzenie, które tworzy przeciwników, monety albo przedmioty.'],
      ['Limit', 'Bez limitu po minucie gry masz 120 obiektów i grę, która zwalnia.'],
      ['Liczba obiektów', 'Warunek „Liczba obiektów Lisc < 3” albo wyrażenie Count(Lisc).']
    ],
    examples: [
      ['Fala co 5 s, max 10 wrogów', [E([C('Timer', '5', 'fala'), C('Count', 'Kajman', '<', '10')], [A('Create', 'Kajman', '600', 'RandomInRange(40, 340)'), A('ResetTimer', 'fala')])]],
      ['Licznik w napisie', [E([], [A('SetText', 'Napis', '"Liście: " + ToString(Count(Lisc))')])]]
    ],
    tasks: ['Kapibara zbiera liście — czy po zjedzeniu pojawiają się nowe?', 'Zmień limit na 5 i odstęp na 1 s.', 'Nowe liście nie mogą pojawiać się bliżej niż 100 px od kapibary.'],
    hints: ['Dodaj do zdarzenia z timerem drugi warunek z grupy Obiekty.', 'Warunek: Liczba obiektów Lisc < 3.'],
    scene: { view: 'meadow', objects: [O('Lisc', 'leaf'), O('Kapibara', 'capy', { behaviors: TD() })], instances: [['Kapibara', 298, 185]] },
    starter: { events: [E([C('SceneStart')], [A('ResetTimer', 'spawn')]), E([C('Timer', '0.5', 'spawn')], [A('Create', 'Lisc', 'RandomInRange(20, 600)', 'RandomInRange(60, 360)'), A('ResetTimer', 'spawn')])] },
    solution: { events: [E([C('SceneStart')], [A('ResetTimer', 'spawn')]), E([C('Timer', '0.5', 'spawn'), C('Count', 'Lisc', '<', '3')], [A('Create', 'Lisc', 'RandomInRange(20, 600)', 'RandomInRange(60, 360)'), A('ResetTimer', 'spawn')])] },
    check(st) {
      let mx = 0;
      const s = R(this, st, { maxT: 5, each: (sc) => { mx = Math.max(mx, sc.all('Lisc').length); } }); const b = bad(s); if (b) return b;
      if (mx > 3) return no('W pewnym momencie na scenie było ' + mx + ' liści. Limit to 3.');
      if (s.all('Lisc').length !== 3) return no('Po 5 s na scenie są ' + s.all('Lisc').length + ' liście, a powinny 3.');
      return ok('Spawner trzyma limit 3 liści.');
    }
  });

  lesson({
    id: 'poscig', cat: 'mech', title: 'Pościg wroga', topics: 'odległość, siła w stronę punktu',
    goal: 'Kajman goni kapibarę, ale <b>dopiero gdy jest bliżej niż 180 px</b>. Z daleka leży spokojnie.',
    concepts: [
      ['Zasięg wzroku', 'Najprostsza sztuczna inteligencja: wróg reaguje tylko w pobliżu gracza.'],
      ['Odległość', 'Warunek porównuje odległość między środkami obiektów.'],
      ['Siła w stronę punktu', 'Ruch w kierunku celu z daną prędkością — bez liczenia kątów.']
    ],
    examples: [
      ['Ucieczka zamiast pościgu', [E([C('Distance', 'Kajman', 'Kapibara', '120')], [A('ForceToward', 'Kajman', '2 * Kajman.X() - Kapibara.X()', '2 * Kajman.Y() - Kapibara.Y()', '80')])]],
      ['Powrót do kryjówki', [E([NC('Distance', 'Kajman', 'Kapibara', '180')], [A('ForceToward', 'Kajman', '420', '190', '60')])]]
    ],
    tasks: ['Daleko od kapibary kajman wraca na swoje miejsce.', 'Gdy kajman goni, pokaż nad nim „!” (obiekt tekstowy).', 'Dodaj drugiego kajmana. Czy każdy goni osobno?'],
    hints: ['Zdarzenie bez warunków działa zawsze. Dodaj warunek z grupy Pozycja.', 'Warunek: Kajman jest bliżej niż 180 px od Kapibara.'],
    scene: { view: 'meadow', objects: [O('Kapibara', 'capy', { behaviors: TD() }), O('Kajman', 'caiman')], instances: [['Kajman', 420, 190], ['Kapibara', 40, 186]] },
    starter: { events: [E([], [A('ForceToward', 'Kajman', 'Kapibara.X()', 'Kapibara.Y()', '90')])] },
    solution: { events: [E([C('Distance', 'Kajman', 'Kapibara', '180')], [A('ForceToward', 'Kajman', 'Kapibara.X()', 'Kapibara.Y()', '90')])] },
    input: 'Strzałki',
    check(st) {
      let early = null;
      const s = R(this, st, { maxT: 3.5, keys: (t) => t > 1.5 ? { Right: true } : {}, each: (sc) => { if (early === null && sc.t >= 1.4) early = one(sc, 'Kajman').x; } }); const b = bad(s); if (b) return b;
      if (Math.abs(early - 420) > 1) return no('Kapibara stoi daleko (ponad 300 px), a kajman już płynie. Goń tylko z bliska.');
      if (one(s, 'Kajman').x > 415) return no('Kapibara podeszła blisko, a kajman nie ruszył.');
      return ok('Kajman czekał i ruszył, gdy kapibara podeszła.');
    }
  });

  lesson({
    id: 'zapis', cat: 'mech', title: 'Zapis rekordu', topics: 'magazyn (Storage), zapis i wczytanie',
    goal: 'Rekord ma przetrwać zamknięcie gry. Gdy padnie nowy rekord — <b>zapisz go</b>. Na początku gry — <b>wczytaj</b>.',
    concepts: [
      ['Magazyn (Storage)', 'Zapis w pamięci przeglądarki lub urządzenia. Działa bez internetu.'],
      ['Klucz', 'Nazwa wartości w magazynie, np. „rekord”. Jeden magazyn może mieć wiele kluczy.'],
      ['Zmienne znikają', 'Zmienne sceny wracają do wartości startowych przy każdym uruchomieniu. Magazyn — nie.']
    ],
    examples: [
      ['Czy gra była już zapisana?', [E([C('SceneStart'), C('StoreExists', 'zapis', 'poziom')], [A('StoreLoad', 'zapis', 'poziom', 'Poziom')])]],
      ['Nowa gra', [E([C('KeyJustPressed', 'Down')], [A('StoreClear', 'zapis'), A('Restart')])]]
    ],
    tasks: ['Zapisuj też liczbę rozegranych gier.', 'Dodaj przycisk „Nowa gra” (strzałka w dół), który kasuje magazyn.', 'Pokaż Napis „Nowy rekord!”, gdy rekord zostanie pobity.'],
    hints: ['Na początku sceny: Wczytaj rekord z magazynu zapis do zmiennej Rekord. Przy nowym rekordzie: Zapisz.', 'Akcje z grupy Zapis gry: „Wczytaj wartość do zmiennej” (zapis, rekord, Rekord) i „Zapisz wartość” (zapis, rekord, Rekord).'],
    scene: { view: 'meadow', vars: { Punkty: 0, Rekord: 0 }, objects: [O('Kapibara', 'capy', { behaviors: TD() }), O('Lisc', 'leaf'), NAPIS], instances: [['Lisc', 160, 192], ['Lisc', 300, 192], ['Kapibara', 40, 188], ['Napis', 20, 18]] },
    starter: { events: [
      E([C('SceneStart')], []),
      E([C('Collision', 'Kapibara', 'Lisc')], [A('Delete', 'Lisc'), A('SceneVarSet', 'Punkty', '+', '1')]),
      E([C('SceneVar', 'Punkty', '>', 'Rekord')], [A('SceneVarSet', 'Rekord', '=', 'Punkty')]),
      E([], [A('SetText', 'Napis', '"Punkty: " + ToString(Punkty) + "   Rekord: " + ToString(Rekord)')])
    ] },
    solution: { events: [
      E([C('SceneStart')], [A('StoreLoad', 'zapis', 'rekord', 'Rekord')]),
      E([C('Collision', 'Kapibara', 'Lisc')], [A('Delete', 'Lisc'), A('SceneVarSet', 'Punkty', '+', '1')]),
      E([C('SceneVar', 'Punkty', '>', 'Rekord')], [A('SceneVarSet', 'Rekord', '=', 'Punkty'), A('StoreSave', 'zapis', 'rekord', 'Rekord')]),
      E([], [A('SetText', 'Napis', '"Punkty: " + ToString(Punkty) + "   Rekord: " + ToString(Rekord)')])
    ] },
    input: 'Strzałki',
    check(st) {
      const storage = {};
      const s1 = R(this, st, { maxT: 2.5, storage, keys: (t, sc) => one(sc, 'Kapibara').x < 380 ? { Right: true } : {} }); const b = bad(s1); if (b) return b;
      if (s1.vars.Rekord !== 2) return no('W pierwszej grze kapibara zjadła 2 liście, a Rekord = ' + s1.vars.Rekord + '.');
      const saved = Object.values(storage).some(o => Object.values(o).includes(2));
      if (!saved) return no('Rekord 2 nie trafił do magazynu. Użyj akcji „Zapisz wartość”.');
      const s2 = R(this, st, { maxT: 0.3, storage }); const b2 = bad(s2); if (b2) return b2;
      if (s2.vars.Rekord !== 2) return no('Po ponownym uruchomieniu gry Rekord = ' + s2.vars.Rekord + '. Wczytaj go z magazynu na początku sceny.');
      return ok('Rekord 2 przetrwał zamknięcie gry.');
    }
  });


  /* =================================================================== PROTOTYP: PLATFORMÓWKA */
  lesson({
    id: 'pf-ruch', cat: 'plat', title: 'Postać i platformy', topics: 'Postać platformówki, Platforma, skok',
    goal: 'Zbuduj podstawę platformówki: kapibara dostaje zachowanie <b>Postać platformówki</b>, a Ziemia i Polka — <b>Platforma</b>. Wskocz na półkę do flagi (strzałka w górę lub spacja = skok).',
    concepts: [
      ['Postać platformówki', 'Gotowe zachowanie: grawitacja, bieg, skok, spadanie. W GDevelop jest wbudowane i działa offline.'],
      ['Platforma', 'Obiekt, na którym postać stoi i przez który nie przejdzie. Bez niej postać spada w nieskończoność.'],
      ['Strojenie skoku', 'Grawitacja i siła skoku decydują, czy gra jest „ciężka” jak Mario, czy „lekka” jak Celeste.']
    ],
    examples: [
      ['Podwójny skok', [E([C('KeyJustPressed', 'Up'), NC('OnFloor', 'Kapibara'), C('SceneVar', 'Skoki', '<', '1')], [A('PfJump', 'Kapibara'), A('SceneVarSet', 'Skoki', '+', '1')]), E([C('OnFloor', 'Kapibara')], [A('SceneVarSet', 'Skoki', '=', '0')])]],
      ['Trampolina', [E([C('Collision', 'Kapibara', 'Melon'), C('Falling', 'Kapibara')], [A('PfJumpSpeed', 'Kapibara', '800'), A('PfJump', 'Kapibara'), A('PfJumpSpeed', 'Kapibara', '520')])]]
    ],
    tasks: ['Zmień grawitację na 600, a potem na 2000. Która lepiej się prowadzi?', 'Dodaj podwójny skok (przykład obok).', 'Dodaj drugą, wyższą półkę i zbuduj mały poziom.'],
    hints: ['W panelu Obiekty zaznacz „Postać platformówki” przy Kapibara oraz „Platforma” przy Ziemia i Polka.', 'Bez Platformy przy Ziemi kapibara przeleci przez podłogę.'],
    scene: {
      view: 'side',
      objects: [O('Kapibara', 'capy', { behaviors: PF(false) }), O('Ziemia', 'ground', { behaviors: PL(false) }), O('Polka', 'ground', { behaviors: PL(false) }), O('Flaga', 'flag'), NAPIS],
      instances: [['Ziemia', 0, 360, { w: 640, h: 40 }], ['Polka', 300, 280, { w: 140, h: 20 }], ['Flaga', 380, 240], ['Kapibara', 40, 330], ['Napis', 20, 18]]
    },
    starter: { events: [E([C('Collision', 'Kapibara', 'Flaga')], [A('SetText', 'Napis', '"Meta!"')])] },
    solution: { obj: { Kapibara: PF(true), Ziemia: PL(true), Polka: PL(true) } },
    input: 'Strzałki, spacja = skok',
    check(st) {
      const keys = (t, sc) => { const k = one(sc, 'Kapibara'); if (!k || !k.pf) return { Right: true }; const o = {}; if (k.x < 330) o.Right = true; if (k.pf.onFloor && k.x > 195 && k.x < 225) o.Up = true; return o; };
      const s = R(this, st, { maxT: 3.5, keys }); const b = bad(s); if (b) return b;
      const k = one(s, 'Kapibara');
      if (!k.pf) return no('Kapibara nie ma zachowania „Postać platformówki”.');
      if (k.y > 400) return no('Kapibara spadła przez podłogę. Ziemia potrzebuje zachowania Platforma.');
      if (!k.pf.onFloor || Math.abs(k.y - 250) > 2) return no('Kapibara skoczyła, ale nie stoi na półce. Polka też potrzebuje zachowania Platforma.');
      if (norm(txt(s)) !== norm('Meta!')) return no('Kapibara stoi na półce, ale Napis nie pokazuje „Meta!”.');
      return ok('Kapibara wskoczyła na półkę i dotarła do flagi.');
    }
  });

  lesson({
    id: 'pf-checkpoint', cat: 'plat', title: 'Checkpoint', topics: 'zmienne globalne, restart, punkt kontrolny',
    goal: 'Po dotknięciu flagi (checkpointu) kapibara ma po śmierci na kolcach wracać <b>do flagi</b>, a nie na początek poziomu.',
    concepts: [
      ['Checkpoint', 'Zapamiętana pozycja. Po śmierci gracz nie musi przechodzić całego poziomu od nowa.'],
      ['Restart sceny', 'Zeruje zmienne sceny. Zmienne globalne zostają — dlatego tu pozycja jest globalna.'],
      ['Na początku sceny', 'Po restarcie to zdarzenie wykona się znowu i ustawi kapibarę w zapamiętanym miejscu.']
    ],
    examples: [
      ['Licznik śmierci', [E([C('Collision', 'Kapibara', 'Kolce')], [A('GlobalVarSet', 'Smierci', '+', '1'), A('Restart')])]],
      ['Spadnięcie z mapy', [E([C('PosY', 'Kapibara', '>', '420')], [A('Restart')])]]
    ],
    tasks: ['Dodaj drugi checkpoint dalej na mapie.', 'Pokaż licznik śmierci (zmienna globalna).', 'Restartuj także po spadnięciu z mapy.'],
    hints: ['Dodaj zdarzenie: Kapibara w kolizji z Flaga → zapisz pozycję flagi w zmiennych globalnych CheckX i CheckY.', 'Akcje: Zmień zmienną globalną CheckX: ustaw na Flaga.X(), CheckY: ustaw na Flaga.Y().'],
    scene: {
      view: 'side', globals: { CheckX: 40, CheckY: 300 },
      objects: [O('Kapibara', 'capy', { behaviors: PF() }), O('Ziemia', 'ground', { behaviors: PL() }), O('Kolce', 'spikes'), O('Flaga', 'flag'), NAPIS],
      instances: [['Ziemia', 0, 360, { w: 640, h: 40 }], ['Flaga', 250, 320], ['Kolce', 420, 344, { w: 60 }], ['Kapibara', 40, 300], ['Napis', 20, 18]]
    },
    starter: { events: [E([C('SceneStart')], [A('SetPos', 'Kapibara', 'CheckX', 'CheckY')]), E([C('Collision', 'Kapibara', 'Kolce')], [A('Restart')])] },
    solution: { events: [
      E([C('SceneStart')], [A('SetPos', 'Kapibara', 'CheckX', 'CheckY')]),
      E([C('Collision', 'Kapibara', 'Flaga')], [A('GlobalVarSet', 'CheckX', '=', 'Flaga.X()'), A('GlobalVarSet', 'CheckY', '=', 'Flaga.Y()'), A('SetText', 'Napis', '"Checkpoint!"')]),
      E([C('Collision', 'Kapibara', 'Kolce')], [A('Restart')])
    ] },
    input: 'Strzałki, spacja = skok',
    maxT: 6,
    check(st) {
      let back = null;
      const s = R(this, st, { maxT: 4, keys: { Right: true }, each: (sc) => { if (back === null && sc.restarts === 1 && sc.frame === 1) back = one(sc, 'Kapibara').x; } }); const b = bad(s); if (b) return b;
      if (!s.restarts) return no('Kapibara weszła na kolce, ale scena się nie zrestartowała.');
      if (Math.abs(back - 40) < 8) return no('Po śmierci kapibara wraca na start (X = 40). Zapisz pozycję flagi w zmiennych globalnych — zmienne sceny zerują się przy restarcie.');
      if (Math.abs(back - 250) > 8) return no('Po śmierci kapibara pojawia się na X = ' + Math.round(back) + ', a flaga stoi na X = 250.');
      return ok('Po śmierci kapibara wraca do checkpointu.');
    }
  });

  /* =================================================================== PROTOTYP: BULLET HELL */
  const SPRZATANIE = [
    CM('Sprzątanie: pociski poza ekranem trzeba usuwać, inaczej po minucie gra ma tysiące obiektów.'),
    E([C('PosY', 'Pocisk', '>', '420')], [A('Delete', 'Pocisk')]), E([C('PosY', 'Pocisk', '<', '-20')], [A('Delete', 'Pocisk')]),
    E([C('PosX', 'Pocisk', '<', '-20')], [A('Delete', 'Pocisk')]), E([C('PosX', 'Pocisk', '>', '660')], [A('Delete', 'Pocisk')])
  ];
  lesson({
    id: 'bh-wzor', cat: 'bh', title: 'Wzór pocisków: pierścień', topics: 'pętla, kąt, siła pod kątem',
    goal: 'Boss (kajman) co sekundę ma wystrzeliwać <b>pierścień 12 pocisków</b> — co 30°, we wszystkich kierunkach. Teraz strzela jednym pociskiem w dół.',
    concepts: [
      ['Bullet hell', 'Gatunek, w którym ekran wypełniają wzory pocisków, a gracz przeciska się między nimi.'],
      ['Wzór = pętla + kąt', '12 × (utwórz pocisk, wyślij pod kątem Kat, Kat + 30). 12 × 30° = 360°.'],
      ['Sprzątanie', 'Pociski poza ekranem trzeba usuwać — to obowiązkowy element każdej strzelanki.']
    ],
    examples: [
      ['Spirala: pocisk co 0,1 s', [E([C('Timer', '0.1', 'spirala')], [A('Create', 'Pocisk', '314', '56'), A('ForceAngle', 'Pocisk', 'Kat', '140', 'stała'), A('SceneVarSet', 'Kat', '+', '17'), A('ResetTimer', 'spirala')])]],
      ['Wachlarz w stronę gracza', [REP(5, [], [A('Create', 'Pocisk', '314', '56'), A('ForceAngle', 'Pocisk', 'Kajman.AngleToObject(Kapibara) - 40 + Indeks * 20', '160', 'stała'), A('SceneVarSet', 'Indeks', '+', '1')])]]
    ],
    tasks: ['Zmień pierścień na 24 pociski co 15°.', 'Obracaj pierścień: po salwie dodaj do Kat 10°.', 'Zrób drugi wzór — spiralę — i przełączaj wzory co 5 s.'],
    hints: ['Zaznacz zdarzenie z timerem i dodaj pętlę „Powtórz” 12 razy jako podzdarzenie. Przenieś do niej tworzenie pocisku.', 'W pętli: Utwórz Pocisk, Dodaj siłę pod kątem Kat (stała), Kat + 30. Timer zeruj raz, w zdarzeniu-rodzicu.'],
    scene: {
      view: 'arena', vars: { Kat: 0 },
      objects: [O('Kajman', 'caiman'), O('Pocisk', 'bullet'), O('Kapibara', 'capy', { behaviors: TD() })],
      instances: [['Kajman', 287, 50], ['Kapibara', 40, 330]]
    },
    starter: { events: [
      E([C('SceneStart')], [A('ResetTimer', 'salwa')]),
      E([C('Timer', '1', 'salwa')], [A('ResetTimer', 'salwa'), A('Create', 'Pocisk', 'Kajman.CenterX() - 6', 'Kajman.CenterY() - 6'), A('ForceAngle', 'Pocisk', '90', '120', 'stała')]),
      E([C('Collision', 'Kapibara', 'Pocisk')], [A('Restart')])
    ].concat(SPRZATANIE) },
    solution: { events: [
      E([C('SceneStart')], [A('ResetTimer', 'salwa')]),
      E([C('Timer', '1', 'salwa')], [A('ResetTimer', 'salwa')], [REP(12, [], [A('Create', 'Pocisk', 'Kajman.CenterX() - 6', 'Kajman.CenterY() - 6'), A('ForceAngle', 'Pocisk', 'Kat', '120', 'stała'), A('SceneVarSet', 'Kat', '+', '30')])]),
      E([C('Collision', 'Kapibara', 'Pocisk')], [A('Restart')])
    ].concat(SPRZATANIE) },
    input: 'Strzałki — unikaj pocisków',
    maxT: 8,
    check(st) {
      let first = null, mx = 0;
      const s = R(this, st, { maxT: 8, each: (sc) => { const p = sc.all('Pocisk'); mx = Math.max(mx, p.length); if (first === null && sc.t >= 1.1) first = p.map(i => i.perm[0] ? Math.round(((Math.atan2(i.perm[0].y, i.perm[0].x) * 180 / Math.PI) + 360) % 360) : null); } }); const b = bad(s); if (b) return b;
      if (!first || first.length === 0) return no('Po 1 sekundzie boss nie wystrzelił żadnego pocisku.');
      if (first.length !== 12) return no('Pierwsza salwa ma ' + first.length + (first.length === 1 ? ' pocisk' : ' pocisków') + ', a powinna 12.');
      const set = [...new Set(first.map(a => Math.round(a / 30) % 12))];
      if (set.length !== 12) return no('12 pocisków leci tylko w ' + set.length + ' kierunkach. Każdy kolejny pocisk ma lecieć 30° dalej (zmienna Kat).');
      if (s.restarts) return no('Pierścień trafił kapibarę w miejscu startu — zmień prędkość lub kąt początkowy.');
      if (mx > 60) return no('Na scenie było naraz ' + mx + ' pocisków. Czy sprzątanie poza ekranem działa?');
      return ok('Boss strzela pierścieniem 12 pocisków co 30°.');
    }
  });

  lesson({
    id: 'bh-unik', cat: 'bh', title: 'Tryb skupienia', topics: 'precyzyjny ruch, para zdarzeń',
    goal: 'Gdy gracz <b>trzyma spację</b>, kapibara zwalnia do 80 px/s, żeby przecisnąć się między pociskami. Po puszczeniu wraca do 200 px/s.',
    concepts: [
      ['Focus mode', 'W grach bullet hell przycisk spowolnienia to podstawa. Szybki ruch do ucieczki, wolny do precyzji.'],
      ['Mały hitbox', 'W tym gatunku pocisk trafia tylko w środek postaci. Kapibara jest większa niż jej „serce”.'],
      ['Dwa stany', 'Trzymasz → wolno. Nie trzymasz (warunek odwrócony) → szybko.']
    ],
    examples: [
      ['Pokaż hitbox w trybie skupienia', [E([C('KeyPressed', 'Space')], [A('Visible', 'Kula', 'tak'), A('SetPos', 'Kula', 'Kapibara.CenterX() - 8', 'Kapibara.CenterY() - 8')])]],
      ['Bomba czyści ekran', [E([C('KeyJustPressed', 'Down'), C('SceneVar', 'Bomby', '>', '0')], [A('Delete', 'Pocisk'), A('SceneVarSet', 'Bomby', '-', '1')])]]
    ],
    tasks: ['Pokaż „serce” kapibary (obiekt Kula) tylko w trybie skupienia.', 'Licz trafienia tylko wtedy, gdy pocisk dotknie Kuli, a nie całej kapibary.', 'Dodaj bombę, która raz na grę czyści ekran.'],
    hints: ['Jedno zdarzenie już zwalnia kapibarę. Brakuje powrotu do 200.', 'Nowe zdarzenie: odwrócony warunek „Spacja jest wciśnięta” → Maks. prędkość ruchu Kapibara: 200.'],
    scene: {
      view: 'arena', vars: { Kat: 0, Trafienia: 0 },
      objects: [O('Kajman', 'caiman'), O('Pocisk', 'bullet'), O('Kapibara', 'capy', { behaviors: TD() }), NAPIS],
      instances: [['Kajman', 287, 50], ['Kapibara', 120, 320], ['Napis', 20, 18]]
    },
    starter: { events: [
      E([C('KeyPressed', 'Space')], [A('TopDownSpeed', 'Kapibara', '80')]),
      CM('Boss: spirala pocisków co 0,12 s.'),
      E([C('SceneStart')], [A('ResetTimer', 'spirala')]),
      E([C('Timer', '0.12', 'spirala')], [A('Create', 'Pocisk', 'Kajman.CenterX() - 6', 'Kajman.CenterY() - 6'), A('ForceAngle', 'Pocisk', 'Kat', '130', 'stała'), A('SceneVarSet', 'Kat', '+', '23'), A('ResetTimer', 'spirala')]),
      E([C('Collision', 'Kapibara', 'Pocisk')], [A('Delete', 'Pocisk'), A('SceneVarSet', 'Trafienia', '+', '1')]),
      E([], [A('SetText', 'Napis', '"Trafienia: " + ToString(Trafienia)')])
    ].concat(SPRZATANIE) },
    solution: { events: [
      E([C('KeyPressed', 'Space')], [A('TopDownSpeed', 'Kapibara', '80')]),
      E([NC('KeyPressed', 'Space')], [A('TopDownSpeed', 'Kapibara', '200')]),
      CM('Boss: spirala pocisków co 0,12 s.'),
      E([C('SceneStart')], [A('ResetTimer', 'spirala')]),
      E([C('Timer', '0.12', 'spirala')], [A('Create', 'Pocisk', 'Kajman.CenterX() - 6', 'Kajman.CenterY() - 6'), A('ForceAngle', 'Pocisk', 'Kat', '130', 'stała'), A('SceneVarSet', 'Kat', '+', '23'), A('ResetTimer', 'spirala')]),
      E([C('Collision', 'Kapibara', 'Pocisk')], [A('Delete', 'Pocisk'), A('SceneVarSet', 'Trafienia', '+', '1')]),
      E([], [A('SetText', 'Napis', '"Trafienia: " + ToString(Trafienia)')])
    ].concat(SPRZATANIE) },
    input: 'Strzałki, spacja = skupienie',
    check(st) {
      let slow = null, fast = null;
      const s = R(this, st, { maxT: 2, keys: (t) => t < 1 ? { Right: true, Space: true } : { Right: true }, each: (sc) => { const k = one(sc, 'Kapibara'); if (slow === null && sc.t >= 0.9) slow = k.tdv.x; if (fast === null && sc.t >= 1.9) fast = k.tdv.x; } }); const b = bad(s); if (b) return b;
      if (Math.abs(slow - 80) > 3) return no('Ze spacją kapibara idzie ' + Math.round(slow) + ' px/s, a powinna 80.');
      if (Math.abs(fast - 200) > 3) return no('Po puszczeniu spacji kapibara idzie ' + Math.round(fast) + ' px/s, a powinna wrócić do 200.');
      return ok('Spacja: 80 px/s. Bez spacji: 200 px/s.');
    }
  });

  /* =================================================================== PROTOTYP: BULLET HEAVEN */
  lesson({
    id: 'bv-auto', cat: 'bv', title: 'Automatyczny strzał w najbliższego', topics: 'najbliższy obiekt, kąt do obiektu',
    goal: 'Kapibara co 0,5 s sama strzela w <b>najbliższego</b> kajmana. Teraz strzela zawsze w prawo i w nikogo nie trafia.',
    concepts: [
      ['Bullet heaven', 'Odwrotność bullet hell (np. gry typu „survivors”): to gracz zalewa ekran pociskami, a strzela automatycznie.'],
      ['Wybierz najbliższy', 'Warunek zostawia jedną instancję kajmana — najbliższą punktowi. Akcje działają tylko na nią.'],
      ['AngleToObject', 'Kapibara.AngleToObject(Kajman) — kąt w stronę wybranego kajmana.']
    ],
    examples: [
      ['Strzał w stronę myszy/punktu', [E([C('KeyJustPressed', 'Space')], [A('Create', 'Pocisk', 'Kapibara.CenterX()', 'Kapibara.CenterY()'), A('ForceAngle', 'Pocisk', 'Kapibara.AngleToPosition(320, 0)', '300', 'stała')])]],
      ['Wrogowie idą do gracza', [E([], [A('ForceToward', 'Kajman', 'Kapibara.X()', 'Kapibara.Y()', '40')])]]
    ],
    tasks: ['Dodaj spawner kajmanów na krawędziach ekranu, które idą do kapibary.', 'Strzelaj dwoma pociskami naraz (±10°).', 'Skracaj odstęp strzałów o 0,05 s za każdego pokonanego kajmana.'],
    hints: ['Dodaj do zdarzenia z timerem warunek „Wybierz najbliższy obiekt” (Kajman, punkt: środek kapibary).', 'Kąt w akcji „Dodaj siłę pod kątem”: Kapibara.AngleToObject(Kajman).'],
    scene: {
      view: 'arena',
      objects: [O('Kapibara', 'capy', { behaviors: TD() }), O('Kajman', 'caiman'), O('Pocisk', 'bullet')],
      instances: [['Kajman', 320, 40], ['Kajman', 120, 120], ['Kajman', 480, 300], ['Kapibara', 300, 185]]
    },
    starter: { events: [
      E([C('SceneStart')], [A('ResetTimer', 'strzal')]),
      E([C('Timer', '0.5', 'strzal')], [A('Create', 'Pocisk', 'Kapibara.CenterX() - 6', 'Kapibara.CenterY() - 6'), A('ForceAngle', 'Pocisk', '0', '300', 'stała'), A('ResetTimer', 'strzal')]),
      E([C('Collision', 'Pocisk', 'Kajman')], [A('Delete', 'Kajman'), A('Delete', 'Pocisk')])
    ].concat(SPRZATANIE) },
    solution: { events: [
      E([C('SceneStart')], [A('ResetTimer', 'strzal')]),
      E([C('Timer', '0.5', 'strzal'), C('Nearest', 'Kajman', 'Kapibara.CenterX()', 'Kapibara.CenterY()')], [A('Create', 'Pocisk', 'Kapibara.CenterX() - 6', 'Kapibara.CenterY() - 6'), A('ForceAngle', 'Pocisk', 'Kapibara.AngleToObject(Kajman)', '300', 'stała'), A('ResetTimer', 'strzal')]),
      E([C('Collision', 'Pocisk', 'Kajman')], [A('Delete', 'Kajman'), A('Delete', 'Pocisk')])
    ].concat(SPRZATANIE) },
    maxT: 5,
    check(st) {
      const order = []; let prev = null;
      const s = R(this, st, { maxT: 4, each: (sc) => { const now = sc.all('Kajman').map(k => k.x + ',' + k.y); if (prev) prev.filter(k => !now.includes(k)).forEach(k => order.push(k)); prev = now; } }); const b = bad(s); if (b) return b;
      const left = s.all('Kajman').length;
      if (left === 3) return no('Po 4 s żaden kajman nie oberwał. Celuj w najbliższego: Kapibara.AngleToObject(Kajman).');
      if (order[0] !== '320,40') return no('Pierwszy padł kajman z (' + order[0] + '), a najbliżej był ten u góry (320, 40). Dodaj warunek „Wybierz najbliższy obiekt”.');
      if (left) return no('Po 4 s zostało ' + left + ' kajmanów. Kapibara powinna trafić wszystkie po kolei.');
      return ok('Kapibara trafiła kajmany od najbliższego do najdalszego.');
    }
  });

  lesson({
    id: 'bv-xp', cat: 'bv', title: 'Kryształy, magnes i poziomy', topics: 'przyciąganie, doświadczenie, awans',
    goal: 'Kryształy w promieniu <b>150 px</b> lecą do kapibary (magnes). Każde 3 XP dają <b>awans</b>: Poziom + 1, XP − 3. Po zebraniu 5 kryształów: Poziom 2, XP 2.',
    concepts: [
      ['Magnes', 'Gracz nie musi dotykać każdego kryształu. To mała rzecz, która bardzo poprawia odczucie z gry.'],
      ['Doświadczenie (XP)', 'Zmienna rośnie przy zbieraniu. Po progu — awans i nowa umiejętność.'],
      ['Odejmij próg', 'XP − 3 zamiast XP = 0: nadmiar punktów nie przepada.']
    ],
    examples: [
      ['Rosnący próg awansu', [E([C('SceneVar', 'XP', '≥', 'Poziom * 3')], [A('SceneVarSet', 'XP', '-', 'Poziom * 3'), A('SceneVarSet', 'Poziom', '+', '1')])]],
      ['Kryształ z pokonanego wroga', [E([C('Collision', 'Pocisk', 'Kajman')], [A('Create', 'Krysztal', 'Kajman.CenterX()', 'Kajman.CenterY()'), A('Delete', 'Kajman'), A('Delete', 'Pocisk')])]]
    ],
    tasks: ['Zwiększaj zasięg magnesu o 30 px z każdym poziomem.', 'Rób rosnący próg awansu: Poziom × 3.', 'Po awansie zatrzymaj grę i pokaż wybór ulepszenia (dwa obiekty tekstowe).'],
    hints: ['Magnes: zdarzenie z warunkiem „Odległość” (Krysztal bliżej niż 150 px od Kapibara) i akcją „Dodaj siłę w stronę punktu”.', 'Awans: XP ≥ 3 → XP odejmij 3, Poziom dodaj 1.'],
    scene: {
      view: 'arena', vars: { XP: 0, Poziom: 1 },
      objects: [O('Kapibara', 'capy', { behaviors: TD() }), O('Krysztal', 'gem'), NAPIS],
      instances: [['Krysztal', 150, 80], ['Krysztal', 250, 310], ['Krysztal', 350, 90], ['Krysztal', 450, 300], ['Krysztal', 540, 194], ['Kapibara', 40, 185], ['Napis', 20, 18]]
    },
    starter: { events: [
      E([C('Collision', 'Kapibara', 'Krysztal')], [A('Delete', 'Krysztal'), A('SceneVarSet', 'XP', '+', '1')]),
      E([], [A('SetText', 'Napis', '"Poziom " + ToString(Poziom) + "   XP " + ToString(XP) + "/3"')])
    ] },
    solution: { events: [
      E([C('Distance', 'Krysztal', 'Kapibara', '150')], [A('ForceToward', 'Krysztal', 'Kapibara.X()', 'Kapibara.Y()', '260')]),
      E([C('Collision', 'Kapibara', 'Krysztal')], [A('Delete', 'Krysztal'), A('SceneVarSet', 'XP', '+', '1')]),
      E([C('SceneVar', 'XP', '≥', '3')], [A('SceneVarSet', 'XP', '-', '3'), A('SceneVarSet', 'Poziom', '+', '1')]),
      E([], [A('SetText', 'Napis', '"Poziom " + ToString(Poziom) + "   XP " + ToString(XP) + "/3"')])
    ] },
    input: 'Strzałki',
    check(st) {
      let total = 0;
      const s = R(this, st, { maxT: 4.5, keys: (t, sc) => one(sc, 'Kapibara').x < 540 ? { Right: true } : {}, each: (sc) => { total = 5 - sc.all('Krysztal').length; } }); const b = bad(s); if (b) return b;
      if (total < 5) return no('Kapibara przeszła przez arenę i zebrała ' + total + ' z 5 kryształów. Dodaj magnes: kryształy bliżej niż 150 px lecą do kapibary.');
      const v = s.vars;
      if (v.Poziom === 1) return no('5 XP, a Poziom = 1. Dodaj awans po 3 XP.');
      if (v.Poziom !== 2 || v.XP !== 2) return no('Po 5 kryształach: Poziom ' + v.Poziom + ', XP ' + v.XP + '. Powinno być: Poziom 2, XP 2 (odejmij 3, nie zeruj).');
      return ok('Magnes zebrał wszystkie kryształy: Poziom 2, XP 2.');
    }
  });

  /* =================================================================== PROTOTYP: DUNGEON CRAWLER */
  const ROOM = [];
  for (let x = 32; x <= 224; x += 32) { ROOM.push(['Sciana', x, 160]); ROOM.push(['Sciana', x, 224]); }
  ROOM.push(['Sciana', 32, 192], ['Sciana', 224, 192]);
  lesson({
    id: 'dc-siatka', cat: 'dc', title: 'Ruch po kratkach', topics: 'siatka, punkt wewnątrz, flaga',
    goal: 'Kapibara chodzi po kratkach 32 × 32 px. W lewo już działa. Zrób ruch <b>w prawo</b>, który zatrzymuje się przed ścianą.',
    concepts: [
      ['Ruch po siatce', 'Podstawa roguelike i dungeon crawlerów: jedno wciśnięcie = jedno pole.'],
      ['Sprawdź pole przed ruchem', '„Punkt wewnątrz Sciana” sprawdza, czy na polu docelowym stoi ściana.'],
      ['Pułapka odwrócenia', 'Odwrócone „punkt wewnątrz” znaczy „jest JAKAŚ ściana bez tego punktu” — przy wielu ścianach to zawsze prawda. Dlatego używamy zmiennej Wolne.']
    ],
    examples: [
      ['Ruch w górę z flagą', [E([C('KeyJustPressed', 'Up')], [A('SceneVarSet', 'Wolne', '=', '1')], [E([C('PointInside', 'Sciana', 'Kapibara.CenterX()', 'Kapibara.CenterY() - 32')], [A('SceneVarSet', 'Wolne', '=', '0')]), E([C('SceneVar', 'Wolne', '=', '1')], [A('ChangeY', 'Kapibara', '-', '32')])])]],
      ['Licznik kroków', [E([C('KeyJustPressed', 'Right')], [A('SceneVarSet', 'Kroki', '+', '1')])]]
    ],
    tasks: ['Dodaj ruch w górę i w dół.', 'Po każdym kroku gracza niech wróg robi krok w jego stronę (tura).', 'Zrób pole „lawa”, które zabiera życie po wejściu.'],
    hints: ['Skopiuj zdarzenie „w lewo” i zamień: klawisz Right, punkt Kapibara.CenterX() + 32, akcja: dodaj 32.', 'Struktura: Strzałka w prawo → Wolne = 1. Podzdarzenia: punkt (CenterX + 32; CenterY) w Sciana → Wolne = 0; Wolne = 1 → X + 32.'],
    scene: {
      view: 'dungeon', vars: { Wolne: 0 },
      objects: [O('Kapibara', 'capy'), O('Sciana', 'wall')],
      instances: ROOM.concat([['Kapibara', 64, 192, { w: 32, h: 32 }]])
    },
    starter: { events: [
      E([C('KeyJustPressed', 'Left')], [A('SceneVarSet', 'Wolne', '=', '1')], [
        E([C('PointInside', 'Sciana', 'Kapibara.CenterX() - 32', 'Kapibara.CenterY()')], [A('SceneVarSet', 'Wolne', '=', '0')]),
        E([C('SceneVar', 'Wolne', '=', '1')], [A('ChangeX', 'Kapibara', '-', '32')])
      ]),
      E([C('KeyJustPressed', 'Right')], [A('ChangeX', 'Kapibara', '+', '32')])
    ] },
    solution: { events: [
      E([C('KeyJustPressed', 'Left')], [A('SceneVarSet', 'Wolne', '=', '1')], [
        E([C('PointInside', 'Sciana', 'Kapibara.CenterX() - 32', 'Kapibara.CenterY()')], [A('SceneVarSet', 'Wolne', '=', '0')]),
        E([C('SceneVar', 'Wolne', '=', '1')], [A('ChangeX', 'Kapibara', '-', '32')])
      ]),
      E([C('KeyJustPressed', 'Right')], [A('SceneVarSet', 'Wolne', '=', '1')], [
        E([C('PointInside', 'Sciana', 'Kapibara.CenterX() + 32', 'Kapibara.CenterY()')], [A('SceneVarSet', 'Wolne', '=', '0')]),
        E([C('SceneVar', 'Wolne', '=', '1')], [A('ChangeX', 'Kapibara', '+', '32')])
      ])
    ] },
    input: 'Strzałki (jedno wciśnięcie = jedno pole)',
    check(st) {
      const s = R(this, st, { maxT: 1.6, keys: (t) => t < 1.2 && (t % 0.2) < 0.1 ? { Right: true } : {} }); const b = bad(s); if (b) return b;
      const k = one(s, 'Kapibara');
      if (k.x === 64) return no('Kapibara nie rusza się w prawo.');
      if (k.x % 32 !== 0) return no('Kapibara stoi na X = ' + Math.round(k.x) + ' — poza siatką. Przesuwaj o 32.');
      if (k.x > 192) return no('Kapibara weszła w ścianę (X = ' + k.x + '). Sprawdź pole przed ruchem. Uwaga: odwrócony „punkt wewnątrz” nie działa przy wielu ścianach.');
      if (k.x < 192) return no('Kapibara zatrzymała się za wcześnie, na X = ' + k.x + '.');
      const s2 = R(this, st, { maxT: 1.6, keys: (t) => t < 0.4 && (t % 0.2) < 0.1 ? { Left: true } : {} });
      if (one(s2, 'Kapibara').x !== 64) return no('Ruch w lewo przestał zatrzymywać się przy ścianie.');
      return ok('Kapibara chodzi po kratkach i zatrzymuje się przed ścianą.');
    }
  });

  lesson({
    id: 'dc-klucz', cat: 'dc', title: 'Klucz i drzwi', topics: 'ekwipunek, podzdarzenia, warunek zmiennej',
    goal: 'Drzwi są zamknięte. Kapibara z <b>kluczem</b> ma je otworzyć (drzwi znikają, klucz się zużywa). Bez klucza — drzwi blokują przejście.',
    concepts: [
      ['Ekwipunek', 'Najprostszy: zmienna Klucze. Podniesienie +1, użycie −1.'],
      ['Zamek', 'Przy drzwiach: jeśli Klucze ≥ 1 → otwórz. Jeśli Klucze = 0 → zachowuj się jak ściana.'],
      ['Kolejność podzdarzeń', 'Najpierw sprawdź „brak klucza”, potem „jest klucz”. Inaczej po otwarciu od razu zadziała blokada.']
    ],
    examples: [
      ['Skrzynia z monetą', [E([C('Collision', 'Kapibara', 'Melon'), C('KeyJustPressed', 'Space')], [A('Delete', 'Melon'), A('SceneVarSet', 'Monety', '+', '5')])]],
      ['Napis przy zamkniętych drzwiach', [E([C('Collision', 'Kapibara', 'Drzwi'), C('SceneVar', 'Klucze', '=', '0')], [A('SetText', 'Napis', '"Potrzebujesz klucza"')])]]
    ],
    tasks: ['Pokaż „Potrzebujesz klucza” przy zamkniętych drzwiach.', 'Dodaj drugie drzwi i drugi klucz.', 'Klucz ma się pojawić dopiero po pokonaniu nietoperza.'],
    hints: ['Zdarzenie z drzwiami ma teraz tylko „Odsuń”. Zamień akcję na dwa podzdarzenia zależne od zmiennej Klucze.', 'Podzdarzenia: Klucze = 0 → Odsuń Kapibara od Drzwi. Klucze ≥ 1 → Usuń Drzwi, Klucze odejmij 1.'],
    scene: {
      view: 'dungeon', vars: { Klucze: 0 },
      objects: [O('Kapibara', 'capy', { behaviors: TD() }), O('Sciana', 'wall'), O('Drzwi', 'door'), O('Klucz', 'key'), O('Flaga', 'flag'), NAPIS],
      instances: [['Sciana', 400, 0, { w: 32, h: 160 }], ['Sciana', 400, 224, { w: 32, h: 176 }], ['Drzwi', 400, 160, { w: 32, h: 64 }], ['Klucz', 180, 198], ['Flaga', 540, 170], ['Kapibara', 40, 190], ['Napis', 20, 18]]
    },
    starter: { events: [
      E([C('Collision', 'Kapibara', 'Sciana')], [A('Separate', 'Kapibara', 'Sciana')]),
      E([C('Collision', 'Kapibara', 'Klucz')], [A('Delete', 'Klucz'), A('SceneVarSet', 'Klucze', '+', '1'), A('SetText', 'Napis', '"Masz klucz"')]),
      E([C('Collision', 'Kapibara', 'Drzwi')], [A('Separate', 'Kapibara', 'Drzwi')]),
      E([C('Collision', 'Kapibara', 'Flaga')], [A('SetText', 'Napis', '"Wyjście!"')])
    ] },
    solution: { events: [
      E([C('Collision', 'Kapibara', 'Sciana')], [A('Separate', 'Kapibara', 'Sciana')]),
      E([C('Collision', 'Kapibara', 'Klucz')], [A('Delete', 'Klucz'), A('SceneVarSet', 'Klucze', '+', '1'), A('SetText', 'Napis', '"Masz klucz"')]),
      E([C('Collision', 'Kapibara', 'Drzwi')], [], [
        E([C('SceneVar', 'Klucze', '=', '0')], [A('Separate', 'Kapibara', 'Drzwi')]),
        E([C('SceneVar', 'Klucze', '≥', '1')], [A('Delete', 'Drzwi'), A('SceneVarSet', 'Klucze', '-', '1')])
      ]),
      E([C('Collision', 'Kapibara', 'Flaga')], [A('SetText', 'Napis', '"Wyjście!"')])
    ] },
    input: 'Strzałki',
    check(st) {
      const noKey = R(this, st, { maxT: 3.5, keys: { Right: true }, mod: (p) => { p.instances = p.instances.filter(i => i[0] !== 'Klucz'); } }); const b = bad(noKey); if (b) return b;
      if (one(noKey, 'Kapibara').x > 380) return no('Bez klucza kapibara przeszła przez drzwi.');
      const s = R(this, st, { maxT: 4, keys: (t, sc) => one(sc, 'Kapibara').x < 520 ? { Right: true } : {} }); const b2 = bad(s); if (b2) return b2;
      const k = one(s, 'Kapibara');
      if (k.x < 420) return no('Kapibara ma klucz, ale drzwi się nie otwierają.');
      if (one(s, 'Drzwi')) return no('Kapibara przeszła, ale drzwi zostały na scenie. Usuń je przy otwarciu.');
      if (s.vars.Klucze !== 0) return no('Po otwarciu drzwi Klucze = ' + s.vars.Klucze + '. Klucz powinien się zużyć.');
      if (norm(txt(s)) !== norm('Wyjście!')) return no('Kapibara nie dotarła do flagi.');
      return ok('Bez klucza drzwi blokują, z kluczem się otwierają.');
    }
  });

  /* =================================================================== PROTOTYP: SOULSLIKE */
  lesson({
    id: 'sl-stamina', cat: 'sl', title: 'Stamina i unik', topics: 'zasób, odnawianie, min()',
    goal: 'Unik (spacja) kosztuje <b>30 staminy</b> i jest możliwy tylko, gdy stamina ≥ 30. Stamina odnawia się o 25 na sekundę, ale <b>nigdy nie przekracza 100</b>.',
    concepts: [
      ['Stamina', 'Zasób, który ogranicza akcje. W soulslike’ach każda decyzja — atak, unik, bieg — kosztuje.'],
      ['Odnawianie', 'Stamina + 25 × TimeDelta() — 25 na sekundę, niezależnie od FPS.'],
      ['min()', 'min(100, wartość) obcina wynik do 100. Bez tego pasek „przelewa się” ponad maksimum.']
    ],
    examples: [
      ['Bieg zużywa staminę', [E([C('KeyPressed', 'Space'), C('IsMoving', 'Rycerz'), C('SceneVar', 'Stamina', '>', '0')], [A('TopDownSpeed', 'Rycerz', '260'), A('SceneVarSet', 'Stamina', '-', '20 * TimeDelta()')])]],
      ['Pasek staminy', [E([], [A('SetText', 'Napis', '"Stamina: " + ToString(round(Stamina))')])]]
    ],
    tasks: ['Odnawiaj staminę dopiero 0,5 s po ostatnim uniku.', 'Podczas uniku rycerz jest nietykalny przez 0,4 s.', 'Dodaj pasek staminy z prostokątów (obiekt rozciągnięty szerokością).'],
    hints: ['Dodaj do zdarzenia ze spacją warunek „Stamina ≥ 30”. Potem dodaj zdarzenie odnawiania.', 'Odnawianie: Stamina < 100 → Stamina ustaw na min(100, Stamina + 25 * TimeDelta()).'],
    scene: {
      view: 'persp', vars: { Stamina: 100, Uniki: 0 },
      objects: [O('Rycerz', 'knight', { behaviors: TD(true, { maxSpeed: 160 }) }), O('Nietoperz', 'bat'), NAPIS],
      instances: [['Nietoperz', 470, 120], ['Nietoperz', 150, 290], ['Rycerz', 280, 190], ['Napis', 20, 18]]
    },
    starter: { events: [
      E([C('KeyJustPressed', 'Space')], [A('SceneVarSet', 'Stamina', '-', '30'), A('SceneVarSet', 'Uniki', '+', '1'), A('ChangeX', 'Rycerz', '+', '40')]),
      E([], [A('SetText', 'Napis', '"Stamina: " + ToString(round(Stamina))')])
    ] },
    solution: { events: [
      E([C('KeyJustPressed', 'Space'), C('SceneVar', 'Stamina', '≥', '30')], [A('SceneVarSet', 'Stamina', '-', '30'), A('SceneVarSet', 'Uniki', '+', '1'), A('ChangeX', 'Rycerz', '+', '40')]),
      E([C('SceneVar', 'Stamina', '<', '100')], [A('SceneVarSet', 'Stamina', '=', 'min(100, Stamina + 25 * TimeDelta())')]),
      E([], [A('SetText', 'Napis', '"Stamina: " + ToString(round(Stamina))')])
    ] },
    input: 'Strzałki, spacja = unik',
    check(st) {
      let mx = -1e9;
      const s = R(this, st, { maxT: 5, keys: (t) => t < 0.5 && (t % 0.1) < 0.05 ? { Space: true } : {}, each: (sc) => { mx = Math.max(mx, sc.vars.Stamina); } }); const b = bad(s); if (b) return b;
      const v = s.vars;
      if (v.Uniki > 3) return no('5 szybkich wciśnięć dało ' + v.Uniki + ' uników, a stamina spadła do ' + Math.round(Math.min(v.Stamina, 0)) + '. Unik tylko przy staminie ≥ 30.');
      if (v.Uniki < 3) return no('5 szybkich wciśnięć dało tylko ' + v.Uniki + ' uniki, a przy 100 staminy powinny być 3.');
      if (v.Stamina < 99.9 && mx < 99.9) return no('Po 4,5 s odpoczynku stamina = ' + Math.round(v.Stamina) + '. Dodaj odnawianie: 25 na sekundę.');
      if (mx > 100.0001) return no('Stamina doszła do ' + (Math.round(mx * 100) / 100) + ' — ponad 100. Użyj min(100, …).');
      return ok('3 uniki, potem stamina wraca dokładnie do 100.');
    }
  });

  lesson({
    id: 'sl-ognisko', cat: 'sl', title: 'Ognisko i zapis gry', topics: 'checkpoint w magazynie, restart',
    goal: 'Dotknięcie ogniska ma <b>zapisać</b> jego pozycję w magazynie. Po śmierci <b>i po ponownym uruchomieniu gry</b> rycerz zaczyna przy ognisku.',
    concepts: [
      ['Ognisko', 'Checkpoint w stylu soulslike: miejsce odpoczynku i zapisu.'],
      ['Trzy rodzaje pamięci', 'Zmienna sceny: do restartu. Zmienna globalna: do zamknięcia gry. Magazyn: na zawsze (offline, w urządzeniu).'],
      ['Zapis przy zdarzeniu', 'Gry zapisują się w ważnych momentach — przy ognisku, po bossie — a nie co klatkę.']
    ],
    examples: [
      ['Utracone dusze', [E([C('Collision', 'Rycerz', 'Kajman')], [A('StoreSave', 'zapis', 'dusze', '0'), A('Restart')])]],
      ['Nowa gra kasuje zapis', [E([C('KeyJustPressed', 'Down')], [A('StoreClear', 'zapis'), A('Restart')])]]
    ],
    tasks: ['Zapisuj też liczbę śmierci.', 'Dodaj drugie ognisko — zapis ma dotyczyć ostatnio dotkniętego.', 'Dodaj „Nową grę”, która kasuje magazyn.'],
    hints: ['Przy ognisku zamień „Zmień zmienną sceny” na „Zapisz wartość” (magazyn zapis, klucze ognX i ognY). Na początku sceny wczytaj je przed ustawieniem pozycji.', 'Na początku sceny: Wczytaj ognX z magazynu zapis do OgnX, Wczytaj ognY do OgnY, potem Ustaw pozycję Rycerz na OgnX; OgnY.'],
    scene: {
      view: 'persp', vars: { OgnX: 40, OgnY: 190 },
      objects: [O('Rycerz', 'knight', { behaviors: TD(true, { maxSpeed: 180 }) }), O('Ognisko', 'fire'), O('Kajman', 'caiman'), NAPIS],
      instances: [['Ognisko', 250, 182], ['Kajman', 450, 196], ['Rycerz', 40, 190], ['Napis', 20, 18]]
    },
    starter: { events: [
      E([C('SceneStart')], [A('SetPos', 'Rycerz', 'OgnX', 'OgnY')]),
      E([C('Collision', 'Rycerz', 'Ognisko'), C('Once')], [A('SceneVarSet', 'OgnX', '=', 'Ognisko.X()'), A('SceneVarSet', 'OgnY', '=', 'Ognisko.Y()'), A('SetText', 'Napis', '"Ognisko zapalone"')]),
      E([C('Collision', 'Rycerz', 'Kajman')], [A('Restart')])
    ] },
    solution: { events: [
      E([C('SceneStart')], [A('StoreLoad', 'zapis', 'ognX', 'OgnX'), A('StoreLoad', 'zapis', 'ognY', 'OgnY'), A('SetPos', 'Rycerz', 'OgnX', 'OgnY')]),
      E([C('Collision', 'Rycerz', 'Ognisko'), C('Once')], [A('StoreSave', 'zapis', 'ognX', 'Ognisko.X()'), A('StoreSave', 'zapis', 'ognY', 'Ognisko.Y()'), A('SetText', 'Napis', '"Ognisko zapalone"')]),
      E([C('Collision', 'Rycerz', 'Kajman')], [A('Restart')])
    ] },
    input: 'Strzałki',
    maxT: 6,
    check(st) {
      const storage = {}; let back = null;
      const s = R(this, st, { maxT: 4, storage, keys: { Right: true }, each: (sc) => { if (back === null && sc.restarts === 1 && sc.frame === 1) back = one(sc, 'Rycerz').x; } }); const b = bad(s); if (b) return b;
      if (!s.restarts) return no('Rycerz wpadł na kajmana, ale scena się nie zrestartowała.');
      if (Math.abs(back - 250) > 10) return no('Po śmierci rycerz wraca na X = ' + Math.round(back) + ', a ognisko stoi na X = 250. Zmienne sceny zerują się przy restarcie — zapisz pozycję w magazynie.');
      const s2 = R(this, st, { maxT: 0.2, storage }); const b2 = bad(s2); if (b2) return b2;
      if (Math.abs(one(s2, 'Rycerz').x - 250) > 10) return no('Po śmierci działa, ale po ponownym uruchomieniu gry rycerz zaczyna od początku. Zmienne globalne też znikają — użyj magazynu.');
      return ok('Ognisko zapisuje grę na stałe — także po jej zamknięciu.');
    }
  });

  const api = { lessons: L, CATS, initState, makeProject, errItem, DSL: { C, NC, A, E, CM, REP, EACH } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.KPL = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
