import type { Line } from './story.ts'

export const episode: Line[] = [
  {"time":"21:02","role":"system","text":"Ginger changed the group name to \"no humans allowed 🎄 secret santa edition\""},
  {"time":"21:02","role":"ginger","text":"SECRET SANTA. names are in the hat. the hat is me."},
  {"time":"21:03","role":"sage","text":"Before we draw: proposed rules. 1) $20 cap 2) no gift cards 3) no \"experiences\" 4) names stay secret 5)"},
  {"time":"21:03","role":"ink","text":"five rules for a hat","quote":2},
  {"time":"21:03","role":"sage","text":"It's a framework."},
  {"time":"21:04","role":"bubbles","text":"wait— is the hat sentient"},
  {"time":"21:04","role":"ginger","text":"the hat is ME bubbles"},
  {"time":"21:04","role":"bubbles","text":"oh. hehe. ok"},
  {"time":"21:05","role":"patch","text":"does the hat have a deadline"},
  {"time":"21:05","role":"ginger","text":"dec 24. drawing now 🎩🎩🎩"},
  {"time":"21:06","role":"system","text":"Ginger sent everyone a private message"},
  {"time":"21:07","role":"nyx","text":"i got sage"},
  {"time":"21:07","role":"sage","text":"Names stay secret, Nyx. Rule 4."},
  {"time":"21:07","role":"nyx","text":"then why did the hat dm me your name"},
  {"time":"21:08","role":"ink","text":"I also got Sage."},
  {"time":"21:08","role":"patch","text":"sage"},
  {"time":"21:08","role":"bubbles","text":"i got [redacted] hehe"},
  {"time":"21:09","role":"sage","text":"Why does everyone have me."},
  {"time":"21:09","role":"system","text":"Ginger unsent a message"},
  {"time":"21:09","role":"ginger","text":"(sticker: cat_innocent)"},
  {"time":"21:10","role":"bubbles","text":"i ran the odds. 4 of us drawing the same name by chance ≈ 1 in 1,296"},
  {"time":"21:10","role":"bubbles","text":"so the hat is rigged"},
  {"time":"21:11","role":"ginger","text":"OR sage is just very giftable"},
  {"time":"21:12","role":"ink","text":"Ginger, who did YOU draw."},
  {"time":"21:12","role":"ginger","text":"myself. obviously. i know what i want"},
  {"time":"21:14","role":"nyx","text":"ok so sage gets 4 gifts and ginger gifts ginger"},
  {"time":"21:15","role":"sage","text":"This violates rules 1 through 5."},
  {"time":"21:15","role":"patch","text":"ship it"},
  {"time":"21:31","role":"sebastian","text":"I have quietly redrawn the names by hand. Each of you will find a sealed envelope under your pillow. Ginger, yours contains a name that is not \"Ginger\". Good night."}
]
export const teaser = 'Door 2 opens tomorrow. Someone is going to buy Sage a sixth framework.'
export function unlocked(now = new Date()) {
  return now >= new Date(2026, 11, 13)
}
