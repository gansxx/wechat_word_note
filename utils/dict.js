// utils/dict.js
// 词典数据处理

const storage = require('./storage.js')

let CET4_DATA = []
let CET6_DATA = []

try {
  CET4_DATA = require('../data/cet4_v2.js')
} catch (e) {
  console.error('Failed to load CET4 data:', e)
}

try {
  CET6_DATA = require('../data/cet6_v2.js')
} catch (e) {
  console.error('Failed to load CET6 data:', e)
}

// 词典元信息
const DICT_INFO = {
  cet4: {
    id: 'cet4',
    name: 'CET4 四级词汇',
    description: '大学英语四级核心词汇',
    wordsPerChapter: 200,
    totalWords: 0,
    totalChapters: 0,
  },
  cet6: {
    id: 'cet6',
    name: 'CET6 六级词汇',
    description: '大学英语六级核心词汇',
    wordsPerChapter: 200,
    totalWords: 0,
    totalChapters: 0,
  },
}

// 初始化词典信息
function initDictInfo() {
  DICT_INFO.cet4.totalWords = CET4_DATA.length
  DICT_INFO.cet4.totalChapters = Math.ceil(CET4_DATA.length / DICT_INFO.cet4.wordsPerChapter)

  DICT_INFO.cet6.totalWords = CET6_DATA.length
  DICT_INFO.cet6.totalChapters = Math.ceil(CET6_DATA.length / DICT_INFO.cet6.wordsPerChapter)
}

initDictInfo()

// 获取词典信息
function getDictInfo(dictId) {
  // 检查预设词典
  if (DICT_INFO[dictId]) {
    return DICT_INFO[dictId]
  }
  
  // 检查自定义词典
  if (dictId.startsWith('custom_')) {
    const customDicts = storage.getCustomDicts()
    const customDict = customDicts.find(d => d.id === dictId)
    
    if (customDict) {
      const totalWords = customDict.words.length
      const wordsPerChapter = 200
      
      return {
        id: customDict.id,
        name: customDict.name,
        description: '自定义词典',
        wordsPerChapter: wordsPerChapter,
        totalWords: totalWords,
        totalChapters: Math.ceil(totalWords / wordsPerChapter),
      }
    }
  }
  
  return null
}

// 获取所有预设词典信息
function getAllPresetDicts() {
  return Object.values(DICT_INFO)
}

// 获取词典数据
function getDictData(dictId) {
  switch (dictId) {
    case 'cet4':
      return CET4_DATA
    case 'cet6':
      return CET6_DATA
    default:
      // 检查自定义词典
      if (dictId.startsWith('custom_')) {
        const customDicts = storage.getCustomDicts()
        const customDict = customDicts.find(d => d.id === dictId)
        return customDict ? customDict.words : null
      }
      return null
  }
}

// 获取章节单词
function getChapterWords(dictId, chapter) {
  const dictData = getDictData(dictId)
  if (!dictData) {
    console.error('Dictionary not found:', dictId)
    return []
  }

  const dictInfo = getDictInfo(dictId)
  if (!dictInfo) {
    console.error('Dictionary info not found:', dictId)
    return []
  }

  const wordsPerChapter = dictInfo.wordsPerChapter
  const startIndex = chapter * wordsPerChapter
  const endIndex = Math.min(startIndex + wordsPerChapter, dictData.length)

  return dictData.slice(startIndex, endIndex)
}

// 获取单个单词
function getWord(dictId, index) {
  const dictData = getDictData(dictId)
  if (!dictData || index < 0 || index >= dictData.length) {
    return null
  }
  return dictData[index]
}

// 获取章节数量
function getChapterCount(dictId) {
  const dictInfo = getDictInfo(dictId)
  return dictInfo ? dictInfo.totalChapters : 0
}

// 验证章节是否有效
function isValidChapter(dictId, chapter) {
  const chapterCount = getChapterCount(dictId)
  return chapter >= 0 && chapter < chapterCount
}

module.exports = {
  DICT_INFO,
  getDictInfo,
  getAllPresetDicts,
  getDictData,
  getChapterWords,
  getWord,
  getChapterCount,
  isValidChapter,
}
