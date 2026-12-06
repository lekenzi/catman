// The Cat Room — pixel cats you can grab, throw, pet, feed and play with.
// Based on the little walking-cats script from lekenzi.
(() => {
  const PX = 4, G = 16, W = G * PX, H = G * PX, GRAVITY = 1800, FEET = 30, MAX_CATS = 24;
  const TREAT_W = 30, TREAT_H = 18, YARN = 36;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = s => document.querySelector(s);
  const fx = $('#fx');

  // ---------- helpers ----------
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.random() * a.length | 0];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const snap = v => Math.round(v / PX) * PX;
  const ground = () => innerHeight - FEET;      // where paws touch
  const floor = () => ground() - H;              // cat top when standing

  // ---------- sprites ----------
  // o outline · b fur · d stripes · w belly · e eyes · p pink
  const COATS = [
    { o: '#5a2e0e', b: '#f29b4b', d: '#c96f22', w: '#fde8cf', e: '#1b1b1f', p: '#f48a9a' }, // orange tabby
    { o: '#33363e', b: '#9aa0ad', d: '#6c717e', w: '#e6e8ee', e: '#1b1b1f', p: '#f0a0ae' }, // gray
    { o: '#08090b', b: '#2b2d33', d: '#1d1f24', w: '#4a4d56', e: '#f2d548', p: '#d9798a' }, // black
    { o: '#6b5434', b: '#f1e4cd', d: '#d6c19e', w: '#ffffff', e: '#1b1b1f', p: '#f48a9a' }, // cream
    { o: '#08090b', b: '#25262b', d: '#25262b', w: '#f4f4f4', e: '#7ed957', p: '#e88a9a' }, // tuxedo
    { o: '#4a3a2c', b: '#f3ead9', d: '#5b4636', w: '#fffaf2', e: '#4aa3e8', p: '#e9a0a8' }, // siamese-ish
    { o: '#3b2a20', b: '#ffffff', d: '#e08a3c', w: '#ffffff', e: '#2a9d5c', p: '#f48a9a' }, // calico
    { o: '#4b4f5c', b: '#f8f8fb', d: '#e3e5ec', w: '#ffffff', e: '#3f7fe0', p: '#f6a5b5' }, // white
  ];
  const NAMES = ['Mochi','Biscuit','Pickle','Noodle','Miso','Tofu','Pumpkin','Waffles','Beans','Clementine',
    'Pancake','Sardine','Nugget','Olive','Pepper','Ziggy','Marmalade','Socks','Toast','Butters','Gizmo',
    'Luna','Mittens','Momo','Sushi','Fig','Dumpling','Kiki','Chairman Meow','Sir Fluff'];

  const side = [
    '..........o...o.', '.........opo.opo', '.o.......obbbbbo', 'obo......obebbeo', 'obo......obbppbo',
    '.obooooooobbbbo.', '..obbbbbbbbbwwo.', '..obdbbdbbdbbwo.', '..obbbbbbbbbbbo.',
  ];
  const front = [
    '....o......o....', '...opo....opo...', '...obboooobbo...', '...obbbbbbbbo...',
    '...obebbbbebo...', '...obbbppbbbo...', '...obbbbbbbbo...', '..oooowwwwoooo..',
  ];
  const sit = [
    '..........o...o.', '.........opo.opo', '.........obbbbbo', '.........obebbeo', '..o......obbppbo',
    '.obo....obbbbbo.', '.obo...obbbbwwo.', '..obooobbdbbwwo.', '...obbbbdbbbwwo.', '...obbbbbbbbwwo.',
    '...obbbbbbbobbo.', '...oooooooooooo.',
  ];
  const SPRITES = {
    walk1: [...side, '..obdo....obdo..', '.obo.do..obo.do.', '.oo...oo.oo...oo'],
    walk2: [...side, '...obdo...obdo..', '...obdo...obdo..', '...oooo...oooo..'],
    sit,
    sleep: sit.map(r => r.replace(/e/g, 'o')),
    held1: [...front,
      '.obbobwwwwbobbo.', '.obbobwwwwbobbo.', '.oooobwwwwboooo.', '....obwwwwbo....',
      '....obbbbbbo.od.', '....obo..obo.od.', '....obo..obo.od.', '....ooo..ooo..o.'],
    held2: [...front,
      '.obbobwwwwbobbo.', '.oooobwwwwboooo.', '....obwwwwbo....', '....obwwwwbo....',
      '....obbbbbbo..od', '....obo..obo..od', '....ooo..obo..od', '.........ooo...o'],
  };
  const SCRUFF = { x: W / 2, y: 2 * PX };

  const render = (rows, pal, w = G, h = G) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    const pad = h - rows.length;
    rows.forEach((row, y) => [...row].forEach((ch, x) => {
      if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x, y + pad, 1, 1); }
    }));
    return c.toDataURL();
  };
  const frameCache = new Map();
  const framesFor = coat => {
    if (!frameCache.has(coat)) frameCache.set(coat,
      Object.fromEntries(Object.entries(SPRITES).map(([k, r]) => [k, render(r, coat)])));
    return frameCache.get(coat);
  };

  const FISH = render(['..oooo...o', '.obbbbo.ob', 'obebbbbobb', 'obbbbbbobb', '.obbbbo.ob', '..oooo...o'],
    { o: '#2a3a55', b: '#8fb7d9', e: '#111' }, 10, 6);
  const HEART = render(['.rr.rr.', 'rrrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'],
    { r: '#ff5c7a' }, 7, 6);
  const YARN_IMG = (() => {
    const rows = [];
    for (let y = 0; y < 12; y++) {
      let r = '';
      for (let x = 0; x < 12; x++) {
        const d = Math.hypot(x - 5.5, y - 5.5);
        r += d > 5.9 ? '.' : d > 4.9 ? 'o' : (x + y) % 4 === 0 ? 'l' : (x - y + 12) % 5 === 0 ? 'd' : 'b';
      }
      rows.push(r);
    }
    return render(rows, { o: '#5a1630', b: '#e0457b', l: '#ff9fc0', d: '#b02b5c' }, 12, 12);
  })();

  // ---------- stats ----------
  const store = {
    get: k => { try { return +localStorage.getItem('catroom.' + k) || 0; } catch { return 0; } },
    set: (k, v) => { try { localStorage.setItem('catroom.' + k, v); } catch {} },
  };
  const stats = { pets: store.get('pets'), treats: store.get('treats') };
  const renderStats = () => {
    $('#n-cats').textContent = cats.length;
    $('#n-pets').textContent = stats.pets;
    $('#n-treats').textContent = stats.treats;
  };
  const bump = k => { stats[k]++; store.set(k, stats[k]); renderStats(); };

  // ---------- particles ----------
  function puff(x, y, what) {
    const s = document.createElement('span');
    s.className = 'puff';
    if (what === 'heart') { const i = new Image(); i.src = HEART; s.appendChild(i); } else s.textContent = what;
    s.style.left = x + 'px'; s.style.top = y + 'px';
    s.style.setProperty('--dx', rand(-18, 18) + 'px');
    fx.appendChild(s);
    s.addEventListener('animationend', () => s.remove());
  }

  // ---------- cats ----------
  const cats = [];
  const treats = [];
  let yarn = null;
  const laser = { on: false, x: 0, y: 0, el: $('#laser') };
  let mode = 'pet';

  function addCat(opts = {}) {
    if (cats.length >= MAX_CATS) return null;
    const coat = opts.coat || pick(COATS);
    const free = NAMES.filter(n => !cats.some(c => c.name === n));
    const name = pick(free.length ? free : NAMES);
    const el = document.createElement('div');
    el.className = 'cat';
    el.innerHTML = '<div class="pose"><img alt=""></div><span class="meow"></span>';
    el.title = name;
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', `${name}, a pixel cat. Drag to pick up, stroke to pet.`);
    document.body.appendChild(el);
    const cat = {
      el, name, frames: framesFor(coat), img: el.querySelector('img'), pose: el.querySelector('.pose'),
      meow: el.querySelector('.meow'),
      x: opts.x ?? rand(0, innerWidth - W), y: opts.drop ? -H : floor(), vx: 0, vy: 0,
      px: 0, py: 0, hvx: 0, hvy: 0, anim: 0, frame: '',
      dir: Math.random() < .5 ? -1 : 1, speed: rand(26, 46),
      state: 'walk', timer: rand(2, 7), held: false, moved: false, downAt: null,
      pet: 0, cool: 0, zT: 0, likesYarn: Math.random() < .65, yarnT: rand(4, 9),
    };
    cats.push(cat);
    setState(cat, opts.drop ? 'fall' : 'walk');
    bindCat(cat);
    renderStats();
    if (opts.drop) setTimeout(() => say(cat, `hi, I'm ${name}`), 300);
    return cat;
  }

  function setState(cat, s) {
    cat.state = s; cat.anim = 0;
    for (const k of ['walk', 'sit', 'held', 'fall', 'sleep']) cat.el.classList.toggle(k, s === k);
  }
  function show(cat, name) {
    if (cat.frame !== name) { cat.frame = name; cat.img.src = cat.frames[name]; }
  }
  function say(cat, text, ms = 1000) {
    cat.meow.textContent = text;
    cat.meow.classList.add('on');
    clearTimeout(cat.meowT);
    cat.meowT = setTimeout(() => cat.meow.classList.remove('on'), ms);
  }
  const onGround = c => !c.held && c.state !== 'fall';

  function petted(cat) {
    bump('pets');
    puff(cat.x + W / 2 - 10, cat.y, 'heart');
    if (cat.state === 'walk' && !goalFor(cat)) setState(cat, 'sit');
    if (cat.state === 'sit' || cat.state === 'sleep') cat.timer = Math.max(cat.timer, 2.5);
    if (Math.random() < .35) say(cat, cat.state === 'sleep' ? 'prrr…' : pick(['prrr', 'purr', 'mrrr', '*slow blink*']));
  }

  function bindCat(cat) {
    const el = cat.el;
    let grabTimer;
    const pickUp = () => {
      cat.moved = true;
      setState(cat, 'held');
      say(cat, pick(['!?', 'mrow!', 'hey!', '...', 'put me down']));
    };
    el.addEventListener('pointerdown', e => {
      el.setPointerCapture(e.pointerId);
      cat.held = true; cat.moved = false; cat.downAt = [e.clientX, e.clientY];
      cat.grabX = e.clientX; cat.grabY = e.clientY; cat.px = cat.x; cat.py = cat.y; cat.hvx = cat.hvy = 0;
      grabTimer = setTimeout(pickUp, 180);
      e.preventDefault(); e.stopPropagation();
    });
    el.addEventListener('pointermove', e => {
      if (cat.held) {
        cat.grabX = e.clientX; cat.grabY = e.clientY;
        if (!cat.moved && Math.hypot(e.clientX - cat.downAt[0], e.clientY - cat.downAt[1]) > 4) {
          clearTimeout(grabTimer); pickUp();
        }
        return;
      }
      // Stroking with a mouse = petting.
      if (e.pointerType !== 'mouse' || !onGround(cat)) return;
      cat.pet += Math.hypot(e.movementX, e.movementY);
      if (cat.pet > 70) { cat.pet = 0; petted(cat); }
    });
    const release = () => {
      if (!cat.held) return;
      clearTimeout(grabTimer);
      cat.held = false;
      cat.pose.style.transform = '';
      if (!cat.moved) {
        if (cat.state === 'sleep') { setState(cat, 'sit'); cat.timer = 2; say(cat, 'mrrp?'); return; }
        cat.vy = -420; cat.vx = 0;
        say(cat, pick(['meow', 'mrrp?', 'prrr', 'mew!', cat.name.toLowerCase() + '!']));
      } else {
        cat.vx = clamp(cat.hvx * .5, -900, 900);
        cat.vy = clamp(cat.hvy * .5, -900, 600);
        if (Math.hypot(cat.vx, cat.vy) > 500) say(cat, 'wheee!');
      }
      setState(cat, 'fall');
    };
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
  }

  function land(cat) {
    cat.el.classList.add('land');
    setTimeout(() => cat.el.classList.remove('land'), 140);
  }

  // What the cat wants right now, in order of priority.
  function goalFor(cat) {
    if (cat.state === 'sleep' || cat.state === 'eat') return null;
    const cx = cat.x + W / 2;
    let best = null;
    for (const t of treats) if (t.landed && (!best || Math.abs(t.x - cx) < Math.abs(best.x - cx))) best = t;
    if (best) return { kind: 'treat', x: best.x, t: best };
    if (laser.on) return { kind: 'laser', x: laser.x };
    if (yarn && !yarn.held && cat.likesYarn) return { kind: 'yarn', x: yarn.x + YARN / 2 };
    return null;
  }

  function arrive(cat, goal) {
    if (goal.kind === 'treat') {
      treats.splice(treats.indexOf(goal.t), 1);
      goal.t.el.remove();
      setState(cat, 'sit'); cat.state = 'eat'; cat.timer = 1.4;
      bump('treats');
      say(cat, pick(['nom', 'nom nom', 'mmm fish', '*crunch*']));
      for (let i = 0; i < 3; i++) setTimeout(() => puff(cat.x + W / 2 - 10, cat.y, 'heart'), i * 180);
      return;
    }
    if (cat.state !== 'sit') setState(cat, 'sit');
    show(cat, 'sit');
    if (cat.cool > 0) return;
    if (goal.kind === 'laser') {
      cat.cool = rand(.5, 1.4);
      const above = cat.y - laser.y;
      if (above > 10) {
        cat.vy = -clamp(Math.sqrt(2 * GRAVITY * (above + 30)), 300, 1150);
        cat.vx = 0; setState(cat, 'fall');
        if (Math.random() < .3) say(cat, pick(['!!!', 'GOT IT', 'red dot!!']));
      } else if (Math.random() < .5) { cat.vy = -320; cat.vx = cat.dir * 60; setState(cat, 'fall'); }
    } else if (goal.kind === 'yarn') {
      cat.cool = rand(.4, .9);
      yarn.vx = cat.dir * rand(260, 560);
      yarn.vy = -rand(150, 420);
      if (Math.random() < .25) say(cat, pick(['pat!', 'bap', 'mine']));
    }
  }

  // ---------- treats / yarn / laser ----------
  function dropTreat(x, y) {
    if (treats.length >= 15) return;
    const el = document.createElement('img');
    el.className = 'treat'; el.src = FISH; el.alt = '';
    document.body.appendChild(el);
    treats.push({ el, x, y: Math.min(y, ground() - TREAT_H), vy: 0, landed: false });
  }

  function toggleYarn() {
    const btn = $('#yarn-btn');
    if (yarn) { yarn.el.remove(); yarn = null; btn.setAttribute('aria-pressed', 'false'); return; }
    const el = document.createElement('img');
    el.className = 'yarn'; el.src = YARN_IMG; el.alt = 'ball of yarn';
    document.body.appendChild(el);
    yarn = { el, x: innerWidth / 2 - YARN / 2, y: innerHeight * .4, vx: rand(-200, 200), vy: 0, held: false, px: 0, py: 0, hvx: 0, hvy: 0 };
    btn.setAttribute('aria-pressed', 'true');
    el.addEventListener('pointerdown', e => {
      el.setPointerCapture(e.pointerId);
      Object.assign(yarn, { held: true, gx: e.clientX, gy: e.clientY, px: yarn.x, py: yarn.y, hvx: 0, hvy: 0 });
      e.preventDefault(); e.stopPropagation();
    });
    el.addEventListener('pointermove', e => { if (yarn?.held) { yarn.gx = e.clientX; yarn.gy = e.clientY; } });
    const up = () => { if (yarn?.held) { yarn.held = false; yarn.vx = clamp(yarn.hvx * .6, -1200, 1200); yarn.vy = clamp(yarn.hvy * .6, -1200, 900); } };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  }

  function setMode(m) {
    mode = m;
    document.body.className = document.body.className.replace(/mode-\w+/, 'mode-' + m);
    document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m));
    if (m !== 'laser') { laser.on = false; laser.el.classList.remove('on'); }
  }

  const isBackground = t => !t.closest('.cat, .yarn, button');
  addEventListener('pointerdown', e => {
    if (!isBackground(e.target)) return;
    if (mode === 'treat') dropTreat(e.clientX, e.clientY);
    if (mode === 'laser') moveLaser(e);
  });
  function moveLaser(e) {
    laser.on = true; laser.x = e.clientX; laser.y = e.clientY;
    laser.el.classList.add('on');
    laser.el.style.transform = `translate(${laser.x}px,${laser.y}px)`;
  }
  addEventListener('pointermove', e => { if (mode === 'laser') moveLaser(e); });
  document.documentElement.addEventListener('pointerleave', () => { laser.on = false; laser.el.classList.remove('on'); });

  document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
  $('#yarn-btn').addEventListener('click', toggleYarn);
  $('#add-btn').addEventListener('click', () => {
    if (!addCat({ drop: true, x: rand(20, innerWidth - W - 20) })) $('#add-btn').textContent = 'room is full!';
  });
  $('#nap-btn').addEventListener('click', () => cats.forEach(c => {
    if (onGround(c)) { setState(c, 'sleep'); c.timer = rand(8, 16); c.zT = rand(0, 1); }
  }));

  // ---------- main loop ----------
  let last = performance.now();
  function tick(now) {
    const dt = Math.min(.05, (now - last) / 1000) || .016; last = now;
    const fl = floor();

    for (const t of treats) {
      if (t.landed) continue;
      t.vy += GRAVITY * dt; t.y += t.vy * dt;
      if (t.y >= ground() - TREAT_H) {
        t.y = ground() - TREAT_H; t.landed = true;
        for (const c of cats) if (c.state === 'sleep' && Math.abs(c.x + W / 2 - t.x) < 320) {
          setState(c, 'sit'); c.timer = 0; say(c, '!');
        }
      }
      t.el.style.transform = `translate(${Math.round(t.x - TREAT_W / 2)}px,${Math.round(t.y)}px)`;
    }

    if (yarn) {
      const yf = ground() - YARN;
      if (yarn.held) {
        yarn.x = clamp(yarn.gx - YARN / 2, 0, innerWidth - YARN);
        yarn.y = clamp(yarn.gy - YARN / 2, 0, yf);
        yarn.hvx += ((yarn.x - yarn.px) / dt - yarn.hvx) * .3;
        yarn.hvy += ((yarn.y - yarn.py) / dt - yarn.hvy) * .3;
        yarn.px = yarn.x; yarn.py = yarn.y;
      } else {
        yarn.vy += GRAVITY * dt;
        yarn.x += yarn.vx * dt; yarn.y += yarn.vy * dt;
        if (yarn.y >= yf) { yarn.y = yf; yarn.vy = Math.abs(yarn.vy) > 80 ? -yarn.vy * .5 : 0; yarn.vx *= Math.pow(.35, dt); }
        if (yarn.x < 0) { yarn.x = 0; yarn.vx = Math.abs(yarn.vx) * .7; }
        if (yarn.x > innerWidth - YARN) { yarn.x = innerWidth - YARN; yarn.vx = -Math.abs(yarn.vx) * .7; }
      }
      yarn.el.style.transform = `translate(${Math.round(yarn.x)}px,${Math.round(yarn.y)}px) rotate(${(yarn.x * 4 | 0) % 360}deg)`;
    }

    for (const cat of cats) {
      cat.anim += dt;
      cat.cool -= dt;
      if ((cat.yarnT -= dt) <= 0) { cat.yarnT = rand(4, 9); cat.likesYarn = Math.random() < .65; }

      if (cat.held && cat.state === 'held') {
        cat.x = clamp(cat.grabX - SCRUFF.x, -W / 2, innerWidth - W / 2);
        cat.y = clamp(cat.grabY - SCRUFF.y, -SCRUFF.y, fl);
        cat.hvx += ((cat.x - cat.px) / dt - cat.hvx) * .2;
        cat.hvy += ((cat.y - cat.py) / dt - cat.hvy) * .2;
        cat.px = cat.x; cat.py = cat.y;
        const swing = Math.round(clamp(-cat.hvx * .04, -30, 30) / 10) * 10;
        cat.pose.style.transform = swing ? `rotate(${swing}deg)` : '';
        show(cat, (cat.anim * 4 | 0) % 2 ? 'held2' : 'held1');
      } else if (!cat.held) {
        if (cat.state === 'fall') {
          cat.vy += GRAVITY * dt;
          cat.x += cat.vx * dt; cat.y += cat.vy * dt;
          if (cat.x < 0) { cat.x = 0; cat.vx = Math.abs(cat.vx) * .5; }
          if (cat.x > innerWidth - W) { cat.x = innerWidth - W; cat.vx = -Math.abs(cat.vx) * .5; }
          show(cat, (cat.anim * 10 | 0) % 2 ? 'held2' : 'held1');
          if (cat.y >= fl) {
            const hard = cat.vy > 300;
            cat.y = fl; cat.vy = 0; cat.vx = 0;
            setState(cat, 'walk'); cat.timer = rand(2, 6);
            if (hard) land(cat);
          }
        } else {
          cat.y = fl;
          const goal = goalFor(cat);
          if (goal) {
            const dx = goal.x - (cat.x + W / 2);
            const reach = goal.kind === 'yarn' ? 22 : goal.kind === 'treat' ? 10 : 8;
            if (Math.abs(dx) > reach) {
              if (cat.state !== 'walk') setState(cat, 'walk');
              cat.dir = Math.sign(dx);
              const sp = cat.speed * (goal.kind === 'laser' ? 5 : 3);
              cat.x += cat.dir * Math.min(Math.abs(dx), sp * dt);
              show(cat, (cat.anim * 10 | 0) % 2 ? 'walk2' : 'walk1');
            } else arrive(cat, goal);
          } else {
            cat.timer -= dt;
            if (cat.state === 'eat') {
              show(cat, 'sit');
              if (cat.timer <= 0) { setState(cat, 'sit'); cat.timer = rand(1, 3); }
            } else if (cat.state === 'sleep') {
              show(cat, 'sleep');
              if ((cat.zT -= dt) <= 0) { cat.zT = 1.3; puff(cat.x + W - 16, cat.y + 4, 'z'); }
              if (cat.timer <= 0) { setState(cat, 'sit'); cat.timer = rand(1, 3); say(cat, '*yawn*'); }
            } else {
              if (cat.timer <= 0) {
                if (cat.state === 'walk') { setState(cat, 'sit'); cat.timer = rand(1.5, 4.5); }
                else if (Math.random() < .25) { setState(cat, 'sleep'); cat.timer = rand(6, 14); }
                else { setState(cat, 'walk'); if (Math.random() < .4) cat.dir *= -1; cat.timer = rand(3, 9); }
              }
              if (cat.state === 'walk' && !reduced) {
                cat.x += cat.dir * cat.speed * dt;
                if (cat.x <= 0) { cat.x = 0; cat.dir = 1; }
                if (cat.x >= innerWidth - W) { cat.x = innerWidth - W; cat.dir = -1; }
                show(cat, (cat.anim * 5 | 0) % 2 ? 'walk2' : 'walk1');
              } else show(cat, 'sit');
            }
          }
        }
        cat.x = clamp(cat.x, 0, innerWidth - W);
      }
      cat.el.classList.toggle('left', cat.dir < 0);
      cat.el.style.transform = `translate(${snap(cat.x)}px,${snap(cat.y)}px)`;
    }
    requestAnimationFrame(tick);
  }

  addEventListener('resize', () => cats.forEach(c => {
    c.x = Math.min(c.x, innerWidth - W);
    if (c.y > floor()) c.y = floor();
  }));

  // ---------- cat facts ----------
  const FACTS = [
    'Cats sleep roughly 12–16 hours a day.',
    'A group of cats is called a clowder.',
    'Each cat ear has 32 muscles and can swivel about 180°.',
    'Adult cats mostly meow at humans, not at other cats.',
    "A cat's nose print is unique, like a fingerprint.",
    'Slow-blinking at a cat says "I trust you". Try it.',
    'Kneading is a comfort habit left over from kittenhood.',
    "Cats can't taste sweetness.",
    'A cat burial in Cyprus shows people and cats together about 9,500 years ago.',
    'Cats walk by moving both legs on one side, then both on the other.',
    'A purr is somewhere around 25–150 Hz.',
    'Whiskers help cats judge whether they fit through a gap.',
  ];
  const factEl = $('#fact');
  let fi = Math.random() * FACTS.length | 0;
  const nextFact = () => {
    factEl.classList.add('fade');
    setTimeout(() => { factEl.textContent = '🐾 ' + FACTS[fi++ % FACTS.length]; factEl.classList.remove('fade'); }, 400);
  };
  nextFact();
  setInterval(nextFact, 9000);

  // ---------- night mode by local time ----------
  const h = new Date().getHours();
  if (h < 7 || h >= 19) document.body.classList.add('night');

  // ---------- start ----------
  COATS.slice(0, Math.min(5, Math.max(3, innerWidth / 220 | 0))).forEach(coat => addCat({ coat }));
  requestAnimationFrame(tick);
})();
