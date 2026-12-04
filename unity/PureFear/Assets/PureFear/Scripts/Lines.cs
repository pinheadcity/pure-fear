using System.Collections.Generic;
using UnityEngine;

namespace PureFear {
  // Every voiced line: who speaks, what the caption says, its colour. Audio: Resources/VO/<id>.
  // The narrator reads only Scripture (King James Version, public domain).
  public static class Lines {
    public struct L { public string who, text; public Color color; public L(string w, string t, Color c) { who = w; text = t; color = c; } }
    static readonly Color Nc = new Color(0.85f, 0.78f, 0.66f), Rc = new Color(1f, 0.6f, 0.38f), Sc = new Color(0.72f, 0.66f, 0.63f), Lc = new Color(0.75f, 0.25f, 0.19f);
    public static readonly Dictionary<string, L> All = new Dictionary<string, L> {
      { "v_job", new L("JOB 10:22", "A land of darkness, as darkness itself; and of the shadow of death, without any order, and where the light is as darkness.", Nc) },
      { "v_dark", new L("MATTHEW 8:12", "Cast out into outer darkness: there shall be weeping and gnashing of teeth.", Nc) },
      { "v_pit", new L("REVELATION 9:2", "And he opened the bottomless pit; and there arose a smoke out of the pit, as the smoke of a great furnace.", Nc) },
      { "v_seek", new L("REVELATION 9:6", "And in those days shall men seek death, and shall not find it; and shall desire to die, and death shall flee from them.", Nc) },
      { "v_worm", new L("MARK 9:44", "Where their worm dieth not, and the fire is not quenched.", Nc) },
      { "v_gulf", new L("LUKE 16:26", "Between us and you there is a great gulf fixed.", Nc) },
      { "v_book", new L("REVELATION 20:15", "And whosoever was not found written in the book of life was cast into the lake of fire.", Nc) },
      { "v_smoke", new L("REVELATION 14:11", "And the smoke of their torment ascendeth up for ever and ever: and they have no rest day nor night.", Nc) },
      { "v_end", new L("JUDE 1:13", "To whom is reserved the blackness of darkness for ever.", Nc) },
      { "l_legion", new L("LEGION", "My name is Legion: for we are many.", Lc) },
      { "r_rich", new L("THE RICH MAN", "Father Abraham, have mercy on me! Send Lazarus, that he may dip the tip of his finger in water, and cool my tongue; for I am tormented in this flame.", Rc) },
      { "s_help", new L("A SOUL", "Help me.", Sc) }, { "s_take", new L("A SOUL", "Take me with you!", Sc) }, { "s_burn", new L("A SOUL", "It burns. It always burns.", Sc) },
      { "s_sorry", new L("A SOUL", "I'm sorry. I'm sorry. I'm so sorry.", Sc) }, { "s_long", new L("A SOUL", "How long has it been?", Sc) }, { "s_look", new L("A SOUL", "Don't look at me.", Sc) },
      { "s_kids", new L("A SOUL", "Please. Please, I have children.", Sc) }, { "s_mean", new L("A SOUL", "I didn't mean it. I didn't mean any of it.", Sc) },
      { "s_over", new L("A SOUL", "Is it over? Tell me it's over!", Sc) }, { "s_name", new L("A SOUL", "I can't remember my name.", Sc) },
    };
    public static readonly string[] Souls = { "s_help", "s_take", "s_burn", "s_sorry", "s_long", "s_look", "s_kids", "s_mean", "s_over", "s_name" };
  }
}
