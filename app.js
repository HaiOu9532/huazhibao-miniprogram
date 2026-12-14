// 可选埋点 SDK：未执行「构建 npm」时 require 会失败，try/catch 保证不影响主流程。
try {
    require('@tencent-ai/workbuddy-analytics').init({ applicationId: '__WORKBUDDY_APPLICATION_ID__' });
} catch (_) {}

// 全局异常兜底：只写本机日志，不上传、不阻塞主流程。
var ERROR_LOG_KEY = 'peanut_error_logs_v1';
var MAX_ERROR_LOGS = 20;

function logError(type, detail) {
    try {
        var logs = wx.getStorageSync(ERROR_LOG_KEY);
        if (!Array.isArray(logs)) logs = [];
        logs.unshift({
            time: Date.now(),
            type: type,
            detail: String(detail === undefined || detail === null ? '' : detail).slice(0, 500)
        });
        wx.setStorageSync(ERROR_LOG_KEY, logs.slice(0, MAX_ERROR_LOGS));
    } catch (_) {
        // 兜底逻辑自身不允许抛错；连日志写入都失败时静默放弃
    }
}

App({
    globalData: {
        appName: '花智宝 · 肇庆花生油',
        projectName: '花生油产业智能化升级校企合作项目'
    },
    onLaunch: function () {
        // 首次启动写入标记，纯本地，无网络请求
        try {
            var launched = wx.getStorageSync('peanut_launched_v1');
            if (!launched) {
                wx.setStorageSync('peanut_launched_v1', true);
            }
        } catch (err) {
            // 存储不可用时静默降级，不影响主流程
        }

        // Promise 未捕获拒绝（基础库 2.10.0+），低版本自动跳过
        if (typeof wx.onUnhandledRejection === 'function') {
            try {
                wx.onUnhandledRejection(function (res) {
                    var reason = res && res.reason;
                    logError('unhandledRejection', reason && reason.message ? reason.message : reason);
                });
            } catch (_) {}
        }
    },
    onError: function (msg) {
        logError('onError', msg);
        try {
            wx.showToast({ title: '运行异常，已记录，可重试', icon: 'none', duration: 2000 });
        } catch (_) {}
    }
});
