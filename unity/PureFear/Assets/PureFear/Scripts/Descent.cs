using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;

namespace PureFear {
  // THE DESCENT: 66 depths. Four are hand-built (1 Outer Darkness, 22 the Pit, 44 Gehenna, 66 the Lake of Fire);
  // the rest are generated from a seed: a place out of Scripture, two or three trials laid along the way down,
  // and things that hunt you, growing worse with every depth. Each is built to take about ten minutes.
  public static class Depths {
    public const int Count = 66;
    public static Chapter Make(int depth) => depth switch { 0 => new HospitalPrologue(), 1 => new OuterDarkness(), 22 => new Pit(), 44 => new Gehenna(), 66 => new Lake(), _ => new GeneratedDepth(depth) };
    public static string Roman(int n) { var v = new[] { 50, 40, 10, 9, 5, 4, 1 }; var s = new[] { "L", "XL", "X", "IX", "V", "IV", "I" }; var r = ""; for (int i = 0; i < v.Length; i++) while (n >= v[i]) { r += s[i]; n -= v[i]; } return r; }
  }

  // Scripture for the depths (King James Version, public domain). Voiced when a clip exists in Resources/VO, else shown.
  public static class Verses {
    public static readonly (string id, string where, string text)[] All = {
      ("x_ps9", "PSALM 9:17", "The wicked shall be turned into hell, and all the nations that forget God."),
      ("x_isa5", "ISAIAH 5:14", "Therefore hell hath enlarged herself, and opened her mouth without measure."),
      ("x_isa14", "ISAIAH 14:15", "Yet thou shalt be brought down to hell, to the sides of the pit."),
      ("x_isa66", "ISAIAH 66:24", "For their worm shall not die, neither shall their fire be quenched; and they shall be an abhorring unto all flesh."),
      ("x_jer7", "JEREMIAH 7:32", "The valley of slaughter: for they shall bury in Tophet, till there be no place."),
      ("x_dan12", "DANIEL 12:2", "And many of them that sleep in the dust of the earth shall awake, some to shame and everlasting contempt."),
      ("x_mat10", "MATTHEW 10:28", "Fear him which is able to destroy both soul and body in hell."),
      ("x_mat13", "MATTHEW 13:42", "And shall cast them into a furnace of fire: there shall be wailing and gnashing of teeth."),
      ("x_mat25", "MATTHEW 25:41", "Depart from me, ye cursed, into everlasting fire, prepared for the devil and his angels."),
      ("x_mat25b", "MATTHEW 25:46", "And these shall go away into everlasting punishment."),
      ("x_mark9", "MARK 9:43", "Into the fire that never shall be quenched."),
      ("x_luke16", "LUKE 16:23", "And in hell he lift up his eyes, being in torments."),
      ("x_2th1", "2 THESSALONIANS 1:9", "Who shall be punished with everlasting destruction from the presence of the Lord."),
      ("x_2pe2", "2 PETER 2:4", "Cast them down to hell, and delivered them into chains of darkness."),
      ("x_jude7", "JUDE 1:7", "Suffering the vengeance of eternal fire."),
      ("x_rev6", "REVELATION 6:8", "And I looked, and behold a pale horse: and his name that sat on him was Death, and Hell followed with him."),
      ("x_rev9", "REVELATION 9:11", "And they had a king over them, which is the angel of the bottomless pit, whose name in the Hebrew tongue is Abaddon."),
      ("x_rev16", "REVELATION 16:10", "And they gnawed their tongues for pain."),
      ("x_rev20", "REVELATION 20:13", "And the sea gave up the dead which were in it; and death and hell delivered up the dead which were in them."),
      ("x_rev20b", "REVELATION 20:14", "And death and hell were cast into the lake of fire. This is the second death."),
      ("x_rev14", "REVELATION 14:10", "He shall be tormented with fire and brimstone."),
      ("x_deu32", "DEUTERONOMY 32:22", "For a fire is kindled in mine anger, and shall burn unto the lowest hell."),
      ("x_job26", "JOB 26:6", "Hell is naked before him, and destruction hath no covering."),
      ("x_ps88", "PSALM 88:6", "Thou hast laid me in the lowest pit, in darkness, in the deeps."),
      ("x_ps116", "PSALM 116:3", "The sorrows of death compassed me, and the pains of hell gat hold upon me."),
      ("x_ecc9", "ECCLESIASTES 9:10", "For there is no work, nor device, nor knowledge, nor wisdom, in the grave, whither thou goest."),
      ("x_isa33", "ISAIAH 33:14", "Who among us shall dwell with the devouring fire? who among us shall dwell with everlasting burnings?"),
      ("x_eze32", "EZEKIEL 32:23", "Whose graves are set in the sides of the pit."),
      ("x_amos9", "AMOS 9:2", "Though they dig into hell, thence shall mine hand take them."),
      ("x_jonah2", "JONAH 2:2", "Out of the belly of hell cried I."),
      ("x_luke13", "LUKE 13:28", "There shall be weeping and gnashing of teeth."),
      ("x_heb10", "HEBREWS 10:31", "It is a fearful thing to fall into the hands of the living God."),
      ("x_pro27", "PROVERBS 27:20", "Hell and destruction are never full."),
      ("x_isa38", "ISAIAH 38:18", "They that go down into the pit cannot hope for thy truth."),
      ("x_pro15", "PROVERBS 15:11", "Hell and destruction are before the LORD."),
      ("x_rev21", "REVELATION 21:8", "Shall have their part in the lake which burneth with fire and brimstone."),
    };
    public static (string id, string where, string text) Get(string id) { foreach (var v in All) if (v.id == id) return v; return All[0]; }
  }

