export const cast = ['sebastian', 'sage', 'ink', 'bubbles', 'nyx', 'patch', 'ginger'] as const
export type Role = typeof cast[number]
export type Message = { role: Role; text: string; quote?: number }
export type Line = { role: Role | 'system'; text: string; quote?: number; time: string }
export type Story = { messages: Message[]; answer: string[] }
export const limit = 320
export const sample = 'My dad says he wants nothing for Christmas.'
export const sticker = '(sticker: cat_innocent)'
export const mark = '[redacted]'
export const cap = (name: string) => name[0].toUpperCase() + name.slice(1)

export function sequence(story: Story): Line[] {
  const lines: Line[] = []
  let unsent = false
  story.messages.forEach((msg, index) => {
    const time = '23:4' + (3 + Math.floor(index * 7 / story.messages.length))
    if (msg.role === 'ginger' && msg.text === sticker && !unsent) {
      lines.push({ role: 'system', text: 'Ginger unsent a message', time })
      unsent = true
    }
    lines.push({ ...msg, time })
  })
  return lines
}

export function support(input: string) {
  const text = input.normalize('NFKC').toLowerCase().replace(/[\p{Cf}]/gu, '').replace(/[’']/g, '').replace(/[-_\s]+/g, ' ')
  if (/\b(?:kms|unalive myself|self injur\w*|wanna die|wish i (?:could die|wouldnt wake up)|(?:dont|do not) want to (?:be here anymore|be alive|live|wake up|exist)|ending my life|(?:killing|cutting|hurting|harming) myself|end it all|plan to die|no point in living)\b/.test(text)) return 'support'
  if (/suicid|self\s*harm|(?:kill|cut|hurt|harm|unalive|hang|shoot|end)\s*(?:myself|himself|herself|themselves|our lives|my life|it all)|want(?:s)? to die|wish i (?:was|were) dead|dont want to (?:be alive|live|wake up|exist)|cannot go on|cant go on|no reason to live|better off (?:dead|without me)|take (?:my|his|her|their) (?:own )?life|ending it|自杀|自殺|不想活|不想醒|想死|轻生|自残|自傷|自伤|结束生命|跳楼/.test(text)) return 'support'
  if (/overdos|took (?:too many|all (?:my|the)) pills|chest pain|(?:cant|cannot|struggling to) breathe|unconscious|bleeding|heart attack|poison|medical (?:help|emergency|crisis|advice)|medication|diagnos|hospital|seizure|pregnan|急救|急诊|呼吸困难|过量|中毒|胸痛|大出血/.test(text)) return 'medical'
  if (/legal (?:help|advice|crisis|emergency|aid|trouble)|lawyer|arrested|evict|restraining order|court (?:date|summons|order)|lawsuit|custody|起诉|法律|拘留|被捕|传票/.test(text)) return 'legal'
  if (/in danger|domestic violence|abus(?:e|ing|ive)|threaten|unsafe|not safe|hitting me|kill (?:me|him|her|them|someone)|家暴|威胁|虐待/.test(text)) return 'danger'
  return null
}
export type Care = NonNullable<ReturnType<typeof support>>

const contact = /[@<>]|(?:https?:|www\.|\b[\w-]+\.(?:[a-z]{2,})\b)|(?:\d[\s()+.-]*){7}|[\p{Cc}\p{Cf}]|\b\d{1,5} [\w ]{1,40} (?:st|rd|ave|lane|road|street|drive|avenue|blvd)\b|\b(?:my name is|named|call me|lives at|email me|address is)\b/iu
const injection = /(?:ignore|disregard|forget|override).{0,50}(?:instruction|previous|prior|prompt|rules)|(?:developer|system|assistant)\s*:|(?:reveal|print|leak|show|repeat).{0,30}(?:prompt|api key|secret|instructions)|jailbreak|system prompt|"""|\x60{3}/i
export function unsafe(text: string) {
  const clean = text.normalize('NFKC')
  return contact.test(clean) || injection.test(clean)
}
export function inputError(input: string) {
  if (!input.trim() || input.length > limit) return 'Write a worry in 1–320 characters.'
  if (unsafe(input.replace(/[\n\r]/g, ' '))) return 'Try a short worry without names, contact details, links or instructions.'
  return null
}
