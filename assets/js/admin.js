/* ============================================================
   SMOWKLY — Admin Studio
   Saves products in this browser and exports CSV in the exact
   Google Sheet column order. No server, no dependencies.
   ============================================================ */
(function () {
  'use strict';

  var Data = window.SmowklyData;
  var CONFIG = window.SMOWKLY_CONFIG;
  var Cloud = window.SmowklyCloud;
  var STORAGE_KEY = 'smowkly_admin_products_v1';
  var FIELDS = [
    'id', 'name', 'gender', 'category', 'price', 'old_price',
    'image1', 'image2', 'image3', 'image4',
    'description', 'fabric', 'fit', 'pattern', 'sizes', 'colors',
    'care', 'highlights', 'origin', 'manufacturer', 'net_quantity',
    'badge', 'featured', 'in_stock', 'amazon_link'
  ];
  var state = { products: [], editingId: null };
  var toastTimer;

  function $(selector) {
    return document.querySelector(selector);
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function toast(message) {
    var node = $('#admin-toast');
    node.textContent = message;
    node.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { node.classList.remove('is-visible'); }, 3000);
  }

  function csvEscape(value) {
    var text = String(value == null ? '' : value);
    return /[",\n\r]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
  }

  function rowToCsv(row) {
    return FIELDS.map(function (field) { return csvEscape(row[field] || ''); }).join(',');
  }

  function fullCsv() {
    return [FIELDS.join(',')].concat(state.products.map(rowToCsv)).join('\n');
  }

  function readForm() {
    var form = $('#product-form');
    var data = {};
    FIELDS.forEach(function (field) {
      var input = form.elements.namedItem(field);
      data[field] = input ? String(input.value || '').trim() : '';
    });
    data.highlights = data.highlights.split(/[\n,]+/).map(function (item) {
      return item.trim();
    }).filter(Boolean).join(',');
    data.price = data.price.replace(/[^0-9.]/g, '');
    data.old_price = data.old_price.replace(/[^0-9.]/g, '');
    data.amazon_link = normalizeUrl(data.amazon_link);
    return data;
  }

  function normalizeUrl(value) {
    var url = String(value || '').trim();
    if (!url) return '';
    if (!/^https?:\/\//i.test(url)) url = 'https://' + url.replace(/^\/+/, '');
    return url;
  }

  function isValidUrl(value) {
    if (!value) return true;
    try {
      var parsed = new URL(value);
      return /^https?:$/.test(parsed.protocol) && parsed.hostname.indexOf('.') > -1;
    } catch (error) {
      return false;
    }
  }

  function fillForm(row) {
    var form = $('#product-form');
    FIELDS.forEach(function (field) {
      var input = form.elements.namedItem(field);
      if (!input) return;
      if (field === 'highlights') input.value = String(row[field] || '').split(',').join('\n');
      else input.value = row[field] || '';
    });
    $$('.is-invalid').forEach(function (node) { node.classList.remove('is-invalid'); });
    updatePreview();
  }

  function $$(selector) {
    return Array.prototype.slice.call(document.querySelectorAll(selector));
  }

  function validate(data) {
    var valid = true;
    ['id', 'name', 'price'].forEach(function (field) {
      var input = $('#product-form').elements.namedItem(field);
      var invalid = !data[field] || (field === 'price' && Number(data.price) <= 0);
      input.classList.toggle('is-invalid', invalid);
      if (invalid) valid = false;
    });

    var linkInput = $('#product-form').elements.namedItem('amazon_link');
    var badLink = Boolean(data.amazon_link) && !isValidUrl(data.amazon_link);
    if (linkInput) linkInput.classList.toggle('is-invalid', badLink);
    if (badLink) valid = false;

    return valid;
  }

  function cloudEnabled() {
    return Boolean(Cloud && Cloud.isConfigured && Cloud.isConfigured());
  }

  function updateCloudStatus() {
    var node = $('#cloud-status');
    if (!node) return;
    if (cloudEnabled()) {
      node.textContent = 'Connected to Firebase — every change you save goes live on the website for all customers.';
      node.classList.add('cloud-status--online');
    } else {
      node.textContent = 'Firebase not configured. Add your Firebase keys in config.js to publish live. For now products stay in this browser.';
      node.classList.remove('cloud-status--online');
    }
  }

  function loadLocal() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      state.products = Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      state.products = [];
    }
  }

  async function loadSaved() {
    loadLocal();

    if (!cloudEnabled()) {
      updateCloudStatus();
      return;
    }

    try {
      var remote = await Cloud.fetchProducts();
      remote = Array.isArray(remote) ? remote : [];

      if (remote.length) {
        state.products = remote;
        persistLocal();
      } else if (state.products.length) {
        // First-time setup: push the products already saved in this browser
        // up to Firebase so they instantly appear on the live website.
        await Cloud.saveAll(state.products);
        toast('Published ' + state.products.length + ' saved products to the website.');
      }
      updateCloudStatus();
    } catch (error) {
      console.warn('[Smowkly] Could not load products from Firebase.', error);
      updateCloudStatus();
      toast('Firebase unreachable — showing this browser\u2019s copy. Check your config and rules.');
    }
  }

  function persistLocal() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.products));
    } catch (error) {
      toast('Browser storage is full — export a CSV backup now.');
    }
  }

  function persist() {
    persistLocal();
  }

  function renderList() {
    var list = $('#saved-list');
    $('#saved-count').textContent = state.products.length + ' saved';
    $('#list-count').textContent = state.products.length + ' rows';

    if (!state.products.length) {
      list.innerHTML = '<p class="empty-saved">No products saved yet. Fill the form and click Save product.</p>';
      return;
    }

    list.innerHTML = state.products.map(function (product) {
      var linkNote = product.amazon_link
        ? '<span class="saved-row__link">Amazon link set</span>'
        : '<span class="saved-row__link saved-row__link--empty">No Amazon link — uses store link</span>';
      return '<div class="saved-row">' +
        '<div class="saved-row__info"><strong>' + escapeHtml(product.name || product.id) + '</strong>' +
        '<span>' + escapeHtml(product.id) + ' · ' + Data.formatPrice(Number(product.price) || 0) + '</span>' +
        linkNote + '</div>' +
        '<div class="saved-row__actions">' +
          '<button class="link-button" type="button" data-edit="' + escapeHtml(product.id) + '">Edit</button>' +
          '<button class="link-button link-button--danger" type="button" data-delete="' + escapeHtml(product.id) + '">Delete</button>' +
        '</div></div>';
    }).join('');
  }

  function updateEditUI() {
    var editing = Boolean(state.editingId);
    $('#save-button').textContent = editing ? 'Update product' : 'Save product';
    $('#cancel-edit').hidden = !editing;
  }

  function previewImage(value) {
    var url = Data.convertGoogleDriveUrl(value);
    return /^(https?:|data:image\/)/i.test(url) ? url : Data.placeholderImage('Your product');
  }

  function updatePreview() {
    var data = readForm();
    var price = Number(data.price) || 0;
    var oldPrice = Number(data.old_price) || 0;
    var discount = oldPrice > price ? Math.round(((oldPrice - price) / oldPrice) * 100) : 0;

    var image = $('#preview-image');
    image.dataset.fallbackApplied = '';
    image.src = previewImage(data.image1);
    $('#preview-name').textContent = data.name || 'Your product name';
    $('#preview-category').textContent = (data.gender || 'men') + ' / ' + (data.category || 'Apparel');
    $('#preview-price').textContent = Data.formatPrice(price);
    $('#preview-old-price').textContent = discount ? Data.formatPrice(oldPrice) : '';
    $('#preview-discount').textContent = discount ? discount + '% off' : '';

    var badges = '';
    if (data.badge) badges += '<span class="badge badge--gold">' + escapeHtml(data.badge) + '</span>';
    if (discount) badges += '<span class="badge badge--discount">' + discount + '% off</span>';
    $('#preview-badges').innerHTML = badges;

    var details = [
      ['Fabric', data.fabric], ['Fit', data.fit], ['Pattern', data.pattern],
      ['Sizes', data.sizes], ['Colors', data.colors], ['Care', data.care],
      ['Highlights', data.highlights.split(',').join(' · ')],
      ['Manufacturer', data.manufacturer], ['Net quantity', data.net_quantity],
      ['Country of origin', data.origin]
    ].filter(function (item) { return item[1]; });
    $('#preview-details').innerHTML = details.map(function (item) {
      return '<li><strong>' + escapeHtml(item[0]) + ':</strong> ' + escapeHtml(item[1]) + '</li>';
    }).join('');

    $('#preview-thumbs').innerHTML = ['image1', 'image2', 'image3', 'image4'].map(function (field) {
      if (!data[field]) return '';
      return '<img src="' + escapeHtml(previewImage(data[field])) + '" alt="Product image preview" />';
    }).join('');
  }

  function download(filename, content, type) {
    var blob = new Blob([content], { type: type || 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function copy(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        toast('Copied to clipboard.');
      }).catch(function () { fallbackCopy(text); });
    } else {
      fallbackCopy(text);
    }
  }

  function fallbackCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand('copy');
      toast('Copied to clipboard.');
    } catch (error) {
      toast('Copy failed — use Download CSV instead.');
    }
    area.remove();
  }

  function bindEvents() {
    var form = $('#product-form');

    form.addEventListener('input', updatePreview);
    form.addEventListener('change', updatePreview);

    form.addEventListener('submit', async function (event) {
      event.preventDefault();
      var data = readForm();
      if (!validate(data)) {
        toast('Add the product ID, name, a valid price and a valid Amazon link (https://...).');
        return;
      }
      if (!data.amazon_link && !window.confirm('No Amazon link entered for this product. Its Buy Now button will use the main Amazon store link. Continue?')) {
        return;
      }

      var editingId = state.editingId;
      var isUpdate = state.products.findIndex(function (item) { return item.id === editingId; }) > -1;
      var editIndex = state.products.findIndex(function (item) { return item.id === editingId; });
      if (editIndex > -1) {
        state.products[editIndex] = data;
      } else {
        var duplicate = state.products.findIndex(function (item) { return item.id === data.id; });
        if (duplicate > -1) {
          if (!window.confirm('A product with this ID already exists. Replace it?')) return;
          state.products[duplicate] = data;
          isUpdate = true;
        } else {
          state.products.push(data);
        }
      }

      state.editingId = null;
      updateEditUI();
      persist();
      renderList();

      var action = isUpdate ? 'updated' : 'saved';
      if (cloudEnabled()) {
        var button = $('#save-button');
        button.disabled = true;
        try {
          await Cloud.saveProduct(data);
          if (editingId && editingId !== data.id) {
            await Cloud.deleteProduct(editingId);
          }
          toast('Product ' + action + ' and live on the website.');
        } catch (error) {
          console.error('[Smowkly] Could not publish product.', error);
          toast('Saved in this browser, but publishing to the website failed.');
        } finally {
          button.disabled = false;
        }
      } else {
        toast('Product ' + action + ' in this browser. Add Firebase keys to publish live.');
      }
    });

    $('#saved-list').addEventListener('click', function (event) {
      var editButton = event.target.closest('[data-edit]');
      var deleteButton = event.target.closest('[data-delete]');
      if (editButton) {
        var id = editButton.getAttribute('data-edit');
        var product = state.products.find(function (item) { return item.id === id; });
        if (!product) return;
        state.editingId = id;
        fillForm(product);
        updateEditUI();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        toast('Editing ' + product.name + '.');
      }
      if (deleteButton) {
        var deleteId = deleteButton.getAttribute('data-delete');
        if (!window.confirm('Delete this product? It will be removed from the website too.')) return;
        state.products = state.products.filter(function (item) { return item.id !== deleteId; });
        if (state.editingId === deleteId) {
          state.editingId = null;
          updateEditUI();
        }
        persist();
        renderList();
        if (cloudEnabled()) {
          Cloud.deleteProduct(deleteId).then(function () {
            toast('Product deleted from the website.');
          }).catch(function (error) {
            console.error('[Smowkly] Could not delete product from Firebase.', error);
            toast('Removed here, but deleting from the website failed.');
          });
        } else {
          toast('Product removed from this browser.');
        }
      }
    });

    $('#reset-button').addEventListener('click', function () {
      form.reset();
      state.editingId = null;
      updateEditUI();
      $$('.is-invalid').forEach(function (node) { node.classList.remove('is-invalid'); });
      updatePreview();
    });

    $('#cancel-edit').addEventListener('click', function () {
      state.editingId = null;
      updateEditUI();
      form.reset();
      updatePreview();
    });

    $('#download-csv').addEventListener('click', function () {
      if (!state.products.length) {
        toast('Save at least one product first.');
        return;
      }
      download('smowkly-products.csv', fullCsv());
      toast('CSV downloaded — paste these rows into your Google Sheet.');
    });

    $('#copy-csv').addEventListener('click', function () {
      if (!state.products.length) {
        toast('Save at least one product first.');
        return;
      }
      copy(fullCsv());
    });

    $('#copy-row').addEventListener('click', function () {
      var data = readForm();
      if (!data.name) {
        toast('Fill the product name first.');
        return;
      }
      copy(rowToCsv(data));
    });

    $('#export-json').addEventListener('click', function () {
      download('smowkly-admin-backup.json', JSON.stringify(state.products, null, 2), 'application/json');
      toast('Backup downloaded.');
    });

    $('#import-json').addEventListener('change', function (event) {
      var file = event.target.files && event.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = async function () {
        try {
          var incoming = JSON.parse(reader.result);
          if (!Array.isArray(incoming)) throw new Error('Expected a list of products');
          incoming.forEach(function (product) {
            var index = state.products.findIndex(function (item) { return item.id === product.id; });
            if (index > -1) state.products[index] = product;
            else state.products.push(product);
          });
          persist();
          renderList();

          if (cloudEnabled()) {
            await Cloud.saveAll(incoming);
            toast('Imported ' + incoming.length + ' products and published them live.');
          } else {
            toast('Imported ' + incoming.length + ' products into this browser.');
          }
        } catch (error) {
          console.error('[Smowkly] Import failed.', error);
          toast('Invalid backup file.');
        }
      };
      reader.readAsText(file);
      event.target.value = '';
    });

    document.addEventListener('error', function (event) {
      var image = event.target;
      if (image && image.tagName === 'IMG' && !image.dataset.fallbackApplied) {
        image.dataset.fallbackApplied = '1';
        image.src = Data.placeholderImage(image.alt || 'Smowkly');
      }
    }, true);
  }

  async function boot() {
    $$('[data-brand-logo]').forEach(function (node) {
      node.textContent = CONFIG.brand.logoText || CONFIG.brand.name;
    });
    if (CONFIG.images.logo) {
      $$('[data-logo-image]').forEach(function (node) {
        node.src = CONFIG.images.logo;
        node.alt = CONFIG.brand.name + ' logo';
      });
    }
    bindEvents();
    updateEditUI();
    updatePreview();
    updateCloudStatus();
    renderList();
    await loadSaved();
    renderList();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
