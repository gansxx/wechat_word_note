// app.js
App({
  onLaunch() {
    // 初始化全局状态
    this.globalData = {
      currentDictId: 'cet4',
      currentChapter: 0,
      settings: {},
    }

    // 从本地存储加载设置
    const storage = require('./utils/storage.js')
    this.globalData.settings = storage.getSettings()
    this.globalData.currentDictId = this.globalData.settings.currentDictId
    this.globalData.currentChapter = this.globalData.settings.currentChapter

    console.log('App launched with settings:', this.globalData.settings)
  },

  globalData: {
    currentDictId: 'cet4',
    currentChapter: 0,
    settings: {},
  },
})
