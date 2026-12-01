/* ============================================================
   SMOWKLY — Application logic
   Routing, catalog rendering, filters, search and UI behaviour.
   ============================================================ */
(function () {
  'use strict';

  var CONFIG = window.SMOWKLY_CONFIG;
  var Data = window.SmowklyData;
  var state = {
    products: [],
    source: '',
    route: 'home',
    query: '',
    category: '',
    size: '',
    price: '',
    sort: 'newest',
    slide: 0,
    lastFocus: null
  };
  var observed = new WeakSet();

  function $(selector, scope) {
    return (scope || document).querySelector(selector);
  }

  function $$(selector, scope) {
    return Array.prototype.slice.call((scope || document).querySelectorAll(selector));
  }

  function icon(id) {
    return '<svg aria-hidden="true"><use href="#i-' + id + '"></use></svg>';
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeUrl(value) {
    var url = String(value || '').trim();
    return /^(https?:|mailto:|tel:|data:image\/)/i.test(url) ? url : '';
  }

  /* ---------- Brand config injection ---------- */
  function applyConfig() {
    var brand = CONFIG.brand;
    var contact = CONFIG.contact;
    document.title = brand.name + ' | Premium Men’s & Women’s Clothing';

    $$('[data-brand-logo]').forEach(function (node) { node.textContent = brand.logoText || brand.name; });
    $$('[data-brand-tagline]').forEach(function (node) { node.textContent = brand.tagline; });
    $$('[data-footer-description]').forEach(function (node) { node.textContent = brand.description; });
    $$('[data-year]').forEach(function (node) { node.textContent = new Date().getFullYear(); });

    $('meta[name="description"]').setAttribute('content', brand.description);
    $('meta[property="og:title"]').setAttribute('content', document.title);
    $('meta[property="og:description"]').setAttribute('content', brand.shortTagline || brand.description);
    $('meta[property="og:image"]').setAttribute('content', CONFIG.images.hero || '');
    if (CONFIG.siteUrl) {
      $('link[rel="canonical"]').href = CONFIG.siteUrl;
      $('meta[property="og:url"]').setAttribute('content', CONFIG.siteUrl);
    }

    var images = CONFIG.images || {};
    var imageBindings = {
      '[data-hero-image]': images.hero,
      '[data-men-image]': images.menCategory,
      '[data-women-image]': images.womenCategory,
      '[data-about-image]': images.about
    };
    Object.keys(imageBindings).forEach(function (selector) {
      if (imageBindings[selector]) $(selector).src = imageBindings[selector];
    });

    if (CONFIG.images.logo) {
      $$('[data-logo-image]').forEach(function (node) {
        node.src = CONFIG.images.logo;
        node.alt = brand.name + ' logo';
      });
    } else {
      $$('.logo--image').forEach(function (node) { node.classList.remove('logo--image'); });
      $$('[data-logo-image]').forEach(function (node) { node.remove(); });
    }

    var email = contact.email || '';
    $$('[data-contact-email]').forEach(function (node) {
      node.textContent = email;
      node.href = 'mailto:' + email;
    });
    $$('[data-contact-email-button]').forEach(function (node) {
      node.href = 'mailto:' + email;
    });
    $$('[data-contact-phone]').forEach(function (node) {
      node.textContent = contact.phoneDisplay || '';
      node.href = 'tel:' + (contact.phoneDigits || '').replace(/\s/g, '');
    });
    $$('[data-contact-address]').forEach(function (node) { node.textContent = contact.address || ''; });
    $$('[data-contact-hours]').forEach(function (node) { node.textContent = contact.hours || ''; });
    $$('[data-mobile-meta]').forEach(function (node) {
      node.textContent = (contact.email || '') + '\n' + (contact.phoneDisplay || '');
    });

    var message = encodeURIComponent('Hi ' + brand.name + ', I have a question about your collection.');
    var whatsapp = contact.whatsappDigits
      ? 'https://wa.me/' + contact.whatsappDigits.replace(/\D/g, '') + '?text=' + message
      : '';
    $$('[data-whatsapp-link]').forEach(function (node) {
      if (whatsapp) node.href = whatsapp;
      else node.hidden = true;
    });

    var map = $('[data-map]');
    if (contact.googleMapEmbedUrl) {
      map.src = contact.googleMapEmbedUrl;
    } else {
      map.hidden = true;
      var note = document.createElement('div');
      note.className = 'map-placeholder';
      note.textContent = 'Add your Google Map embed link in CONFIG to show the map here.';
      map.parentNode.appendChild(note);
    }

    var social = CONFIG.social || {};
    $$('[data-social]').forEach(function (node) {
      var url = safeUrl(social[node.getAttribute('data-social')]);
      if (url) node.href = url;
      else node.hidden = true;
    });

    $$('[data-amazon-link]').forEach(function (node) { node.href = CONFIG.amazonStoreUrl; });

    var policies = CONFIG.policies || {};
    $$('[data-policy]').forEach(function (node) {
      var url = safeUrl(policies[node.getAttribute('data-policy')]);
      if (url) node.href = url;
      else node.removeAttribute('target');
    });

    renderTestimonials();
  }

  /* ---------- Testimonials ---------- */
  function renderTestimonials() {
    var list = CONFIG.testimonials || [];
    var track = $('#testimonial-track');
    var dots = $('#slider-dots');
    if (!list.length) {
      $('#reviews-title').closest('section').hidden = true;
      return;
    }

    track.innerHTML = list.map(function (item) {
      return '<div class="testimonial-slide">' +
        '<div class="testimonial-stars">' + '★'.repeat(Math.min(5, item.rating || 5)) + '</div>' +
        '<blockquote>“' + escapeHtml(item.quote) + '”</blockquote>' +
        '<p class="testimonial-author">' + escapeHtml(item.name) +
        '<span>' + escapeHtml(item.location || '') + '</span></p>' +
        '</div>';
    }).join('');

    dots.innerHTML = list.map(function (_, index) {
      return '<button class="slider-dot' + (index === 0 ? ' is-active' : '') +
        '" type="button" data-action="go-review" data-index="' + index +
        '" aria-label="Review ' + (index + 1) + '"></button>';
    }).join('');
  }

  function goToSlide(index) {
    var total = (CONFIG.testimonials || []).length;
    if (!total) return;
    state.slide = (index + total) % total;
    $('#testimonial-track').style.transform = 'translateX(-' + (state.slide * 100) + '%)';
    $$('.slider-dot').forEach(function (dot, dotIndex) {
      dot.classList.toggle('is-active', dotIndex === state.slide);
    });
  }

  /* ---------- Loading skeletons ---------- */
  function showSkeletons() {
    var markup = Array.from({ length: 8 }).map(function () {
      return '<div class="skeleton-card">' +
        '<div class="skeleton skeleton--media"></div>' +
        '<div class="skeleton skeleton--line short"></div>' +
        '<div class="skeleton skeleton--line"></div>' +
        '<div class="skeleton skeleton--button"></div>' +
        '</div>';
    }).join('');
    $('#featured-grid').innerHTML = markup;
    $('#catalog-grid').innerHTML = markup;
    $('#result-count').textContent = '—';
  }

  function emptyState(message) {
    return '<div class="empty-state"><h3>No products found</h3><p>' +
      escapeHtml(message || 'Try a different search or clear your filters.') + '</p></div>';
  }

  /* ---------- Product card ---------- */
  function productCard(product) {
    var first = safeUrl(product.images[0]) || Data.placeholderImage(product.name);
    var second = product.images[1] ? safeUrl(product.images[1]) : '';
    var badges = '';

    if (product.badge) {
      badges += '<span class="badge badge--gold">' + escapeHtml(product.badge) + '</span>';
    }
    if (product.discount > 0) {
      badges += '<span class="badge badge--discount">' + product.discount + '% off</span>';
    }

    return '<article class="product-card reveal">' +
      '<div class="product-card__media">' +
        '<img src="' + escapeHtml(first) + '" alt="' + escapeHtml(product.name) + '" loading="lazy" decoding="async" />' +
        (second ? '<img class="product-card__img--second" src="' + escapeHtml(second) + '" alt="' + escapeHtml(product.name) + ' alternate view" loading="lazy" decoding="async" />' : '') +
        (badges ? '<div class="product-card__badges">' + badges + '</div>' : '') +
        (!product.inStock ? '<div class="product-card__out">Out of stock</div>' : '') +
      '</div>' +
      '<div class="product-card__body">' +
        '<span class="product-card__category">' + escapeHtml(product.gender) + ' / ' + escapeHtml(product.category) + '</span>' +
        '<h3 class="product-card__name">' + escapeHtml(product.name) + '</h3>' +
        '<div class="product-card__price"><strong>' + Data.formatPrice(product.price) + '</strong>' +
          (product.discount > 0 ? '<s>' + Data.formatPrice(product.oldPrice) + '</s>' : '') +
        '</div>' +
        '<div class="product-card__actions">' +
          '<button class="btn btn--outline btn--sm" type="button" data-action="view" data-key="' + escapeHtml(product._key) + '">View Details</button>' +
          (product.inStock
            ? '<a class="btn btn--dark btn--sm" href="' + escapeHtml(safeUrl(product.amazonLink)) + '" target="_blank" rel="noopener noreferrer">Buy Now</a>'
            : '<span class="btn btn--outline btn--sm" style="pointer-events:none">Sold Out</span>') +
        '</div>' +
        '<p class="product-card__note">' + icon('bag') + ' Available on Amazon · redirected in a new tab</p>' +
      '</div>' +
    '</article>';
  }

  /* ---------- Catalog ---------- */
  function baseProducts() {
    if (state.route === 'men') {
      return state.products.filter(function (product) { return product.gender === 'men'; });
    }
    if (state.route === 'women') {
      return state.products.filter(function (product) { return product.gender === 'women'; });
    }
    if (state.route === 'new') {
      return state.products.filter(function (product) { return product.featured; });
    }
    return state.products.slice();
  }

  function populateFilters(base) {
    var categories = Array.from(new Set(base.map(function (p) { return p.category; }))).sort();
    var sizes = Array.from(new Set(base.reduce(function (all, p) { return all.concat(p.sizes); }, [])));
    var categorySelect = $('#filter-category');
    var sizeSelect = $('#filter-size');

    categorySelect.innerHTML = '<option value="">All categories</option>' + categories.map(function (value) {
      return '<option value="' + escapeHtml(value) + '">' + escapeHtml(value) + '</option>';
    }).join('');
    sizeSelect.innerHTML = '<option value="">All sizes</option>' + sizes.map(function (value) {
      return '<option value="' + escapeHtml(value) + '">' + escapeHtml(value) + '</option>';
    }).join('');

    if (categories.indexOf(state.category) === -1) state.category = '';
    if (sizes.indexOf(state.size) === -1) state.size = '';
    categorySelect.value = state.category;
    sizeSelect.value = state.size;
    $('#catalog-search').value = state.query;
    $('#sort-products').value = state.sort;
    $('#filter-price').value = state.price;
  }

  function filteredProducts(base) {
    var query = state.query.trim().toLowerCase();
    var result = base.filter(function (product) {
      if (state.category && product.category !== state.category) return false;
      if (state.size && product.sizes.indexOf(state.size) === -1) return false;
      if (state.price) {
        var range = state.price.split('-').map(Number);
        if (product.price < range[0] || product.price > range[1]) return false;
      }
      if (query) {
        var haystack = [product.name, product.category, product.description, product.fabric, product.gender].join(' ').toLowerCase();
        if (haystack.indexOf(query) === -1) return false;
      }
      return true;
    });

    if (state.sort === 'price-low') result.sort(function (a, b) { return a.price - b.price; });
    if (state.sort === 'price-high') result.sort(function (a, b) { return b.price - a.price; });
    return result;
  }

  function renderCatalog() {
    var base = baseProducts();
    populateFilters(base);
    var list = filteredProducts(base);
    $('#result-count').textContent = list.length;
    $('#clear-filters').hidden = !(state.category || state.size || state.price || state.query);
    $('#catalog-grid').innerHTML = list.length
      ? list.map(productCard).join('')
      : emptyState(state.query ? 'Nothing matches “' + state.query + '”.' : 'No products in this selection yet.');
    observeReveals();
  }

  function renderFeatured() {
    var list = state.products.filter(function (product) { return product.featured; }).slice(0, 8);
    $('#featured-grid').innerHTML = list.length
      ? list.map(productCard).join('')
      : emptyState('New pieces are on their way. Check back soon.');
    observeReveals();
  }

  /* ---------- Routing ---------- */
  function currentRoute() {
    var route = String(location.hash || '#/home').replace(/^#\/?/, '').split('?')[0];
    var valid = ['home', 'men', 'women', 'new', 'about', 'contact', 'all'];
    return valid.indexOf(route) > -1 ? route : 'home';
  }

  function applyRoute(initial) {
    var route = currentRoute();
    state.route = route;
    var isCatalog = ['men', 'women', 'new', 'all'].indexOf(route) > -1;

    $('#view-home').hidden = isCatalog;
    $('#view-catalog').hidden = !isCatalog;
    $('#site-header').classList.toggle('is-over-hero', !isCatalog);

    $$('[data-nav]').forEach(function (link) {
      link.classList.toggle('is-active', link.getAttribute('data-nav') === route);
    });
    closeMenu();

    var titles = {
      men: ['Men’s Collection', 'Considered staples, sharp silhouettes and comfortable everyday layers.'],
      women: ['Women’s Collection', 'Effortless elegance — pieces designed to move with your day.'],
      new: ['New Arrivals', 'The latest additions to the Smowkly wardrobe.'],
      all: [state.query ? 'Search Results' : 'All Products', state.query ? 'Results for “' + state.query + '”' : 'Explore the complete collection.']
    };
    if (isCatalog) {
      $('#catalog-title').textContent = titles[route][0];
      $('#catalog-intro').textContent = titles[route][1];
      if (state.products.length) renderCatalog();
    }

    if (!initial) scrollToTopInstant();
    if (route === 'about' || route === 'contact') {
      var target = document.getElementById(route);
      if (target) setTimeout(function () { target.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80);
    }
    observeReveals();
  }

  /* ---------- Reveal on scroll ---------- */
  function scrollToTopInstant() {
    var root = document.documentElement;
    var previous = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    window.scrollTo(0, 0);
    root.style.scrollBehavior = previous;
  }

  function observeReveals() {
    var nodes = $$('.reveal:not(.is-visible)').filter(function (node) { return !observed.has(node); });
    if (!('IntersectionObserver' in window)) {
      nodes.forEach(function (node) { node.classList.add('is-visible'); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    nodes.forEach(function (node) { observed.add(node); observer.observe(node); });
  }

  /* ---------- Menu / search / toast ---------- */
  function openMenu() {
    $('#mobile-panel').classList.add('is-open');
    $('#mobile-panel').setAttribute('aria-hidden', 'false');
    document.body.classList.add('menu-open');
    $('[data-action="open-menu"]').setAttribute('aria-expanded', 'true');
  }

  function closeMenu() {
    $('#mobile-panel').classList.remove('is-open');
    $('#mobile-panel').setAttribute('aria-hidden', 'true');
    document.body.classList.remove('menu-open');
    var toggle = $('[data-action="open-menu"]');
    if (toggle) toggle.setAttribute('aria-expanded', 'false');
  }

  function openSearch() {
    $('#search-overlay').classList.add('is-open');
    $('#search-overlay').setAttribute('aria-hidden', 'false');
    document.body.classList.add('menu-open');
    setTimeout(function () { $('#global-search').focus(); }, 120);
  }

  function closeSearch() {
    $('#search-overlay').classList.remove('is-open');
    $('#search-overlay').setAttribute('aria-hidden', 'true');
    document.body.classList.remove('menu-open');
  }

  var toastTimer;
  function toast(message) {
    var node = $('#toast');
    node.textContent = message;
    node.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { node.classList.remove('is-visible'); }, 2600);
  }

  /* ---------- Events ---------- */
  function bindEvents() {
    document.addEventListener('click', function (event) {
      var trigger = event.target.closest('[data-action]');
      if (!trigger) return;
      var action = trigger.getAttribute('data-action');

      if (action === 'open-menu') openMenu();
      if (action === 'close-menu') closeMenu();
      if (action === 'open-search') openSearch();
      if (action === 'close-search') closeSearch();
      if (action === 'prev-review') goToSlide(state.slide - 1);
      if (action === 'next-review') goToSlide(state.slide + 1);
      if (action === 'go-review') goToSlide(Number(trigger.getAttribute('data-index')));
      if (action === 'view') openModal(trigger.getAttribute('data-key'));
      if (action === 'close-modal') closeModal();
      if (action === 'thumb') selectThumb(Number(trigger.getAttribute('data-index')));
    });

    $$('#mobile-panel a').forEach(function (link) {
      link.addEventListener('click', closeMenu);
    });

    $('#back-to-top').addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    $('#global-search').addEventListener('keydown', function (event) {
      if (event.key === 'Enter') {
        state.query = this.value.trim();
        state.category = '';
        state.size = '';
        state.price = '';
        closeSearch();
        if (currentRoute() === 'all') applyRoute(false);
        else location.hash = '#/all';
      }
    });

    $('#catalog-search').addEventListener('input', function () {
      state.query = this.value.trim();
      if (state.route === 'all') $('#catalog-title').textContent = state.query ? 'Search Results' : 'All Products';
      renderCatalog();
    });

    ['#filter-category', '#filter-size', '#filter-price', '#sort-products'].forEach(function (selector) {
      $(selector).addEventListener('change', function () {
        var key = {
          '#filter-category': 'category',
          '#filter-size': 'size',
          '#filter-price': 'price',
          '#sort-products': 'sort'
        }[selector];
        state[key] = this.value;
        renderCatalog();
      });
    });

    $('#clear-filters').addEventListener('click', function () {
      state.query = '';
      state.category = '';
      state.size = '';
      state.price = '';
      state.sort = 'newest';
      renderCatalog();
    });

    $('#product-modal').addEventListener('click', function (event) {
      if (event.target === this) closeModal();
    });

    window.addEventListener('hashchange', function () { applyRoute(false); });

    var scrollTicking = false;
    function handleScroll() {
      var y = window.pageYOffset || window.scrollY || 0;
      $('#site-header').classList.toggle('is-scrolled', y > 40);
      $('#back-to-top').classList.toggle('is-visible', y > 700);
      scrollTicking = false;
    }
    window.addEventListener('scroll', function () {
      if (scrollTicking) return;
      scrollTicking = true;
      window.requestAnimationFrame(handleScroll);
    }, { passive: true });

    document.addEventListener('keydown', function (event) {
      var modal = $('#product-modal');
      if (event.key === 'Tab' && modal.classList.contains('is-open')) {
        var focusable = $$('#product-modal button, #product-modal a[href]').filter(function (node) {
          return !node.disabled && node.getClientRects().length > 0;
        });
        if (focusable.length) {
          var first = focusable[0];
          var last = focusable[focusable.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }
      }
      if (event.key !== 'Escape') return;
      closeMenu();
      closeSearch();
      closeModal();
    });

    document.addEventListener('error', function (event) {
      var image = event.target;
      if (image && image.tagName === 'IMG' && !image.dataset.fallbackApplied) {
        image.dataset.fallbackApplied = '1';
        image.src = Data.placeholderImage(image.alt || 'Smowkly');
      }
    }, true);

    if ((CONFIG.testimonials || []).length > 1) {
      setInterval(function () { goToSlide(state.slide + 1); }, 6500);
    }
  }

  /* ---------- Modal (implemented in step 5) ---------- */
  function openModal(key) {
    var product = state.products.find(function (item) { return item._key === key; });
    if (!product) return;
    state.lastFocus = document.activeElement;
    renderModal(product);
    $('#product-modal').classList.add('is-open');
    $('#product-modal').setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    $('.modal__close').focus();
  }

  function closeModal() {
    $('#product-modal').classList.remove('is-open');
    $('#product-modal').setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    if (state.lastFocus && state.lastFocus.focus) state.lastFocus.focus();
  }

  function renderModal(product) {
    var images = product.images.length ? product.images : [Data.placeholderImage(product.name)];
    $('#modal-image').src = safeUrl(images[0]);
    $('#modal-image').alt = product.name;
    $('#modal-thumbs').innerHTML = images.map(function (url, index) {
      return '<button class="modal__thumb' + (index === 0 ? ' is-active' : '') +
        '" type="button" data-action="thumb" data-index="' + index +
        '" aria-label="View image ' + (index + 1) + '"><img src="' + escapeHtml(safeUrl(url)) + '" alt="' + escapeHtml(product.name) + ' thumbnail ' + (index + 1) + '" /></button>';
    }).join('');

    var detail = function (label, value) {
      return value ? '<div class="detail-row"><span>' + label + '</span><span>' + escapeHtml(value) + '</span></div>' : '';
    };
    var chips = function (values) {
      return values.length ? '<div class="option-list">' + values.map(function (value) {
        return '<span class="option-chip">' + escapeHtml(value) + '</span>';
      }).join('') + '</div>' : '';
    };

    $('#modal-info').innerHTML =
      '<p class="modal__category">' + escapeHtml(product.gender) + ' / ' + escapeHtml(product.category) + '</p>' +
      '<h2 class="modal__title" id="modal-title">' + escapeHtml(product.name) + '</h2>' +
      '<div class="modal__price">' + Data.formatPrice(product.price) +
        (product.discount > 0 ? '<s>' + Data.formatPrice(product.oldPrice) + '</s><em>' + product.discount + '% off</em>' : '') +
      '</div>' +
      (product.description ? '<p class="modal__desc">' + escapeHtml(product.description) + '</p>' : '') +
      (product.highlights.length ? '<div class="detail-row"><span>Highlights</span><span><ul class="highlight-list">' +
        product.highlights.map(function (item) { return '<li>' + escapeHtml(item) + '</li>'; }).join('') +
        '</ul></span></div>' : '') +
      detail('Fabric', product.fabric) +
      detail('Fit', product.fit) +
      detail('Pattern', product.pattern) +
      detail('Sizes', product.sizes.join(', ')) +
      detail('Colors', product.colors.join(', ')) +
      detail('Care', product.care) +
      detail('Manufacturer', product.manufacturer) +
      detail('Net quantity', product.netQuantity) +
      detail('Country of origin', product.origin) +
      '<div class="modal__buy">' +
        '<span class="badge badge--gold">Available on Amazon</span>' +
        '<div style="height:14px"></div>' +
        (product.inStock
          ? '<a class="btn btn--dark btn--gold btn--block" href="' + escapeHtml(safeUrl(product.amazonLink)) + '" target="_blank" rel="noopener noreferrer">' + icon('bag') + ' Buy Now on Amazon</a>'
          : '<button class="btn btn--outline btn--block" type="button" disabled>Out of stock</button>') +
        '<p class="modal__fine">' + icon('shield') + ' You will be redirected to our official Amazon store.</p>' +
      '</div>';
  }

  function selectThumb(index) {
    var buttons = $$('#modal-thumbs .modal__thumb');
    if (!buttons.length) return;
    var active = Math.max(0, Math.min(index, buttons.length - 1));
    var image = buttons[active].querySelector('img');
    $('#modal-image').src = image.src;
    $('#modal-image').alt = image.alt;
    buttons.forEach(function (button, buttonIndex) {
      button.classList.toggle('is-active', buttonIndex === active);
    });
  }

  /* ---------- Boot ---------- */
  async function boot() {
    applyConfig();
    bindEvents();
    showSkeletons();
    applyRoute(true);
    observeReveals();

    try {
      var result = await Data.load();
      state.products = result.products.map(function (product, index) {
        product._key = String(index);
        return product;
      });
      state.source = result.source;
      renderFeatured();
      renderCatalog();
      applyRoute(true);
      console.info('[Smowkly] Loaded ' + state.products.length + ' products from ' + result.source + '.');
    } catch (error) {
      console.error('[Smowkly] Could not load products.', error);
      $('#featured-grid').innerHTML = emptyState('The catalog is temporarily unavailable.');
      $('#catalog-grid').innerHTML = emptyState('The catalog is temporarily unavailable.');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
