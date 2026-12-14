const { factories } = require('../../data/factories.js');
const store = require('../../utils/store.js');

Page({
    data: {
        favCount: 0,
        batchCount: 0,
        visitCount: 0,
        favFactories: [],
        visits: [],
        menuGroups: [
            {
                key: 'data',
                title: '我的数据',
                items: [
                    { key: 'fav', text: '收藏的油坊', path: '' },
                    { key: 'batch', text: '台账记录', path: '/pages/ledger/ledger' },
                    { key: 'visit', text: '走访记录', path: '' }
                ]
            },
            {
                key: 'about',
                title: '关于项目',
                items: [
                    { key: 'science', text: '品质科普', path: '/pages/science/science' },
                    { key: 'factories', text: '油坊名录', path: '/pages/factories/factories' },
                    { key: 'clear', text: '清空本机数据', path: '' }
                ]
            }
        ]
    },

    onShow: function () {
        this.refresh();
    },

    refresh: function () {
        var fav = store.listFavorites();
        var batches = store.listBatches();
        var visits = store.listVisits();
        var favIds = fav.error ? [] : fav.data;
        var favFactories = factories.filter(function (f) {
            return favIds.indexOf(f.id) !== -1;
        });
        this.setData({
            favCount: favFactories.length,
            batchCount: batches.error ? 0 : batches.data.length,
            visitCount: visits.error ? 0 : visits.data.length,
            favFactories: favFactories,
            visits: visits.error ? [] : visits.data
        });
    },

    handleMenuTap: function (e) {
        var key = e.currentTarget.dataset.key;
        var path = e.currentTarget.dataset.path;
        var self = this;

        if (key === 'clear') {
            wx.showModal({
                title: '确认清空',
                content: '建议先在「台账」页导出备份。此操作将删除本机所有收藏、台账与走访记录，不可恢复。确定继续？',
                confirmColor: '#C8412E',
                success: function (res) {
                    if (!res.confirm) return;
                    try {
                        wx.removeStorageSync('peanut_batches_v1');
                        wx.removeStorageSync('peanut_favorites_v1');
                        wx.removeStorageSync('peanut_visits_v1');
                        wx.showToast({ title: '已清空', icon: 'success' });
                        self.refresh();
                    } catch (err) {
                        wx.showToast({ title: '清空失败', icon: 'none' });
                    }
                }
            });
            return;
        }

        if (key === 'fav' || key === 'visit') {
            wx.navigateTo({
                url: '/pages/my-records/my-records?tab=' + (key === 'fav' ? 'fav' : 'visit')
            });
            return;
        }

        if (!path) {
            wx.showToast({ title: '该功能暂未接入', icon: 'none' });
            return;
        }
        wx.switchTab({
            url: path,
            fail: function () {
                wx.navigateTo({
                    url: path,
                    fail: function () { wx.showToast({ title: '页面暂未开放', icon: 'none' }); }
                });
            }
        });
    }
});
