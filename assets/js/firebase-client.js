/* ============================================================
   SMOWKLY — Firebase / Firestore client
   Products are stored in a single Firestore collection so that
   anything the admin saves is visible to every website visitor.
   Falls back gracefully when Firebase is not configured.
   ============================================================ */
(function () {
  'use strict';

  var CONFIG = window.SMOWKLY_CONFIG || {};
  var FB = CONFIG.firebase || {};
  var COLLECTION = 'products';
  var db = null;

  function hasConfig() {
    return Boolean(String(FB.apiKey || '').trim()) &&
      Boolean(String(FB.projectId || '').trim()) &&
      Boolean(String(FB.appId || '').trim());
  }

  function sdkReady() {
    return Boolean(window.firebase && window.firebase.firestore);
  }

  function isConfigured() {
    return hasConfig() && sdkReady();
  }

  function docId(id) {
    return String(id == null ? '' : id).trim().replace(/[\/]+/g, '-');
  }

  function init() {
    if (db) return db;
    if (!isConfigured()) return null;
    try {
      if (!window.firebase.apps || !window.firebase.apps.length) {
        window.firebase.initializeApp(FB);
      }
      db = window.firebase.firestore();
    } catch (error) {
      console.error('[Smowkly] Firebase initialisation failed.', error);
      db = null;
    }
    return db;
  }

  function collection() {
    var database = init();
    return database ? database.collection(COLLECTION) : null;
  }

  async function fetchProducts() {
    var ref = collection();
    if (!ref) return null;
    var snapshot = await ref.get();
    return snapshot.docs.map(function (doc) { return doc.data(); });
  }

  async function saveProduct(product) {
    var ref = collection();
    if (!ref) throw new Error('Firebase is not configured.');
    var id = docId(product && product.id);
    if (!id) throw new Error('A product id is required.');
    await ref.doc(id).set(product);
    return product;
  }

  async function saveAll(products) {
    var ref = collection();
    if (!ref) throw new Error('Firebase is not configured.');
    var list = Array.isArray(products) ? products : [];
    if (!list.length) return [];
    var batch = db.batch();
    list.forEach(function (product) {
      var id = docId(product && product.id);
      if (!id) return;
      batch.set(ref.doc(id), product);
    });
    await batch.commit();
    return list;
  }

  async function deleteProduct(id) {
    var ref = collection();
    if (!ref) throw new Error('Firebase is not configured.');
    var key = docId(id);
    if (!key) throw new Error('A product id is required.');
    await ref.doc(key).delete();
  }

  window.SmowklyCloud = {
    collectionName: COLLECTION,
    isConfigured: isConfigured,
    init: init,
    fetchProducts: fetchProducts,
    saveProduct: saveProduct,
    saveAll: saveAll,
    deleteProduct: deleteProduct
  };
})();
