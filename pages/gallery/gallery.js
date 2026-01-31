// pages/gallery/gallery.js
const dictUtil = require('../../utils/dict.js')
const storage = require('../../utils/storage.js')

Page({
  data: {
    presetDicts: [],
    customDicts: [],
    progress: {},
    currentDictId: 'cet4',
  },

  onLoad() {
    this.loadData()
  },

  onShow() {
    this.loadData()
  },

  loadData() {
    const presetDicts = dictUtil.getAllPresetDicts().map(dict => {
      const chapters = []
      for (let i = 0; i < dict.totalChapters; i++) {
        chapters.push(`第 ${i + 1} 章`)
      }
      return { ...dict, chapterList: chapters }
    })

    const customDictsRaw = storage.getCustomDicts()
    const customDicts = customDictsRaw.map(dict => {
      const totalWords = dict.words.length
      const wordsPerChapter = 200
      const totalChapters = Math.ceil(totalWords / wordsPerChapter)
      const chapters = []
      for (let i = 0; i < totalChapters; i++) {
        chapters.push(`第 ${i + 1} 章`)
      }
      return { ...dict, totalChapters, chapterList: chapters }
    })

    const progress = storage.getProgress()
    const settings = storage.getSettings()

    this.setData({
      presetDicts: presetDicts,
      customDicts: customDicts,
      progress: progress,
      currentDictId: settings.currentDictId,
    })
  },

  // 章节选择回调
  onChapterChange(e) {
    const dictId = e.currentTarget.dataset.dictid
    const chapter = parseInt(e.detail.value)

    storage.updateSettings({
      currentDictId: dictId,
      currentChapter: chapter,
    })

    wx.switchTab({
      url: '/pages/typing/typing',
    })
  },

  // 查看词典详情（浏览单词）
  viewDictDetail(e) {
    const dictId = e.currentTarget.dataset.dictid
    wx.navigateTo({
      url: `/pages/word-list/word-list?dictId=${dictId}`,
    })
  },

  // 选择预设词典
  selectPresetDict(e) {
    const dictId = e.currentTarget.dataset.dictid
    const chapter = e.currentTarget.dataset.chapter || 0

    storage.updateSettings({
      currentDictId: dictId,
      currentChapter: chapter,
    })

    wx.switchTab({
      url: '/pages/typing/typing',
    })
  },

  // 选择自定义词典
  selectCustomDict(e) {
    const dictId = e.currentTarget.dataset.dictid

    storage.updateSettings({
      currentDictId: dictId,
      currentChapter: 0,
    })

    wx.switchTab({
      url: '/pages/typing/typing',
    })
  },

  // 删除自定义词典
  deleteCustomDict(e) {
    const dictId = e.currentTarget.dataset.dictid
    const dictName = e.currentTarget.dataset.name

    wx.showModal({
      title: '删除词典',
      content: `确定要删除「${dictName}」吗？`,
      confirmColor: '#EF4444',
      success: (res) => {
        if (res.confirm) {
          storage.deleteCustomDict(dictId)
          this.loadData()

          wx.showToast({
            title: '已删除',
            icon: 'success',
          })
        }
      },
    })
  },

  // 添加词典
  addDict() {
    wx.navigateTo({
      url: '/pages/add-dict/add-dict',
    })
  },
})
