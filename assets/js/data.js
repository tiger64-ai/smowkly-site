/* ============================================================
   SMOWKLY — Product data layer
   Google Sheet (published CSV) -> native CSV parser -> products.
   Falls back to products.json, then to an embedded local copy.
   ============================================================ */
(function () {
  'use strict';

  var CONFIG = window.SMOWKLY_CONFIG;

  function parseCsv(text) {
    var rows = [];
    var row = [];
    var field = '';
    var inQuotes = false;
    var source = String(text || '').replace(/^\uFEFF/, '');

    for (var i = 0; i < source.length; i++) {
      var char = source.charAt(i);

      if (inQuotes) {
        if (char === '"') {
          if (source.charAt(i + 1) === '"') {
            field += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          field += char;
        }
      } else if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        row.push(field.trim());
        field = '';
      } else if (char === '\n') {
        row.push(field.trim());
        field = '';
        if (row.some(Boolean)) rows.push(row);
        row = [];
      } else if (char !== '\r') {
        field += char;
      }
    }

    row.push(field.trim());
    if (row.some(Boolean)) rows.push(row);
    return rows;
  }

  function convertGoogleDriveUrl(value) {
    var url = String(value || '').trim();
    if (!url) return '';

    var match = url.match(/drive\.google\.com\/file\/d\/([^/?#]+)/) ||
      url.match(/drive\.google\.com\/open\?id=([^&#]+)/) ||
      (/drive\.google|docs\.google/.test(url) ? url.match(/[?&]id=([^&#]+)/) : null);

    if (match && match[1]) {
      return 'https://drive.usercontent.google.com/download?id=' +
        encodeURIComponent(match[1]) + '&export=view&authuser=0';
    }
    return url;
  }

  function toNumber(value) {
    var number = parseFloat(String(value == null ? '' : value).replace(/[^0-9.]/g, ''));
    return isNaN(number) ? 0 : number;
  }

  function toList(value) {
    return String(value || '')
      .split(',')
      .map(function (item) { return item.trim(); })
      .filter(Boolean);
  }

  function isYes(value) {
    return /^(yes|true|1|y)$/i.test(String(value || '').trim());
  }

  function absoluteUrl(value) {
    var url = String(value || '').trim();
    if (!url) return '';
    if (!/^https?:\/\//i.test(url)) url = 'https://' + url.replace(/^\/+/, '');
    return url;
  }

  function normalizeProduct(raw) {
    var source = raw || {};
    var images = [source.image1, source.image2, source.image3, source.image4]
      .map(convertGoogleDriveUrl)
      .filter(Boolean);
    var price = toNumber(source.price);
    var oldPrice = toNumber(source.old_price);
    var gender = String(source.gender || '').toLowerCase().trim();
    if (gender.indexOf('wom') > -1 || gender.indexOf('female') > -1) gender = 'women';
    else if (gender.indexOf('men') > -1 || gender.indexOf('male') > -1) gender = 'men';
    else gender = 'men';

    return {
      id: String(source.id || '').trim() || String(source.name || '').toLowerCase().replace(/\s+/g, '-'),
      name: String(source.name || '').trim(),
      gender: gender,
      category: String(source.category || '').trim() || 'Apparel',
      price: price,
      oldPrice: oldPrice > price ? oldPrice : price,
      images: images,
      description: String(source.description || '').trim(),
      fabric: String(source.fabric || '').trim(),
      fit: String(source.fit || '').trim(),
      pattern: String(source.pattern || '').trim(),
      origin: String(source.origin || '').trim(),
      manufacturer: String(source.manufacturer || '').trim(),
      netQuantity: String(source.net_quantity || '').trim(),
      highlights: toList(source.highlights),
      sizes: toList(source.sizes),
      colors: toList(source.colors),
      care: String(source.care || '').trim(),
      badge: String(source.badge || '').trim(),
      featured: isYes(source.featured),
      inStock: source.in_stock === undefined || source.in_stock === '' ? true : isYes(source.in_stock),
      amazonLink: absoluteUrl(source.amazon_link) || CONFIG.amazonStoreUrl,
      discount: oldPrice > price ? Math.round(((oldPrice - price) / oldPrice) * 100) : 0
    };
  }

  function formatPrice(value) {
    return '₹' + new Intl.NumberFormat('en-IN').format(toNumber(value));
  }

  function placeholderImage(label) {
    var text = String(label || 'Smowkly').trim().slice(0, 18);
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="750" viewBox="0 0 600 750">' +
      '<rect width="600" height="750" fill="#e7ded1"/>' +
      '<circle cx="300" cy="330" r="140" fill="none" stroke="#c8ab7c" stroke-width="2"/>' +
      '<text x="300" y="345" text-anchor="middle" font-family="Georgia,serif" font-size="52" fill="#1b1a18">' +
      text.replace(/[<>&]/g, '') + '</text>' +
      '<text x="300" y="690" text-anchor="middle" font-family="Arial,sans-serif" font-size="18" letter-spacing="6" fill="#7a756d">SMOWKLY</text>' +
      '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  async function load() {
    var products = [];
    var source = 'fallback';
    var cloud = window.SmowklyCloud;

    // 1) Live catalog saved by the admin (Firestore) — shared with everyone.
    if (cloud && cloud.isConfigured && cloud.isConfigured()) {
      try {
        var cloudRows = await cloud.fetchProducts();
        if (Array.isArray(cloudRows) && cloudRows.length) {
          products = cloudRows.map(normalizeProduct).filter(function (product) {
            return product.name && product.price > 0;
          });
          if (products.length) source = 'Firebase';
        }
      } catch (error) {
        console.warn('[Smowkly] Firebase unavailable, trying other sources.', error);
      }
    }

    // 2) Published Google Sheet CSV.
    var sheetUrl = String(CONFIG.sheetCsvUrl || '').trim();
    var looksUnset = !sheetUrl || /paste|your[-_ ]?sheet|example|here/i.test(sheetUrl);

    if (!products.length && !looksUnset) {
      try {
        var response = await fetch(sheetUrl, { cache: 'no-store' });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        var rows = parseCsv(await response.text());
        if (rows.length > 1) {
          var headers = rows[0].map(function (header) {
            return header.toLowerCase().replace(/^\uFEFF/, '').replace(/[^a-z0-9_]/g, '_');
          });
          products = rows.slice(1).map(function (cells) {
            var object = {};
            headers.forEach(function (header, index) { object[header] = cells[index] || ''; });
            return normalizeProduct(object);
          }).filter(function (product) { return product.name && product.price > 0; });
          if (products.length) source = 'Google Sheet';
        }
      } catch (error) {
        console.warn('[Smowkly] Sheet unavailable, using fallback data.', error);
      }
    }

    if (!products.length) {
      try {
        var fallbackResponse = await fetch(CONFIG.fallbackProductsUrl || 'products.json', { cache: 'no-store' });
        if (fallbackResponse.ok) {
          var json = await fallbackResponse.json();
          if (Array.isArray(json) && json.length) {
            products = json.map(normalizeProduct);
            source = 'products.json';
          }
        }
      } catch (error) {
        console.warn('[Smowkly] products.json unavailable, using embedded data.', error);
      }
    }

    if (!products.length && Array.isArray(window.SMOWKLY_FALLBACK_PRODUCTS)) {
      products = window.SMOWKLY_FALLBACK_PRODUCTS.map(normalizeProduct);
      source = 'embedded fallback';
    }

    return { products: products, source: source };
  }

  window.SmowklyData = {
    load: load,
    parseCsv: parseCsv,
    normalizeProduct: normalizeProduct,
    convertGoogleDriveUrl: convertGoogleDriveUrl,
    formatPrice: formatPrice,
    placeholderImage: placeholderImage
  };
})();
