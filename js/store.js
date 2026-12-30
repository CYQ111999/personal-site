/* 共享记录客户端：同源 /api/ 读写访客、小花与访客便签；不可用时退回本机模式 */
(function () {
  'use strict';
  var mode = 'local';
  var state = { visitors: 0, flowers: 0, liked: false, guestNotes: [], ready: false };
  var listeners = [];

  function emit() {
    for (var i = 0; i < listeners.length; i++) {
      try { listeners[i](state); } catch (e) {}
    }
  }
  function req(method, path, body) {
    if (!/^https?:$/.test(location.protocol)) return Promise.reject(new Error('offline'));
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, 7000) : 0;
    var opt = {
      method: method,
      credentials: 'same-origin',
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined
    };
    if (ctl) opt.signal = ctl.signal;
    return fetch(path, opt).then(function (r) {
      if (timer) clearTimeout(timer);
      if (!r.ok) return r.json().catch(function () { return {}; }).then(function (j) {
        throw new Error(j.error || ('HTTP ' + r.status));
      });
      return r.json();
    }, function (e) {
      if (timer) clearTimeout(timer);
      throw e;
    });
  }
  function apply(st) {
    if (!st || typeof st !== 'object') return;
    if (typeof st.visitors === 'number') state.visitors = st.visitors;
    if (typeof st.flowers === 'number') state.flowers = st.flowers;
    if (typeof st.liked === 'boolean') state.liked = st.liked;
    if (Array.isArray(st.guestNotes)) state.guestNotes = st.guestNotes;
    state.ready = true;
    emit();
  }
  function init() {
    return req('POST', '/api/visit', {}).then(function (st) {
      mode = 'server';
      apply(st);
      return state;
    }).catch(function () {
      mode = 'local';
      state.ready = true;
      emit();
      return state;
    });
  }
  function refresh() {
    if (mode !== 'server') return Promise.resolve(state);
    return req('GET', '/api/state').then(function (st) { apply(st); return state; })
      .catch(function () { return state; });
  }
  function addNote(note) {
    if (mode !== 'server') return Promise.reject(new Error('offline'));
    return req('POST', '/api/notes', {
      title: note.title, body: note.body, image: note.image || '', portrait: !!note.portrait
    }).then(function (res) {
      if (Array.isArray(res.guestNotes)) state.guestNotes = res.guestNotes;
      if (typeof res.visitors === 'number') state.visitors = res.visitors;
      if (typeof res.flowers === 'number') state.flowers = res.flowers;
      emit();
      return res.note;
    });
  }
  function plantFlower() {
    if (mode !== 'server') return Promise.reject(new Error('offline'));
    return req('POST', '/api/flower', {}).then(function (res) {
      if (typeof res.flowers === 'number') state.flowers = res.flowers;
      state.liked = true;
      emit();
      return res;
    });
  }

  window.Store = {
    init: init, refresh: refresh, addNote: addNote, plantFlower: plantFlower,
    onChange: function (fn) { listeners.push(fn); if (state.ready) fn(state); },
    mode: function () { return mode; },
    state: function () { return state; }
  };
})();
