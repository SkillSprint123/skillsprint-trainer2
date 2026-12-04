export const tokens = {
  colors: {
    background: '#f6f8fb',
    surface: '#ffffff',
    text: '#263b52',
    muted: '#788597',
    accent: '#2e70b2',
    selected: '#eaf2fb',
    track: '#edf1f6',
    correct: { background: '#eaf6ef', border: '#438360', text: '#23563b' },
    incorrect: { background: '#fff0ee', border: '#bc6862', text: '#8d3833' },
  },
  fontFamily: 'SkillSprint Trainer Inter',
  cardPadding: '23px',
  cardRadius: '24px',
  cardGap: '18px',
  disabledOpacity: 0.45,
  narrow: '@container (max-width: 430px)',
} as const
