// utils/storage.js
// 本地存储封装

const KEYS = {
  SETTINGS: 'settings',
  CUSTOM_DICTS: 'custom_dicts',
  ERROR_WORDS: 'error_words',
  PROGRESS: 'progress',
}

// 默认设置
const DEFAULT_SETTINGS = {
  currentDictId: 'cet4',
  currentChapter: 0,
  pronunciationType: 'us', // 'us' | 'uk'
  isShowPhonetic: true,
  isShowTranslation: true,
  autoPlayPronunciation: false,
  maskingMode: 0, // 0: 无遮盖, 1: 随机, 2: 全部
}

// 获取用户设置
function getSettings() {
  try {
    const settings = wx.getStorageSync(KEYS.SETTINGS)
    return settings || DEFAULT_SETTINGS
  } catch (e) {
    console.error('读取设置失败:', e)
    return DEFAULT_SETTINGS
  }
}

// 保存用户设置
function saveSettings(settings) {
  try {
    wx.setStorageSync(KEYS.SETTINGS, settings)
    return true
  } catch (e) {
    console.error('保存设置失败:', e)
    return false
  }
}

// 更新部分设置
function updateSettings(updates) {
  const settings = getSettings()
  const newSettings = { ...settings, ...updates }
  return saveSettings(newSettings)
}

// 获取自定义词典列表
function getCustomDicts() {
  try {
    const dicts = wx.getStorageSync(KEYS.CUSTOM_DICTS)
    return dicts || []
  } catch (e) {
    console.error('读取自定义词典失败:', e)
    return []
  }
}

// 添加自定义词典
function addCustomDict(dict) {
  try {
    const dicts = getCustomDicts()
    const newDict = {
      id: `custom_${Date.now()}`,
      name: dict.name,
      words: dict.words,
      createdAt: Date.now(),
    }
    dicts.push(newDict)
    wx.setStorageSync(KEYS.CUSTOM_DICTS, dicts)
    return newDict
  } catch (e) {
    console.error('添加自定义词典失败:', e)
    return null
  }
}

// 删除自定义词典
function deleteCustomDict(dictId) {
  try {
    const dicts = getCustomDicts()
    const newDicts = dicts.filter((d) => d.id !== dictId)
    wx.setStorageSync(KEYS.CUSTOM_DICTS, newDicts)
    return true
  } catch (e) {
    console.error('删除自定义词典失败:', e)
    return false
  }
}

// 获取错题列表
function getErrorWords() {
  try {
    const errors = wx.getStorageSync(KEYS.ERROR_WORDS)
    return errors || []
  } catch (e) {
    console.error('读取错题本失败:', e)
    return []
  }
}

// 添加错词
function addErrorWord(word, dictId) {
  try {
    const errors = getErrorWords()
    const existing = errors.find((e) => e.word === word.name && e.dictId === dictId)

    if (existing) {
      existing.wrongCount++
      existing.lastWrongAt = Date.now()
    } else {
      errors.push({
        word: word.name,
        trans: word.trans,
        usphone: word.usphone,
        ukphone: word.ukphone,
        dictId: dictId,
        wrongCount: 1,
        lastWrongAt: Date.now(),
      })
    }

    wx.setStorageSync(KEYS.ERROR_WORDS, errors)
    return true
  } catch (e) {
    console.error('添加错词失败:', e)
    return false
  }
}

// 删除错词
function deleteErrorWord(word, dictId) {
  try {
    const errors = getErrorWords()
    const newErrors = errors.filter((e) => !(e.word === word && e.dictId === dictId))
    wx.setStorageSync(KEYS.ERROR_WORDS, newErrors)
    return true
  } catch (e) {
    console.error('删除错词失败:', e)
    return false
  }
}

// 清空错题本
function clearErrorWords() {
  try {
    wx.setStorageSync(KEYS.ERROR_WORDS, [])
    return true
  } catch (e) {
    console.error('清空错题本失败:', e)
    return false
  }
}

// 获取学习进度
function getProgress() {
  try {
    const progress = wx.getStorageSync(KEYS.PROGRESS)
    return progress || {}
  } catch (e) {
    console.error('读取学习进度失败:', e)
    return {}
  }
}

