// pages/user/user.js
const storage = require('../../utils/storage.js')

Page({
  data: {
    userInfo: {},
    errorCount: 0,
    customDictCount: 0,
  },

  onShow() {
    this.loadStats()
  },

  loadStats() {
    const errorWords = storage.getErrorWords()
    const customDicts = storage.getCustomDicts()
    
    this.setData({
      errorCount: errorWords.length,
      customDictCount: customDicts.length,
    })
  },

  // 跳转到错题本
  navToErrors() {
    wx.navigateTo({
      url: '/pages/errors/errors',
    })
  },

  // 跳转到自定义词典
  navToCustomDicts() {
    wx.navigateTo({
      url: '/pages/add-dict/add-dict',
    })
  },

  // 清除缓存
  clearCache() {
    wx.showModal({
      title: '清除缓存',
      content: '确定要清除所有本地数据吗？这将删除所有自定义词典和学习进度。',
      confirmColor: '#EF4444',
      success: (res) => {
        if (res.confirm) {
          wx.clearStorageSync()
          wx.showToast({
            title: '已清除',
            icon: 'success',
          })
          this.loadStats()
        }
      }
    })
  },

  // 关于
  showAbout() {
    wx.navigateTo({
      url: '/pages/about/about',
    })
  }
})