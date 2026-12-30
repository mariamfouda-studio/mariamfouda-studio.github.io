// Draws the two rooms on the home page and enlarges drawings on project pages.
(function () {
  var NAVY = '#071321';
  var BOARDS = 34;

  function add(parent, tag, attrs) {
    var el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (var key in attrs) el.setAttribute(key, attrs[key]);
    parent.appendChild(el);
    return el;
  }

  // One room: a wall, an opening of light (or dark), a wooden floor and the figure.
  // The shapes are created once. Opening the door only moves them.
  function makeRoom(svg, bright) {
    var id = bright ? 'b' : 'd';
    svg.innerHTML = '<defs><radialGradient id="glow' + id + '" gradientUnits="userSpaceOnUse">' +
      (bright
        ? '<stop offset="0" stop-color="#fffaf2"/><stop offset="1" stop-color="#f3e8d8"/>'
        : '<stop offset="0" stop-color="#4a372d"/><stop offset=".45" stop-color="#17202b"/><stop offset="1" stop-color="' + NAVY + '"/>') +
      '</radialGradient><linearGradient id="floor' + id + '" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#efcfaa"/><stop offset=".5" stop-color="#bd8359"/><stop offset="1" stop-color="#8a5836"/></linearGradient></defs>';

    var glow = svg.querySelector('radialGradient');
    var wall = add(svg, 'rect', { fill: 'url(#glow' + id + ')' });
    var ground = add(svg, 'rect', { fill: bright ? '#e9dac6' : '#03080f' });
    var opening = add(svg, 'rect', { y: 0, fill: bright ? NAVY : '#f7efe3' });
    var floor = add(svg, 'polygon', { fill: 'url(#floor' + id + ')' });
    var boards = [];
    for (var i = 1; i < BOARDS; i++) {
      boards.push(add(svg, 'line', {
        stroke: i % 3 ? '#fbe6cb' : '#5f3920', 'stroke-width': 1.4, opacity: 0.16 + (i * 7 % 5) * 0.07
      }));
    }
    var shadow = add(svg, 'polygon', { fill: '#1b0f07', opacity: 0.5 });
    var head = add(svg, 'circle', { fill: NAVY });
    var body = add(svg, 'polygon', { fill: NAVY });

    var W, H, phone, cx, horizon, drop;

    function measure() {
      W = svg.clientWidth;
      H = svg.clientHeight;
      phone = W < 768;
      cx = W * (phone ? 0.74 : 0.7);
      horizon = H * (bright ? 0.7 : 0.66);
      drop = H - horizon;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      glow.setAttribute('cx', cx);
      glow.setAttribute('cy', horizon);
      glow.setAttribute('r', Math.max(W, H) * 0.55);
      wall.setAttribute('width', W);
      wall.setAttribute('height', H);
      ground.setAttribute('y', horizon);
      ground.setAttribute('width', W);
      ground.setAttribute('height', drop + 1);
      opening.setAttribute('height', horizon + 0.5);
    }

    // open runs from 0 (a sliver) to 1 (the whole wall).
    function place(open) {
      if (!W || !H) return;
      var half = Math.max(phone ? 7 : 11, W * 0.012) + W * 0.78 * open;
      var spread = half + drop * (phone ? 1.0 : 1.6);
      opening.setAttribute('x', cx - half);
      opening.setAttribute('width', half * 2);
      floor.setAttribute('points', [cx - half, horizon, cx + half, horizon, cx + spread, H + 1, cx - spread, H + 1].join(' '));

      // Floorboards run toward the opening.
      for (var i = 1; i < BOARDS; i++) {
        var t = i / BOARDS * 2 - 1;
        var from = ((i * 37) % 11) / 16;
        var line = boards[i - 1];
        line.setAttribute('x1', cx + t * (half + (spread - half) * from));
        line.setAttribute('y1', horizon + drop * from);
        line.setAttribute('x2', cx + t * spread);
        line.setAttribute('y2', H);
      }

      // The figure from the portfolio, with its shadow on the floor.
      var s = Math.min(H * 0.2, 190) * (bright ? 1.35 : 1) * (1 + open * 0.7);
      var foot = horizon + drop * (bright ? 0.45 : 0.3 + open * 0.2);
      var fx = bright ? cx - W * (phone ? 0.24 : 0.1) : cx;
      var r = s * 0.15, w = s * 0.2, top = foot - s + r * 2, mid = top + (foot - top) * 0.42;
      var sh = Math.min(drop * 0.55, s * 0.6);
      shadow.setAttribute('points', [fx, foot, fx + w * 0.9, foot + sh * 0.45, fx, foot + sh, fx - w * 0.9, foot + sh * 0.45].join(' '));
      head.setAttribute('cx', fx);
      head.setAttribute('cy', top - r);
      head.setAttribute('r', r);
      body.setAttribute('points', [fx, top, fx + w, mid, fx, foot, fx - w, mid].join(' '));
      // In the closing scene the dark opens, so the figure turns light to stay visible.
      if (bright) {
        var mix = Math.max(0, Math.min(1, (open - 0.03) / 0.15));
        var tone = [7, 19, 33].map(function (n, k) { return Math.round(n + ([247, 239, 227][k] - n) * mix); });
        head.setAttribute('fill', 'rgb(' + tone + ')');
        body.setAttribute('fill', 'rgb(' + tone + ')');
      }
    }

    return { measure: measure, place: place };
  }

  var door = document.querySelector('.door');
  if (door) {
    var still = window.matchMedia('(prefers-reduced-motion: reduce)');
    var name = door.querySelector('.door__name');
    var quote = door.querySelector('.door__quote');
    var room = makeRoom(door.querySelector('.scene'), false);
    var end = makeRoom(document.querySelector('.contact .scene'), true);
    var OPENING = 1300; // milliseconds for the entrance to open fully
    var CLOSING = 2000; // milliseconds for the last door, back to the beginning
    var at = 0, goal = 0, last = 0, running = false;

    var soft = function (n) { n = Math.max(0, Math.min(1, n)); return n * n * (3 - 2 * n); };

    // The first scroll down opens the door. Coming back to the top closes it.
    var readScroll = function () {
      if (still.matches) return 0;
      var past = -door.getBoundingClientRect().top;
      return past > 6 ? 1 : past < 2 ? 0 : goal;
    };
    var show = function () {
      room.place(soft(at));
      if (still.matches) {
        name.style.opacity = name.style.visibility = quote.style.opacity = '';
        return;
      }
      var gone = soft(at / 0.4);
      name.style.opacity = 1 - gone;
      name.style.visibility = gone === 1 ? 'hidden' : '';
      quote.style.opacity = soft((at - 0.62) / 0.36);
      document.documentElement.classList.toggle('opened', at > 0.6);
    };
    // Runs on time, not on scroll distance, so it is one even movement.
    var move = function (now) {
      var step = Math.min(now - last, 50) / OPENING;
      last = now;
      at = goal > at ? Math.min(goal, at + step) : Math.max(goal, at - step);
      show();
      running = at !== goal;
      if (running) requestAnimationFrame(move);
    };
    var onScroll = function () {
      goal = readScroll();
      if (!running && goal !== at) {
        running = true;
        last = performance.now();
        requestAnimationFrame(move);
      }
    };
    var layout = function () {
      document.documentElement.classList.toggle('moves', !still.matches);
      room.measure();
      end.measure();
      end.place(0);
      goal = readScroll();
      if (!running) at = goal;
      show();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', layout);
    still.addEventListener('change', layout);
    layout();

    // Scrolling again at the very end opens the dark door and returns to the beginning.
    var contact = document.querySelector('.contact');
    var words = contact.querySelector('.contact__text');
    var again = contact.querySelector('.again');
    var veil = document.createElement('div');
    veil.className = 'veil';
    document.body.appendChild(veil);
    var leaving = false, quietSince = 0, pushed = 0, touchY = null;

    var atEnd = function () {
      return window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 3;
    };
    var toStart = function () {
      history.replaceState(null, '', location.pathname);
      window.scrollTo({ top: 0, behavior: 'instant' });
      at = goal = 0;
      show();
      end.place(0);
      words.style.opacity = again.style.opacity = '';
    };
    var begin = function () {
      if (leaving) return;
      if (still.matches) { toStart(); return; }
      leaving = true;
      var started = performance.now(), landed = 0, lastPush = 0;
      // Hold the page still, including leftover trackpad momentum after landing.
      var hold = function (e) { lastPush = performance.now(); e.preventDefault(); };
      window.addEventListener('wheel', hold, { passive: false });
      window.addEventListener('touchmove', hold, { passive: false });
      var step = function (now) {
        if (!landed) {
          var t = Math.min(1, Math.max(0, now - started) / CLOSING);
          end.place(soft(t));
          words.style.opacity = again.style.opacity = 1 - soft(t / 0.25);
          veil.style.opacity = soft((t - 0.7) / 0.3);
          if (t === 1) { toStart(); landed = now; }
        } else {
          veil.style.opacity = 1 - soft((now - landed) / 900);
          var calm = now - lastPush > 180 || now - landed > 2500;
          if (now - landed > 900 && calm) {
            window.removeEventListener('wheel', hold);
            window.removeEventListener('touchmove', hold);
            leaving = false;
            pushed = 0;
            return;
          }
        }
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    // The scroll that arrives here must finish first. Only a new one counts.
    contact.addEventListener('wheel', function (e) {
      var now = performance.now();
      var fresh = now - quietSince > 250;
      quietSince = now;
      if (e.ctrlKey || e.deltaY <= 0 || !atEnd()) { pushed = 0; return; }
      if (fresh) pushed = 1;
      if (pushed) {
        pushed += Math.abs(e.deltaY) * (e.deltaMode ? 30 : 1);
        if (pushed > 40) begin();
      }
    }, { passive: true });
    contact.addEventListener('touchstart', function (e) {
      touchY = e.touches.length === 1 && atEnd() ? e.touches[0].clientY : null;
    }, { passive: true });
    contact.addEventListener('touchmove', function (e) {
      if (touchY !== null && touchY - e.touches[0].clientY > 60) { touchY = null; begin(); }
    }, { passive: true });
    window.addEventListener('keydown', function (e) {
      if (!e.repeat && atEnd() && (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ')) begin();
    });
    again.addEventListener('click', function (e) { e.preventDefault(); begin(); });

    // A quick flick could carry the page past the entrance before it opens.
    // So the first push down only opens the door, and the page waits until it has.
    var entering = false, entered = 0, startX = 0, startY = null;
    var enter = function () {
      entering = true;
      entered = performance.now();
      window.scrollTo({ top: 10, behavior: 'instant' });
      onScroll();
      var wait = function (now) {
        var held = now - entered;
        // Phones wait a moment longer, because swipes often come in quick pairs.
        var pause = startY === null ? 0 : 500;
        if (at === 1 && held > OPENING + pause || held > OPENING + 800) entering = false;
        else requestAnimationFrame(wait);
      };
      requestAnimationFrame(wait);
    };
    // True when this push belongs to the entrance and must not scroll the page.
    var holds = function (down) {
      if (still.matches || leaving) return false;
      if (!entering && down && at < 1 && window.scrollY < 40) enter();
      return entering;
    };
    [door, document.querySelector('.top')].forEach(function (area) {
      area.addEventListener('wheel', function (e) {
        if (!e.ctrlKey && e.cancelable && holds(e.deltaY > 0)) e.preventDefault();
      }, { passive: false });
      area.addEventListener('touchstart', function (e) {
        startX = e.touches[0].clientX;
        startY = e.touches.length === 1 ? e.touches[0].clientY : null;
      }, { passive: true });
      area.addEventListener('touchmove', function (e) {
        if (startY === null || e.touches.length > 1 || !e.cancelable) return;
        var up = startY - e.touches[0].clientY;
        if (holds(up > 0 && up > Math.abs(e.touches[0].clientX - startX))) e.preventDefault();
      }, { passive: false });
    });
    window.addEventListener('keydown', function (e) {
      var down = e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey);
      if (down && !e.target.closest('a, button') && holds(true)) e.preventDefault();
    });
  }

  // Links within a page scroll smoothly, but arriving from another page does not.
  window.addEventListener('load', function () {
    setTimeout(function () { document.documentElement.classList.add('ready'); }, 200);
  });

  var links = document.querySelectorAll('a.zoom');
  if (links.length && window.HTMLDialogElement) {
    var viewer = document.createElement('dialog');
    viewer.className = 'viewer';
    viewer.setAttribute('aria-label', 'Enlarged image');
    viewer.innerHTML = '<img alt=""><button type="button">Close</button>';
    document.body.appendChild(viewer);
    var big = viewer.querySelector('img');
    viewer.addEventListener('click', function (e) { if (e.target !== big) viewer.close(); });
    links.forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        big.src = a.href;
        big.alt = a.querySelector('img').alt;
        viewer.showModal();
      });
    });
  }
})();
