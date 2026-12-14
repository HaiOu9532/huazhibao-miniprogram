// 我的记录：收藏的油坊 + 走访记录（独立列表页）
// 时间基于真实 createdAt 格式化，不使用任何写死的演示日期
const { factories } = require('../../data/factories.js');
const store = require('../../utils/store.js');

function formatTime(ts) {
    var d = ts ? new Date(ts) : new Date();
    function pad(n) { return n < 10 ? '0' + n : '' + n; }
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
        ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
}

Page({
    data: {
        tab: 'fav', // fav | visit
        favList: [],
        visitList: []
    },

    onLoad: function (options) {
        var tab = options.tab === 'visit' ? 'visit' : 'fav';
        this.setData({ tab: tab });
    },

    onShow: function () {
        this.refresh();
    },

    refresh: function () {
        var fav = store.listFavorites();
        var favIds = fav.error ? [] : fav.data;
        var favList = factories.filter(function (f) {
            return favIds.indexOf(f.id) !== -1;
        });

        var visits = store.listVisits();
        var visitList = (visits.error ? [] : visits.data).map(function (v) {
            // 用油坊配色渲染头像，缺失时回退到默认色
            var f = factories.filter(function (x) { return x.id === v.factoryId; })[0];
            return {
                id: v.id,
                factoryId: v.factoryId,
                name: v.name,
                note: v.note || '',
                color: f ? f.color : '#8C2F21',
                timeText: formatTime(v.createdAt)
            };
        });

        this.setData({ favList: favList, visitList: visitList });
    },

    switchTab: function (e) {
        this.setData({ tab: e.currentTarget.dataset.tab });
    },

    goDetail: function (e) {
        var id = e.currentTarget.dataset.id;
        if (!id) return;
        wx.navigateTo({ url: '/pages/factory-detail/factory-detail?id=' + id });
    },

    removeFav: function (e) {
        var id = e.currentTarget.dataset.id;
        var self = this;
        wx.showModal({
            title: '取消收藏',
            content: '确定不再收藏这家油坊？',
            success: function (res) {
                if (!res.confirm) return;
                var r = store.toggleFavorite(id);
                if (r.error) {
                    wx.showToast({ title: store.shortMessage(r.error), icon: 'none' });
                    return;
                }
                self.refresh();
                wx.showToast({ title: '已取消收藏', icon: 'success' });
            }
        });
    },

    removeVisit: function (e) {
        var id = e.currentTarget.dataset.id;
        var self = this;
        wx.showModal({
            title: '删除走访记录',
            content: '确定删除这条走访记录？删除后不可恢复。',
            confirmColor: '#C8412E',
            success: function (res) {
                if (!res.confirm) return;
                var r = store.removeVisit(id);
                if (r.error) {
                    wx.showToast({ title: store.shortMessage(r.error), icon: 'none' });
                    return;
                }
                self.refresh();
                wx.showToast({ title: '已删除', icon: 'success' });
            }
        });
    },

    goFactories: function () {
        wx.switchTab({ url: '/pages/factories/factories' });
    }
});
