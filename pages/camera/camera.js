const app = getApp();

Page({
  data: {
    devicePosition: 'back',
    flash: 'auto',
    loading: false
  },

  onLoad: function() {
    if (!app.globalData.userInfo) {
      wx.redirectTo({
        url: '/pages/onboarding/onboarding'
      });
    }
  },

  takePhoto: function() {
    const ctx = wx.createCameraContext();

    this.setData({ loading: true });

    ctx.takePhoto({
      quality: 'high',
      success: (res) => {
        this.uploadAndRecognize(res.tempImagePath);
      },
      fail: (err) => {
        console.error('takePhoto error:', err);
        this.setData({ loading: false });
        wx.showToast({
          title: '拍照失败',
          icon: 'none'
        });
      }
    });
  },

  chooseFromAlbum: function() {
    wx.chooseImage({
      count: 1,
      sourceType: ['album'],
      success: (res) => {
        if (res.tempFilePaths && res.tempFilePaths.length > 0) {
          this.uploadAndRecognize(res.tempFilePaths[0]);
        }
      }
    });
  },

  uploadAndRecognize: function(filePath) {
    wx.cloud.uploadFile({
      cloudPath: `food-images/${Date.now()}.jpg`,
      filePath: filePath,
      success: (uploadRes) => {
        const fileID = uploadRes.fileID;
        this.recognizeFood(fileID);
      },
      fail: (err) => {
        console.error('upload error:', err);
        this.setData({ loading: false });
        wx.showToast({
          title: '上传失败',
          icon: 'none'
        });
      }
    });
  },

  recognizeFood: function(fileID) {
    wx.cloud.callFunction({
      name: 'recognizeFood',
      data: {
        imageUrl: fileID
      }
    }).then(res => {
      this.setData({ loading: false });

      if (res.result.success) {
        wx.navigateTo({
          url: `/pages/result/result?foodName=${res.result.foodName}&confidence=${res.result.confidence}&foods=${JSON.stringify(res.result.foods)}&imageUrl=${fileID}`
        });
      } else {
        wx.showModal({
          title: '识别失败',
          content: res.result.error || '未能识别食物，是否手动搜索？',
          confirmText: '去搜索',
          cancelText: '重新拍照',
          success: (modalRes) => {
            if (modalRes.confirm) {
              wx.navigateTo({
                url: '/pages/search/search'
              });
            }
          }
        });
      }
    }).catch(err => {
      console.error('recognizeFood error:', err);
      this.setData({ loading: false });
      wx.showToast({
        title: '识别服务异常',
        icon: 'none'
      });
    });
  },

  toggleFlash: function() {
    const flashModes = ['auto', 'off', 'on'];
    const currentIndex = flashModes.indexOf(this.data.flash);
    const nextIndex = (currentIndex + 1) % flashModes.length;
    this.setData({
      flash: flashModes[nextIndex]
    });
  },

  switchCamera: function() {
    this.setData({
      devicePosition: this.data.devicePosition === 'back' ? 'front' : 'back'
    });
  },

  cameraError: function(e) {
    console.error('camera error:', e.detail);
    wx.showToast({
      title: '相机权限未授权',
      icon: 'none'
    });
  }
});