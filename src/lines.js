// Voiced lines (ElevenLabs). id -> speaker, caption, caption colour. Audio: assets/vo/<id>.ogg
// The narrator reads only Scripture (King James Version, public domain).
const N = '#d8c8a8', R = '#ff9a60', S = '#b8a8a0';
export const LINES = {
  v_job: { who: 'JOB 10:22', color: N, text: 'A land of darkness, as darkness itself; and of the shadow of death, without any order, and where the light is as darkness.' },
  v_dark: { who: 'MATTHEW 8:12', color: N, text: 'Cast out into outer darkness: there shall be weeping and gnashing of teeth.' },
  v_pit: { who: 'REVELATION 9:2', color: N, text: 'And he opened the bottomless pit; and there arose a smoke out of the pit, as the smoke of a great furnace.' },
  v_seek: { who: 'REVELATION 9:6', color: N, text: 'And in those days shall men seek death, and shall not find it; and shall desire to die, and death shall flee from them.' },
  v_worm: { who: 'MARK 9:44', color: N, text: 'Where their worm dieth not, and the fire is not quenched.' },
  v_gulf: { who: 'LUKE 16:26', color: N, text: 'Between us and you there is a great gulf fixed.' },
  v_book: { who: 'REVELATION 20:15', color: N, text: 'And whosoever was not found written in the book of life was cast into the lake of fire.' },
  v_smoke: { who: 'REVELATION 14:11', color: N, text: 'And the smoke of their torment ascendeth up for ever and ever: and they have no rest day nor night.' },
  v_end: { who: 'JUDE 1:13', color: N, text: 'To whom is reserved the blackness of darkness for ever.' },
  v_lowest: { who: 'PSALM 88:6', color: N, text: 'Thou hast laid me in the lowest pit, in darkness, in the deeps.' },
  v_books: { who: 'REVELATION 20:12', color: N, text: 'And I saw the dead, small and great, stand before God; and the books were opened.' },
  v_never: { who: 'MATTHEW 7:23', color: N, text: 'I never knew you: depart from me, ye that work iniquity.' },
  v_worms: { who: 'ISAIAH 14:11', color: N, text: 'The worm is spread under thee, and the worms cover thee.' },
  v_tombs: { who: 'MARK 5:5', color: N, text: 'And always, night and day, he was in the mountains, and in the tombs, crying, and cutting himself with stones.' },
  v_chains: { who: 'MARK 5:4', color: N, text: 'He had been often bound with fetters and chains, and the chains had been plucked asunder by him.' },
  v_again: { who: 'REVELATION 9:6', color: N, text: 'And shall desire to die, and death shall flee from them.' },
  l_legion: { who: 'LEGION', color: '#c04030', text: 'My name is Legion: for we are many.' },
  r_rich: { who: 'THE RICH MAN', color: R, text: 'Father Abraham, have mercy on me! Send Lazarus, that he may dip the tip of his finger in water, and cool my tongue; for I am tormented in this flame.' },
  s_help: { who: 'A SOUL', color: S, text: 'Help me.' }, s_take: { who: 'A SOUL', color: S, text: 'Take me with you!' }, s_burn: { who: 'A SOUL', color: S, text: 'It burns. It always burns.' },
  s_sorry: { who: 'A SOUL', color: S, text: 'I\'m sorry. I\'m sorry. I\'m so sorry.' }, s_long: { who: 'A SOUL', color: S, text: 'How long has it been?' }, s_look: { who: 'A SOUL', color: S, text: 'Don\'t look at me.' },
  s_kids: { who: 'A SOUL', color: S, text: 'Please. Please, I have children.' }, s_mean: { who: 'A SOUL', color: S, text: 'I didn\'t mean it. I didn\'t mean any of it.' },
  s_over: { who: 'A SOUL', color: S, text: 'Is it over? Tell me it\'s over!' }, s_name: { who: 'A SOUL', color: S, text: 'I can\'t remember my name.' },
};
export const SOULS = ['s_help', 's_take', 's_burn', 's_sorry', 's_long', 's_look', 's_kids', 's_mean', 's_over', 's_name'];
export const VO_IDS = Object.keys(LINES);
