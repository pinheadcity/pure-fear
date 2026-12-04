using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;

namespace PureFear {
  public abstract class Chapter {
    public abstract string Title { get; } public abstract string Sub { get; }
    public int cp;                                         // checkpoint reached (set before Build)
    public abstract Vector3 Spawn(World w);                // where you stand at the current checkpoint
    public float spawnYaw = 180;                           // the descent always runs toward -z
    public abstract void Build(World w);
    public abstract IEnumerator Run(World w, PF g);
    public virtual bool OnFell(World w, PF g) => false;    // true: the fall is part of the chapter
    protected static IEnumerator Wait(float s) { yield return new WaitForSeconds(s); }
    protected static List<Vector3> Pts(int n, Rect a, Func<float, float, bool> keep, Func<float, float, float> yaw) { var l = new List<Vector3>(); for (int i = 0; i < n * 30 && l.Count < n; i++) { float x = N.R(a.xMin, a.xMax), z = N.R(a.yMin, a.yMax); if (keep(x, z)) l.Add(new Vector3(x, yaw(x, z), z)); } return l; }
    protected static float D2(Vector3 a, Vector2 b) => Vector2.Distance(new Vector2(a.x, a.z), b);
    protected static IEnumerator Lament(World w, float every, float near = 8, float far = 25) {
      var names = new[] { "moan1", "moan2", "moan3", "moan4", "moan5", "c_hurt2", "c_hurt3", "c_hurt4", "c_hurt5", "c_cough2" };
      while (true) { yield return Wait(every * N.R(0.6f, 1.6f)); var h = PF.I.rig.head.position; float a = N.R(0, 6.28f), d = N.R(near, far); Sfx.Play(N.Pick(names), new Vector3(h.x + Mathf.Cos(a) * d, h.y - 1, h.z + Mathf.Sin(a) * d), N.R(0.25f, 0.5f), N.R(0.7f, 1f), 4); }
    }
    protected static IEnumerator Murmurs(World w, List<Vector3> pts, float r = 3) {
      var left = new List<string>(Lines.Souls); var done = new HashSet<int>();
      while (true) { yield return null; for (int i = 0; i < pts.Count; i++) { if (done.Contains(i)) continue; if (Sight.Dist(pts[i]) < r) { done.Add(i); string id = left.Count > 0 ? left[UnityEngine.Random.Range(0, left.Count)] : N.Pick(Lines.Souls); left.Remove(id); PF.I.Go(PF.I.Say(id, w.On(pts[i].x, pts[i].z, 1.2f), 0.85f)); yield return Wait(7); break; } } }
    }
    // voices of the lost, whispered close and circling the head, more often the more afraid you are
    protected static IEnumerator Whispers(PF g) { while (true) { yield return Wait(N.R(14, 30) * (1.2f - g.dread.level)); if (UnityEngine.Random.value < 0.5f) g.Go(Spatial.Circle(N.Pick(Lines.Souls), 0.3f, N.R(0.5f, 0.9f), N.R(3, 5))); else Spatial.AtEar("breath1", 0.35f, N.R(0.75f, 0.95f)); } }
    protected static IEnumerator Gnash() { var n = new[] { "c_eat1", "c_eat2", "c_eat3", "c_eat4", "squish2", "squish5" }; while (true) { yield return Wait(N.R(1.5f, 4)); var h = PF.I.rig.head.position; float a = N.R(0, 6.28f), d = N.R(2, 7); Sfx.Play(N.Pick(n), new Vector3(h.x + Mathf.Cos(a) * d, h.y - 0.4f, h.z + Mathf.Sin(a) * d), N.R(0.2f, 0.4f), N.R(0.55f, 0.7f), 1.2f); } }
  }

