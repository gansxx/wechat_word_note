// pages/add-word/add-word.js
const storage = require('../../utils/storage.js')
const dictionaryApi = require('../../utils/dictionary-api.js')

Page({
  data: {
    word: '',
    trans: '',
    isLooking: false,   // 查询中状态
    autoFilled: false,  // 是否自动填充
  },

  // 输入单词
  onWordInput(e) {
    this.setData({
      word: e.detail.value,
      autoFilled: false, // 手动输入后清除标记
    })
  },

  // 输入释义
  onTransInput(e) {
    this.setData({
      trans: e.detail.value,
      autoFilled: false,
    })
  },

  // 查词功能
  lookupWord() {
    const { word } = this.data

    if (!word.trim()) {
      wx.showToast({
        title: '请先输入单词',
        icon: 'none',
      })
      return
    }

    this.setData({ isLooking: true })

    dictionaryApi.queryWord(word)
      .then((wordObj) => {
        // 自动填充释义
        this.setData({
          trans: wordObj.trans.join('\n'),
          autoFilled: true,
          isLooking: false,
        })
        
        wx.showToast({
          title: '查询成功',
          icon: 'success',
          duration: 1500,
        })
      })
      .catch((err) => {
        console.error('查词失败:', err)
        
        this.setData({ isLooking: false })
        
        wx.showModal({
          title: '查询失败',
          content: err.message || '未找到释义，请手动输入',
          showCancel: false,
        })
      })
  },

  // 保存单词
  saveWord() {
    const { word, trans } = this.data

    if (!word.trim()) {
      wx.showToast({
        title: '请输入单词',
        icon: 'none',
      })
      return
    }

    if (!trans.trim()) {
      wx.showToast({
        title: '请输入释义',
        icon: 'none',
      })
      return
    }

    const wordObj = {
      name: word.trim(),
      trans: [trans.trim()],
      usphone: '',
      ukphone: '',
    }

    const success = storage.addWordToDefaultDict(wordObj)

    if (success) {
      wx.vibrateShort({ type: 'medium' })
      wx.showToast({
        title: '已加入默认生词本',
        icon: 'success',
      })
      
      // 清空输入框以便连续添加
      this.setData({
        word: '',
        trans: '',
        autoFilled: false,
      })
    } else {
      wx.showToast({
        title: '添加失败',
        icon: 'none',
      })
    }
  },
})