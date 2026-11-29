// Voiced lines (ElevenLabs). id -> speaker, caption, caption colour. Audio: assets/vo/<id>.ogg
const G = '#d8c8a8', I = '#ff6a30', S = '#b8a8a0';
export const LINES = {
  g_gate: { who: 'THE GUIDE', color: G, text: 'This is the gate. Read the words above it, if you must. Then walk through. Everyone does.' },
  g_river: { who: 'THE GUIDE', color: G, text: 'Sit. The ferryman does not wait. And do not let them take hold of the boat.' },
  g_reach: { who: 'THE GUIDE', color: G, text: 'They reach for anyone who passes. They think you can carry them across. You cannot.' },
  g_plain: { who: 'THE GUIDE', color: G, text: 'The plain. They walk it forever, in a line that has no front. Keep your head down. The herders watch for anyone who walks out of step.' },
  g_seen: { who: 'THE GUIDE', color: G, text: 'It has seen you. Move. Now.' },
  g_dis: { who: 'THE GUIDE', color: G, text: 'The city of Dis. The fires in the graves never go out. Neither do the ones lying in them.' },
  g_ice: { who: 'THE GUIDE', color: G, text: 'This is the bottom. It is not fire. It was never fire. It is cold, and it is quiet, and it is forever.' },
  g_end: { who: 'THE GUIDE', color: G, text: 'Now you have seen it. Tomorrow you will wake, and you will forget. And the day after that, you will walk down again. Everyone does.' },
  i_way: { who: 'THE GATE', color: I, text: 'Through me, the way into the suffering city. Through me, the way into eternal pain. Through me, the way among the lost.' },
  i_hope: { who: 'THE GATE', color: I, text: 'Abandon every hope... you who enter.' },
  s_help: { who: 'A SOUL', color: S, text: 'Help me.' }, s_take: { who: 'A SOUL', color: S, text: 'Take me with you!' }, s_burn: { who: 'A SOUL', color: S, text: 'It burns. It always burns.' },
  s_sorry: { who: 'A SOUL', color: S, text: 'I\'m sorry. I\'m sorry. I\'m so sorry.' }, s_long: { who: 'A SOUL', color: S, text: 'How long has it been?' }, s_look: { who: 'A SOUL', color: S, text: 'Don\'t look at me.' },
  s_kids: { who: 'A SOUL', color: S, text: 'Please. Please, I have children.' }, s_mean: { who: 'A SOUL', color: S, text: 'I didn\'t mean it. I didn\'t mean any of it.' },
  s_over: { who: 'A SOUL', color: S, text: 'Is it over? Tell me it\'s over!' }, s_name: { who: 'A SOUL', color: S, text: 'I can\'t remember my name.' },
};
export const SOULS = ['s_help', 's_take', 's_burn', 's_sorry', 's_long', 's_look', 's_kids', 's_mean', 's_over', 's_name'];
export const VO_IDS = Object.keys(LINES);