  // ================================================================== 1. OUTER DARKNESS  (Job 10:22, Matthew 8:12)
  // A black plain. Your only light is an ember in your hand, and it is dying. Three cairns of dead embers lie somewhere
  // out there: give them fire to keep yours. The blind ones hunt by light and by sound. Cover the ember to hide.
  public class OuterDarkness : Chapter {
    public override string Title => "OUTER DARKNESS"; public override string Sub => "You do not remember dying. Nobody does.";
    static readonly Vector2[] C = { new Vector2(-35, -30), new Vector2(38, -75), new Vector2(-24, -125) };
    const float FIREZ = -185;
    static float H(float x, float z) => 4.5f * N.Fbm(x / 55, z / 55) + 1.6f * N.Fbm(x / 14 + 9, z / 14) + 0.25f * N.Fbm(x / 3, z / 3);
    static bool Crack(float x, float z) { if (z > 30 || z < FIREZ + 15) return false; foreach (var c in C) if (Vector2.Distance(c, new Vector2(x, z)) < 9) return false; return Mathf.Abs(N.Noise(x / 26 + 40, z / 26) - 0.5f) < 0.012f; }
    public override Vector3 Spawn(World w) => cp == 0 ? w.On(0, 40, 0.05f) : w.On(C[cp - 1].x + 2.5f, C[cp - 1].y + 2.5f, 0.05f);
    List<Vector3> near; CairnLogic[] cairns = new CairnLogic[3];
    public override void Build(World w) {
      w.Atmosphere(new Color(0.006f, 0.002f, 0.002f), 0.05f, new Color(0.2f, 0.08f, 0.06f), new Color(0.05f, 0.02f, 0.015f), new Color(0.006f, 0.003f, 0.003f), Color.black, new Color(0.05f, 0.008f, 0.004f), new Color(0.55f, 0.09f, 0.02f), new Vector3(0, 0, -1), 1);
      w.Post(new Color(1, 0.9f, 0.86f), 0.8f, 0.45f, 24, -25, 0.3f);
      w.BuildTerrain(H, new Rect(-120, -210, 240, 280), 257, new[] { ("moon_dusted_02", 7f), ("burned_ground_01", 6f), ("dark_rock", 5f) },
        (x, z, y, st) => new[] { 1f, N.Smooth(0.5f, 0.7f, N.Fbm(x / 20, z / 20)) * 1.5f, N.Smooth(18, 30, st) * 3 }, Crack);
      w.Scatter(World.Boulders, 70, new Rect(-90, -190, 180, 230), new Vector2(0.4f, 2.2f), (x, z) => !Crack(x, z) && Mathf.Abs(x) + Mathf.Abs(z - 40) > 4, new Color(0.5f, 0.46f, 0.44f));
      w.Scatter(World.Cliffs, 18, new Rect(-115, -205, 230, 270), new Vector2(2.5f, 6f), (x, z) => Mathf.Abs(x) > 50 || z < -195, new Color(0.42f, 0.38f, 0.36f));
      w.Scatter(World.Dead, 16, new Rect(-80, -180, 160, 210), new Vector2(0.8f, 1.5f), (x, z) => !Crack(x, z), new Color(0.28f, 0.25f, 0.23f), true, 0.05f);
      near = Pts(30, new Rect(-60, -170, 120, 200), (x, z) => !Crack(x, z), (x, z) => N.R(0, 360)); Soul.Crowd(w, near, Skin.Ash);
      Soul.Multitude(w, Pts(160, new Rect(-100, -190, 200, 220), (x, z) => !Crack(x, z), (x, z) => N.R(0, 360)), Skin.Ash, 10);
      for (int i = 0; i < 3; i++) { int k = i; var go = w.Cairn(w.On(C[i].x, C[i].y), () => PF.I.Checkpoint(k + 1)); cairns[i] = go.GetComponent<CairnLogic>(); if (i < cp) { cairns[i].lit = true; w.Fire(w.On(C[i].x, C[i].y, 0.2f), 1.1f, true, false, true); } }
      w.Column(new Vector3(0, w.Ground(0, FIREZ), FIREZ), 14, 90, new Color(0.9f, 0.25f, 0.05f)); for (int i = -1; i <= 1; i++) w.Fire(w.On(i * 6, FIREZ), 5, false, false, i == 0);
      w.Air(false, 500, 30, 0.04f);
    }
    public override IEnumerator Run(World w, PF g) {
      Sfx.Loop("amb1", 0.1f, w.root); Spatial.Surround(w.root, 0.15f, 500); Spatial.Room(w.root, AudioReverbPreset.Mountains); g.Go(Lament(w, 3.5f)); g.Go(Whispers(g)); g.Go(Gnash()); g.Go(Murmurs(w, near, 2.6f));
      g.rig.killFloor = h => h.y < H(h.x, h.z) - 2.5f;
      var em = g.GiveEmber(); em.fuel = cp == 0 ? 0.55f : 1; em.burn = 1f / 110;
      var range = new Rect(-60, -160, 120, 170);
      foreach (var p in new[] { new Vector2(-20, -10), new Vector2(25, -100) }) { var s = Soul.Spawn(w.root, N.Pick(Soul.Ids), w.On(p.x, p.y), 0, "walk", Skin.Corpse).Deform(2.6f, N.R(-1.4f, 1.4f)); var h = Hunter.Make(w, s, range); h.sight = 16; h.hearing = 10; h.onTake = () => g.Caught(s, "THE BLIND ONES FOUND YOU"); }
      var giants = Nephilim.Make(w, 3); var s1 = Stalker.Make(w, "dale", Skin.Corpse); var s2 = Stalker.Make(w, "mama", Skin.Corpse, 24, 2.2f);
      yield return Wait(2.5f);
      if (cp == 0) { yield return g.Say("v_job"); g.Objective("Your light is dying. Find the three cairns and give them fire."); yield return Wait(5); g.Objective("Close your hand around the ember to hide its light (grip, or F)."); }
      giants.Begin(); s1.Begin();
      while (true) { int lit = 0; foreach (var c in cairns) if (c.lit) lit++; if (lit >= 3) break; if (lit >= 1 && g.checkpoint >= 1) s2.Begin(); yield return Wait(1); }
      yield return g.Say("v_dark");
      g.Objective("Go to the great fire.");
      yield return new WaitUntil(() => g.rig.head.position.z < FIREZ + 12);
    }
  }

