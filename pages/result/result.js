const app = getApp();

Page({
  data: {
    foodName: '',
    confidence: 0,
    imageUrl: '',
    suggestedFoods: [],
    selectedFoodIndex: -1,
    weight: 100,
    caloriesPerHundred: 100,
    calculatedCalories: 0,
    budgetPercent: 0,
    dailyBudget: 2000
  },

  onLoad: function(options) {
    const that = this;

    if (options.foodName) {
      this.setData({
        foodName: decodeURIComponent(options.foodName),
        confidence: parseFloat(options.confidence) || 0,
        imageUrl: options.imageUrl || ''
      });
    }

    if (options.foods) {
      try {
        const foods = JSON.parse(decodeURIComponent(options.foods));
        this.setData({
          suggestedFoods: foods,
          selectedFoodIndex: foods.length > 0 ? 0 : -1
        });
        if (foods.length > 0) {
          this.setData({
            caloriesPerHundred: foods[0].caloriesPerHundred || 100
          });
        }
      } catch (e) {
        console.error('Parse foods error:', e);
      }
    }

    app.getUserInfo().then(userInfo => {
      if (userInfo) {
        that.setData({
          dailyBudget: userInfo.dailyBudget || 2000
        });
      }
    });

    this.calculateCalories();
  },

  onFoodNameChange: function(e) {
    this.setData({
      foodName: e.detail.value
    });
  },

  selectFood: function(e) {
    const index = e.currentTarget.dataset.index;
    const food = this.data.suggestedFoods[index];
    this.setData({
      selectedFoodIndex: index,
      caloriesPerHundred: food.caloriesPerHundred || 100,
      foodName: food.name
    });
    this.calculateCalories();
  },

  onWeightChange: function(e) {
    this.setData({
      weight: e.detail.value
    });
    this.calculateCalories();
  },

  calculateCalories: function() {
    const calories = Math.round((this.data.caloriesPerHundred * this.data.weight) / 100);
    const percent = this.data.dailyBudget > 0 ? Math.round((calories / this.data.dailyBudget) * 100) : 0;

    this.setData({
      calculatedCalories: calories,
      budgetPercent: Math.min(percent, 100)
    });
  },

  recordMeal: function() {
    if (!this.data.foodName || this.data.foodName.trim() === '') {
      wx.showToast({
        title: '请输入食物名称',
        icon: 'none'
      });
      return;
    }

    wx.cloud.callFunction({
      name: 'recordMeal',
      data: {
        foodName: this.data.foodName,
        weight: this.data.weight,
        unit: 'g',
        calories: this.data.calculatedCalories,
        imageUrl: this.data.imageUrl
      }
    }).then(res => {
      if (res.result.success) {
        wx.showToast({
          title: '记录成功',
          icon: 'success'
        });

        app.globalData.dailyBudget = res.result.remainingBudget;

        setTimeout(() => {
          wx.switchTab({
            url: '/pages/index/index'
          });
        }, 1500);
      } else {
        wx.showToast({
          title: res.result.error || '记录失败',
          icon: 'none'
        });
      }
    }).catch(err => {
      console.error('recordMeal error:', err);
      wx.showToast({
        title: '记录失败',
        icon: 'none'
      });
    });
  },

  retry: function() {
    wx.navigateBack({
      delta: 1
    });
  }
});