// MDXP 契约边界通用的 HTTP Header 与单文件名安全校验规则（与 Motrix 宿主保持同构）。

const UTF8_ENCODER = new TextEncoder()

const MAX_HTTP_HEADER_NAME_BYTES = 256
const MAX_HTTP_HEADER_VALUE_BYTES = 16_384

const HTTP_HEADER_NAME_RE = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/
// biome-ignore lint/suspicious/noControlCharactersInRegex: 明确拦截 HTTP 头部控制字符与 CRLF 注入
const FORBIDDEN_HEADER_VALUE_RE = /[\x00-\x08\x0A-\x1F\x7F\u0085\u2028\u2029]/u
const BIDI_CONTROL_RE = /[\u202A-\u202E\u2066-\u2069]/u

/** 检测字符串是否包含孤立 UTF-16 代理对（兼容 ES2022 类型目标）。 */
function isWellFormedString(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i)
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = value.charCodeAt(i + 1)
      if (next < 0xdc00 || next > 0xdfff) return false
      i++
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      return false
    }
  }
  return true
}

/** 校验 HTTP Header 名称符合 RFC 9110 token 规范。 */
export function isSafeHttpHeaderName(name: string): boolean {
  return (
    name.length > 0 &&
    name.length <= MAX_HTTP_HEADER_NAME_BYTES &&
    HTTP_HEADER_NAME_RE.test(name)
  )
}

/** 校验 HTTP Header 值不含 CR/LF/NUL/控制字符、孤立代理对及行分隔符。 */
export function isSafeHttpHeaderValue(value: string): boolean {
  if (!isWellFormedString(value)) return false
  if (FORBIDDEN_HEADER_VALUE_RE.test(value)) return false
  return UTF8_ENCODER.encode(value).byteLength <= MAX_HTTP_HEADER_VALUE_BYTES
}

/** 校验单个文件名组件不包含路径分隔符、控制字符、冒号、Windows 保留名或首尾空白。 */
export function isSafeDownloadFilename(value: string): boolean {
  if (!isWellFormedString(value) || value !== value.trim()) return false
  if (BIDI_CONTROL_RE.test(value)) return false
  for (const ch of value) {
    const code = ch.charCodeAt(0)
    if (code <= 0x1f || code === 0x7f || '<>":|?*/\\:'.includes(ch)) {
      return false
    }
  }
  const stem = (value.split('.', 1)[0] ?? '').trimEnd().toUpperCase()
  const isReserved =
    ['CON', 'PRN', 'AUX', 'NUL', 'CONIN$', 'CONOUT$'].includes(stem) ||
    /^(?:COM|LPT)(?:[1-9]|¹|²|³)$/.test(stem)
  return value.length > 0 && !value.endsWith('.') && !isReserved
}