  // ================================================================== 2. THE BOTTOMLESS PIT  (Revelation 9, Jude 1:6)
  // Cross the plain past Legion, find the way down, and descend the ledge cut into the wall of the pit, climbing down
  // chains between its turns. The chained ones lunge at anything that hurries past. When the buzzing rises, hide.
  public class Pit : Chapter {
    public override string Title => "THE BOTTOMLESS PIT"; public override string Sub => "And the sun and the air were darkened by reason of the smoke of the pit.";
    const float PX = 0, PZ = -40, PR = 22, RIM = -1.5f, FALL = 9, DROP = 6; const int TURNS = 3;
    static float H(float x, float z) { float r = Mathf.Sqrt((x - PX) * (x - PX) + (z - PZ) * (z - PZ)), b = 3 * N.Fbm(x / 30, z / 30) + 1.2f * N.Ridged(x / 9, z / 9) - 1.5f * N.Smooth(70, 25, r); float k = N.Smooth(PR + 1, PR + 9, r); return b * k + RIM * (1 - k); }
    readonly List<Vector3> ends = new List<Vector3>(); Vector3 entry; List<Vector3> edge; Legion legion; LocustFlight flight; bool atBottom, descending;
    float LedgeY(int k) => RIM - 0.25f - k * (FALL + DROP);
    public override Vector3 Spawn(World w) => cp switch { 0 => w.On(0, 50, 0.05f), 1 => entry + Vector3.up * 0.1f, _ => ends[cp - 2] + Vector3.down * DROP + Vector3.up * 0.1f };
    public override void Build(World w) {
      w.Atmosphere(new Color(0.03f, 0.012f, 0.008f), 0.022f, new Color(0.55f, 0.22f, 0.12f), new Color(0.2f, 0.07f, 0.04f), new Color(0.03f, 0.01f, 0.01f), new Color(0.01f, 0.004f, 0.003f), new Color(0.16f, 0.04f, 0.02f), new Color(0.6f, 0.15f, 0.04f), new Vector3(0, 0.2f, -1), 1.2f);
      w.Sun(new Color(1, 0.35f, 0.15f), 0.8f, new Vector3(25, 0, 0));
      w.Post(new Color(1, 0.86f, 0.8f), 0.9f, 0.38f, 18, -12, 0.25f);
      w.BuildTerrain(H, new Rect(-90, -120, 180, 180), 257, new[] { ("dark_rock", 5f), ("burned_ground_01", 6f), ("cliff_side", 4f) },
        (x, z, y, st) => new[] { 1f, N.Smooth(0.45f, 0.7f, N.Fbm(x / 16, z / 16)) * 1.2f, N.Smooth(20, 32, st) * 3 }, (x, z) => (x - PX) * (x - PX) + (z - PZ) * (z - PZ) < PR * PR);
      w.PitWall(new Vector3(PX, RIM + 0.25f, PZ), PR + 0.4f, PR * 0.96f, 200, 0.12f);
      w.Ledge(new Vector3(PX, 0, PZ), PR - 0.2f, RIM - 0.25f, TURNS, DROP, FALL, 2.3f, (k, end) => ends.Add(end));
      entry = new Vector3(PX + PR - 1.3f, RIM - 0.2f, PZ);
      for (int k = 0; k < TURNS - 1; k++) w.ClimbChain(ends[k] + Vector3.up * 2.2f + (new Vector3(ends[k].x - PX, 0, ends[k].z - PZ)).normalized * 0.9f, DROP + 2.2f);
      // hollows to hide in, every third of a turn, each under an overhang
      for (int k = 0; k < TURNS; k++) for (int j = 1; j <= 3; j++) { float a = (k + j / 3.2f) * Mathf.PI * 2 * 0.92f; var o = new Vector3(Mathf.Cos(a), 0, Mathf.Sin(a)); var p = new Vector3(PX, LedgeY(k) - FALL * j / 3.2f, PZ) + o * (PR - 1.2f);
        w.Hollow(p, 1.4f); w.Prop(N.Pick(World.Cliffs), p + o * 1.0f + Vector3.up * 2.6f, 0.9f, -a * Mathf.Rad2Deg, false, new Color(0.5f, 0.42f, 0.38f), 0.5f); w.Glow(p + Vector3.up * 1.2f, new Color(0.9f, 0.3f, 0.08f), 0.5f, 3.5f, 0.3f); }
      for (int i = 0; i < 26; i++) { float a = i / 26f * Mathf.PI * 2, r = PR + N.R(0.8f, 3); if (Mathf.Abs(Mathf.DeltaAngle(a * Mathf.Rad2Deg, 0)) < 12) continue; w.Prop(N.Pick(World.Boulders), w.On(PX + Mathf.Cos(a) * r, PZ + Mathf.Sin(a) * r), N.R(0.5f, 1.3f), N.R(0, 360), false, new Color(0.6f, 0.52f, 0.48f)); }
      w.Scatter(World.Boulders, 40, new Rect(-70, -110, 140, 165), new Vector2(0.4f, 2f), (x, z) => Vector2.Distance(new Vector2(x, z), new Vector2(PX, PZ)) > PR + 6 && Mathf.Abs(x) > 3, new Color(0.6f, 0.52f, 0.48f));
      w.Scatter(World.Cliffs, 12, new Rect(-85, -115, 170, 170), new Vector2(3, 6), (x, z) => Vector2.Distance(new Vector2(x, z), new Vector2(PX, PZ)) > PR + 25 && Mathf.Abs(x) > 18, new Color(0.5f, 0.42f, 0.38f));
      w.Fire(new Vector3(entry.x + 1.2f, RIM, entry.z + 1.5f), 0.7f, true, false, true);   // a fire marks the way down
      w.Column(new Vector3(PX, -70, PZ), 12, 160, new Color(1, 0.3f, 0.06f)); w.Glow(new Vector3(PX, -30, PZ), new Color(1, 0.35f, 0.08f), 9, 90, 0.2f);
      for (int i = 0; i < 6; i++) w.Fire(new Vector3(PX + N.R(-6, 6), -55, PZ + N.R(-6, 6)), 6, false);
      // bound in everlasting chains under darkness (Jude 1:6)
      for (int i = 0; i < 7; i++) { float a = i / 7f * Mathf.PI * 2 + 0.4f, y = -60 - (i % 3) * 9; var p = new Vector3(PX + Mathf.Cos(a) * (PR - 2), y, PZ + Mathf.Sin(a) * (PR - 2));
        var b = Soul.Frozen(w.root, Soul.Ids[i % 3], Soul.Poses[i % Soul.Poses.Length], p, Mathf.Atan2(PX - p.x, PZ - p.z) * Mathf.Rad2Deg, Skin.Burnt, 500 + i); b.transform.localScale = Vector3.one * 2.6f;
        w.Chain(p + Vector3.up * 4f, new Vector3(PX + Mathf.Cos(a) * (PR - 0.2f), y + 14, PZ + Mathf.Sin(a) * (PR - 0.2f)), 0.35f); }
      edge = Pts(24, new Rect(PX - PR - 14, PZ - PR - 14, (PR + 14) * 2, (PR + 14) * 2), (x, z) => { float r = Vector2.Distance(new Vector2(x, z), new Vector2(PX, PZ)); return r > PR + 2 && r < PR + 13 && !(Mathf.Abs(x) < 4 && z > PZ) && !(x > PX + PR - 3 && Mathf.Abs(z - PZ) < 5); }, (x, z) => Mathf.Atan2(PX - x, PZ - z) * Mathf.Rad2Deg);
      Soul.Crowd(w, edge, Skin.Burnt);
      legion = Legion.Make(w, w.On(6.5f, 16)); flight = LocustFlight.Make(w, new Vector3(PX, -10, PZ), 6);
      w.Air(true, 400, 30, 0.05f);
    }
    public override IEnumerator Run(World w, PF g) {
      Sfx.Loop("amb1", 0.12f, w.root); Spatial.Surround(w.root, 0.2f, 500); Spatial.Surround(w.root, 0.12f, 220, 0.2f); Spatial.Room(w.root, AudioReverbPreset.Cave); g.Go(Lament(w, 3, 6, 30)); g.Go(Rumbles()); g.Go(LegionVoice(w, g));
      if (cp == 0) g.Go(Murmurs(w, edge, 2.4f));
      // Legion drifts toward you whenever you are not looking at it
      g.Go(LegionHunt(w, g));
      // falling off the ledge: back to the last place you stood safe (the true fall comes at the bottom)
      g.rig.killFloor = h => { if (!descending) return h.y < RIM - 4 && !atBottom; int k = Mathf.Clamp(g.checkpoint - 1, 0, TURNS - 1); return !atBottom && h.y < LedgeY(k) - FALL - DROP - 4; };
      // the chained ones on the ledge: they lunge at anything that hurries past
      for (int k = 0; k < TURNS; k++) for (int j = 0; j < 2; j++) { float a = (k + 0.3f + j * 0.35f) * Mathf.PI * 2 * 0.92f; var o = new Vector3(Mathf.Cos(a), 0, Mathf.Sin(a)); var p = new Vector3(PX, LedgeY(k) - FALL * (0.3f + j * 0.35f), PZ) + o * (PR + 0.2f);
        var s = Soul.Spawn(w.root, N.Pick(Soul.Ids), p, -a * Mathf.Rad2Deg - 90, "sneak_pose", Skin.Burnt).Deform(2.2f, N.R(-1.3f, 1.3f)); s.Face(new Vector3(PX, p.y, PZ)); w.Chain(s.Head + o * 0.2f, p + o * 0.8f + Vector3.up * 5, 0.25f); g.Go(Lunge(w, g, s, p)); }
      yield return Wait(2.5f);
      if (cp == 0) { g.Objective("Find the way down into the pit."); yield return new WaitUntil(() => g.rig.head.position.z < 34); yield return g.Say("v_pit"); }
      if (cp <= 1) { yield return new WaitUntil(() => Vector3.Distance(g.rig.head.position, entry + Vector3.up * 1.5f) < 4); if (cp == 0) g.Checkpoint(1); }
      descending = true; g.Objective("Go down. When the buzzing rises, get into a hollow and stay low."); g.Go(Swarms(w, g));
      for (int k = Mathf.Max(0, g.checkpoint - 1); k < TURNS - 1; k++) { int kk = k; yield return new WaitUntil(() => g.rig.head.position.y < ends[kk].y - DROP + 1.6f + 0.4f); g.Checkpoint(k + 2); }
      yield return new WaitUntil(() => Vector3.Distance(g.rig.head.position, ends[TURNS - 1] + Vector3.up * 1.5f) < 3);
      atBottom = true; g.rig.canMove = false; yield return g.Say("v_seek"); yield return Wait(1);
      g.Objective("The pit has no bottom. Step off."); g.rig.canMove = true; float y0 = g.rig.head.position.y;
      yield return new WaitUntil(() => g.rig.head.position.y < y0 - 3);
      g.rig.Fade(1); Sfx.Play("d_roar3", g.rig.head.position + Vector3.down * 20, 0.9f, 0.35f, 8); g.rig.holdY = true;
      for (float t = 0, v = 4; t < 3.5f; t += Time.deltaTime) { v += Time.deltaTime * 6; g.rig.transform.position += Vector3.down * v * Time.deltaTime; yield return null; }
    }
    IEnumerator Lunge(World w, PF g, Soul s, Vector3 home) {
      while (true) { yield return null; float d = Vector3.Distance(g.rig.head.position, s.Head); if (d > 2.6f || atBottom) continue;
        s.Face(g.rig.head.position); g.dread.Push(0.7f);
        if (g.rig.Noise > 0.3f || d < 1.1f) { Sfx.Play("c_scream1", s.Head, 0.8f, N.R(0.8f, 1), 1); Haptics.Pulse(1, 0.4f); var to = (g.rig.head.position - s.Head); to.y = 0;
          for (float t = 0; t < 0.25f; t += Time.deltaTime) { s.transform.position = home + to.normalized * Mathf.Min(to.magnitude - 0.4f, 1.2f) * (t / 0.25f); yield return null; }
          if (Vector3.Distance(g.rig.head.position, s.Head) < 1.2f) { g.Caught(s, "THEY PULLED YOU INTO THE DARK"); yield break; }
          yield return Wait(1); for (float t = 0; t < 1; t += Time.deltaTime) { s.transform.position = Vector3.Lerp(s.transform.position, home, t); yield return null; } yield return Wait(2); } }
    }
    IEnumerator Swarms(World w, PF g) {
      var buzz = Sfx.NoiseBed(w.root, 0, 900, 0.4f, 1.6f);
      while (!atBottom) {
        yield return Wait(N.R(25, 40)); if (atBottom) break;
        for (float t = 0; t < 7; t += Time.deltaTime) { buzz.volume = t / 7 * 0.35f; g.dread.Push(t / 7); yield return null; }   // warning: it is coming up
        flight.rise = 1; float hit = 0;
        for (float t = 0; t < 6; t += Time.deltaTime) { flight.close = Mathf.Sin(t / 6 * Mathf.PI); buzz.volume = 0.45f; Haptics.Pulse(0.3f, 0.05f);
          bool safe = HideZone.Inside(g.rig.head.position) && g.rig.Crouched; if (!safe) { hit += Time.deltaTime; if (hit > 1.2f) { buzz.volume = 0; g.Caught(null, "THE LOCUSTS TOOK YOU OFF THE LEDGE"); yield break; } }
          yield return null; }
        flight.rise = 0; flight.close = 0; foreach (Transform c in flight.transform) c.gameObject.SetActive(false);
        for (float t = 0; t < 3; t += Time.deltaTime) { buzz.volume = 0.45f * (1 - t / 3); yield return null; }
      }
    }
    IEnumerator LegionHunt(World w, PF g) {
      while (true) { yield return null; if (descending) yield break; var lp = legion.transform.position; float d = Sight.Dist(lp);
        if (d < 30) g.dread.Push(1 - d / 30);
        if (!Sight.Seen(lp, 0.25f) && d < 40) { var to = g.rig.head.position - lp; to.y = 0; var p = lp + to.normalized * 0.9f * Time.deltaTime; legion.transform.position = w.On(p.x, p.z); }
        if (d < 1.6f) { g.Caught(null, "LEGION TOOK YOU INTO ITSELF"); yield break; } }
    }
    IEnumerator Rumbles() { while (true) { yield return Wait(N.R(10, 20)); Sfx.Play(N.Pick(new[] { "d_roar1", "d_roar2", "d_monster1", "d_monster4" }), new Vector3(PX, -40, PZ), 0.5f, N.R(0.35f, 0.45f), 8); } }
    IEnumerator LegionVoice(World w, PF g) {
      bool named = false; var m = new[] { "moan1", "moan2", "moan3", "moan4", "moan5", "c_hurt3", "c_hurt5" };
      while (!descending) { yield return Wait(N.R(1.5f, 3.5f)); float d = Sight.Dist(legion.transform.position); if (d > 30) continue;
        for (int k = 0; k < 3; k++) Sfx.Play(N.Pick(m), legion.HeadPos, 0.35f, 0.55f + k * 0.15f, 3);
        if (!named && d < 10) { named = true; foreach (var r in new[] { 1f, 0.93f, 0.86f }) Sfx.Play("l_legion", legion.HeadPos, 1.1f, r, 3, voice: true); g.Caption("l_legion", 6); Haptics.Pulse(0.7f, 0.6f); } }
    }
  }