  // ---------------------------------------------------------------- places
  public class Biome {
    public AudioReverbPreset room = AudioReverbPreset.Mountains;
    public string name, sub; public string[] verses; public bool dark, lavaSea; public Color fog, sky, eq, ground, top, horizon, glow; public float density, ambient = 1, sun, bloom = 0.8f;
    public (string, float)[] layers; public Color rock; public Skin crowd = Skin.Burnt; public int fires, columns, dead, crowdN = 24, multitude = 120; public bool embers = true, chains, graves, furnace;
    public Func<float, float, float, float> H;   // (x, z, distance from the path) -> height
  }
  public static class Biomes {
    static float Base(float x, float z, float a) => a * N.Fbm(x / 55, z / 55) + 1.6f * N.Fbm(x / 14 + 9, z / 14) + 0.25f * N.Fbm(x / 3, z / 3);
    public static readonly Biome[] All = {
      new Biome { name = "SHEOL", sub = "The dust of the earth, where they sleep.", verses = new[] { "x_dan12", "x_ecc9", "x_ps88", "x_job26" }, dark = true,
        fog = new Color(0.006f, 0.003f, 0.003f), density = 0.05f, sky = new Color(0.18f, 0.1f, 0.08f), eq = new Color(0.05f, 0.025f, 0.02f), ground = new Color(0.006f, 0.004f, 0.004f), top = Color.black, horizon = new Color(0.04f, 0.012f, 0.008f), glow = new Color(0.4f, 0.08f, 0.02f),
        layers = new[] { ("moon_dusted_02", 7f), ("burned_ground_01", 6f), ("dark_rock", 5f) }, rock = new Color(0.45f, 0.42f, 0.4f), crowd = Skin.Ash, fires = 2, columns = 1, dead = 14, embers = false, H = (x, z, d) => Base(x, z, 4.5f) },
      new Biome { room = AudioReverbPreset.Plain, name = "THE ASH PLAIN", sub = "Everything here has already burned.", verses = new[] { "x_deu32", "x_jude7", "x_isa33", "x_mark9" },
        fog = new Color(0.07f, 0.03f, 0.018f), density = 0.022f, sky = new Color(0.8f, 0.36f, 0.18f), eq = new Color(0.28f, 0.1f, 0.05f), ground = new Color(0.04f, 0.012f, 0.01f), top = new Color(0.02f, 0.006f, 0.004f), horizon = new Color(0.3f, 0.08f, 0.03f), glow = new Color(1, 0.4f, 0.1f), sun = 0.7f,
        layers = new[] { ("burned_ground_01", 6f), ("mud_cracked_dry_03", 5f), ("dark_rock", 5f) }, rock = new Color(0.55f, 0.45f, 0.4f), fires = 18, columns = 5, dead = 30, H = (x, z, d) => Base(x, z, 6) + 3 * N.Ridged(x / 40, z / 40) },
      new Biome { room = AudioReverbPreset.Hangar, name = "THE FURNACE", sub = "A furnace of fire. There shall be wailing.", verses = new[] { "x_mat13", "x_rev14", "x_luke13", "x_isa33" }, furnace = true,
        fog = new Color(0.12f, 0.04f, 0.015f), density = 0.02f, sky = new Color(1, 0.45f, 0.2f), eq = new Color(0.45f, 0.16f, 0.06f), ground = new Color(0.08f, 0.02f, 0.01f), top = new Color(0.05f, 0.012f, 0.005f), horizon = new Color(0.55f, 0.16f, 0.04f), glow = new Color(1, 0.55f, 0.18f), sun = 0.5f, bloom = 1.3f,
        layers = new[] { ("dark_rock", 5f), ("burned_ground_01", 6f), ("cliff_side", 4f) }, rock = new Color(0.5f, 0.36f, 0.3f), fires = 40, columns = 6, dead = 8, H = (x, z, d) => Base(x, z, 3) + 26 * N.Smooth(7, 22, d) + 8 * N.Ridged(x / 14, z / 14) * N.Smooth(10, 30, d) },
      new Biome { room = AudioReverbPreset.Quarry, name = "TOPHET", sub = "The valley of slaughter. They bury here till there be no place.", verses = new[] { "x_jer7", "x_isa66", "x_pro27", "x_eze32" }, graves = true,
        fog = new Color(0.05f, 0.025f, 0.02f), density = 0.026f, sky = new Color(0.6f, 0.3f, 0.2f), eq = new Color(0.2f, 0.08f, 0.05f), ground = new Color(0.03f, 0.012f, 0.01f), top = new Color(0.015f, 0.006f, 0.005f), horizon = new Color(0.2f, 0.06f, 0.03f), glow = new Color(0.9f, 0.3f, 0.1f), sun = 0.6f,
        layers = new[] { ("mud_cracked_dry_03", 4f), ("burned_ground_01", 6f), ("dark_rock", 5f) }, rock = new Color(0.55f, 0.42f, 0.36f), crowd = Skin.Raw, fires = 10, columns = 3, dead = 20, H = (x, z, d) => Base(x, z, 4) + 14 * N.Smooth(14, 50, d) },
      new Biome { room = AudioReverbPreset.Cave, name = "THE CHAINS OF DARKNESS", sub = "Delivered into chains of darkness, reserved unto judgment.", verses = new[] { "x_2pe2", "x_rev9", "x_heb10", "x_ps116" }, dark = true, chains = true,
        fog = new Color(0.005f, 0.003f, 0.004f), density = 0.045f, sky = new Color(0.15f, 0.1f, 0.12f), eq = new Color(0.04f, 0.025f, 0.03f), ground = new Color(0.005f, 0.004f, 0.004f), top = Color.black, horizon = new Color(0.03f, 0.015f, 0.02f), glow = new Color(0.3f, 0.1f, 0.06f),
        layers = new[] { ("dark_rock", 5f), ("moon_dusted_02", 7f), ("cliff_side", 4f) }, rock = new Color(0.4f, 0.38f, 0.4f), crowd = Skin.Corpse, fires = 3, columns = 0, dead = 6, embers = false, H = (x, z, d) => Base(x, z, 5) + 4 * N.Ridged(x / 25, z / 25) },
      new Biome { name = "THE SEA OF THE DEAD", sub = "And the sea gave up the dead which were in it.", verses = new[] { "x_rev20", "x_rev20b", "x_rev21", "x_jonah2" }, lavaSea = true,
        fog = new Color(0.1f, 0.04f, 0.02f), density = 0.018f, sky = new Color(0.9f, 0.45f, 0.2f), eq = new Color(0.35f, 0.14f, 0.05f), ground = new Color(0.05f, 0.02f, 0.01f), top = new Color(0.01f, 0.004f, 0.002f), horizon = new Color(0.45f, 0.15f, 0.04f), glow = new Color(1, 0.5f, 0.15f), sun = 0.8f, bloom = 1.2f,
        layers = new[] { ("mud_cracked_dry_03", 5f), ("burned_ground_01", 6f), ("dark_rock", 5f) }, rock = new Color(0.6f, 0.5f, 0.35f), fires = 12, columns = 6, dead = 10, H = (x, z, d) => Base(x, z, 5) },
      new Biome { room = AudioReverbPreset.Cave, name = "THE SIDES OF THE PIT", sub = "Whose graves are set in the sides of the pit.", verses = new[] { "x_isa14", "x_eze32", "x_isa38", "x_amos9" },
        fog = new Color(0.03f, 0.012f, 0.008f), density = 0.024f, sky = new Color(0.55f, 0.22f, 0.12f), eq = new Color(0.2f, 0.07f, 0.04f), ground = new Color(0.03f, 0.01f, 0.01f), top = new Color(0.01f, 0.004f, 0.003f), horizon = new Color(0.16f, 0.04f, 0.02f), glow = new Color(0.6f, 0.15f, 0.04f), sun = 0.8f,
        layers = new[] { ("dark_rock", 5f), ("burned_ground_01", 6f), ("cliff_side", 4f) }, rock = new Color(0.6f, 0.52f, 0.48f), fires = 8, columns = 4, dead = 12, H = (x, z, d) => Base(x, z, 3) + 1.2f * N.Ridged(x / 9, z / 9) - 9 * N.Smooth(0.62f, 0.75f, N.Noise(x / 30 + 70, z / 30)) * N.Smooth(8, 16, d) },
      new Biome { room = AudioReverbPreset.Quarry, name = "THE WORM THAT DIETH NOT", sub = "The fire is not quenched, and the worm does not die.", verses = new[] { "x_isa66", "x_mark9", "x_rev16", "x_mat25" },
        fog = new Color(0.06f, 0.02f, 0.012f), density = 0.02f, sky = new Color(0.9f, 0.38f, 0.18f), eq = new Color(0.3f, 0.1f, 0.05f), ground = new Color(0.04f, 0.01f, 0.01f), top = new Color(0.02f, 0.005f, 0.003f), horizon = new Color(0.3f, 0.08f, 0.03f), glow = new Color(1, 0.75f, 0.45f), sun = 0.7f, bloom = 1,
        layers = new[] { ("mud_cracked_dry_03", 4f), ("burned_ground_01", 6f), ("dark_rock", 5f) }, rock = new Color(0.6f, 0.48f, 0.42f), crowd = Skin.Raw, fires = 16, columns = 4, dead = 26, H = (x, z, d) => Base(x, z, 3) + 18 * N.Smooth(9, 36, d) + 5 * N.Ridged(x / 12, z / 12) * N.Smooth(12, 30, d) },
    };
  }

