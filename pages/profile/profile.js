const app = getApp();

Page({
  data: {
    avatarText: '',
    userName: '用户',
    currentWeight: '--',
    targetWeight: '--',
    dailyBudget: 0,
    totalDays: 0,
    streakDays: 0,
    avgCalories: 0,
    weekData: []
  },

  onLoad: function() {
    if (!app.globalData.userInfo) {
      wx.redirectTo({
        url: '/pages/onboarding/onboarding'
      });
    }
  },

  onShow: function() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({
        selected: 2
      });
    }
    this.loadUserData();
    this.loadWeekData();
  },

  loadUserData: function() {
    app.getUserInfo().then(userInfo => {
      if (userInfo) {
        this.setData({
          userName: userInfo.nickname || '用户',
          currentWeight: userInfo.currentWeight || '--',
          targetWeight: userInfo.targetWeight || '--',
          dailyBudget: userInfo.dailyBudget || 0,
          avatarText: (userInfo.nickname || '用户').substring(0, 1)
        });
        this.loadStatistics();
      }
    });
  },

  loadStatistics: function() {
    wx.cloud.callFunction({
      name: 'getTodayRecords',
      data: {}
    }).then(res => {
      if (res.result.success) {
        this.calculateStreak();
      }
    });
  },

  calculateStreak: function() {
    const db = wx.cloud.database();
    const openId = app.globalData.openId;

    db.collection('meal_records')
      .where({
        _openid: openId
      })
      .orderBy('date', 'desc')
      .get()
      .then(res => {
        const records = res.data;
        let totalDays = new Set(records.map(r => r.date.toISOString().split('T')[0])).size;

        let streakDays = 0;
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const recordDates = new Set(records.map(r => r.date.toISOString().split('T')[0]));

        for (let i = 0; i < 365; i++) {
          const checkDate = new Date(today);
          checkDate.setDate(today.getDate() - i);
          const dateStr = checkDate.toISOString().split('T')[0];

          if (recordDates.has(dateStr)) {
            streakDays++;
          } else if (i > 0) {
            break;
          }
        }

        let totalCalories = 0;
        records.forEach(r => totalCalories += r.calories || 0);
        const avgCalories = totalDays > 0 ? Math.round(totalCalories / totalDays) : 0;

        this.setData({
          totalDays: totalDays,
          streakDays: streakDays,
          avgCalories: avgCalories
        });
      });
  },

  loadWeekData: function() {
    const that = this;
    const db = wx.cloud.database();
    const openId = app.globalData.openId;

    const today = new Date();
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - 6);
    weekStart.setHours(0, 0, 0, 0);

    db.collection('meal_records')
      .where({
        _openid: openId,
        date: db.command.gte(weekStart)
      })
      .get()
      .then(res => {
        const weekData = [0, 0, 0, 0, 0, 0, 0];
        const dayLabels = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

        const todayDay = today.getDay();
        const mondayOffset = todayDay === 0 ? 6 : todayDay - 1;

        res.data.forEach(record => {
          const recordDate = new Date(record.date);
          const dayIndex = recordDate.getDay();
          const adjustedIndex = dayIndex === 0 ? 6 : dayIndex - 1;
          const daysAgo = Math.floor((today - recordDate) / (1000 * 60 * 60 * 24));
          const displayIndex = (7 - daysAgo) % 7;

          if (displayIndex >= 0 && displayIndex < 7) {
            weekData[displayIndex] += record.calories || 0;
          }
        });

        this.setData({ weekData: weekData });
        this.drawChart(weekData, dayLabels);
      });
  },

  drawChart: function(data, labels) {
    const ctx = wx.createCanvasContext('weekChart');
    const width = 600;
    const height = 300;
    const padding = 60;

    const maxValue = Math.max(...data, 1);
    const chartWidth = width - padding * 2;
    const chartHeight = height - padding * 2;

    ctx.setFillStyle('#ffffff');
    ctx.fillRect(0, 0, width, height);

    ctx.setStrokeStyle('#e0e0e0');
    ctx.beginPath();
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding, height - padding);
    ctx.lineTo(width - padding, height - padding);
    ctx.stroke();

    for (let i = 0; i <= 4; i++) {
      const y = padding + (chartHeight / 4) * i;
      ctx.setStrokeStyle('#f0f0f0');
      ctx.beginPath();
      ctx.moveTo(padding, y);
      ctx.lineTo(width - padding, y);
      ctx.stroke();

      ctx.setFillStyle('#999');
      ctx.setFontSize(20);
      ctx.fillText(Math.round(maxValue * (4 - i) / 4), 10, y + 6);
    }

    const barWidth = chartWidth / 7 - 16;
    data.forEach((value, index) => {
      const x = padding + (chartWidth / 7) * index + 8;
      const barHeight = (value / maxValue) * chartHeight;
      const y = height - padding - barHeight;

      ctx.setFillStyle('#4CAF50');
      ctx.fillRect(x, y, barWidth, barHeight);

      ctx.setFillStyle('#666');
      ctx.setFontSize(20);
      ctx.fillText(labels[index], x + barWidth / 2 - 15, height - padding + 30);
    });

    ctx.draw();
  },

  viewWeeklyReport: function() {
    wx.cloud.callFunction({
      name: 'getWeeklyReport',
      data: {}
    }).then(res => {
      if (res.result.success) {
        const report = res.result;
        let message = `上周共记录${report.lastWeek.days}天\n`;
        message += `日均摄入${report.lastWeek.average}kcal\n`;
        message += `较前周${report.change.percent > 0 ? '增加' : '减少'}${Math.abs(report.change.percent)}%`;

        wx.showModal({
          title: '上周饮食报告',
          content: message,
          showCancel: false
        });
      }
    });
  },

  goToReminder: function() {
    wx.showModal({
      title: '提醒设置',
      content: '该功能需要订阅消息权限',
      confirmText: '去设置',
      success: (res) => {
        if (res.confirm) {
        }
      }
    });
  },

  goToGroup: function() {
    wx.navigateTo({
      url: '/pages/group/group'
    });
  },

  shareToFriend: function() {
    wx.showShareMenu({
      withShareTicket: true
    });
  }
});