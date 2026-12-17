/* Grainley Foods site behaviour: search, wishlist, menu, gallery, variants, shop filters */
(function () {
  var ROOT = document.documentElement.getAttribute('data-root') || '';
  var CAT = window.GRAINLEY_CATALOG || [];
  // small image copies: t/ for thumbnails, card/ for combo product cards
  function thumb(u) { return String(u).replace(/assets\/(packs|combos)\/([^\/]+)$/, 'assets/$1/t/$2'); }
  function cardImg(u) { return String(u).replace(/assets\/combos\/([^\/]+)$/, 'assets/combos/card/$1'); }
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  // ---------- storage (wishlist lives only in this browser) ----------
  var store = {
    get: function () { try { var v = JSON.parse(localStorage.getItem('grainley-wishlist') || '[]'); return Array.isArray(v) ? v.filter(function (x, i) { return typeof x === 'string' && v.indexOf(x) === i; }) : []; } catch (e) { return []; } },
    set: function (v) { try { localStorage.setItem('grainley-wishlist', JSON.stringify(v)); } catch (e) {} }
  };
  function toast(msg) {
    var t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }
  function refreshWish() {
    var list = store.get();
    $$('.wish').forEach(function (b) { b.setAttribute('aria-pressed', list.indexOf(b.dataset.id) > -1 ? 'true' : 'false'); });
    $$('.wish-count').forEach(function (c) { c.textContent = list.length; c.style.display = list.length ? 'block' : 'none'; });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.wish'); if (!b) return;
    e.preventDefault();
    var list = store.get(), id = b.dataset.id, i = list.indexOf(id);
    if (i > -1) { list.splice(i, 1); toast('Removed from wishlist'); } else { list.push(id); toast('Saved to your wishlist'); }
    store.set(list); refreshWish();
    document.dispatchEvent(new CustomEvent('wishlist-change', { detail: list }));
    if (document.body.dataset.page === 'wishlist') renderWishlist();
  });

  // ---------- account forms: never submit before the login system is ready ----------
  $$('#login-form,#signup-form,#profile-form').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (window.__authReady) return;
      var out = $('.form-msg', f); if (out) { out.textContent = 'Still connecting to your account. Please check your internet and try again in a moment.'; out.className = 'form-msg err'; out.hidden = false; }
    });
  });

  // ---------- mobile menu ----------
  var mt = $('.menu-toggle');
  if (mt) mt.addEventListener('click', function () { var n = $('nav.main'); var o = n.classList.toggle('open'); mt.setAttribute('aria-expanded', o); });
  document.addEventListener('keydown', function (e) { var n = $('nav.main'); if (e.key === 'Escape' && n && n.classList.contains('open')) { n.classList.remove('open'); if (mt) { mt.setAttribute('aria-expanded', 'false'); mt.focus(); } } });

  // ---------- search ----------
  $$('.search').forEach(function (form) {
    var input = $('input', form), box = $('.results', form), sel = -1;
    function render(q) {
      q = q.trim().toLowerCase();
      if (!q) { box.style.display = 'none'; return; }
      var words = q.split(/\s+/);
      var all = CAT.filter(function (p) { var h = (p.name + ' ' + p.keywords).toLowerCase(); return words.every(function (w) { return h.indexOf(w) > -1; }); }), hits = all.slice(0, 8);
      box.innerHTML = hits.length ? hits.map(function (p) {
        return '<a href="' + ROOT + p.url + '"><img src="' + ROOT + thumb(p.img) + '" alt="" loading="lazy"><span><b>' + p.name + '</b><small>' + p.sub + ' · from ₹' + p.price + '</small></span></a>';
      }).join('') + (all.length > 8 ? '<a class="see-all" href="' + ROOT + 'shop.html?q=' + encodeURIComponent(q) + '"><span><b>See all ' + all.length + ' results</b></span></a>' : '') : '<a href="' + ROOT + 'shop.html"><span><b>No match for “' + esc(q) + '”</b><small>Browse all products</small></span></a>';
      box.style.display = 'block'; sel = -1;
    }
    input.addEventListener('input', function () { render(input.value); });
    input.addEventListener('keydown', function (e) {
      var items = $$('a', box); if (!items.length) return;
      if (e.key === 'ArrowDown') { sel = Math.min(sel + 1, items.length - 1); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { sel = Math.max(sel - 1, 0); e.preventDefault(); }
      else if (e.key === 'Escape') { box.style.display = 'none'; return; }
      else return;
      items.forEach(function (a, i) { a.classList.toggle('on', i === sel); });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault(); var on = $('a.on', box), q = input.value.trim();
      if (on) location.href = on.href; else location.href = ROOT + 'shop.html' + (q ? '?q=' + encodeURIComponent(q) : '');
    });
    document.addEventListener('click', function (e) { if (!form.contains(e.target)) box.style.display = 'none'; });
    form.addEventListener('focusout', function (e) { if (!form.contains(e.relatedTarget)) box.style.display = 'none'; });
  });

  // ---------- product gallery + lightbox ----------
  var main = $('.gallery .main img');
  if (main) {
    $$('.thumbs button').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('.thumbs button').forEach(function (x) { x.setAttribute('aria-current', 'false'); });
        b.setAttribute('aria-current', 'true');
        main.src = b.dataset.src; main.alt = b.dataset.alt || main.alt;
        main.classList.toggle('photo', b.dataset.kind === 'photo');
      });
    });
    var lb = $('.lb');
    $('.gallery .main').addEventListener('click', function () { $('img', lb).src = main.src; lb.classList.add('open'); });
    lb.addEventListener('click', function (e) { if (e.target.tagName !== 'IMG') lb.classList.remove('open'); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') lb.classList.remove('open'); });
  }


  function esc(v) { return String(v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // ---------- image fallback ----------
  document.addEventListener('error', function (e) { var i = e.target; if (i.tagName !== 'IMG' || i.dataset.fb) return; i.dataset.fb = 1; var u = i.src; setTimeout(function () { i.src = u + (u.indexOf('?') > -1 ? '&' : '?') + 'r=1'; i.onerror = function () { i.onerror = null; i.src = ROOT + 'assets/img/logo.webp'; i.classList.add('img-fb'); }; }, 800); }, true);

  // ---------- cart (stored in this browser; synced to the account when logged in) ----------
  var ITEMS = window.GRAINLEY_ITEMS || {}, TAG = window.GRAINLEY_TAG || '';
  var cartStore = {
    get: function () { try { var c = JSON.parse(localStorage.getItem('grainley-cart') || '{}'), out = {}, known = window.GRAINLEY_ITEMS || null; if (!c || typeof c !== 'object' || Array.isArray(c)) return {}; Object.keys(c).forEach(function (a) { var q = Math.floor(Number(c[a])); if (/^[A-Z0-9]{10}$/.test(a) && q > 0 && (!known || known[a])) out[a] = Math.min(q, 20); }); return out; } catch (e) { return {}; } },
    set: function (v) { try { localStorage.setItem('grainley-cart', JSON.stringify(v)); } catch (e) {} document.dispatchEvent(new CustomEvent('cart-change', { detail: v })); }
  };
  window.GrainleyCart = cartStore;
  function cartCount(c) { return Object.keys(c).reduce(function (n, k) { return n + (c[k] || 0); }, 0); }
  function refreshCart() {
    var n = cartCount(cartStore.get());
    $$('.cart-count').forEach(function (el) { el.textContent = n; el.style.display = n ? 'block' : 'none'; });
    if (document.body.dataset.page === 'cart') renderCart();
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.add-cart'); if (!b) return;
    e.preventDefault();
    var a = b.dataset.asin, c = cartStore.get(); if (!ITEMS[a]) return;
    c[a] = Math.min((c[a] || 0) + 1, 20); cartStore.set(c); refreshCart();
    toast(ITEMS[a].name + ' added to cart');
    b.classList.add('added'); setTimeout(function () { b.classList.remove('added'); }, 900);
  });
  function inr(n) { return '₹' + Math.round(n).toLocaleString('en-IN'); }
  function checkoutUrl(c) {
    var q = ['AssociateTag=' + encodeURIComponent(TAG)], i = 1;
    Object.keys(c).forEach(function (a) { if (c[a] > 0) { q.push('ASIN.' + i + '=' + a, 'Quantity.' + i + '=' + c[a]); i++; } });
    return 'https://www.amazon.in/gp/aws/cart/add.html?' + q.join('&');
  }
  function renderCart() {
    var c = cartStore.get(), keys = Object.keys(c).filter(function (a) { return ITEMS[a] && c[a] > 0; });
    $('#cart-empty').hidden = keys.length > 0; $('#cart-full').hidden = keys.length === 0;
    var total = 0, qty = 0;
    $('#cart-lines').innerHTML = keys.map(function (a) {
      var it = ITEMS[a], q = c[a]; total += it.price * q; qty += q;
      return '<div class="cart-line"><a class="cl-img" href="' + ROOT + it.url + '" style="--bg:' + it.bg + '"><img src="' + ROOT + thumb(it.img) + '" alt=""></a>' +
        '<div class="cl-info"><a href="' + ROOT + it.url + '"><b>' + it.name + '</b></a><span>' + it.v + '</span><span class="cl-unit">' + inr(it.price) + ' each</span></div>' +
        '<div class="qty" data-asin="' + a + '"><button data-d="-1" aria-label="Decrease quantity">−</button><span aria-live="polite">' + q + '</span><button data-d="1" aria-label="Increase quantity">+</button></div>' +
        '<div class="cl-price">' + inr(it.price * q) + '<button class="linkbtn rm" data-asin="' + a + '">Remove</button></div></div>';
    }).join('');
    $('#cart-qty').textContent = qty; $('#cart-total').textContent = inr(total);
    $('#checkout').href = checkoutUrl(c);
  }
  if (document.body.dataset.page === 'cart') {
    $('#cart-lines').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var c = cartStore.get();
      if (b.classList.contains('rm')) { delete c[b.dataset.asin]; }
      else { var a = b.parentNode.dataset.asin; c[a] = Math.max(0, Math.min(20, (c[a] || 0) + (+b.dataset.d))); if (!c[a]) delete c[a]; }
      cartStore.set(c); refreshCart();
    });
    $('#cart-clear').addEventListener('click', function () { if (window.confirm('Remove everything from your cart?')) { cartStore.set({}); refreshCart(); } });
  }
  document.addEventListener('cart-refresh', refreshCart);

  // ---------- variants (single / pack of 2) ----------
  $$('.variant').forEach(function (v) {
    v.addEventListener('click', function () {
      $$('.variant').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
      v.setAttribute('aria-pressed', 'true');
      var a = $('.buy-amz'); a.href = v.dataset.url;
      var p = $('.buy-price'); if (p) p.textContent = '₹' + v.dataset.price;
      var m = $('.main-add'); if (m && v.dataset.asin) m.dataset.asin = v.dataset.asin;
    });
  });

  // ---------- shop filters ----------
  if (document.body.dataset.page === 'shop') {
    var grid = $('.grid-cards'), cards = $$('.card', grid), chips = $$('.chip'), sortSel = $('#sort');
    var params = new URLSearchParams(location.search), current = (params.get('cat') || 'all').toLowerCase(), query = (params.get('q') || '').trim().toLowerCase();
    if (!chips.some(function (c) { return c.dataset.cat === current; })) current = 'all';
    var qWords = query ? query.split(/\s+/) : [], qHit = {};
    CAT.forEach(function (p) { var h = (p.name + ' ' + p.keywords).toLowerCase(); if (qWords.every(function (w) { return h.indexOf(w) > -1; })) qHit[p.url.split('/').pop()] = 1; });
    var si = $('.search input'); if (si && query) si.value = params.get('q');
    function apply() {
      chips.forEach(function (c) { c.setAttribute('aria-pressed', c.dataset.cat === current ? 'true' : 'false'); });
      var shown = 0;
      cards.forEach(function (c) { var link = $('a[href]', c), file = link ? link.getAttribute('href').split('/').pop() : '';
        var ok = (current === 'all' || c.dataset.cat.split(' ').indexOf(current) > -1) && (!query || qHit[file]); c.style.display = ok ? '' : 'none'; if (ok) shown++; });
      $('.count-shown').textContent = shown + (shown === 1 ? ' product' : ' products');
      var h = $('.cat-title'); if (h) h.textContent = query ? (shown ? 'Results for “' + params.get('q').trim() + '”' : 'No products match “' + params.get('q').trim() + '”') : (chips.filter(function (c) { return c.dataset.cat === current; })[0] || chips[0]).dataset.title;
    }
    chips.forEach(function (c) { c.addEventListener('click', function () { current = c.dataset.cat; query = ''; history.replaceState(null, '', current === 'all' ? 'shop.html' : 'shop.html?cat=' + current); apply(); }); });
    sortSel.addEventListener('change', function () {
      var v = sortSel.value;
      cards.sort(function (a, b) {
        if (v === 'low') return a.dataset.price - b.dataset.price;
        if (v === 'high') return b.dataset.price - a.dataset.price;
        if (v === 'name') return a.dataset.name.localeCompare(b.dataset.name);
        return a.dataset.order - b.dataset.order;
      }).forEach(function (c) { grid.appendChild(c); });
    });
    apply();
  }

  // ---------- wishlist page ----------
  function renderWishlist() {
    var list = store.get(), grid = $('#wish-grid'), empty = $('#wish-empty');
    var items = list.map(function (id) { return CAT.filter(function (p) { return p.id === id; })[0]; }).filter(Boolean);
    empty.style.display = items.length ? 'none' : 'block';
    grid.innerHTML = items.map(function (p) {
      return '<article class="card"><button class="wish" data-id="' + p.id + '" aria-label="Remove ' + p.name + ' from wishlist" aria-pressed="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s-7.5-4.6-9.5-9.2C1 8.4 3.3 5 6.8 5c2 0 3.6 1.1 5.2 3 1.6-1.9 3.2-3 5.2-3C20.7 5 23 8.4 21.5 11.8 19.5 16.4 12 21 12 21z"/></svg></button>' +
        '<a class="media" href="' + ROOT + p.url + '" style="--bg:' + p.bg + '"><img src="' + ROOT + cardImg(p.img) + '" alt="' + p.name + '" loading="lazy"></a>' +
        '<div class="body"><span class="tier">' + p.sub + '</span><h3><a href="' + ROOT + p.url + '">' + p.name + '</a></h3>' +
        '<div class="row"><div class="price">₹' + p.price + '<small>on Amazon</small></div><a class="btn btn-amz" href="' + p.amazon + '" target="_blank" rel="noopener">Buy on Amazon</a></div></div></article>';
    }).join('');
  }
  if (document.body.dataset.page === 'wishlist') renderWishlist();

  // ---------- contact form → Formspree ----------
  var cf = $('#contact-form');
  if (cf) cf.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = new FormData(cf), msg = cf.querySelector('.cform-msg'), btn = cf.querySelector('button[type=submit]');
    f.append('_subject', 'Website enquiry: ' + f.get('topic'));
    btn.disabled = true; msg.textContent = 'Sending…';
    fetch(cf.action, { method: 'POST', body: f, headers: { Accept: 'application/json' } })
      .then(function (r) { if (!r.ok) throw 0;
        cf.reset(); msg.textContent = 'Thanks! Your message is sent. We\'ll reply within one working day.'; })
      .catch(function () {
        msg.innerHTML = 'Sorry, that didn\'t go through. Please email us at <a href="mailto:wecare@grainleyfoods.com">wecare@grainleyfoods.com</a>.'; })
      .then(function () { btn.disabled = false; });
  });

  document.addEventListener('wishlist-refresh', function () { refreshWish(); if (document.body.dataset.page === 'wishlist') renderWishlist(); });
  refreshWish();
  refreshCart();
  var y = $('#year'); if (y) y.textContent = new Date().getFullYear();
})();