  // ================================================================== 3. GEHENNA  (Mark 9:44, Luke 16)
  // Follow the valley toward the voice crying out. The pass is choked with the dead: drag them aside, while the burnt
  // one that got up off the heap comes closer every time you look away.
  public class Gehenna : Chapter {
    public override string Title => "GEHENNA"; public override string Sub => "The valley where the fires were never put out.";
    static float M(float z) => 6 * Mathf.Sin(z / 40); const float G0 = -132, G1 = -148, PASSZ = -55;
    static float Width(float z) => Mathf.Lerp(6, 1.6f, N.Smooth(14, 2, Mathf.Abs(z - PASSZ)));
    static float H(float x, float z) { float dx = Mathf.Abs(x - M(z)), wd = Width(z), walls = 18 * N.Smooth(wd, wd + 30, dx) + 5 * N.Ridged(x / 12, z / 12) * N.Smooth(wd + 4, wd + 24, dx) + 9 * N.Smooth(wd, wd + 3, dx) * N.Smooth(16, 0, Mathf.Abs(z - PASSZ)); float h = walls + 1.2f * N.Fbm(x / 8, z / 8) + 0.25f * N.Fbm(x / 2, z / 2) + z * 0.02f; float gulf = N.Smooth(G0 + 2, G0 - 2, z) * (1 - N.Smooth(G1 + 2, G1 - 2, z)); return h - 70 * gulf; }
    List<Vector3> heaps = new List<Vector3>(); Vector2 wake; readonly List<(Transform t, Vector3 p0)> blockers = new List<(Transform, Vector3)>(); GameObject wall;
    public override Vector3 Spawn(World w) => cp == 0 ? w.On(0, 40, 0.05f) : cp == 1 ? w.On(M(PASSZ + 10), PASSZ + 10, 0.05f) : w.On(M(PASSZ - 8), PASSZ - 8, 0.05f);
    public override void Build(World w) {
      w.Atmosphere(new Color(0.06f, 0.02f, 0.012f), 0.02f, new Color(0.9f, 0.38f, 0.18f), new Color(0.3f, 0.1f, 0.05f), new Color(0.04f, 0.01f, 0.01f), new Color(0.02f, 0.005f, 0.003f), new Color(0.3f, 0.08f, 0.03f), new Color(1, 0.75f, 0.45f), new Vector3(0, 0.15f, -1), 1.1f);
      w.Sun(new Color(1, 0.45f, 0.2f), 0.7f, new Vector3(30, 20, 0));
      w.Post(new Color(1, 0.85f, 0.78f), 1f, 0.35f, 18, -8, 0.22f);
      w.BuildTerrain(H, new Rect(-70, -180, 140, 230), 257, new[] { ("mud_cracked_dry_03", 4f), ("burned_ground_01", 6f), ("dark_rock", 5f) },
        (x, z, y, st) => new[] { N.Smooth(10, 4, Mathf.Abs(x - M(z))) * 2 + 0.2f, 1f, N.Smooth(22, 34, st) * 3 });
      Func<float, float, bool> floor = (x, z) => Mathf.Abs(x - M(z)) < Width(z) + 3 && z > G0 + 2;
      w.Scatter(World.Boulders, 60, new Rect(-50, -170, 100, 215), new Vector2(0.8f, 3f), (x, z) => Mathf.Abs(x - M(z)) > Width(z) + 2, new Color(0.6f, 0.48f, 0.42f));
      w.Scatter(World.Cliffs, 16, new Rect(-65, -175, 130, 220), new Vector2(3, 6), (x, z) => Mathf.Abs(x - M(z)) > 20, new Color(0.5f, 0.38f, 0.32f));
      w.Scatter(World.Dead, 28, new Rect(-40, -130, 80, 170), new Vector2(0.9f, 1.6f), (x, z) => Mathf.Abs(x - M(z)) > Width(z) + 1, new Color(0.25f, 0.2f, 0.18f), true, 0.05f);
      int hk = 0;
      foreach (var c in Pts(14, new Rect(-10, G0 + 8, 20, 38 - G0), (x, z) => floor(x, z) && Mathf.Abs(x - M(z)) > 2.6f && Mathf.Abs(z - PASSZ) > 10, (x, z) => 0)) {
        for (int i = 0; i < 4; i++) { float a = N.R(0, 6.28f), r = N.R(0, 1.2f); var p = new Vector3(c.x + Mathf.Cos(a) * r, w.Ground(c.x, c.z) + 0.15f + i * 0.28f, c.z + Mathf.Sin(a) * r);
          Soul.Frozen(w.root, Soul.Ids[(hk + i) % 3], Soul.Poses[(hk * 3 + i) % Soul.Poses.Length], p, N.R(0, 360), i % 2 == 0 ? Skin.Burnt : Skin.Raw, 700 + hk * 10 + i, true); }
        heaps.Add(c); hk++; var col = new GameObject("heap").AddComponent<CapsuleCollider>(); col.transform.SetParent(w.root, false); col.transform.position = w.On(c.x, c.z); col.radius = 1.4f; col.height = 2;
      }
      var wh = heaps.Find(h => h.z < PASSZ + 30 && h.z > PASSZ + 12); wake = new Vector2(wh.x + 1.2f, wh.z);
      Soul.Multitude(w, Pts(60, new Rect(-12, G0 + 4, 24, 40 - G0), (x, z) => floor(x, z) && Mathf.Abs(x - M(z)) > 3 && Mathf.Abs(z - PASSZ) > 8, (x, z) => N.R(0, 360)), Skin.Burnt, 8, true);
      // the pass, choked with the dead: drag them aside
      if (cp < 2) {
        for (int i = 0; i < 6; i++) { var p = w.On(M(PASSZ) + N.R(-1.4f, 1.4f), PASSZ + N.R(-1.2f, 1.2f), 0.3f + (i / 3) * 0.6f);
          var b = Soul.Frozen(w.root, Soul.Ids[i % 3], Soul.Poses[(i * 5) % Soul.Poses.Length], p, N.R(0, 360), i % 2 == 0 ? Skin.Burnt : Skin.Raw, 900 + i, true);
          var bc = b.AddComponent<BoxCollider>(); bc.center = new Vector3(0, 0.9f, 0); bc.size = new Vector3(0.6f, 1.8f, 0.4f); var rb = b.AddComponent<Rigidbody>(); rb.mass = 30; rb.linearDamping = 2; rb.angularDamping = 2; rb.isKinematic = true; b.AddComponent<Grabbable>();
          blockers.Add((b.transform, b.transform.position)); }
        wall = new GameObject("choke"); wall.transform.SetParent(w.root, false); wall.transform.position = w.On(M(PASSZ), PASSZ, 1.5f); var wc = wall.AddComponent<BoxCollider>(); wc.size = new Vector3(Width(PASSZ) * 2 + 4, 3, 0.8f);
      }
      int lit = 0; foreach (var p in Pts(16, new Rect(-10, G0 + 6, 20, 38 - G0), floor, (x, z) => 0)) w.Fire(w.On(p.x, p.z), N.R(0.8f, 1.6f), true, false, lit++ < 4);
      foreach (var p in Pts(8, new Rect(-40, -120, 80, 160), (x, z) => Mathf.Abs(x - M(z)) > 14, (x, z) => 0)) w.Fire(w.On(p.x, p.z), N.R(2, 3.5f));
      foreach (var z in new[] { 20f, -20, -60, -100, -125 }) w.Column(w.On(M(z) + N.R(-8, 8), z), 6, 60, new Color(0.9f, 0.35f, 0.1f));
      var far = GameObject.CreatePrimitive(PrimitiveType.Quad); UnityEngine.Object.Destroy(far.GetComponent<Collider>()); far.transform.SetParent(w.root, false); far.transform.position = new Vector3(0, 30, -240); far.transform.localScale = Vector3.one * 60;
      var fm = new Material(Resources.Load<Material>("Materials/HaloAdd")); fm.SetColor("_Tint", new Color(1, 0.88f, 0.6f)); fm.SetFloat("_FogMul", 0); far.GetComponent<MeshRenderer>().sharedMaterial = fm; far.AddComponent<Billboard>();
      w.Air(true, 450, 30, 0.05f);
    }
    public override IEnumerator Run(World w, PF g) {
      Sfx.Loop("amb1", 0.12f, w.root); Spatial.Surround(w.root, 0.18f, 260, 0.25f); Spatial.Room(w.root, AudioReverbPreset.Quarry); g.Go(Lament(w, 2.5f)); g.Go(Murmurs(w, heaps, 2.6f));
      g.rig.killFloor = h => h.y < -25;
      Soul.Spawn(w.root, "doll", w.On(M(-24) + 3, -24), -90, "sad_pose", Skin.Raw); w.Fire(w.On(M(-24) + 4.2f, -24.5f), 0.8f, false);
      var cs = Soul.Spawn(w.root, "mama", w.On(wake.x, wake.y), 0, "sad_pose", Skin.Burnt).Deform(2.8f, -1.45f); var crawl = Crawler.Make(w, cs);
      crawl.onCatch = () => g.Caught(cs, "IT GOT HOLD OF YOU");
      float rx = M(G0 + 3.5f), rz = G0 + 3.5f; var rich = Soul.Spawn(w.root, "dale", w.On(rx, rz), 180, "sad_pose", Skin.Normal); w.Fire(w.On(rx, rz + 0.2f), 1.3f, true, false, true);
      g.Go(Cries(rich));
      yield return Wait(2.5f);
      if (cp == 0) { yield return g.Say("v_worm"); g.Objective("Someone is crying out far down the valley. Follow the voice."); }
      if (cp >= 1) { cs.transform.position = w.On(M(PASSZ + 25), PASSZ + 25); crawl.on = true; }
      else { yield return new WaitUntil(() => g.rig.head.position.z < wake.y - 4); Sfx.Play("wet3", w.On(wake.x, wake.y, 1), 0.6f); Sfx.Play("c_hurt4", w.On(wake.x, wake.y, 1), 0.5f); crawl.on = true; Haptics.Pulse(0.5f, 0.3f); }
      if (cp < 2) {
        yield return new WaitUntil(() => g.rig.head.position.z < PASSZ + 9); if (cp == 0) g.Checkpoint(1);
        g.Objective("The pass is choked with the dead. Take hold of them and drag them aside.");
        yield return new WaitUntil(() => { int moved = 0; foreach (var b in blockers) if (b.t && Vector3.Distance(b.t.position, b.p0) > 1.6f) moved++; return moved >= 4; });
        UnityEngine.Object.Destroy(wall); Haptics.Pulse(0.4f, 0.2f);
        yield return new WaitUntil(() => g.rig.head.position.z < PASSZ - 6); g.Checkpoint(2);
      }
      g.Objective("Follow the voice.");
      yield return new WaitUntil(() => g.rig.head.position.z < G0 + 16);
      g.rig.canMove = false; crawl.on = false;
      rich.Play("agree"); yield return g.Say("r_rich", rich.Head, 1.4f); rich.Play("sad_pose");
      yield return Wait(1.5f); yield return g.Say("v_gulf"); yield return Wait(3);
    }
    IEnumerator Cries(Soul rich) { while (true) { yield return Wait(N.R(9, 16)); Sfx.Play(N.Pick(new[] { "c_scream1", "c_hurt4", "c_hurt5", "moan2" }), rich.Head, 1.0f, N.R(0.85f, 1), 12); } }
  }

