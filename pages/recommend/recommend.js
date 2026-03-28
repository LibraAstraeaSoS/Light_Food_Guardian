const app = getApp();

Page({
  data: {
    remainingBudget: 0,
    timeSlot: '',
    timeSlotIcon: '',
    timeSlotName: '',
    suggestedRange: { min: 0, max: 0 },
    recommendations: [],
    loading: true
  },

  onLoad: function() {
    const hour = new Date().getHours();
    let timeSlot = 'snack';
    let timeSlotIcon = '🍿';
    let timeSlotName = '加餐';

    if (hour >= 5 && hour < 10) {
      timeSlot = 'breakfast';
      timeSlotIcon = '🍳';
      timeSlotName = '早餐';
    } else if (hour >= 11 && hour < 14) {
      timeSlot = 'lunch';
      timeSlotIcon = '🍱';
      timeSlotName = '午餐';
    } else if (hour >= 17 && hour < 20) {
      timeSlot = 'dinner';
      timeSlotIcon = '🍽️';
      timeSlotName = '晚餐';
    }

    this.setData({
      timeSlot: timeSlot,
      timeSlotIcon: timeSlotIcon,
      timeSlotName: timeSlotName
    });

    this.getRemainingBudget();
  },

  onShow: function() {
    if (!app.globalData.userInfo) {
      wx.redirectTo({
        url: '/pages/onboarding/onboarding'
      });
    }
  },

  getRemainingBudget: function() {
    wx.cloud.callFunction({
      name: 'getTodayRecords',
      data: {}
    }).then(res => {
      if (res.result.success) {
        const dailyBudget = app.globalData.dailyBudget || 2000;
        const remaining = Math.max(0, dailyBudget - res.result.totalCalories);

        this.setData({
          remainingBudget: remaining
        });

        if (remaining > 200) {
          this.loadRecommendations();
        } else {
          this.setData({
            loading: false,
            recommendations: []
          });
        }
      }
    });
  },

  loadRecommendations: function() {
    wx.cloud.callFunction({
      name: 'getRecommendations',
      data: {
        remainingBudget: this.data.remainingBudget,
        timeSlot: this.data.timeSlot
      }
    }).then(res => {
      this.setData({ loading: false });

      if (res.result.success) {
        this.setData({
          recommendations: res.result.recommendations || [],
          suggestedRange: res.result.suggestedRange || { min: 0, max: 0 }
        });
      } else {
        wx.showToast({
          title: res.result.error || '加载失败',
          icon: 'none'
        });
      }
    }).catch(err => {
      console.error('getRecommendations error:', err);
      this.setData({ loading: false });
    });
  },

  recordCombo: function(e) {
    const index = e.currentTarget.dataset.index;
    const combo = this.data.recommendations[index];

    if (!combo || !combo.items) return;

    wx.showLoading({ title: '记录中...' });

    const promises = combo.items.map(item => {
      return wx.cloud.callFunction({
        name: 'recordMeal',
        data: {
          foodName: item.name,
          weight: item.weight,
          unit: item.unit,
          calories: item.calories
        }
      });
    });

    Promise.all(promises).then(results => {
      wx.hideLoading();

      const allSuccess = results.every(r => r.result && r.result.success);

      if (allSuccess) {
        wx.showToast({
          title: '记录成功',
          icon: 'success'
        });

        setTimeout(() => {
          wx.switchTab({
            url: '/pages/index/index'
          });
        }, 1500);
      } else {
        wx.showToast({
          title: '部分记录失败',
          icon: 'none'
        });
      }
    }).catch(err => {
      wx.hideLoading();
      console.error('recordCombo error:', err);
      wx.showToast({
        title: '记录失败',
        icon: 'none'
      });
    });
  }
});