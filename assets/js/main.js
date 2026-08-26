/* ============================================================
   Giorgio Roffo, PhD — main.js
   ============================================================ */

(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── Mobile navigation ── */
  var toggle = document.getElementById('nav-toggle');
  var menu   = document.getElementById('nav-menu');

  if (toggle && menu) {
    toggle.addEventListener('click', function () {
      var open = menu.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    menu.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        menu.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ── Scroll progress bar + active section highlighting ── */
  var progress = document.getElementById('scroll-progress');
  var sections = document.querySelectorAll('main section[id]');
  var navLinks = document.querySelectorAll('.nav-menu a[href^="#"]');
  var ticking  = false;

  function onScroll() {
    if (progress) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0) + '%';
    }

    if (sections.length && navLinks.length) {
      var current = '';
      sections.forEach(function (sec) {
        if (window.scrollY >= sec.offsetTop - 140) { current = sec.id; }
      });
      navLinks.forEach(function (link) {
        link.classList.toggle('active', link.getAttribute('href') === '#' + current);
      });
    }
    ticking = false;
  }

  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* ── Scroll reveal ── */
  var revealables = document.querySelectorAll('.reveal');

  if (!('IntersectionObserver' in window) || reduceMotion) {
    revealables.forEach(function (el) { el.classList.add('is-visible'); });
  } else {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) { return; }
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: .08 });

    revealables.forEach(function (el, i) {
      el.style.transitionDelay = Math.min(i % 6, 5) * 55 + 'ms';
      revealObserver.observe(el);
    });
  }

  /* ── Animated stat counters ── */
  var counters = document.querySelectorAll('[data-count-to]');

  function runCounter(el) {
    var target   = parseFloat(el.getAttribute('data-count-to'));
    var suffix   = el.getAttribute('data-count-suffix') || '';
    var duration = 1500;
    var start    = null;

    function step(now) {
      if (start === null) { start = now; }
      var p = Math.min((now - start) / duration, 1);
      var eased = 1 - Math.pow(1 - p, 4);
      el.textContent = Math.round(target * eased).toLocaleString('en-US') + suffix;
      if (p < 1) { window.requestAnimationFrame(step); }
    }
    window.requestAnimationFrame(step);
  }

  if (counters.length && 'IntersectionObserver' in window && !reduceMotion) {
    var counterObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) { return; }
        runCounter(entry.target);
        counterObserver.unobserve(entry.target);
      });
    }, { threshold: .5 });
    counters.forEach(function (el) { counterObserver.observe(el); });
  }

  /* ── Avatar fallback ── */
  var avatar = document.querySelector('.avatar');
  var avatarFb = document.getElementById('avatar-fb');

  if (avatar && avatarFb) {
    avatar.addEventListener('error', function () {
      avatar.style.display = 'none';
      avatarFb.style.display = 'flex';
    });
    if (avatar.complete && avatar.naturalWidth === 0) {
      avatar.style.display = 'none';
      avatarFb.style.display = 'flex';
    }
  }

  /* ── Hero backdrop: token-graph diffusion ──
     A visual echo of Infinite Self-Attention. Tokens drift, edges form by
     proximity, and node brightness tracks eigenvector centrality obtained by
     one power-iteration step per frame over the proximity graph. */
  function initTokenGraph() {
    var canvas = document.getElementById('hero-canvas');
    if (!canvas || reduceMotion) { return; }

    var ctx = canvas.getContext('2d');
    if (!ctx) { return; }

    var LINK_DIST = 155;
    var VIOLET = [198, 49, 247];
    var CYAN   = [0, 231, 217];

    var width = 0, height = 0, nodes = [], centrality = [], t0 = 0;

    function build() {
      var count = Math.max(24, Math.min(62, Math.round(width * height / 16500)));
      nodes = [];
      for (var i = 0; i < count; i++) {
        nodes.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - .5) * .2,
          vy: (Math.random() - .5) * .2
        });
      }
      centrality = nodes.map(function () { return 1 / Math.sqrt(nodes.length); });
    }

    function resize() {
      var rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) { return; }
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      width  = rect.width;
      height = rect.height;
      canvas.width  = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
    }

    function mix(a, b, k) {
      return [
        Math.round(a[0] + (b[0] - a[0]) * k),
        Math.round(a[1] + (b[1] - a[1]) * k),
        Math.round(a[2] + (b[2] - a[2]) * k)
      ];
    }

    function frame(now) {
      if (!t0) { t0 = now; }
      var t = (now - t0) / 1000;

      // Diffusion focus point sweeping a Lissajous path
      var fx = width  * (.5 + .34 * Math.sin(t * .21));
      var fy = height * (.5 + .3  * Math.cos(t * .16));

      ctx.clearRect(0, 0, width, height);

      var n = nodes.length;
      var next = new Array(n).fill(0);

      // Drift, bounce off the edges
      for (var i = 0; i < n; i++) {
        var p = nodes[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > width)  { p.vx *= -1; p.x = Math.max(0, Math.min(width, p.x)); }
        if (p.y < 0 || p.y > height) { p.vy *= -1; p.y = Math.max(0, Math.min(height, p.y)); }
      }

      // Edges + one power-iteration step over the proximity graph
      ctx.lineWidth = 1;
      for (var a = 0; a < n; a++) {
        for (var b = a + 1; b < n; b++) {
          var dx = nodes[a].x - nodes[b].x;
          var dy = nodes[a].y - nodes[b].y;
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist > LINK_DIST) { continue; }

          var w = 1 - dist / LINK_DIST;
          next[a] += w * centrality[b];
          next[b] += w * centrality[a];

          ctx.strokeStyle = 'rgba(120, 170, 220, ' + (w * w * .17).toFixed(3) + ')';
          ctx.beginPath();
          ctx.moveTo(nodes[a].x, nodes[a].y);
          ctx.lineTo(nodes[b].x, nodes[b].y);
          ctx.stroke();
        }
      }

      // Normalize, then ease toward the new estimate so motion stays smooth
      var norm = Math.sqrt(next.reduce(function (s, v) { return s + v * v; }, 0));
      var peak = 0;
      for (var k = 0; k < n; k++) {
        var target = norm > 1e-6 ? next[k] / norm : 1 / Math.sqrt(n);
        centrality[k] += (target - centrality[k]) * .06;
        if (centrality[k] > peak) { peak = centrality[k]; }
      }
      if (peak < 1e-6) { peak = 1; }

      // Tokens, sized and coloured by centrality and proximity to the diffusion focus
      for (var m = 0; m < n; m++) {
        var node = nodes[m];
        var c = Math.pow(centrality[m] / peak, .8);
        var fd = Math.hypot(node.x - fx, node.y - fy);
        var glow = Math.max(0, 1 - fd / (LINK_DIST * 2.4));
        var heat = Math.min(1, c * .75 + glow * .6);
        var rgb = mix(VIOLET, CYAN, heat);
        var radius = 1.1 + c * 3.4 + glow * 1.7;

        if (heat > .55) {
          ctx.beginPath();
          ctx.fillStyle = 'rgba(' + rgb.join(',') + ',' + (heat * .1).toFixed(3) + ')';
          ctx.arc(node.x, node.y, radius * 4.2, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.beginPath();
        ctx.fillStyle = 'rgba(' + rgb.join(',') + ',' + (.3 + heat * .6).toFixed(3) + ')';
        ctx.arc(node.x, node.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      window.requestAnimationFrame(frame);
    }

    resize();
    if (!nodes.length) { return; }

    var resizeTimer = null;
    window.addEventListener('resize', function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 200);
    });

    window.requestAnimationFrame(frame);
  }

  initTokenGraph();

}());