  // ---------------------------------------------------------------- trials laid along the way down
  public abstract class Trial {
    public Vector2 at; public float band; public GeneratedDepth d;
    public virtual float Mod(float x, float z) => 0;             // reshapes the ground
    public virtual bool Hole(float x, float z) => false;
    public abstract void Build(World w);
    public abstract IEnumerator Run(World w, PF g);
    public virtual Vector3 Start(World w) => w.On(at.x, at.y + band * 0.5f - 2, 0.05f);
    public virtual Vector3 End(World w) => w.On(at.x, at.y - band * 0.5f + 2, 0.05f);
    public virtual bool Fall(Vector3 head) => false;              // true: falling here is this trial's own business
    public abstract string Goal { get; }
  }

  // relight cairns of dead embers scattered through the dark
  public class CairnTrial : Trial {
    public int n; readonly List<CairnLogic> cs = new List<CairnLogic>();
    public override string Goal => $"Find the {n} cairns of dead embers and give them fire.";
    public override void Build(World w) { var r = new System.Random(d.depth * 31 + 7); for (int i = 0; i < n; i++) { float x = at.x + (float)(r.NextDouble() - 0.5) * 120, z = at.y + band * 0.4f - band * 0.8f * (i + 0.5f) / n + (float)(r.NextDouble() - 0.5) * 12; cs.Add(w.Cairn(w.On(x, z), null).GetComponent<CairnLogic>()); } }
    public override IEnumerator Run(World w, PF g) { if (!g.ember) { var e = g.GiveEmber(); e.fuel = 0.6f; e.burn = 1f / (100 + d.depth); } yield return new WaitUntil(() => cs.TrueForAll(c => c.lit)); }
  }
  // follow a voice crying out to the one it belongs to
  public class VoiceTrial : Trial {
    Soul who; Vector3 where;
    public override string Goal => "Someone is crying out. Find them.";
    public override void Build(World w) { var r = new System.Random(d.depth * 17); where = w.On(at.x + (float)(r.NextDouble() - 0.5) * 80, at.y - band * 0.35f); who = Soul.Spawn(w.root, N.Pick(Soul.Ids), where, 0, "sad_pose", Skin.Raw).Deform(1.8f, (float)(r.NextDouble() - 0.5) * 2); w.Fire(where + Vector3.forward * 1.2f, 0.9f, true, false, true); }
    public override IEnumerator Run(World w, PF g) {
      var cry = g.Go(Cry()); yield return new WaitUntil(() => Sight.Dist(where) < 2.5f);
      who.Face(g.rig.head.position); who.Play("idle"); yield return g.Say(N.Pick(Lines.Souls), who.Head, 1.2f); Soul.SkinIt(who.gameObject, Skin.Burnt); Sfx.Play("c_scream1", who.Head, 0.8f); yield return new WaitForSeconds(1.5f);
    }
    IEnumerator Cry() { while (who) { yield return new WaitForSeconds(N.R(6, 11)); if (who) Sfx.Play(N.Pick(new[] { "c_scream1", "c_hurt4", "c_hurt5", "moan2", "c_scream2" }), who.Head, 1, N.R(0.85f, 1.05f), 14); } }
    public override Vector3 End(World w) => where + Vector3.forward * -2;
  }
  // a ridge across the way, its one gap choked with the dead: drag them aside
  public class PassTrial : Trial {
    readonly List<(Transform t, Vector3 p0)> bodies = new List<(Transform, Vector3)>(); GameObject wall;
    public override string Goal => "The way through is choked with the dead. Take hold of them and drag them aside.";
    public override float Mod(float x, float z) => 16 * N.Smooth(6, 1.5f, Mathf.Abs(z - at.y)) * N.Smooth(1.4f, 3.4f, Mathf.Abs(x - at.x));
    public override void Build(World w) {
      for (int i = 0; i < 7; i++) { var p = w.On(at.x + N.R(-1.2f, 1.2f), at.y + N.R(-1.4f, 1.4f), 0.3f + (i / 3) * 0.55f);
        var b = Soul.Frozen(w.root, Soul.Ids[i % Soul.Ids.Length], Soul.Poses[(i * 5 + d.depth) % Soul.Poses.Length], p, N.R(0, 360), i % 2 == 0 ? Skin.Burnt : Skin.Raw, d.depth * 100 + i, true);
        var bc = b.AddComponent<BoxCollider>(); bc.center = new Vector3(0, 0.9f, 0); bc.size = new Vector3(0.6f, 1.8f, 0.4f); var rb = b.AddComponent<Rigidbody>(); rb.mass = 30; rb.linearDamping = 2; rb.angularDamping = 2; rb.isKinematic = true; b.AddComponent<Grabbable>(); bodies.Add((b.transform, b.transform.position)); }
      wall = new GameObject("choke"); wall.transform.SetParent(w.root, false); wall.transform.position = w.On(at.x, at.y, 1.5f); wall.AddComponent<BoxCollider>().size = new Vector3(7, 3, 0.8f);
    }
    public override IEnumerator Run(World w, PF g) { yield return new WaitUntil(() => { int m = 0; foreach (var b in bodies) if (b.t && Vector3.Distance(b.t.position, b.p0) > 1.6f) m++; return m >= 4; }); UnityEngine.Object.Destroy(wall); Haptics.Pulse(0.4f, 0.2f); }
  }
  // a channel of fire across the way: cross on floating crust, never stand still beside the ones in it
  public class CrossingTrial : Trial {
    public float ly; readonly List<Vector3> stones = new List<Vector3>(); float half;
    public override string Goal => "Cross the fire on the crust. Do not stand still beside the ones in it.";
    public override float Mod(float x, float z) => -10 * N.Smooth(half + 2, half - 2, Mathf.Abs(z - at.y));
    public CrossingTrial(float half) { this.half = half; }
    public override void Build(World w) {
      ly = d.Height(at.x, at.y + half + 3) - 1.2f;
      var m = w.Lava(new Vector3(at.x, ly, at.y), half * 2 + 6, 60, 1.6f); m.transform.localScale = new Vector3(400 / (half * 2 + 6), 1, 1);
      var p = new Vector2(at.x, at.y + half + 1); while (p.y > at.y - half - 1) { var c = new Vector3(p.x, ly - 0.1f, p.y); stones.Add(c); w.Crust(c, N.R(1.4f, 1.9f)); p += new Vector2(N.R(-1.3f, 1.3f), -N.R(1.6f, 2.0f)); }
      var sunk = new List<Vector3>(); for (int i = 0; i < 50; i++) { float x = at.x + N.R(-60, 60), z = at.y + N.R(-half, half); if (Mathf.Abs(x - at.x) > 4) sunk.Add(new Vector3(x, N.R(0, 360), z)); }
      foreach (var o in Soul.Multitude(w, sunk, Skin.Burnt, 6)) o.transform.position = new Vector3(o.transform.position.x, ly - N.R(0.6f, 1.4f), o.transform.position.z);
      for (int i = 0; i < 4; i++) w.Fire(new Vector3(at.x + N.R(-50, 50), ly, at.y + N.R(-half, half)), N.R(3, 5), false);
    }
    public override IEnumerator Run(World w, PF g) {
      for (int i = 2; i < stones.Count - 1; i += 3) { var st = stones[i]; var s = Soul.Spawn(w.root, N.Pick(Soul.Ids), new Vector3(st.x + (i % 2 == 0 ? -1.6f : 1.6f), ly - 1.6f, st.z), 0, "idle", Skin.Burnt).Deform(2.3f, N.R(-1.3f, 1.3f)); g.Go(Grasp(g, s)); }
      yield return new WaitUntil(() => g.rig.head.position.z < at.y - half - 1.5f);
    }
    IEnumerator Grasp(PF g, Soul s) { float still = 0; var home = s.transform.position;
      while (s) { yield return null; var h = g.rig.head.position; float dd = Vector2.Distance(new Vector2(h.x, h.z), new Vector2(home.x, home.z));
        s.transform.position = Vector3.MoveTowards(s.transform.position, dd < 4 ? new Vector3(home.x, ly - 0.6f, home.z) : home, Time.deltaTime * 0.7f); if (dd < 4) { s.Face(h); g.dread.Push(0.6f); }
        if (dd < 2.2f) { still = Mathf.Max(0, still + (g.rig.Noise < 0.15f ? Time.deltaTime : -Time.deltaTime * 0.5f)); if (still > 0.6f) Haptics.Pulse(0.2f + still * 0.2f, 0.04f); if (still > 1.6f) { g.Caught(s, "THEY PULLED YOU UNDER"); yield break; } } else still = 0; } }
    public override bool Fall(Vector3 h) => Mathf.Abs(h.z - at.y) < half + 1 && h.y < ly + 1.1f;
    public override Vector3 Start(World w) => w.On(at.x, at.y + half + 3, 0.05f);
    public override Vector3 End(World w) => w.On(at.x, at.y - half - 3, 0.05f);
  }
  // a pit in the way: go down its ledge, touch the dead at the bottom, climb the chain back out the far side
  public class PitTrial : Trial {
    const float R = 15, FALL = 7, DROP = 5; float rim; readonly List<Vector3> ends = new List<Vector3>(); Vector3 bottom, outTop; bool touched;
    public override string Goal => "Go down into the pit. Touch the dead at the bottom. Climb out the far side.";
    public override bool Hole(float x, float z) => (x - at.x) * (x - at.x) + (z - at.y) * (z - at.y) < (R - 1.4f) * (R - 1.4f);
    public override void Build(World w) {
      rim = d.Height(at.x + R + 2, at.y) - 0.3f;
      w.PitWall(new Vector3(at.x, rim + 0.4f, at.y), R + 0.4f, R * 0.97f, 60, 0.12f);
      w.Ledge(new Vector3(at.x, 0, at.y), R - 0.2f, rim - 0.25f, 2, DROP, FALL, 2.2f, (k, e) => ends.Add(e)); w.ClimbChain(ends[0] + Vector3.up * 2.2f + (new Vector3(ends[0].x - at.x, 0, ends[0].z - at.y)).normalized * 0.9f, DROP + 2.2f);
      bottom = ends[1]; var floor = GameObject.CreatePrimitive(PrimitiveType.Cylinder); floor.transform.SetParent(w.root, false); floor.transform.position = new Vector3(at.x, bottom.y - 1.05f, at.y); floor.transform.localScale = new Vector3(R * 2, 1, R * 2); floor.GetComponent<MeshRenderer>().sharedMaterial = Resources.Load<Material>("Materials/RockLit");
      for (int i = 0; i < 9; i++) Soul.Frozen(w.root, Soul.Ids[i % Soul.Ids.Length], Soul.Poses[(i * 3) % Soul.Poses.Length], new Vector3(at.x + N.R(-5, 5), bottom.y - 0.4f, at.y + N.R(-5, 5)), N.R(0, 360), Skin.Burnt, d.depth * 50 + i, true);
      w.Fire(new Vector3(at.x, bottom.y - 0.5f, at.y), 1.3f, true, false, true);
      outTop = new Vector3(at.x, rim, at.y - R + 0.6f); w.ClimbChain(outTop + Vector3.up * 1.5f, rim - bottom.y + 2.5f);
      w.Fire(new Vector3(at.x + R + 1.5f, rim, at.y + 1.5f), 0.6f, true, false, true);
    }
    public override IEnumerator Run(World w, PF g) {
      yield return new WaitUntil(() => Sight.Dist(new Vector3(at.x, 0, at.y)) < 4 && g.rig.head.position.y < bottom.y + 2.5f); touched = true; Sfx.Play("c_hurt5", new Vector3(at.x, bottom.y, at.y), 0.8f); Haptics.Pulse(0.6f, 0.3f);
      g.Objective("Now climb out. The chain on the far wall.");
      yield return new WaitUntil(() => g.rig.head.position.y > rim + 0.8f && g.rig.head.position.z < at.y - R + 1);
    }
    public override bool Fall(Vector3 h) => Vector2.Distance(new Vector2(h.x, h.z), at) < R + 1 && h.y < bottom.y - 6;
    public override Vector3 Start(World w) => new Vector3(at.x + R - 1.3f, rim, at.y);
    public override Vector3 End(World w) => w.On(at.x, at.y - R - 3, 0.05f);
  }
  // stay in the light of an altar fire until it burns down. When it gutters, they come in.
  public class VigilTrial : Trial {
    public float secs = 150; Light lt; readonly List<Hunter> hs = new List<Hunter>();
    public override string Goal => "Stay in the light until the fire burns down. When it gutters, hide.";
    public override void Build(World w) { var p = w.On(at.x, at.y); w.Fire(p, 1.6f, true, false, false); lt = w.Glow(p + Vector3.up * 1.5f, new Color(1, 0.45f, 0.12f), 4, 14, 0.1f); for (int i = 0; i < 5; i++) { float a = i / 5f * Mathf.PI * 2; w.Prop(N.Pick(World.Boulders), w.On(at.x + Mathf.Cos(a) * 4, at.y + Mathf.Sin(a) * 4), N.R(0.9f, 1.3f), N.R(0, 360), true, d.biome.rock); } }
    public override IEnumerator Run(World w, PF g) {
      yield return new WaitUntil(() => Sight.Dist(new Vector3(at.x, 0, at.y)) < 6);
      int n = 2 + d.depth / 20; for (int i = 0; i < n; i++) { float a = i * 2.4f; var s = Soul.Spawn(w.root, N.Pick(Soul.Ids), w.On(at.x + Mathf.Cos(a) * 18, at.y + Mathf.Sin(a) * 18), 0, "walk", Skin.Corpse).Deform(2.4f, N.R(-1.4f, 1.4f)); var h = Hunter.Make(w, s, new Rect(at.x - 20, at.y - 20, 40, 40)); h.on = false; h.onTake = () => g.Caught(s, "THE FIRE WENT OUT AND THEY CAME IN"); hs.Add(h); }
      float t = 0, next = N.R(20, 30);
      while (t < secs) {
        t += Time.deltaTime; next -= Time.deltaTime; lt.intensity = Mathf.Lerp(4, 1.2f, t / secs);
        foreach (var h in hs) if (!h.on) { float a = Time.time * 0.15f + hs.IndexOf(h) * 2.4f; var p = w.On(at.x + Mathf.Cos(a) * 13, at.y + Mathf.Sin(a) * 13); h.transform.position = Vector3.MoveTowards(h.transform.position, p, Time.deltaTime * 1.2f); h.s.Face(new Vector3(at.x, 0, at.y)); }
        if (next <= 0) { next = N.R(22, 35); lt.intensity = 0.15f; Sfx.Play("d_howl", new Vector3(at.x, 2, at.y + 15), 0.6f, 0.7f, 6); foreach (var h in hs) h.on = true; g.dread.Push(1);
          for (float u = 0; u < 5; u += Time.deltaTime) { t += Time.deltaTime; yield return null; } foreach (var h in hs) h.on = false; }
        yield return null;
      }
      foreach (var h in hs) if (h) UnityEngine.Object.Destroy(h.gameObject);
    }
  }

