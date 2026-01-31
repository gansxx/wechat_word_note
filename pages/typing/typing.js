// pages/typing/typing.js
const dictUtil = require('../../utils/dict.js')
const storage = require('../../utils/storage.js')
const audio = require('../../utils/audio.js')

Page({
  data: {
    // 词典信息
    dictId: 'cet4',
    dictName: 'CET4',
    chapter: 0,
    totalChapters: 0,

    // 章节单词列表
    chapterWords: [],
    currentWordIndex: 0,
    totalWords: 0,

    // 当前单词
    currentWord: null,

    // 输入相关
    inputValue: '',
    letterStates: [], // 每个字母的状态: 'correct' | 'wrong' | 'pending'

    // 统计数据
    correctCount: 0,
    wrongCount: 0,

    // 设置
    settings: {},

    // 遮盖模式
    maskingMode: 0,
    maskingModes: ['无遮盖', '随机', '全遮盖'],
    displayWord: '',
    visibilityMask: [],

    // UI状态
    showResult: false,
    showSidebar: false,
    dictList: [], // { id, name, expanded, chapters: [] }
  },

  onLoad() {
    // 加载设置
    const settings = storage.getSettings()
    this.setData({
      settings: settings,
      dictId: settings.currentDictId,
      chapter: settings.currentChapter,
      maskingMode: settings.maskingMode || 0,
    })

    // 加载章节
    this.loadChapter()
    
    // 加载侧边栏词典列表
    this.loadDictList()
  },

  onShow() {
    // 页面显示时重新加载设置（可能从词典页面切换了词典）
    const settings = storage.getSettings()
    const { dictId, chapter } = this.data
    
    // 如果词典或章节改变了，重新加载
    if (settings.currentDictId !== dictId || settings.currentChapter !== chapter) {
      this.setData({
        dictId: settings.currentDictId,
        chapter: settings.currentChapter,
        maskingMode: settings.maskingMode || 0,
      })
      this.loadChapter()
    } else if (settings.maskingMode !== this.data.maskingMode) {
      // 仅更新遮盖模式
      this.setData({ maskingMode: settings.maskingMode || 0 })
      if (this.data.currentWord) {
        this.updateWordDisplay(this.data.currentWord)
      }
    }
    
    // 每次显示都刷新列表（因为可能有新增自定义词典）
    this.loadDictList()
  },
  
  // 加载侧边栏词典列表
  loadDictList() {
    const presetDicts = dictUtil.getAllPresetDicts()
    const customDicts = storage.getCustomDicts().map(d => {
      const wordsPerChapter = 200
      const totalWords = d.words.length
      return {
        id: d.id,
        name: d.name,
        totalChapters: Math.ceil(totalWords / wordsPerChapter)
      }
    })
    
    const allDicts = [...presetDicts, ...customDicts].map(d => {
      const chapters = []
      for(let i=0; i<d.totalChapters; i++) {
        chapters.push(i)
      }
      return {
        ...d,
        expanded: d.id === this.data.dictId, // 默认展开当前词典
        chapters: chapters
      }
    })
    
    this.setData({ dictList: allDicts })
  },
  
  // 切换侧边栏
  toggleSidebar() {
    this.setData({ showSidebar: !this.data.showSidebar })
  },
  
  // 展开/收起词典
  toggleDictExpand(e) {
    const id = e.currentTarget.dataset.id
    const list = this.data.dictList.map(d => {
      if (d.id === id) {
        return { ...d, expanded: !d.expanded }
      }
      return d
    })
    this.setData({ dictList: list })
  },
  
  // 侧边栏选择章节
  onSidebarSelectChapter(e) {
    const dictId = e.currentTarget.dataset.dictid
    const chapter = e.currentTarget.dataset.chapter
    
    // 更新设置
    storage.updateSettings({
      currentDictId: dictId,
      currentChapter: chapter
    })
    
    // 立即更新数据（在黑屏遮罩下进行）
    this.setData({
      dictId: dictId,
      chapter: chapter,
    })
    this.loadChapter()

    // 更新完数据后关闭侧边栏（遮罩淡出，显示新内容）
    this.setData({
      showSidebar: false
    })
  },

  onUnload() {
    audio.destroyAudio()
  },

  // 加载章节
  loadChapter() {
    const { dictId, chapter } = this.data
    const dictInfo = dictUtil.getDictInfo(dictId)
    
    if (!dictInfo) {
      console.error('词典信息加载失败:', dictId)
      wx.showModal({
        title: '词典加载失败',
        content: '未找到该词典，是否返回词典选择页面？',
        success: (res) => {
          if (res.confirm) {
            wx.switchTab({
              url: '/pages/gallery/gallery'
            })
          }
        }
      })
      return
    }

    const words = dictUtil.getChapterWords(dictId, chapter)

    if (words.length === 0) {
      wx.showToast({
        title: '章节加载失败',
        icon: 'none',
      })
      return
    }

    // 获取上次学到的位置
    let savedIndex = storage.getChapterProgress(dictId, chapter)
    // 确保索引不越界（比如词典数据更新变少了）
    if (savedIndex >= words.length) {
        savedIndex = 0
    }

    this.setData({
      dictName: dictInfo.name,
      totalChapters: dictInfo.totalChapters,
      chapterWords: words,
      totalWords: words.length,
      currentWordIndex: savedIndex,
      correctCount: 0,
      wrongCount: 0,
      showResult: false,
    })

    this.loadWord(savedIndex)
  },

  // 加载单词
  loadWord(index) {
    const { chapterWords, totalWords, dictId, chapter } = this.data

    if (index >= totalWords) {
      // 章节完成
      this.finishChapter()
      return
    }
    
    // 更新进度到本地存储
    storage.updateWordProgress(dictId, chapter, index)

    const word = chapterWords[index]
    const letterStates = new Array(word.name.length).fill('pending')

    this.setData({
      currentWord: word,
      currentWordIndex: index,
      inputValue: '',
      letterStates: letterStates,
    })
    
    this.updateWordDisplay(word)

    // 自动播放发音 (优化：切换单词后自动触发，无需手动点击)
    setTimeout(() => {
      this.playSound()
    }, 200)
  },

  // 处理输入
  onInput(e) {
    const input = e.detail.value.toLowerCase()
    const { currentWord } = this.data

    if (!currentWord) return

    const target = currentWord.name.toLowerCase()
    const letterStates = []
    let hasWrong = false

    // 逐字母校验
    for (let i = 0; i < target.length; i++) {
      if (i < input.length) {
        const isCorrect = input[i] === target[i]
        letterStates.push(isCorrect ? 'correct' : 'wrong')
        if (!isCorrect) hasWrong = true
      } else {
        letterStates.push('pending')
      }
    }

    this.setData({
      inputValue: input,
      letterStates: letterStates,
    })

    // 完成单词
    if (input.length === target.length) {
      setTimeout(() => {
        this.completeWord(hasWrong)
      }, 300)
    }
  },

  // 完成单词
  completeWord(hasError) {
    const { currentWord, dictId, correctCount, wrongCount } = this.data

    if (hasError) {
      // 添加到错题本
      storage.addErrorWord(currentWord, dictId)
      this.setData({
        wrongCount: wrongCount + 1,
      })

      wx.vibrateShort({ type: 'medium' })
    } else {
      this.setData({
        correctCount: correctCount + 1,
      })
    }

    // 加载下一个单词
    this.loadWord(this.data.currentWordIndex + 1)
  },

  // 跳过单词
  skipWord() {
    const { currentWord, dictId } = this.data

    wx.showModal({
      title: '跳过单词',
      content: '跳过的单词会被加入错题本',
      success: (res) => {
        if (res.confirm) {
          storage.addErrorWord(currentWord, dictId)
          this.loadWord(this.data.currentWordIndex + 1)
        }
      },
    })
  },

  // 完成章节
  finishChapter() {
    const { dictId, chapter, correctCount, wrongCount, totalWords } = this.data

    // 标记章节完成
    storage.markChapterCompleted(dictId, chapter)
    
    // 同时重置该章节的单词进度，以便下次复习时从头开始
    storage.updateWordProgress(dictId, chapter, 0)

    const accuracy = totalWords > 0 ? ((correctCount / totalWords) * 100).toFixed(1) : 0

    this.setData({
      showResult: true,
    })

    wx.showModal({
      title: '恭喜完成！',
      content: `正确: ${correctCount}/${totalWords} (${accuracy}%)`,
      confirmText: '下一章',
      cancelText: '重新练习',
      success: (res) => {
        if (res.confirm) {
          this.nextChapter()
        } else {
          this.loadChapter()
        }
      },
    })
  },

  // 下一章
  nextChapter() {
    const { chapter, totalChapters } = this.data

    if (chapter + 1 >= totalChapters) {
      wx.showToast({
        title: '已是最后一章',
        icon: 'none',
      })
      return
    }

    const newChapter = chapter + 1
    this.setData({ chapter: newChapter })
    storage.updateSettings({ currentChapter: newChapter })
    this.loadChapter()
  },

  // 播放发音
  playSound() {
    const { currentWord, settings } = this.data
    if (!currentWord) return

    audio.playPronunciation(currentWord.name, settings.pronunciationType).catch((err) => {
      console.error('播放发音失败:', err)
    })
  },

  // 切换词典/章节
  switchDict() {
    this.toggleSidebar()
  },

  // 切换遮盖模式
  switchMaskingMode() {
    let mode = this.data.maskingMode + 1
    if (mode > 2) mode = 0
    
    this.setData({ maskingMode: mode })
    storage.updateSettings({ maskingMode: mode })
    
    if (this.data.currentWord) {
      this.updateWordDisplay(this.data.currentWord)
    }
  },

  // 切换中文显示
  switchTranslationMode() {
    const newStatus = !this.data.settings.isShowTranslation
    this.setData({
      'settings.isShowTranslation': newStatus
    })
    storage.updateSettings({ isShowTranslation: newStatus })
  },

  // 更新单词显示（生成遮盖）
  updateWordDisplay(word) {
    const { maskingMode } = this.data
    const name = word.name
    const len = name.length
    let mask = []
    
    if (maskingMode === 0) {
      // 无遮盖
      mask = new Array(len).fill(true)
    } else if (maskingMode === 2) {
      // 全遮盖
      mask = new Array(len).fill(false)
    } else {
      // 随机遮盖 (保留约 40-60% 可见)
      for (let i = 0; i < len; i++) {
        // 简单随机
        mask.push(Math.random() > 0.5) 
      }
      
      // 修正：如果全是false（全被遮住），随机显示一个
      if (len > 0 && mask.every(v => !v)) {
        mask[Math.floor(Math.random() * len)] = true
      }
    }
    
    // 生成显示字符串
    const displayWord = name.split('').map((char, i) => {
      // 空格或符号始终显示
      if (!/[a-zA-Z0-9]/.test(char)) return char
      return mask[i] ? char : '*'
    }).join('')
    
    this.setData({
      visibilityMask: mask,
      displayWord: displayWord
    })
  },
})
