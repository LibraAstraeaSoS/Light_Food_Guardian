Page({
  data: {
    searchKeyword: '',
    quickFoods: [],
    categories: [],
    recommendations: [],
    frequentFoods: []
  },

  onLoad() {
    this.initQuickFoods();
    this.initCategories();
    this.initRecommendations();
    this.initFrequentFoods();
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({
        selected: 1
      });
    }
  },

  // 初始化快速记录食物
  initQuickFoods() {
    const quickFoods = [
      { name: "米饭", unit: "1 碗", calories: 116 },
      { name: "鸡胸肉", unit: "100g", calories: 133 },
      { name: "苹果", unit: "1 个", calories: 52 },
      { name: "牛奶", unit: "1 杯", calories: 54 }
    ];
    this.setData({ quickFoods });
  },

  // 初始化分类
  initCategories() {
    const categories = [
      { emoji: "🍚", name: "主食" },
      { emoji: "🥩", name: "肉类" },
      { emoji: "🥬", name: "蔬菜" },
      { emoji: "🍎", name: "水果" },
      { emoji: "🥛", name: "饮品" },
      { emoji: "🍪", name: "零食" }
    ];
    this.setData({ categories });
  },

  // 初始化推荐食物
  initRecommendations() {
    const timeSlot = this.getCurrentTimeSlot();
    const recommendations = this.getRecommendationsByTimeSlot(timeSlot);
    this.setData({ recommendations });
  },

  // 初始化最近常吃食物
  initFrequentFoods() {
    // 模拟数据，实际应从本地存储或服务器获取
    const frequentFoods = [
      { name: "米饭", avgCalories: 116 },
      { name: "鸡胸肉", avgCalories: 133 },
      { name: "苹果", avgCalories: 52 },
      { name: "牛奶", avgCalories: 54 },
      { name: "西兰花", avgCalories: 34 },
      { name: "鸡蛋", avgCalories: 70 }
    ];
    this.setData({ frequentFoods });
  },

  // 获取当前时间槽
  getCurrentTimeSlot() {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 10) {
      return 'breakfast';
    } else if (hour >= 11 && hour < 14) {
      return 'lunch';
    } else if (hour >= 17 && hour < 20) {
      return 'dinner';
    } else {
      return 'snack';
    }
  },

  // 根据时间槽获取推荐
  getRecommendationsByTimeSlot(timeSlot) {
    const recommendMap = {
      breakfast: [
        { name: "全麦三明治", desc: "健康早餐选择", calories: 250 },
        { name: "酸奶燕麦杯", desc: "营养又饱腹", calories: 200 },
        { name: "水煮蛋", desc: "优质蛋白质", calories: 70 }
      ],
      lunch: [
        { name: "鸡胸肉沙拉", desc: "低卡又营养", calories: 350 },
        { name: "糙米饭+西兰花", desc: "均衡搭配", calories: 300 },
        { name: "番茄炒蛋", desc: "经典家常菜", calories: 280 }
      ],
      dinner: [
        { name: "蒸鱼+时蔬", desc: "清淡易消化", calories: 320 },
        { name: "豆腐菌菇汤", desc: "营养又健康", calories: 200 },
        { name: "凉拌黄瓜", desc: "清爽低卡", calories: 80 }
      ],
      snack: [
        { name: "苹果", desc: "天然健康", calories: 52 },
        { name: "无糖酸奶", desc: "助消化", calories: 100 },
        { name: "一小把坚果", desc: "健康脂肪", calories: 150 }
      ]
    };
    return recommendMap[timeSlot] || recommendMap.snack;
  },

  // 处理快速添加
  handleQuickAdd(e) {
    const food = e.currentTarget.dataset.food;
    this.recordMeal(food.name, food.calories);
  },

  // 处理推荐添加
  handleRecommendAdd(e) {
    const food = e.currentTarget.dataset.food;
    this.recordMeal(food.name, food.calories);
  },

  // 处理最近常吃添加
  handleFrequentAdd(e) {
    const food = e.currentTarget.dataset.food;
    this.recordMeal(food.name, food.avgCalories);
  },

  // 处理分类点击
  handleCategoryTap(e) {
    const category = e.currentTarget.dataset.category;
    console.log('分类点击:', category);
    // 后续可跳转到分类搜索页面
    wx.showToast({
      title: `跳转到${category.name}分类`,
      icon: 'none'
    });
  },

  // 记录食物
  recordMeal(name, calories) {
    console.log('记录食物:', name, calories);
    // 调用云函数 recordMeal
    wx.cloud.callFunction({
      name: 'recordMeal',
      data: {
        foodName: name,
        calories: calories
      },
      success: res => {
        console.log('记录成功:', res);
        wx.showToast({
          title: `已记录 ${name} ${calories}kcal`,
          icon: 'success'
        });
      },
      fail: err => {
        console.error('记录失败:', err);
        wx.showToast({
          title: '记录失败，请重试',
          icon: 'none'
        });
      }
    });
  },

  // 搜索输入处理
  onSearchInput(e) {
    this.setData({
      searchKeyword: e.detail.value
    });
  },

  // 搜索提交
  onSearch() {
    const keyword = this.data.searchKeyword;
    if (!keyword) {
      wx.showToast({
        title: '请输入搜索关键词',
        icon: 'none'
      });
      return;
    }
    console.log('搜索:', keyword);
    // 此处调用云函数 searchFood，暂时用 console.log 模拟
    /*
    wx.cloud.callFunction({
      name: 'searchFood',
      data: {
        keyword: keyword
      },
      success: res => {
        console.log('搜索结果:', res);
        // 处理搜索结果
      },
      fail: err => {
        console.error('搜索失败:', err);
      }
    });
    */
  },

  // 语音搜索
  startVoiceSearch() {
    console.log('开始语音搜索');
    // 后续实现语音识别功能
    wx.showToast({
      title: '语音搜索功能开发中',
      icon: 'none'
    });
  }
});
