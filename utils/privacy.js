// 隐私授权兼容封装
// 微信自 2023-09 起要求：调用位置、剪贴板等隐私接口前需用户在《隐私保护指引》中授权。
// 本封装在低版本基础库上自动跳过，避免 wx.requirePrivacyAuthorize 不存在时报错。

function needAuthorize() {
  return typeof wx.requirePrivacyAuthorize === 'function';
}

/**
 * 在执行隐私接口前确保授权。
 * @param {Function} onGranted 授权通过（或无需授权）后执行
 * @param {Object} options { title: 拒绝时的提示文案 }
 */
function ensurePrivacy(onGranted, options) {
  var opts = options || {};
  var tip = opts.title || '需同意隐私指引后才能使用该功能';

  if (!needAuthorize()) {
    // 旧版基础库无隐私校验机制，直接放行
    if (typeof onGranted === 'function') onGranted();
    return;
  }

  wx.requirePrivacyAuthorize({
    success: function () {
      if (typeof onGranted === 'function') onGranted();
    },
    fail: function () {
      wx.showToast({ title: tip, icon: 'none' });
    }
  });
}

module.exports = {
  needAuthorize: needAuthorize,
  ensurePrivacy: ensurePrivacy
};
