// pages/word-list/word-list.js
const dictUtil = require('../../utils/dict.js')
const audio = require('../../utils/audio.js')

const PAGE_SIZE = 50 // 每页加载数量

Page({
  data: {
    dictId: '',
    dictName: '',
    words: [],
    loading: true,
    hasMore: true,
    isLoadingMore: false,
    totalCount: 0
  },

  // 非响应式数据，存储完整词库
  allWords: [],
  currentIndex: 0,

  onLoad(options) {
    const dictId = options.dictId
    if (!dictId) return

    this.setData({ dictId })
    this.loadWords(dictId)
  },

  loadWords(dictId) {
    const dictInfo = dictUtil.getDictInfo(dictId)
    const words = dictUtil.getDictData(dictId)

    if (dictInfo && words) {
      console.log(`[Debug] Loading dictionary ${dictId}, total words: ${words.length}`)
      
      wx.setNavigationBarTitle({
        title: dictInfo.name
      })

      // 保存完整数据到实例属性
      this.allWords = words
      this.currentIndex = 0

      this.setData({
        dictName: dictInfo.name,
        totalCount: words.length,
        words: [], // 清空当前显示
        loading: false,
        hasMore: true
      }, () => {
        // 初始加载第一页
        this.loadNextPage()
      })
    } else {
      console.error(`[Error] Failed to load dictionary ${dictId}`)
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
      this.setData({ loading: false })
    }
  },

  // 加载下一页数据
  loadNextPage() {
    if (this.data.isLoadingMore || !this.data.hasMore) return

    this.setData({ isLoadingMore: true })

    const startIndex = this.currentIndex
    const endIndex = Math.min(startIndex + PAGE_SIZE, this.allWords.length)
    const nextBatch = this.allWords.slice(startIndex, endIndex)

    if (nextBatch.length === 0) {
      this.setData({ 
        hasMore: false,
        isLoadingMore: false 
      })
      return
    }

    // 构造增量更新的数据对象，避免传输整个数组
    const updateData = {}
    nextBatch.forEach((item, index) => {
      updateData[`words[${startIndex + index}]`] = item
    })

    // 更新状态
    updateData.isLoadingMore = false
    updateData.hasMore = endIndex < this.allWords.length

    this.setData(updateData)
    this.currentIndex = endIndex
  },

  // 页面触底事件
  onReachBottom() {
    this.loadNextPage()
  },

  playSound(e) {
    const word = e.currentTarget.dataset.word
    if (word) {
      audio.playPronunciation(word)
    }
  },
  
  onUnload() {
    audio.destroyAudio()
  }
})
