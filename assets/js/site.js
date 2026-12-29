// Draws the two rooms on the home page and enlarges drawings on project pages.
(function () {
  var NAVY = '#071321';

  // One room: a wall, an opening of light (or dark), a wooden floor and the figure.
  function drawRoom(svg, open, bright) {
    var W = svg.clientWidth, H = svg.clientHeight;
    if (!W || !H) return;
    var phone = W < 768;
    var cx = W * (phone ? 0.74 : 0.7);
    var horizon = H * (bright ? 0.7 : 0.66);
    var half = Math.max(phone ? 7 : 11, W * 0.012) + W * 0.85 * open * open;
    var drop = H - horizon;
    var spread = half + drop * (phone ? 1.0 : 1.6);
    var id = bright ? 'b' : 'd';
    var out = '<defs>' +
      '<radialGradient id="glow' + id + '" gradientUnits="userSpaceOnUse" cx="' + cx + '" cy="' + horizon + '" r="' + Math.max(W, H) * 0.55 + '">' +
      (bright
        ? '<stop offset="0" stop-color="#fffaf2"/><stop offset="1" stop-color="#f3e8d8"/>'
        : '<stop offset="0" stop-color="#4a372d"/><stop offset=".45" stop-color="#17202b"/><stop offset="1" stop-color="' + NAVY + '"/>') +
      '</radialGradient>' +
      '<linearGradient id="floor' + id + '" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#efcfaa"/><stop offset=".5" stop-color="#bd8359"/><stop offset="1" stop-color="#8a5836"/></linearGradient></defs>';

    out += '<rect width="' + W + '" height="' + H + '" fill="url(#glow' + id + ')"/>';
    out += '<rect y="' + horizon + '" width="' + W + '" height="' + (drop + 1) + '" fill="' + (bright ? '#e9dac6' : '#03080f') + '"/>';
    out += '<rect x="' + (cx - half) + '" width="' + half * 2 + '" height="' + (horizon + 0.5) + '" fill="' + (bright ? NAVY : '#f7efe3') + '"/>';
    out += '<polygon fill="url(#floor' + id + ')" points="' +
      [cx - half, horizon, cx + half, horizon, cx + spread, H + 1, cx - spread, H + 1].join(' ') + '"/>';

    // Floorboards run toward the opening.
    for (var i = 1; i < 34; i++) {
      var t = i / 34 * 2 - 1;
      var from = ((i * 37) % 11) / 16;
      var x0 = cx + t * half, x1 = cx + t * spread;
      out += '<line x1="' + (x0 + (x1 - x0) * from) + '" y1="' + (horizon + drop * from) + '" x2="' + x1 + '" y2="' + H +
        '" stroke="' + (i % 3 ? '#fbe6cb' : '#5f3920') + '" stroke-width="1.4" opacity="' + (0.16 + (i * 7 % 5) * 0.07) + '"/>';
    }

    // The figure from the portfolio, with its shadow on the floor.
    var s = Math.min(H * 0.2, 190) * (bright ? 1.35 : 1) * (1 + open * 0.7);
    var foot = horizon + drop * (bright ? 0.45 : 0.3 + open * 0.2);
    var fx = bright ? cx - W * (phone ? 0.24 : 0.1) : cx;
    var r = s * 0.15, w = s * 0.2, top = foot - s + r * 2, mid = top + (foot - top) * 0.42;
    var sh = Math.min(drop * 0.55, s * 0.6);
    out += '<polygon fill="#1b0f07" opacity=".5" points="' +
      [fx, foot, fx + w * 0.9, foot + sh * 0.45, fx, foot + sh, fx - w * 0.9, foot + sh * 0.45].join(' ') + '"/>';
    out += '<circle fill="' + NAVY + '" cx="' + fx + '" cy="' + (top - r) + '" r="' + r + '"/>';
    out += '<polygon fill="' + NAVY + '" points="' +
      [fx, top, fx + w, mid, fx, foot, fx - w, mid].join(' ') + '"/>';

    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.innerHTML = out;
  }

  var door = document.querySelector('.door');
  if (door) {
    var still = window.matchMedia('(prefers-reduced-motion: reduce)');
    var room = door.querySelector('.scene');
    var name = door.querySelector('.door__name');
    var quote = door.querySelector('.door__quote');
    var end = document.querySelector('.contact .scene');
    var waiting = false;

    var clamp = function (n) { return Math.max(0, Math.min(1, n)); };
    var update = function () {
      waiting = false;
      var p = 0;
      if (!still.matches) {
        var travel = door.offsetHeight - window.innerHeight;
        p = clamp(-door.getBoundingClientRect().top / travel / 0.85);
        var gone = clamp(p / 0.3);
        name.style.opacity = 1 - gone;
        name.style.visibility = gone === 1 ? 'hidden' : '';
        quote.style.opacity = clamp((p - 0.72) / 0.2);
      } else {
        name.style.opacity = quote.style.opacity = name.style.visibility = '';
      }
      drawRoom(room, p, false);
    };
    var onScroll = function () {
      if (!waiting && door.getBoundingClientRect().bottom > -200) {
        waiting = true;
        requestAnimationFrame(update);
      }
    };
    var layout = function () {
      document.documentElement.classList.toggle('moves', !still.matches);
      update();
      drawRoom(end, 0, true);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', layout);
    still.addEventListener('change', layout);
    layout();
  }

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
