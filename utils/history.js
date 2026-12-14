// 搜索历史封装：本机存储，去重、限长、不 reject。
// 与 store.js 同样的返回约定 { data, error }，错误码统一用 store.shortMessage 展示。
const HISTORY_KEY = 'peanut_search_history_v1';
const MAX_HISTORY = 10;

function normalize(value) {
  if (!Array.isArray(value)) return [];
  return value.filter(function (x) { return typeof x === 'string' && x.trim(); })
              .slice(0, MAX_HISTORY);
}

function listHistory() {
  try {
    var value = wx.getStorageSync(HISTORY_KEY);
    if (value === '' || value === null || value === undefined) return { data: [], error: null };
    return { data: normalize(value), error: null };
  } catch (err) {
    return { data: [], error: 'STORAGE_FAILED' };
  }
}

// 新增/置顶一个关键词：去空、去重（不分大小写）、超过上限截断
function addHistory(keyword) {
  var kw = String(keyword === null || keyword === undefined ? '' : keyword).trim();
  if (!kw) return { data: [], error: 'INVALID_PAYLOAD' };
  var r = listHistory();
  if (r.error) return { data: [], error: r.error };
  var next = [kw].concat(r.data.filter(function (x) {
    return x.toLowerCase() !== kw.toLowerCase();
  })).slice(0, MAX_HISTORY);
  try {
    wx.setStorageSync(HISTORY_KEY, next);
    return { data: next, error: null };
  } catch (err) {
    return { data: [], error: 'STORAGE_FAILED' };
  }
}

function removeHistory(keyword) {
  var kw = String(keyword === null || keyword === undefined ? '' : keyword);
  var r = listHistory();
  if (r.error) return { data: [], error: r.error };
  var next = r.data.filter(function (x) { return x !== kw; });
  try {
    wx.setStorageSync(HISTORY_KEY, next);
    return { data: next, error: null };
  } catch (err) {
    return { data: [], error: 'STORAGE_FAILED' };
  }
}

function clearHistory() {
  try {
    wx.setStorageSync(HISTORY_KEY, []);
    return { data: [], error: null };
  } catch (err) {
    return { data: [], error: 'STORAGE_FAILED' };
  }
}

module.exports = {
  listHistory: listHistory,
  addHistory: addHistory,
  removeHistory: removeHistory,
  clearHistory: clearHistory,
  MAX_HISTORY: MAX_HISTORY
};
