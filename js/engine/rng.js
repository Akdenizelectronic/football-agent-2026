/* Football Agent 2026 — Tekrarlanabilir & Çan Eğrisi Destekli Rastgelelik Motoru */
(function (global) {
  'use strict';

  var FA26 = (global.FA26 = global.FA26 || {});

  function createRNG(initialSeed) {
    var state = (initialSeed >>> 0) || 20260815;

    function next() {
      state |= 0;
      state = (state + 0x6D2B79F5) | 0;
      var t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }

    function float(min, max) {
      return min + next() * (max - min);
    }

    function int(min, max) {
      return Math.floor(float(min, max + 1));
    }

    function chance(prob) {
      return next() < prob;
    }

    /* Box-Muller dönüşümü ile standart normal / çan eğrisi dağılımı */
    function gaussian(mean, stdDev) {
      var u = 0;
      var v = 0;
      while (u === 0) u = next();
      while (v === 0) v = next();
      var z = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
      return (mean || 0) + z * (stdDev || 1);
    }

    function clampedGaussian(mean, stdDev, min, max) {
      var val = Math.round(gaussian(mean, stdDev));
      if (val < min) return min;
      if (val > max) return max;
      return val;
    }

    function pick(arr) {
      if (!arr || !arr.length) return null;
      return arr[Math.floor(next() * arr.length)];
    }

    function weightedPick(items, weights) {
      var total = 0;
      for (var i = 0; i < weights.length; i++) total += weights[i];
      var r = next() * total;
      var acc = 0;
      for (var j = 0; j < items.length; j++) {
        acc += weights[j];
        if (r <= acc) return items[j];
      }
      return items[items.length - 1];
    }

    function shuffle(arr) {
      var copy = arr.slice();
      for (var i = copy.length - 1; i > 0; i--) {
        var j = Math.floor(next() * (i + 1));
        var tmp = copy[i];
        copy[i] = copy[j];
        copy[j] = tmp;
      }
      return copy;
    }

    function getState() {
      return state >>> 0;
    }

    function setState(newSeed) {
      state = (newSeed >>> 0) || 1;
    }

    return {
      next: next,
      float: float,
      int: int,
      chance: chance,
      gaussian: gaussian,
      clampedGaussian: clampedGaussian,
      pick: pick,
      weightedPick: weightedPick,
      shuffle: shuffle,
      getState: getState,
      setState: setState
    };
  }

  function hashString(str) {
    var h = 2166136261 >>> 0;
    var s = String(str || '');
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  var defaultRng = createRNG(20260815);

  FA26.RNG = {
    create: createRNG,
    hashString: hashString,
    default: defaultRng
  };
})(window);