  // ---------------------------------------------------------------- a generated depth
  public class GeneratedDepth : Chapter {
    public readonly int depth; public Biome biome; readonly List<Trial> trials = new List<Trial>(); Vector2 exit; string verse; bool descended; Func<float, float, float> H;
    public override string Title => biome.name; public override string Sub => biome.sub;
    public GeneratedDepth(int depth) {
      this.depth = depth; var r = new System.Random(depth * 7919 + 13); biome = Biomes.All[(depth * 5 + r.Next(3)) % Biomes.All.Length]; verse = biome.verses[r.Next(biome.verses.Length)];
      // the trials: about ten minutes of them, laid from the start (z = +150) toward the way down (z = -150)
      var pool = new List<Func<Trial>>();
      if (biome.dark) pool.Add(() => new CairnTrial { n = 3 + depth / 25 });
      pool.Add(() => new VoiceTrial()); pool.Add(() => new PassTrial()); pool.Add(() => new VigilTrial { secs = 120 + depth * 1.5f }); if (!biome.furnace && biome.name != "THE WORM THAT DIETH NOT" && biome.name != "TOPHET") pool.Add(() => new PitTrial());
      if (biome.lavaSea) pool.Insert(0, () => new CrossingTrial(14 + depth / 8f)); else pool.Add(() => new CrossingTrial(10 + depth / 10f));
      int count = 2 + (r.NextDouble() < 0.5 ? 1 : 0);
      for (int i = 0; i < count; i++) { int k = i == 0 ? 0 : r.Next(pool.Count); var t = pool[k](); pool.RemoveAt(k); t.d = this; t.band = 280f / count; t.at = new Vector2((float)(r.NextDouble() - 0.5) * 50, 140 - t.band * (i + 0.5f)); trials.Add(t); }
      exit = new Vector2((float)(r.NextDouble() - 0.5) * 40, -150);
    }
    float PathDist(float x, float z) { var pts = new List<Vector2> { new Vector2(0, 160) }; foreach (var t in trials) pts.Add(t.at); pts.Add(exit); float best = 1e9f; var p = new Vector2(x, z);
      for (int i = 0; i < pts.Count - 1; i++) { var a = pts[i]; var b = pts[i + 1]; var ab = b - a; float u = Mathf.Clamp01(Vector2.Dot(p - a, ab) / ab.sqrMagnitude); best = Mathf.Min(best, Vector2.Distance(p, a + ab * u)); } return best; }
    public float Height(float x, float z) { float h = biome.H(x, z, PathDist(x, z)); foreach (var t in trials) h += t.Mod(x, z); return h; }
    public override Vector3 Spawn(World w) => cp == 0 ? w.On(0, 158, 0.05f) : trials[cp - 1].End(w);
    public override void Build(World w) {
      H = Height; var b = biome;
      w.Atmosphere(b.fog, b.density, b.sky, b.eq, b.ground, b.top, b.horizon, b.glow, new Vector3(0, 0.1f, -1), b.ambient);
      if (b.sun > 0) w.Sun(b.glow, b.sun, new Vector3(22, 160 + depth * 37 % 60, 0));
      w.Post(new Color(1, 0.88f, 0.82f), b.bloom, 0.4f, 20, b.dark ? -22 : -10, 0.26f);
      w.BuildTerrain(Height, new Rect(-180, -175, 360, 350), 257, b.layers, (x, z, y, st) => new[] { 1f, N.Smooth(0.5f, 0.7f, N.Fbm(x / 20 + depth, z / 20)) * 1.4f, N.Smooth(20, 32, st) * 3 },
        (x, z) => { foreach (var t in trials) if (t.Hole(x, z)) return true; return Vector2.Distance(new Vector2(x, z), exit) < 3.2f; });
      Func<float, float, bool> off = (x, z) => PathDist(x, z) > 5 && !trials.Exists(t => Vector2.Distance(new Vector2(x, z), t.at) < 22);
      w.Scatter(World.Boulders, 70, new Rect(-160, -160, 320, 320), new Vector2(0.4f, 2.4f), off, b.rock);
      w.Scatter(World.Cliffs, 22, new Rect(-175, -170, 350, 340), new Vector2(3, 7), (x, z) => PathDist(x, z) > 30, b.rock * 0.85f);
      w.Scatter(World.Dead, b.dead, new Rect(-120, -150, 240, 300), new Vector2(0.8f, 1.6f), off, new Color(0.26f, 0.22f, 0.2f), true, 0.05f);
      var near = new List<Vector3>(); for (int i = 0; i < b.crowdN * 4 && near.Count < b.crowdN; i++) { float x = N.R(-60, 60), z = N.R(-140, 150); float pd = PathDist(x, z); if (pd > 3 && pd < 14 && off(x, z)) near.Add(new Vector3(x, N.R(0, 360), z)); }
      Soul.Crowd(w, near, b.crowd); murmur = near;
      var far = new List<Vector3>(); for (int i = 0; i < b.multitude * 4 && far.Count < b.multitude; i++) { float x = N.R(-150, 150), z = N.R(-150, 150); if (PathDist(x, z) > 14 && off(x, z)) far.Add(new Vector3(x, N.R(0, 360), z)); }
      Soul.Multitude(w, far, b.crowd, 8, b.graves);
      int lit = 0; for (int i = 0; i < b.fires; i++) { float x = N.R(-80, 80), z = N.R(-140, 150); if (PathDist(x, z) < 3 || !off(x, z)) continue; w.Fire(w.On(x, z), N.R(0.8f, 2.2f) * (b.furnace ? 1.6f : 1), true, false, lit++ < 3); }
      for (int i = 0; i < b.columns; i++) w.Column(w.On(N.R(-120, 120), N.R(-160, 160)), N.R(6, 14), N.R(60, 150), b.glow);
      if (b.chains) for (int i = 0; i < 26; i++) { float x = N.R(-60, 60), z = N.R(-140, 150); if (PathDist(x, z) < 3) continue; var bottom = w.On(x, z, N.R(2.5f, 6)); Hang(w, bottom); }
      if (b.graves) for (int i = 0; i < 40; i++) { float x = N.R(-50, 50), z = N.R(-140, 150); if (PathDist(x, z) < 4 || !off(x, z)) continue; Grave(w, x, z); }
      // the way down: a black hole in the ground, rimmed with stones, glowing red far below
      for (int i = 0; i < 14; i++) { float a = i / 14f * Mathf.PI * 2; w.Prop(N.Pick(World.Boulders), w.On(exit.x + Mathf.Cos(a) * 4.2f, exit.y + Mathf.Sin(a) * 4.2f), N.R(0.5f, 0.9f), N.R(0, 360), false, b.rock); }
      w.Glow(w.On(exit.x, exit.y, -8), new Color(1, 0.25f, 0.05f), 5, 20, 0.3f); w.Smoke(w.On(exit.x, exit.y, -3), 1.5f, 1.5f, new Color(0.1f, 0.03f, 0.02f), 0.4f);
      foreach (var t in trials) t.Build(w);
      if (b.embers) w.Air(true, 450, 30, 0.05f); else w.Air(false, 450, 30, 0.04f);
    }
    List<Vector3> murmur;
    void Hang(World w, Vector3 bottom) { var c = GameObject.CreatePrimitive(PrimitiveType.Cylinder); UnityEngine.Object.Destroy(c.GetComponent<Collider>()); c.transform.SetParent(w.root, false); float len = 60; c.transform.position = bottom + Vector3.up * (len / 2 + 1.8f); c.transform.localScale = new Vector3(0.06f, len / 2, 0.06f); c.GetComponent<MeshRenderer>().sharedMaterial = Resources.Load<Material>("Materials/Iron");
      var body = Soul.Frozen(w.root, N.Pick(Soul.Ids), Soul.Poses[UnityEngine.Random.Range(0, Soul.Poses.Length)], bottom + Vector3.up * 1.8f, N.R(0, 360), Skin.Corpse, UnityEngine.Random.Range(0, 99999)); body.transform.rotation = Quaternion.Euler(180, N.R(0, 360), 0); body.AddComponent<Sway>(); }
    void Grave(World w, float x, float z) { var p = w.On(x, z); var yaw = N.R(0, 360); var lid = GameObject.CreatePrimitive(PrimitiveType.Cube); lid.transform.SetParent(w.root, false); lid.transform.position = p + Quaternion.Euler(0, yaw, 0) * new Vector3(1.1f, 0.1f, 0); lid.transform.rotation = Quaternion.Euler(0, yaw, 14); lid.transform.localScale = new Vector3(1, 0.15f, 2.2f); lid.GetComponent<MeshRenderer>().sharedMaterial = Resources.Load<Material>("Materials/RockLit");
      var mound = GameObject.CreatePrimitive(PrimitiveType.Cube); UnityEngine.Object.Destroy(mound.GetComponent<Collider>()); mound.transform.SetParent(w.root, false); mound.transform.position = p + Vector3.down * 0.35f; mound.transform.rotation = Quaternion.Euler(0, yaw, 0); mound.transform.localScale = new Vector3(1.0f, 0.5f, 2.1f); mound.GetComponent<MeshRenderer>().sharedMaterial = Resources.Load<Material>("Materials/RockLit");
      if (UnityEngine.Random.value < 0.6f) Soul.Frozen(w.root, N.Pick(Soul.Ids), Soul.Poses[UnityEngine.Random.Range(0, Soul.Poses.Length)], p + Vector3.up * 0.05f, yaw, Skin.Raw, UnityEngine.Random.Range(0, 99999), true); }
    public override bool OnFell(World w, PF g) {
      var h = g.rig.head.position; if (Vector2.Distance(new Vector2(h.x, h.z), exit) < 5) { descended = true; return true; }
      foreach (var t in trials) if (t.Fall(h)) return false;   // fell in a trial: back to its start
      return false;
    }
    public override IEnumerator Run(World w, PF g) {
      Sfx.Loop("amb1", 0.1f, w.root); Spatial.Room(w.root, biome.room); g.Go(Whispers(g)); Spatial.Surround(w.root, biome.dark ? 0.15f : 0.22f, biome.furnace ? 260 : 500, 0.25f); g.Go(Lament(w, biome.dark ? 3.5f : 2.5f)); if (biome.dark) g.Go(Gnash()); g.Go(Murmurs(w, murmur, 2.6f));
      g.rig.killFloor = h => { if (Vector2.Distance(new Vector2(h.x, h.z), exit) < 5 && h.y < Height(h.x, h.z) - 2) return true; foreach (var t in trials) if (t.Fall(h)) return true; return h.y < Height(h.x, h.z) - 8; };
      // what hunts this depth grows with depth
      int nh = Mathf.Min(1 + depth / 12, 5); var area = new Rect(-70, -150, 140, 300);
      for (int i = 0; i < nh; i++) { var p = new Vector2(N.R(-50, 50), N.R(-130, 60)); var s = Soul.Spawn(w.root, N.Pick(Soul.Ids), w.On(p.x, p.y), 0, "walk", biome.dark ? Skin.Corpse : Skin.Burnt).Deform(2.4f, N.R(-1.4f, 1.4f)); var h = Hunter.Make(w, s, area); h.sight = 12 + depth * 0.1f; h.run = 2.1f + depth * 0.004f; h.onTake = () => g.Caught(s, "TAKEN, AT THE " + Depths.Roman(depth) + " DEPTH"); }
      if (depth >= 3) Stalker.Make(w, N.Pick(Soul.Ids), Skin.Corpse, 20, Mathf.Max(0.9f, 1.8f - depth * 0.01f)).Begin();
      if (biome.dark) Nephilim.Make(w, 2 + depth / 30).Begin();
      if (depth % 11 == 0) { var L = Legion.Make(w, w.On(trials[trials.Count - 1].at.x + 10, trials[trials.Count - 1].at.y)); g.Go(LegionHunt(w, g, L)); }
      if (depth % 4 == 2) { var cs = Soul.Spawn(w.root, N.Pick(Soul.Ids), w.On(N.R(-20, 20), 100), 0, "sad_pose", Skin.Burnt).Deform(2.8f, -1.45f); var c = Crawler.Make(w, cs); c.onCatch = () => g.Caught(cs, "IT GOT HOLD OF YOU"); c.on = true; }
      yield return new WaitForSeconds(2.5f);
      if (cp == 0) { var v = Verses.Get(verse); yield return g.SayText(v.id, v.where, v.text); }
      for (int i = cp; i < trials.Count; i++) { g.Objective(trials[i].Goal); yield return trials[i].Run(w, g); g.Checkpoint(i + 1); }
      g.Objective("Find the way down."); if (g.ember) g.ember.fuel = 1;
      yield return new WaitUntil(() => descended);
      g.rig.Fade(1); g.rig.holdY = true; Sfx.Play("d_roar1", g.rig.head.position + Vector3.down * 15, 0.7f, 0.4f, 8);
      for (float t = 0, v2 = 3; t < 2.5f; t += Time.deltaTime) { v2 += Time.deltaTime * 6; g.rig.transform.position += Vector3.down * v2 * Time.deltaTime; yield return null; }
    }
    IEnumerator LegionHunt(World w, PF g, Legion L) {
      while (true) { yield return null; var lp = L.transform.position; float dd = Sight.Dist(lp); if (dd < 30) g.dread.Push(1 - dd / 30);
        if (!Sight.Seen(lp, 0.25f) && dd < 45) { var to = g.rig.head.position - lp; to.y = 0; var p = lp + to.normalized * (0.8f + depth * 0.005f) * Time.deltaTime; L.transform.position = w.On(p.x, p.z); }
        if (dd < 1.6f) { g.Caught(null, "LEGION TOOK YOU INTO ITSELF"); yield break; } }
    }
  }
  public class Sway : MonoBehaviour { float ph; void Start() { ph = UnityEngine.Random.value * 10; } void Update() { transform.rotation = Quaternion.Euler(180 + Mathf.Sin(Time.time * 0.4f + ph) * 3, transform.eulerAngles.y + Time.deltaTime * 2, Mathf.Cos(Time.time * 0.3f + ph) * 3); } }
}
