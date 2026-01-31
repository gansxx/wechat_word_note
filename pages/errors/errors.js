// pages/errors/errors.js
const storage = require('../../utils/storage.js')
const audio = require('../../utils/audio.js')

Page({
  data: {
    errorWords: [],
    settings: {},
  },

  onLoad() {
    this.loadData()
  },

  onShow() {
    this.loadData()
  },

  loadData() {
    const errorWords = storage.getErrorWords()
    const settings = storage.getSettings()

    // 按错误次数降序排序
    errorWords.sort((a, b) => b.wrongCount - a.wrongCount)

    this.setData({
      errorWords: errorWords,
      settings: settings,
    })
  },

  // 播放发音
  playSound(e) {
    const word = e.currentTarget.dataset.word
    const { settings } = this.data

    audio.playPronunciation(word, settings.pronunciationType).catch((err) => {
      console.error('播放发音失败:', err)
    })
  },

  // 删除错词
  deleteWord(e) {
    const word = e.currentTarget.dataset.word
    const dictId = e.currentTarget.dataset.dictid

    wx.showModal({
      title: '删除错词',
      content: `确定要删除「${word}」吗？`,
      confirmColor: '#EF4444',
      success: (res) => {
        if (res.confirm) {
          storage.deleteErrorWord(word, dictId)
          this.loadData()

          wx.showToast({
            title: '已删除',
            icon: 'success',
          })
        }
      },
    })
  },

  // 清空错题本
  clearAll() {
    if (this.data.errorWords.length === 0) {
      wx.showToast({
        title: '错题本为空',
        icon: 'none',
      })
      return
    }

    wx.showModal({
      title: '清空错题本',
      content: '确定要清空所有错词吗？此操作不可恢复',
      confirmColor: '#EF4444',
      success: (res) => {
        if (res.confirm) {
          storage.clearErrorWords()
          this.loadData()

          wx.showToast({
            title: '已清空',
            icon: 'success',
          })
        }
      },
    })
  },

  onUnload() {
    audio.destroyAudio()
  },
})
