const app = getApp();

Page({
  data: {
    myGroups: [],
    inviteCode: '',
    showCreateModal: false,
    newGroupName: '',
    newGroupGoal: '',
    newGroupPublic: true
  },

  onLoad: function() {
    this.loadMyGroups();
  },

  onShow: function() {
    this.loadMyGroups();
  },

  loadMyGroups: function() {
    const db = wx.cloud.database();

    db.collection('groups')
      .where({
        'members.openId': app.globalData.openId
      })
      .get()
      .then(res => {
        const groups = res.data.map(g => ({
          id: g._id,
          name: g.name,
          memberCount: g.members ? g.members.length : 0,
          inviteCode: g.inviteCode
        }));

        this.setData({
          myGroups: groups
        });
      });
  },

  onInviteCodeInput: function(e) {
    this.setData({
      inviteCode: e.detail.value.toUpperCase()
    });
  },

  joinByCode: function() {
    const inviteCode = this.data.inviteCode.trim();

    if (!inviteCode) {
      wx.showToast({
        title: '请输入邀请码',
        icon: 'none'
      });
      return;
    }

    wx.showLoading({ title: '加入中...' });

    wx.cloud.callFunction({
      name: 'joinGroup',
      data: { inviteCode }
    }).then(res => {
      wx.hideLoading();

      if (res.result.success) {
        wx.showToast({
          title: '加入成功',
          icon: 'success'
        });
        this.setData({ inviteCode: '' });
        this.loadMyGroups();
      } else {
        wx.showToast({
          title: res.result.error || '加入失败',
          icon: 'none'
        });
      }
    }).catch(err => {
      wx.hideLoading();
      console.error('joinGroup error:', err);
    });
  },

  showCreateModal: function() {
    this.setData({
      showCreateModal: true,
      newGroupName: '',
      newGroupGoal: '',
      newGroupPublic: true
    });
  },

  hideCreateModal: function() {
    this.setData({ showCreateModal: false });
  },

  stopProp: function() {},

  onNewGroupName: function(e) {
    this.setData({ newGroupName: e.detail.value });
  },

  onNewGroupGoal: function(e) {
    this.setData({ newGroupGoal: e.detail.value });
  },

  onPublicChange: function(e) {
    this.setData({ newGroupPublic: e.detail.value });
  },

  createGroup: function() {
    const name = this.data.newGroupName.trim();

    if (!name) {
      wx.showToast({
        title: '请输入小组名称',
        icon: 'none'
      });
      return;
    }

    wx.showLoading({ title: '创建中...' });

    wx.cloud.callFunction({
      name: 'createGroup',
      data: {
        groupName: name,
        goal: this.data.newGroupGoal,
        isPublic: this.data.newGroupPublic
      }
    }).then(res => {
      wx.hideLoading();

      if (res.result.success) {
        wx.showModal({
          title: '创建成功',
          content: `邀请码：${res.result.inviteCode}`,
          showCancel: false
        });
        this.setData({ showCreateModal: false });
        this.loadMyGroups();
      } else {
        wx.showToast({
          title: res.result.error || '创建失败',
          icon: 'none'
        });
      }
    }).catch(err => {
      wx.hideLoading();
      console.error('createGroup error:', err);
    });
  },

  goToGroupDetail: function(e) {
    const groupId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/groupDetail/groupDetail?id=${groupId}`
    });
  }
});