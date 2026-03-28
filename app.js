App({
  globalData: {
    openId: null,
    userInfo: null,
    dailyBudget: 0,
    cloudEnv: 'cloud1-1gzvsf61c75cb0c9'
  },

  onLaunch: function() {
    // 从本地存储加载用户信息（作为备份）
    this.loadUserInfoFromStorage();
    
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力');
    } else {
      wx.cloud.init({
        env: this.globalData.cloudEnv,
        traceUser: true,
        success: () => {
          console.log('云初始化成功');
          // 云初始化成功后，先检查全局用户信息是否存在
          if (!this.globalData.userInfo || !this.globalData.userInfo.gender) {
            // 如果全局用户信息不存在，尝试从云端获取
            this.getOpenId().then(openId => {
              // 从云端获取用户信息，设置超时时间
              const fetchPromise = this.fetchUserInfo(openId);
              // 设置5秒超时
              const timeoutPromise = new Promise((_, reject) => {
                setTimeout(() => reject(new Error('获取用户信息超时')), 5000);
              });
              
              Promise.race([fetchPromise, timeoutPromise]).then(userInfo => {
                if (userInfo) {
                  // 从云端获取成功，更新本地存储
                  this.globalData.userInfo = userInfo;
                  this.globalData.dailyBudget = userInfo.dailyBudget || 0;
                  this.saveUserInfoToStorage(userInfo, userInfo.dailyBudget || 0);
                  console.log('从云端获取用户信息成功:', userInfo);
                } else {
                  console.log('从云端获取用户信息失败，使用本地存储的备份');
                }
              }).catch(err => {
                console.error('从云端获取用户信息失败:', err);
                console.log('使用本地存储的备份');
              });
            }).catch(err => {
              console.error('获取openId失败:', err);
            });
          }
        },
        fail: (err) => {
          console.error('云初始化失败:', err);
          console.log('使用本地存储的备份');
        }
      });
    }
  },
  
  // 从本地存储加载用户信息
  loadUserInfoFromStorage: function() {
    try {
      const userInfo = wx.getStorageSync('userInfo');
      const dailyBudget = wx.getStorageSync('dailyBudget');
      
      if (userInfo && userInfo.gender) {
        this.globalData.userInfo = userInfo;
        this.globalData.dailyBudget = dailyBudget || 0;
        console.log('从本地存储加载用户信息成功:', userInfo);
      }
    } catch (err) {
      console.error('从本地存储加载用户信息失败:', err);
    }
  },
  
  // 保存用户信息到本地存储
  saveUserInfoToStorage: function(userInfo, dailyBudget) {
    try {
      wx.setStorageSync('userInfo', userInfo);
      wx.setStorageSync('dailyBudget', dailyBudget);
      console.log('保存用户信息到本地存储成功');
    } catch (err) {
      console.error('保存用户信息到本地存储失败:', err);
    }
  },

  getOpenId: function() {
    return new Promise((resolve, reject) => {
      // 先检查全局openId是否存在
      if (this.globalData.openId) {
        resolve(this.globalData.openId);
        return;
      }
      
      // 尝试直接使用login云函数获取openId，减少云函数调用次数
      wx.login({
        success: loginRes => {
          // 确保login云函数的data参数是有效的
          const loginData = { code: loginRes.code || '' };
          wx.cloud.callFunction({
            name: 'login',
            data: loginData,
            success: loginResult => {
              const openId = loginResult.result.openId || loginResult.result.openid;
              if (openId) {
                this.globalData.openId = openId;
                resolve(openId);
              } else {
                // 从本地存储获取openId作为备份
                const storedOpenId = wx.getStorageSync('openId');
                if (storedOpenId) {
                  this.globalData.openId = storedOpenId;
                  resolve(storedOpenId);
                } else {
                  reject(new Error('获取openId失败'));
                }
              }
            },
            fail: err => {
              console.error('login云函数调用失败:', err);
              // 从本地存储获取openId作为备份
              const storedOpenId = wx.getStorageSync('openId');
              if (storedOpenId) {
                this.globalData.openId = storedOpenId;
                resolve(storedOpenId);
              } else {
                reject(err);
              }
            }
          });
        },
        fail: err => {
          console.error('wx.login失败:', err);
          // 从本地存储获取openId作为备份
          const storedOpenId = wx.getStorageSync('openId');
          if (storedOpenId) {
            this.globalData.openId = storedOpenId;
            resolve(storedOpenId);
          } else {
            reject(err);
          }
        }
      });
    });
  },

  getUserInfo: function() {
    return new Promise((resolve, reject) => {
      // 先检查全局用户信息是否存在
      if (this.globalData.userInfo && this.globalData.userInfo.gender) {
        resolve(this.globalData.userInfo);
        return;
      }

      // 如果全局用户信息不存在，尝试从数据库获取
      if (!this.globalData.openId) {
        this.getOpenId().then(openId => {
          if (openId) {
            this.fetchUserInfo(openId).then(userInfo => {
              if (userInfo) {
                // 从云端获取成功，更新本地存储
                this.globalData.userInfo = userInfo;
                this.globalData.dailyBudget = userInfo.dailyBudget || 0;
                this.saveUserInfoToStorage(userInfo, userInfo.dailyBudget || 0);
                resolve(userInfo);
              } else {
                // 从云端获取失败，尝试从本地存储加载
                this.loadUserInfoFromStorage();
                if (this.globalData.userInfo && this.globalData.userInfo.gender) {
                  resolve(this.globalData.userInfo);
                } else {
                  resolve(null);
                }
              }
            }).catch(err => {
              console.error('getUserInfo fetch error:', err);
              // 从云端获取失败，尝试从本地存储加载
              this.loadUserInfoFromStorage();
              if (this.globalData.userInfo && this.globalData.userInfo.gender) {
                resolve(this.globalData.userInfo);
              } else {
                resolve(null);
              }
            });
          } else {
            // 获取openId失败，尝试从本地存储加载
            this.loadUserInfoFromStorage();
            if (this.globalData.userInfo && this.globalData.userInfo.gender) {
              resolve(this.globalData.userInfo);
            } else {
              resolve(null);
            }
          }
        }).catch(err => {
          console.error('getUserInfo openId error:', err);
          // 获取openId失败，尝试从本地存储加载
          this.loadUserInfoFromStorage();
          if (this.globalData.userInfo && this.globalData.userInfo.gender) {
            resolve(this.globalData.userInfo);
          } else {
            resolve(null);
          }
        });
      } else {
        this.fetchUserInfo(this.globalData.openId).then(userInfo => {
          if (userInfo) {
            // 从云端获取成功，更新本地存储
            this.globalData.userInfo = userInfo;
            this.globalData.dailyBudget = userInfo.dailyBudget || 0;
            this.saveUserInfoToStorage(userInfo, userInfo.dailyBudget || 0);
            resolve(userInfo);
          } else {
            // 从云端获取失败，尝试从本地存储加载
            this.loadUserInfoFromStorage();
            if (this.globalData.userInfo && this.globalData.userInfo.gender) {
              resolve(this.globalData.userInfo);
            } else {
              resolve(null);
            }
          }
        }).catch(err => {
          console.error('getUserInfo fetch error:', err);
          // 从云端获取失败，尝试从本地存储加载
          this.loadUserInfoFromStorage();
          if (this.globalData.userInfo && this.globalData.userInfo.gender) {
            resolve(this.globalData.userInfo);
          } else {
            resolve(null);
          }
        });
      }
    });
  },

  fetchUserInfo: function(openId) {
    const db = wx.cloud.database();
    return db.collection('users').doc(openId).get().then(res => {
      this.globalData.userInfo = res.data;
      this.globalData.dailyBudget = res.data.dailyBudget || 0;
      return res.data;
    }).catch(err => {
      console.error('fetchUserInfo error:', err);
      // 用户文档不存在，返回 null，但不重置全局用户信息
      return null;
    });
  }
});
