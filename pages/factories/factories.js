const { factories } = require('../../data/factories.js');
const store = require('../../utils/store.js');
const history = require('../../utils/history.js');

Page({
    data: {
        total: factories.length,
        keyword: '',
        list: factories,
        favIds: [],
        favOnly: false, // 只看收藏开关
        viewState: 'ready',
        sortBy: 'distance', // distance | quality
        historyList: [],
        showHistory: false
    },

    onShow: function () {
        var r = history.listHistory();
        this.setData({ historyList: r.error ? [] : r.data });
        this.cancelPendingFilter();
        var fav = store.listFavorites();
        this.setData({ favIds: fav.error ? [] : fav.data });
        this.applyFilter();
    },

    onUnload: function () {
        this.cancelPendingFilter();
    },

    // 搜索防抖：输入立即响应到输入框，列表计算延迟 200ms
    cancelPendingFilter: function () {
        if (this._filterTimer) {
            clearTimeout(this._filterTimer);
            this._filterTimer = null;
        }
    },

    onFocus: function () {
        var r = history.listHistory();
        this.setData({ showHistory: true, historyList: r.error ? [] : r.data });
    },

    onBlur: function () {
        // 延迟收起，避免点击历史词条时先触发 blur 导致点击落空
        var self = this;
        setTimeout(function () {
            self.setData({ showHistory: false });
        }, 150);
    },

    onKeywordInput: function (e) {
        this.setData({ keyword: e.detail.value });
        this.cancelPendingFilter();
        var self = this;
        this._filterTimer = setTimeout(function () {
            self._filterTimer = null;
            self.applyFilter();
        }, 200);
    },

    // 搜索确认：记录历史并收起历史面板
    onSearchConfirm: function (e) {
        var kw = String((e && e.detail && e.detail.value !== undefined) ? e.detail.value : this.data.keyword).trim();
        if (kw) {
            var r = history.addHistory(kw);
            if (!r.error) this.setData({ historyList: r.data });
        }
        this.cancelPendingFilter();
        this.setData({ keyword: kw, showHistory: false });
        this.applyFilter();
    },

    // 点击历史词条：唯一命中直接跳详情，否则填入搜索框并筛选
    onHistoryTap: function (e) {
        var kw = e.currentTarget.dataset.kw;
        if (!kw) return;
        this.cancelPendingFilter();

        var lowered = kw.toLowerCase();
        var matched = factories.filter(function (f) {
            return f.name.toLowerCase().indexOf(lowered) !== -1 ||
                   f.town.indexOf(lowered) !== -1;
        });

        var r = history.addHistory(kw);
        if (!r.error) this.setData({ historyList: r.data });

        if (matched.length === 1) {
            this.setData({ keyword: kw, showHistory: false });
            wx.navigateTo({ url: '/pages/factory-detail/factory-detail?id=' + matched[0].id });
            return;
        }
        // 多条命中或零命中：回到列表，由搜索结果呈现
        this.setData({
            keyword: kw,
            favOnly: false,
            showHistory: false
        });
        this.applyFilter();
        wx.showToast({
            title: matched.length ? ('找到 ' + matched.length + ' 家') : '未找到匹配油坊',
            icon: 'none'
        });
    },

    onHistoryRemove: function (e) {
        var kw = e.currentTarget.dataset.kw;
        if (!kw) return;
        var r = history.removeHistory(kw);
        if (!r.error) this.setData({ historyList: r.data });
    },

    onHistoryClear: function () {
        var r = history.clearHistory();
        if (!r.error) this.setData({ historyList: r.data });
    },

    onSortTap: function () {
        this.cancelPendingFilter();
        this.setData({ sortBy: this.data.sortBy === 'distance' ? 'quality' : 'distance' });
        this.applyFilter();
    },

    onFavOnlyTap: function () {
        this.cancelPendingFilter();
        this.setData({ favOnly: !this.data.favOnly, showHistory: false });
        this.applyFilter();
    },

    clearKeyword: function () {
        this.cancelPendingFilter();
        this.setData({ keyword: '' });
        this.applyFilter();
    },

    applyFilter: function () {
        var kw = String(this.data.keyword || '').trim().toLowerCase();
        var favIds = this.data.favIds;
        var favOnly = this.data.favOnly;
        var filtered = factories.filter(function (f) {
            var kwOk = !kw || f.name.toLowerCase().indexOf(kw) !== -1 ||
                f.town.indexOf(kw) !== -1;
            var favOk = !favOnly || favIds.indexOf(f.id) !== -1;
            return kwOk && favOk;
        });
        var sortBy = this.data.sortBy;
        filtered.sort(function (a, b) {
            if (sortBy === 'quality') {
                var rank = { 'A+': 0, 'A': 1, 'A-': 2 };
                var d = (rank[a.level] || 9) - (rank[b.level] || 9);
                if (d !== 0) return d;
            }
            return a.distance - b.distance;
        });
        var list = filtered.map(function (f) {
            return Object.assign({}, f, { favorited: favIds.indexOf(f.id) !== -1 });
        });
        this.setData({
            list: list,
            viewState: list.length > 0 ? 'ready' : 'empty'
        });
    },

    onFavTap: function (e) {
        this.cancelPendingFilter();
        var id = e.currentTarget.dataset.id;
        var r = store.toggleFavorite(id);
        if (r.error) {
            wx.showToast({ title: store.shortMessage(r.error), icon: 'none' });
            return;
        }
        this.setData({ favIds: r.data.list });
        this.applyFilter();
        wx.showToast({ title: r.data.added ? '已收藏' : '已取消', icon: 'none' });
    },

    goDetail: function (e) {
        var id = e.currentTarget.dataset.id;
        wx.navigateTo({ url: '/pages/factory-detail/factory-detail?id=' + id });
    },

    goMap: function () {
        wx.navigateTo({ url: '/pages/map/map' });
    },

    onRetry: function () {
        this.cancelPendingFilter();
        this.setData({ viewState: 'ready' });
        this.applyFilter();
    }
});