  // ================================================================== 4. THE LAKE OF FIRE  (Revelation 20:15, 14:11, Jude 1:13)
  // Cross the burning lake to the black rock on crust that floats in the fire. Do not stand still near the ones in it.
  public class Lake : Chapter {
    public override string Title => "THE LAKE OF FIRE"; public override string Sub => "Burning with brimstone. This is the second death.";
    const float LY = -1.6f, ISLZ = -88;
    static float H(float x, float z) => 7 * N.Smooth(-40, 45, z) - 3.2f + 1.4f * N.Fbm(x / 10, z / 10) + 0.3f * N.Fbm(x / 2.5f, z / 2.5f) + 1.5f * N.Ridged(x / 20, z / 20) * N.Smooth(-10, 30, Mathf.Abs(x)) - 6 * N.Smooth(-20, -40, z);
    readonly List<Vector3> stones = new List<Vector3>();
    public override Vector3 Spawn(World w) => cp == 0 ? w.On(0, 40, 0.05f) : stones[stones.Count / 2] + Vector3.up * 0.4f;
    public override void Build(World w) {
      w.Atmosphere(new Color(0.14f, 0.06f, 0.02f), 0.016f, new Color(1, 0.55f, 0.22f), new Color(0.4f, 0.17f, 0.06f), new Color(0.06f, 0.02f, 0.01f), new Color(0.01f, 0.004f, 0.002f), new Color(0.5f, 0.17f, 0.04f), new Color(1, 0.5f, 0.15f), new Vector3(0, 0.05f, -1), 1.1f);
      w.Sun(new Color(1, 0.55f, 0.22f), 0.9f, new Vector3(18, 180, 0));
      w.Post(new Color(1, 0.9f, 0.8f), 1.2f, 0.32f, 16, -5, 0.2f);
      w.BuildTerrain(H, new Rect(-110, -60, 220, 110), 257, new[] { ("mud_cracked_dry_03", 5f), ("burned_ground_01", 6f), ("dark_rock", 5f) },
        (x, z, y, st) => new[] { 1f, N.Smooth(0.5f, 0.7f, N.Fbm(x / 18, z / 18)), N.Smooth(20, 32, st) * 3 + N.Smooth(LY + 1.2f, LY, y) * 2 });
      w.Lava(new Vector3(0, LY, -120), 340, 140, 1.7f);
      // the way across: crust floating in the fire, then the black rock
      var p = new Vector2(0, -24); for (int i = 0; i < 34 && p.y > ISLZ + 10; i++) { var c = new Vector3(p.x, LY - 0.1f, p.y); stones.Add(c); w.Crust(c, N.R(1.4f, 1.9f)); p += new Vector2(N.R(-1.3f, 1.3f) + (Mathf.Abs(p.x) > 10 ? -Mathf.Sign(p.x) : 0), -N.R(1.6f, 2.1f)); }
      var isl = new Vector3(p.x, LY, ISLZ); w.Prop("namaqualand_cliff_02", isl, 1.6f, 30, true, new Color(0.3f, 0.25f, 0.22f), 0.45f); stones.Add(isl);
      w.Scatter(World.Boulders, 45, new Rect(-80, -30, 160, 75), new Vector2(0.5f, 2.6f), (x, z) => Mathf.Abs(x) > 4 && H(x, z) > LY, new Color(0.7f, 0.6f, 0.4f));
      w.Scatter(World.Cliffs, 10, new Rect(-105, -50, 210, 95), new Vector2(3, 6), (x, z) => Mathf.Abs(x) > 40, new Color(0.55f, 0.45f, 0.3f));
      foreach (var o in Soul.Multitude(w, Pts(200, new Rect(-100, -170, 200, 145), (x, z) => H(x, z) < LY - 0.8f && Mathf.Abs(x - stonesNear(x, z)) > 3, (x, z) => N.R(0, 360)), Skin.Burnt, 10)) o.transform.position = new Vector3(o.transform.position.x, LY - N.R(0.6f, 1.4f), o.transform.position.z);
      foreach (var q in Pts(16, new Rect(-40, -20, 80, 40), (x, z) => Mathf.Abs(x) > 3 && H(x, z) > LY, (x, z) => 0)) w.Fire(w.On(q.x, q.y == 0 ? q.z : q.z), 0.5f, false, true);
      foreach (var q in Pts(12, new Rect(-90, -160, 180, 120), (x, z) => z < -32 && Mathf.Abs(x - stonesNear(x, z)) > 6, (x, z) => 0)) w.Fire(new Vector3(q.x, LY, q.z), N.R(3, 5), false);
      foreach (var q in new[] { new Vector2(-60, -110), new Vector2(-15, -150), new Vector2(30, -125), new Vector2(70, -160), new Vector2(18, -70) }) w.Column(new Vector3(q.x, LY, q.y), 16, 170, new Color(1, 0.4f, 0.08f));
      w.Glow(new Vector3(0, 2, -45), new Color(1, 0.45f, 0.12f), 6, 60, 0.15f);
      w.Air(true, 700, 34, 0.05f);
    }
    float stonesNear(float x, float z) { float best = 1e9f, bx = 0; foreach (var s in stones) { float d = Mathf.Abs(s.z - z); if (d < best) { best = d; bx = s.x; } } return bx; }
    public override IEnumerator Run(World w, PF g) {
      Sfx.Loop("amb1", 0.1f, w.root); Spatial.Surround(w.root, 0.3f, 240, 0.25f); Spatial.Surround(w.root, 0.08f, 600); Spatial.Room(w.root, AudioReverbPreset.Mountains); g.Go(Lament(w, 1.6f, 15, 45)); g.Go(Screams());
      g.rig.killFloor = h => h.y < LY + 1.1f;   // into the fire
      // the ones in the fire beside the path: stand still near one and it takes hold
      for (int i = 3; i < stones.Count - 2; i += 3) { var st = stones[i]; var side = new Vector3(N.R(0, 1) < 0.5f ? -1.6f : 1.6f, 0, N.R(-0.6f, 0.6f));
        var s = Soul.Spawn(w.root, N.Pick(Soul.Ids), new Vector3(st.x + side.x, LY - 1.6f, st.z + side.z), 0, "idle", Skin.Burnt).Deform(2.3f, N.R(-1.3f, 1.3f)); g.Go(Grasp(w, g, s, i)); }
      yield return Wait(2.5f);
      if (cp == 0) { yield return g.Say("v_book"); g.Objective("Cross the fire to the black rock. Step from crust to crust. Do not stop beside the ones in the fire."); }
      yield return new WaitUntil(() => g.rig.head.position.z < 8); if (cp == 0) yield return g.Say("v_smoke");
      if (cp == 0) { yield return new WaitUntil(() => D2(g.rig.head.position, new Vector2(stones[stones.Count / 2].x, stones[stones.Count / 2].z)) < 1.2f); g.Checkpoint(1); }
      var isl = stones[stones.Count - 1];
      yield return new WaitUntil(() => D2(g.rig.head.position, new Vector2(isl.x, isl.z)) < 6);
      g.Objective(""); g.rig.canMove = false;
      // the multitude comes up out of the fire on every side
      var waders = new List<Soul>(); for (int i = 0; i < 6; i++) { float a = i / 6f * Mathf.PI * 2; var q = isl + new Vector3(Mathf.Cos(a), 0, Mathf.Sin(a)) * 6; var s = Soul.Spawn(w.root, Soul.Ids[i % 3], new Vector3(q.x, LY - 1.8f, q.z), 0, "walk", Skin.Burnt).Deform(2.2f, N.R(-1.4f, 1.4f)); s.anim.speed = 0.6f; waders.Add(s); }
      for (float t = 0; t < 6; t += Time.deltaTime) { var h = g.rig.head.position; foreach (var s in waders) { var d = h - s.transform.position; d.y = 0; s.transform.position += d.normalized * 0.6f * Time.deltaTime + Vector3.up * Time.deltaTime * 0.3f; s.Face(h); } g.dread.Push(1); Haptics.Pulse(0.25f + t / 12, 0.05f); yield return null; }
      g.Go(g.Say("s_take", waders[0].Head, 1.4f)); Sfx.Play("sting2", null, 0.3f);
      g.rig.holdY = true; for (float t = 0; t < 2.5f; t += Time.deltaTime) { g.rig.transform.position += Vector3.down * 0.6f * Time.deltaTime; Haptics.Pulse(0.6f, 0.05f); yield return null; }
      g.rig.Fade(1, new Color(0.13f, 0.02f, 0)); yield return Wait(2); g.rig.Fade(1, Color.black); yield return Wait(1.5f);
      yield return g.Say("v_end"); yield return Wait(2);
      g.ending = "Day and night, for ever and ever.";
    }
    IEnumerator Grasp(World w, PF g, Soul s, int i) {
      float still = 0; var home = s.transform.position;
      while (true) { yield return null; var h = g.rig.head.position; float d = D2(h, new Vector2(s.transform.position.x, s.transform.position.z));
        if (d < 4) { s.transform.position = Vector3.MoveTowards(s.transform.position, new Vector3(home.x, LY - 0.6f, home.z), Time.deltaTime * 0.8f); s.Face(h); g.dread.Push(0.6f); } else s.transform.position = Vector3.MoveTowards(s.transform.position, home, Time.deltaTime * 0.4f);
        if (d < 2.2f) { still += g.rig.Noise < 0.15f ? Time.deltaTime : -Time.deltaTime * 0.5f; still = Mathf.Max(0, still); if (still > 0.6f) Haptics.Pulse(0.2f + still * 0.2f, 0.04f); if (still > 1.6f) { g.Caught(s, "THEY PULLED YOU UNDER"); yield break; } } else still = 0; }
    }
    IEnumerator Screams() { var n = new[] { "c_scream1", "c_scream2", "scream1" }; while (true) { yield return Wait(N.R(3, 7)); var h = PF.I.rig.head.position; Sfx.Play(N.Pick(n), new Vector3(h.x + N.R(-40, 40), 0, h.z - N.R(40, 90)), N.R(0.15f, 0.3f), N.R(0.7f, 0.95f), 10); } }
  }

  public class Billboard : MonoBehaviour { void LateUpdate() { var c = PF.I.rig.head; transform.rotation = Quaternion.LookRotation(transform.position - c.position); } }
}