// 更新学习进度
// wordIndex 是可选参数，用于记录当前章节学到了第几个词
function updateProgress(dictId, chapter, wordIndex = 0) {
  try {
    const progress = getProgress()

    if (!progress[dictId]) {
      progress[dictId] = {
        currentChapter: 0,
        completedChapters: [],
        chapterProgress: {}, // 新增：记录每一章的具体进度
      }
    }
    
    // 确保有 chapterProgress 对象
    if (!progress[dictId].chapterProgress) {
        progress[dictId].chapterProgress = {}
    }

    // 更新当前章节
    progress[dictId].currentChapter = chapter
    
    // 更新当前章节的单词进度
    progress[dictId].chapterProgress[chapter] = wordIndex

    // 如果是完成章节（通常 wordIndex 会重置，或者由外层逻辑判断是否加入 completedChapters）
    // 为了兼容旧逻辑，这里只负责更新状态。
    // 如果 chapter 已经完成，调用者通常会处理 completedChapters。
    // 这里我们仅当 wordIndex 为 0 时不特别处理，除非显式传入。
    
    // 注意：原函数还会更新 completedChapters，这里我们保留该逻辑，但需要调用者明确意图。
    // 原逻辑：updateProgress(dictId, chapter) 是在章节完成时调用的。
    // 我们需要区分“更新进度位置”和“标记章节完成”。
    // 简单起见，我们增加一个 explicit 标记或者保持原样，
    // 但更好的方式是增加 updateChapterProgress(dictId, chapter, wordIndex)
    
    wx.setStorageSync(KEYS.PROGRESS, progress)
    return true
  } catch (e) {
    console.error('更新学习进度失败:', e)
    return false
  }
}

// 专门用于更新单词进度
function updateWordProgress(dictId, chapter, wordIndex) {
    return updateProgress(dictId, chapter, wordIndex)
}

// 专门用于标记章节完成
function markChapterCompleted(dictId, chapter) {
    try {
        const progress = getProgress()
        
        if (!progress[dictId]) {
          progress[dictId] = {
            currentChapter: 0,
            completedChapters: [],
            chapterProgress: {}
          }
        }
    
        progress[dictId].currentChapter = chapter
        
        if (!progress[dictId].completedChapters.includes(chapter)) {
          progress[dictId].completedChapters.push(chapter)
        }
        
        // 章节完成后，该章节进度重置为0（或者是最大值，视需求而定，通常下一章开始是0）
        // 但这里我们只标记完成，不重置当前进度，因为用户可能想复习。
        // 不过通常完成一章后会自动跳到下一章。
        
        wx.setStorageSync(KEYS.PROGRESS, progress)
        return true
      } catch (e) {
        console.error('标记章节完成失败:', e)
        return false
      }
}

// 获取指定章节的进度（上次学到的单词索引）
function getChapterProgress(dictId, chapter) {
    const progress = getProgress()
    if (progress[dictId] && progress[dictId].chapterProgress) {
        return progress[dictId].chapterProgress[chapter] || 0
    }
    return 0
}

// 添加单词到默认生词本
function addWordToDefaultDict(wordObj) {
  try {
    const dicts = getCustomDicts()
    const DEFAULT_NAME = '默认生词本'
    let targetDict = dicts.find(d => d.name === DEFAULT_NAME)
    let isNew = false

    if (!targetDict) {
      // 创建新词典
      targetDict = {
        id: `custom_${Date.now()}`,
        name: DEFAULT_NAME,
        words: [],
        createdAt: Date.now(),
      }
      dicts.push(targetDict) // 先加入列表，后续会保存
      isNew = true
    }

    // 添加单词
    targetDict.words.push(wordObj)

    // 保存回 storage
    wx.setStorageSync(KEYS.CUSTOM_DICTS, dicts)
    
    // 如果是新建的词典，且当前没有选中的词典，自动选中它（可选优化，这里暂不执行，避免干扰用户当前进度）
    
    return true
  } catch (e) {
    console.error('添加单词到默认生词本失败:', e)
    return false
  }
}

module.exports = {
  KEYS,
  DEFAULT_SETTINGS,
  getSettings,
  saveSettings,
  updateSettings,
  getCustomDicts,
  addCustomDict,
  deleteCustomDict,
  getErrorWords,
  addErrorWord,
  deleteErrorWord,
  clearErrorWords,
  getProgress,
  updateProgress,
  updateWordProgress,
  markChapterCompleted,
  getChapterProgress,
  addWordToDefaultDict,
}
