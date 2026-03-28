const app = getApp();

Page({
  data: {
    dailyBudget: 0,
    remainingCalories: 0,
    totalCalories: 0,
    percentUsed: 0,
    todayRecords: [],
    recordCount: 0,
    showRecommend: false
  },

  onLoad: function() {
    const that = this;
    app.getUserInfo().then(userInfo => {
      if (!userInfo) {
        wx.redirectTo({
          url: '/pages/onboarding/onboarding'
        });
        return;
      }
      that.setData({
        dailyBudget: userInfo.dailyBudget || 2000
      });
      that.loadTodayData();
    }).catch(() => {
      wx.redirectTo({
        url: '/pages/onboarding/onboarding'
      });
    });
  },

  onShow: function() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({
        selected: 0
      });
    }
    if (app.globalData.userInfo) {
      this.loadTodayData();
    }
  },

  loadTodayData: function() {
    const that = this;
    const dailyBudget = this.data.dailyBudget || 2000;

    // 调用云函数获取今天的记录
    wx.cloud.callFunction({
      name: 'getTodayRecords',
      data: {}
    }).then(res => {
      console.log('获取今日记录:', res);
      const records = res.result.records || [];
      let totalCalories = 0;
      records.forEach(record => {
        totalCalories += record.calories || 0;
      });

      const remainingCalories = Math.max(0, dailyBudget - totalCalories);
      const percentUsed = dailyBudget > 0 ? Math.round((totalCalories / dailyBudget) * 100) : 0;

      const hour = new Date().getHours();
      const showRecommend = remainingCalories > 200 && (hour < 22 && hour >= 5);

      that.setData({
        todayRecords: records,
        recordCount: records.length,
        totalCalories: totalCalories,
        remainingCalories: remainingCalories,
        percentUsed: percentUsed,
        showRecommend: showRecommend
      });

      that.drawProgress(percentUsed);
    }).catch(err => {
      console.error('获取今日记录失败:', err);
      // 出错时使用默认数据
      that.setData({
        todayRecords: [],
        recordCount: 0,
        totalCalories: 0,
        remainingCalories: dailyBudget,
        percentUsed: 0,
        showRecommend: true
      });
      that.drawProgress(0);
    });
  },

  drawProgress: function(percent) {
    const that = this;
    const c1 = wx.createCanvasContext('progressCanvas');
    const progress = Math.min(percent, 100) / 100;
    
    // 获取系统信息，计算rpx到px的转换比例
    const sysInfo = wx.getSystemInfoSync();
    const rpxToPx = sysInfo.windowWidth / 750;
    
    // 将rpx转换为px
    const canvasSize = 320 * rpxToPx;
    const centerX = canvasSize / 2;
    const centerY = canvasSize / 2;
    const radius = (canvasSize / 2) - (20 * rpxToPx);
    const lineWidth = 20 * rpxToPx;

    // 清除画布
    c1.clearRect(0, 0, canvasSize, canvasSize);

    // 绘制背景圆环（半透明白色）- 完整圆环
    c1.setLineWidth(lineWidth);
    c1.setStrokeStyle('rgba(255, 255, 255, 0.2)');
    c1.lineCap = 'round';
    c1.beginPath();
    c1.arc(centerX, centerY, radius, 0, 2 * Math.PI);
    c1.stroke();

    // 绘制进度圆环（纯白色）- 从顶部开始
    c1.setLineWidth(lineWidth);
    c1.setStrokeStyle('#ffffff');
    c1.lineCap = 'round';
    c1.beginPath();
    c1.arc(centerX, centerY, radius, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * progress);
    c1.stroke();

    c1.draw();
  },

  goToCamera: function() {
    wx.navigateTo({
      url: '/pages/camera/camera'
    });
  },

  goToRecommend: function() {
    wx.navigateTo({
      url: '/pages/recommend/recommend'
    });
  }
});