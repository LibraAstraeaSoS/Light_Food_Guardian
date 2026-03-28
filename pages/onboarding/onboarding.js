const app = getApp();

Page({
  data: {
    gender: '',
    age: '',
    height: '',
    currentWeight: '',
    targetWeight: '',
    activityLevel: '',
    weightLossSpeed: ''
  },

  onLoad: function() {
    this.checkUserInfo();
  },

  checkUserInfo: function() {
    const that = this;
    app.getUserInfo().then(userInfo => {
      if (userInfo && userInfo.gender) {
        wx.switchTab({
          url: '/pages/index/index'
        });
      }
    }).catch(err => {
      console.error('checkUserInfo error:', err);
    });
  },

  selectGender: function(e) {
    this.setData({
      gender: e.currentTarget.dataset.gender
    });
  },

  onAgeInput: function(e) {
    this.setData({
      age: e.detail.value
    });
  },

  onHeightInput: function(e) {
    this.setData({
      height: e.detail.value
    });
  },

  onCurrentWeightInput: function(e) {
    this.setData({
      currentWeight: e.detail.value
    });
  },

  onTargetWeightInput: function(e) {
    this.setData({
      targetWeight: e.detail.value
    });
  },

  selectActivity: function(e) {
    this.setData({
      activityLevel: e.currentTarget.dataset.level
    });
  },

  selectSpeed: function(e) {
    this.setData({
      weightLossSpeed: e.currentTarget.dataset.speed
    });
  },

  validateForm: function() {
    const { gender, age, height, currentWeight, activityLevel, weightLossSpeed } = this.data;

    if (!gender) {
      wx.showToast({ title: '请选择性别', icon: 'none' });
      return false;
    }
    if (!age || parseInt(age) < 10 || parseInt(age) > 120) {
      wx.showToast({ title: '请输入有效年龄', icon: 'none' });
      return false;
    }
    if (!height || parseFloat(height) < 50 || parseFloat(height) > 250) {
      wx.showToast({ title: '请输入有效身高', icon: 'none' });
      return false;
    }
    if (!currentWeight || parseFloat(currentWeight) < 20 || parseFloat(currentWeight) > 300) {
      wx.showToast({ title: '请输入有效体重', icon: 'none' });
      return false;
    }
    if (!activityLevel) {
      wx.showToast({ title: '请选择活动水平', icon: 'none' });
      return false;
    }
    if (!weightLossSpeed) {
      wx.showToast({ title: '请选择减重速度', icon: 'none' });
      return false;
    }

    return true;
  },

  submitForm: function() {
    if (!this.validateForm()) return;

    wx.showLoading({ title: '计算中...' });

    const userData = {
      gender: this.data.gender || '',
      age: parseInt(this.data.age) || 0,
      height: parseFloat(this.data.height) || 0,
      currentWeight: parseFloat(this.data.currentWeight) || 0,
      targetWeight: this.data.targetWeight ? parseFloat(this.data.targetWeight) : parseFloat(this.data.currentWeight) || 0,
      activityLevel: this.data.activityLevel || '',
      weightLossSpeed: this.data.weightLossSpeed || ''
    };

    console.log('submitForm userData:', userData);

    // 直接在前端计算热量预算
    let bmr;
    const weight = userData.currentWeight || 0;
    if (userData.gender === 'male') {
      bmr = 88.362 + (13.397 * weight) + (4.799 * userData.height) - (5.677 * userData.age);
    } else {
      bmr = 447.593 + (9.247 * weight) + (3.098 * userData.height) - (4.330 * userData.age);
    }

    // 根据活动水平调整
    const activityMultipliers = {
      'sedentary': 1.2,      // 久坐不动
      'light': 1.375,        // 轻度活动
      'moderate': 1.55,      // 中度活动
      'active': 1.725,       // 高度活动
      'very': 1.9            // 极高活动
    };

    const tdee = bmr * (activityMultipliers[userData.activityLevel] || 1.2);

    // 根据减重速度调整
    let dailyBudget;
    switch (userData.weightLossSpeed) {
      case 'slow':
        dailyBudget = tdee - 300; // 每天减少 300 大卡
        break;
      case 'medium':
        dailyBudget = tdee - 500; // 每天减少 500 大卡
        break;
      case 'fast':
        dailyBudget = tdee - 800; // 每天减少 800 大卡
        break;
      default:
        dailyBudget = tdee;
    }

    // 确保预算在合理范围内
    dailyBudget = Math.max(1200, Math.min(3500, Math.round(dailyBudget)));

    // 准备要保存的用户数据
    const saveData = {
      ...userData,
      dailyBudget: dailyBudget,
      createdAt: new Date()
    };

    // 确保openId已经被获取
    app.getOpenId().then(openId => {
      console.log('获取openId成功:', openId);
      
      // 保存openId到本地存储
      try {
        wx.setStorageSync('openId', openId);
        console.log('保存openId到本地存储成功');
      } catch (err) {
        console.error('保存openId到本地存储失败:', err);
      }
      
      // 保存用户信息到数据库
      const db = wx.cloud.database();
      db.collection('users').doc(openId).set(saveData).then(res => {
        console.log('保存用户信息成功:', res);
        
        // 设置全局用户信息和预算
        app.globalData.dailyBudget = dailyBudget;
        app.globalData.userInfo = saveData;
        
        // 保存用户信息到本地存储
        app.saveUserInfoToStorage(saveData, dailyBudget);

        wx.hideLoading();

        wx.showModal({
          title: '设置成功',
          content: `您的每日热量预算为 ${dailyBudget} kcal`,
          showCancel: false,
          success: () => {
            wx.switchTab({
              url: '/pages/index/index'
            });
          }
        });
      }).catch(err => {
        console.error('保存用户信息失败:', err);
        
        // 即使保存失败，也设置全局用户信息和预算
        app.globalData.dailyBudget = dailyBudget;
        app.globalData.userInfo = saveData;
        
        // 保存用户信息到本地存储
        app.saveUserInfoToStorage(saveData, dailyBudget);

        wx.hideLoading();

        wx.showModal({
          title: '设置成功',
          content: `您的每日热量预算为 ${dailyBudget} kcal`,
          showCancel: false,
          success: () => {
            wx.switchTab({
              url: '/pages/index/index'
            });
          }
        });
      });
    }).catch(err => {
      console.error('获取openId失败:', err);
      
      // 即使获取openId失败，也设置全局用户信息和预算
      app.globalData.dailyBudget = dailyBudget;
      app.globalData.userInfo = saveData;
      
      // 保存用户信息到本地存储
      app.saveUserInfoToStorage(saveData, dailyBudget);

      wx.hideLoading();

      wx.showModal({
        title: '设置成功',
        content: `您的每日热量预算为 ${dailyBudget} kcal`,
        showCancel: false,
        success: () => {
          wx.switchTab({
            url: '/pages/index/index'
          });
        }
      });
    });
  }
});
