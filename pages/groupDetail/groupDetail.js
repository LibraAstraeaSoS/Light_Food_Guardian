const app = getApp();

Page({
  data: {
    groupId: '',
    groupInfo: {},
    leaderboard: []
  },

  onLoad: function(options) {
    if (options.id) {
      this.setData({ groupId: options.id });
      this.loadGroupInfo();
    }
  },

  loadGroupInfo: function() {
    wx.showLoading({ title: '加载中...' });

    wx.cloud.callFunction({
      name: 'getGroupInfo',
      data: { groupId: this.data.groupId }
    }).then(res => {
      wx.hideLoading();

      if (res.result.success) {
        this.setData({
          groupInfo: res.result.group,
          leaderboard: res.result.group.members || []
        });
      } else {
        wx.showToast({
          title: res.result.error || '加载失败',
          icon: 'none'
        });
      }
    }).catch(err => {
      wx.hideLoading();
      console.error('getGroupInfo error:', err);
    });
  },

  shareInvite: function() {
    wx.setClipboardData({
      data: `加入AI饮食管家减重小组，邀请码：${this.data.groupInfo.inviteCode}`,
      success: () => {
        wx.showToast({
          title: '邀请码已复制',
          icon: 'success'
        });
      }
    });
  }
});