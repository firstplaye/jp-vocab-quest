/** 平假名 ⇄ 片假名 互转与答题判定 */

/** 平假名 → 片假名 */
export const toKatakana = (s = '') =>
  s.replace(/[\u3041-\u3096]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60))

/** 片假名 → 平假名 */
export const toHiragana = (s = '') =>
  s.replace(/[\u30A1-\u30F6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))

/** 是否含片假名 */
export const hasKatakana = (s = '') => /[\u30A0-\u30FF]/.test(s)

/** 是否含汉字 */
export const hasKanji = (s = '') => /[\u4E00-\u9FFF]/.test(s)

/**
 * 归一化: 忽略空白 / 全角半角 / 常见标点差异, 但保留平假名与片假名的区别
 */
export function normalize(s = '') {
  return String(s)
    .normalize('NFKC')
    .replace(/[\s\u3000]+/g, '')
    .replace(/[・･]/g, '')
    .replace(/[。、，,.!！?？「」『』（）()［］\[\]…~～]/g, '')
    .replace(/[Ａ-Ｚａ-ｚ０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
}

/**
 * 判定用户输入
 * @param {string} input 用户输入
 * @param {string} answer 正确答案(假名)
 * @param {{allowHiraganaForKatakana?: boolean}} [opts]
 *   allowHiraganaForKatakana: 片假名单词是否接受平假名作答(默认允许)
 * @returns {{status:'empty'|'correct'|'kanaType'|'wrong', need?:string, kanaAlt?:boolean}}}
 */
export function judge(input, answer, opts = {}) {
  const { allowHiraganaForKatakana = true } = opts
  const i = normalize(input)
  const a = normalize(answer)
  if (!i) return { status: 'empty' }
  if (i === a) return { status: 'correct' }
  const isKata = hasKatakana(answer)
  // 只是平假名 / 片假名用错了
  if (toHiragana(i) === toHiragana(a)) {
    // 片假名单词: 允许用平假名作答(记为 kanaAlt, 便于提示正确写法)
    if (isKata && allowHiraganaForKatakana) return { status: 'correct', kanaAlt: true }
    return { status: 'kanaType', need: isKata ? '片假名' : '平假名' }
  }
  return { status: 'wrong' }
}

/**
 * 同一个输入可能有多种读法(见 romaji.js 的 finalizeVariants), 逐一判定, 任一种对上就算对。
 * 都不对时返回第一种读法的结果 —— 它对应最标准的罗马字写法, 报错信息用它更准确。
 * @param {string[]} inputs 输入候选(第 0 个是标准读法)
 * @param {string} answer 正确答案(假名)
 * @param {{allowHiraganaForKatakana?: boolean}} [opts]
 * @returns {{status:'empty'|'correct'|'kanaType'|'wrong', need?:string, kanaAlt?:boolean, variantIndex:number}}
 *   variantIndex: 对上的那个读法在 inputs 里的下标(-1 表示都没对上)
 */
export function judgeVariants(inputs, answer, opts = {}) {
  const list = (Array.isArray(inputs) ? inputs : [inputs]).filter(Boolean)
  const results = list.map((i) => judge(i, answer, opts))
  const hit = results.findIndex((r) => r.status === 'correct')
  return { ...(results[hit] ?? results[0] ?? { status: 'empty' }), variantIndex: hit }
}

/**
 * 提示: 返回答案的前若干假名 + 剩余用 ○ 占位
 */
export function hintFor(answer, count = 1) {
  const chars = [...answer]
  return chars.map((c, i) => (i < count ? c : '○')).join('')
}

/** 打乱数组(不改原数组) */
export function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
