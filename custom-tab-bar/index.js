Component({
  data: {
    selected: 0,
    color: '#666666',
    selectedColor: '#2E7D32',
    list: [
      {
        pagePath: '/pages/index/index',
        icon: 'home',
        text: '首 页'
      },
      {
        pagePath: '/pages/search/search',
        icon: 'search',
        text: '查 询'
      },
      {
        pagePath: '/pages/profile/profile',
        icon: 'my',
        text: '我 的'
      }
    ]
  },
  methods: {
    switchTab(e) {
      const data = e.currentTarget.dataset;
      const url = data.path;
      const index = data.index;
      if (url) {
        this.setData({
          selected: index
        });
        wx.switchTab({ url });
      }
    }
  }
});
