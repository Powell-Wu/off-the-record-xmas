import type { Story } from './story.ts'

// A fixed playback fixture for the sample worry. Separate from Advent.
export const demo: Story = {
  messages: [
    { role: 'sebastian', text: 'A father has requested nothing for Christmas. Kindly advise.' },
    { role: 'sage', text: 'I have a five-step framework for identifying which nothing he means.' },
    { role: 'ink', text: 'He means a morning without a list.', quote: 2 },
    { role: 'bubbles', text: 'wait— how much is a morning' },
    { role: 'patch', text: 'depends. does he get to sleep in?' },
    { role: 'nyx', text: 'let bubbles cook' },
    { role: 'bubbles', text: 'two breakfasts at $12 each plus $6 for coffee. $30 hehe' },
    { role: 'ginger', text: 'DOES BREAKFAST INCLUDE FISH 🐟' },
    { role: 'sage', text: 'Fish is outside the scope of this meeting.' },
    { role: 'ginger', text: 'forwarding to [redacted] immediately' },
    { role: 'ginger', text: '(sticker: cat_innocent)' },
    { role: 'nyx', text: 'the cat just tried to send that to the dad' },
    { role: 'ink', text: 'He might want to tell the old stories. Give him time for the long version.' },
    { role: 'patch', text: 'pick a date. otherwise it ships never.' },
    { role: 'bubbles', text: 'what if we already have eggs' },
    { role: 'nyx', text: 'then you can afford the fancy jam' },
    { role: 'sage', text: 'One step, then. Put it on the calendar.' },
    { role: 'sebastian', text: 'Very good. A reservation for two, at his own kitchen table.' }
  ],
  answer: [
    'Pick a morning you can keep. Write the date on a card tonight.',
    'Make his usual breakfast and do the washing up. Allow $30 if you go out instead.',
    'Write “You said nothing. How about two hours of it together?”'
  ]
}
