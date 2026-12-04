using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;

namespace PureFear {
  public abstract class Chapter {
    public abstract string Title { get; } public abstract string Sub { get; }
    public Vector3 spawn; public float spawnYaw = 180;   // the descent always runs toward -z
    public abstract void Build(World w);
    public abstract IEnumerator Run(World w, PF g);
    public virtual bool OnFell(World w, PF g) => false;    // true: handled (the fall is part of the chapter)
    protected static IEnumerator Wait(float s) { yield return new WaitForSeconds(s); }
    protected static List<Vector3> Pts(int n, Rect a, Func<float, float, bool> keep, Func<float, float, float> yaw) { var l = new List<Vector3>(); for (int i = 0; i < n * 30 && l.Count < n; i++) { float x = N.R(a.xMin, a.xMax), z = N.R(a.yMin, a.yMax); if (keep(x, z)) l.Add(new Vector3(x, yaw(x, z), z)); } return l; }
    // the weeping and the moaning in the dark around you, never loud
    protected static IEnumerator Lament(World w, float every, float near = 8, float far = 25) {
      var names = new[] { "moan1", "moan2", "moan3", "moan4", "moan5", "c_hurt2", "c_hurt3", "c_hurt4", "c_hurt5", "c_cough2" };
      while (true) { yield return Wait(every * N.R(0.6f, 1.6f)); var h = PF.I.rig.head.position; float a = N.R(0, 6.28f), d = N.R(near, far); Sfx.Play(N.Pick(names), new Vector3(h.x + Mathf.Cos(a) * d, h.y - 1, h.z + Mathf.Sin(a) * d), N.R(0.25f, 0.5f), N.R(0.7f, 1f), 4); }
    }
    // souls that speak when you come close
    protected static IEnumerator Murmurs(World w, List<Vector3> pts, float r = 3) {
      var left = new List<string>(Lines.Souls); var done = new HashSet<int>();
      while (true) { yield return null; for (int i = 0; i < pts.Count; i++) { if (done.Contains(i)) continue; if (Sight.Dist(pts[i]) < r) { done.Add(i); string id = left.Count > 0 ? left[UnityEngine.Random.Range(0, left.Count)] : N.Pick(Lines.Souls); left.Remove(id); PF.I.Go(PF.I.Say(id, w.On(pts[i].x, pts[i].z, 1.2f), 0.85f)); yield return Wait(7); break; } } }
    }
  }

  // ================================================================== 1. OUTER DARKNESS  (Job 10:22, Matthew 8:12)
  public class OuterDarkness : Chapter {
    public override string Title => "OUTER DARKNESS"; public override string Sub => "You do not remember dying. Nobody does.";
    static float Path(float z) => 5 * Mathf.Sin(z / 30);
    static float H(float x, float z) => 4.5f * N.Fbm(x / 55, z / 55) + 1.6f * N.Fbm(x / 14 + 9, z / 14) + 0.25f * N.Fbm(x / 3, z / 3) - 0.8f * N.Smooth(14, 2, Mathf.Abs(x - Path(z)));
    List<Vector3> near;
    public override void Build(World w) {
      spawn = new Vector3(0, 0, 40);
      w.Atmosphere(new Color(0.012f, 0.004f, 0.004f), 0.03f, new Color(0.3f, 0.12f, 0.08f), new Color(0.09f, 0.035f, 0.025f), new Color(0.01f, 0.005f, 0.005f), Color.black, new Color(0.09f, 0.015f, 0.008f), new Color(0.7f, 0.12f, 0.03f), new Vector3(0, 0, -1), 1.3f);
      w.Sun(new Color(1, 0.28f, 0.12f), 0.45f, new Vector3(12, 0, 0));
      w.Post(new Color(1, 0.88f, 0.84f), 0.7f, 0.42f, 22, -20, 0.3f);
      w.BuildTerrain(H, new Rect(-90, -160, 180, 220), 257, new[] { ("moon_dusted_02", 7f), ("burned_ground_01", 6f), ("dark_rock", 5f) },
        (x, z, y, st) => new[] { 1f, N.Smooth(0.5f, 0.7f, N.Fbm(x / 20, z / 20)) * 1.5f, N.Smooth(18, 30, st) * 3 });
      Func<float, float, bool> off = (x, z) => Mathf.Abs(x - Path(z)) > 3;
      w.Scatter(World.Boulders, 45, new Rect(-60, -140, 120, 180), new Vector2(0.4f, 1.6f), off, new Color(0.55f, 0.5f, 0.48f));
      w.Scatter(World.Cliffs, 12, new Rect(-80, -150, 160, 190), new Vector2(2.5f, 5f), (x, z) => Mathf.Abs(x) > 22, new Color(0.45f, 0.4f, 0.38f));
      w.Scatter(World.Dead, 10, new Rect(-50, -140, 100, 170), new Vector2(0.8f, 1.4f), off, new Color(0.3f, 0.27f, 0.25f), true, 0.05f);
      // the shades: close ones each their own body, far ones a multitude
      near = Pts(26, new Rect(-12, -110, 24, 145), (x, z) => Mathf.Abs(x - Path(z)) is > 2.5f and < 9, (x, z) => Mathf.Atan2(-x, 40 - z) * Mathf.Rad2Deg + N.R(-40, 40));
      Soul.Crowd(w, near, Skin.Ash);
      Soul.Multitude(w, Pts(140, new Rect(-50, -140, 100, 180), (x, z) => Mathf.Abs(x - Path(z)) > 9, (x, z) => N.R(0, 360)), Skin.Ash, 10);
      // the only light: something burning far off, under its own smoke
      var fz = -175f; w.Column(new Vector3(0, w.Ground(0, fz), fz), 14, 90, new Color(0.9f, 0.25f, 0.05f)); for (int i = -1; i <= 1; i++) w.Fire(w.On(i * 6, fz), 5, false);
      w.Air(false, 500, 30, 0.04f);
    }
    public override IEnumerator Run(World w, PF g) {
      Sfx.Loop("amb1", 0.12f, w.root); Sfx.NoiseBed(w.root, 0.15f, 500); g.Go(Lament(w, 3.5f));
      g.Go(Gnash(w)); g.Go(Murmurs(w, near.FindAll(p => UnityEngine.Random.value < 0.4f), 2.6f));
      var giants = Nephilim.Make(w, 3); var s1 = Stalker.Make(w, "dale", Skin.Corpse); var s2 = Stalker.Make(w, "mama", Skin.Corpse, 24, 2.2f);
      yield return Wait(3);
      yield return g.Say("v_job");
      g.Objective("Walk toward the fire.");
      yield return new WaitUntil(() => g.rig.head.position.z < 34); giants.Begin();
      yield return new WaitUntil(() => g.rig.head.position.z < 28); s1.Begin();
      yield return new WaitUntil(() => g.rig.head.position.z < -20); yield return g.Say("v_dark");
      yield return new WaitUntil(() => g.rig.head.position.z < -45); s2.Begin();
      yield return new WaitUntil(() => g.rig.head.position.z < -118);
    }
    // teeth grinding in the dark, close
    IEnumerator Gnash(World w) { var n = new[] { "c_eat1", "c_eat2", "c_eat3", "c_eat4", "squish2", "squish5" }; while (true) { yield return Wait(N.R(1.5f, 4)); var h = PF.I.rig.head.position; float a = N.R(0, 6.28f), d = N.R(2, 7); Sfx.Play(N.Pick(n), new Vector3(h.x + Mathf.Cos(a) * d, h.y - 0.4f, h.z + Mathf.Sin(a) * d), N.R(0.2f, 0.4f), N.R(0.55f, 0.7f), 1.2f); } }
  }

  // ================================================================== 2. THE BOTTOMLESS PIT  (Revelation 9, Jude 1:6)
  public class Pit : Chapter {
    public override string Title => "THE BOTTOMLESS PIT"; public override string Sub => "And the sun and the air were darkened by reason of the smoke of the pit.";
    const float PX = 0, PZ = -40, PR = 20, RIM = -1.5f;
    static float H(float x, float z) { float r = Mathf.Sqrt((x - PX) * (x - PX) + (z - PZ) * (z - PZ)), b = 3 * N.Fbm(x / 30, z / 30) + 1.2f * N.Ridged(x / 9, z / 9) - 1.5f * N.Smooth(70, 25, r); float k = N.Smooth(PR + 1, PR + 9, r); return b * k + RIM * (1 - k); }
    List<Vector3> edge; Legion legion; LocustFlight flight; bool falling;
    public override void Build(World w) {
      spawn = new Vector3(0, 0, 50);
      w.Atmosphere(new Color(0.03f, 0.012f, 0.008f), 0.022f, new Color(0.55f, 0.22f, 0.12f), new Color(0.2f, 0.07f, 0.04f), new Color(0.03f, 0.01f, 0.01f), new Color(0.01f, 0.004f, 0.003f), new Color(0.16f, 0.04f, 0.02f), new Color(0.6f, 0.15f, 0.04f), new Vector3(0, 0.2f, -1), 1.2f);
      w.Sun(new Color(1, 0.35f, 0.15f), 0.8f, new Vector3(25, 0, 0));
      w.Post(new Color(1, 0.86f, 0.8f), 0.9f, 0.38f, 18, -12, 0.25f);
      w.BuildTerrain(H, new Rect(-90, -120, 180, 180), 257, new[] { ("dark_rock", 5f), ("burned_ground_01", 6f), ("cliff_side", 4f) },
        (x, z, y, st) => new[] { 1f, N.Smooth(0.45f, 0.7f, N.Fbm(x / 16, z / 16)) * 1.2f, N.Smooth(20, 32, st) * 3 }, (x, z) => (x - PX) * (x - PX) + (z - PZ) * (z - PZ) < PR * PR);
      w.PitWall(new Vector3(PX, RIM + 0.25f, PZ), PR + 0.4f, PR * 0.75f, 200);
      for (int i = 0; i < 30; i++) { float a = i / 30f * Mathf.PI * 2 + N.R(-0.05f, 0.05f), r = PR + N.R(0.8f, 3); w.Prop(N.Pick(World.Boulders), w.On(PX + Mathf.Cos(a) * r, PZ + Mathf.Sin(a) * r), N.R(0.5f, 1.3f), N.R(0, 360), false, new Color(0.6f, 0.52f, 0.48f)); }
      w.Scatter(World.Boulders, 40, new Rect(-70, -110, 140, 165), new Vector2(0.4f, 2f), (x, z) => Vector2.Distance(new Vector2(x, z), new Vector2(PX, PZ)) > PR + 6 && Mathf.Abs(x) > 3, new Color(0.6f, 0.52f, 0.48f));
      w.Scatter(World.Cliffs, 12, new Rect(-85, -115, 170, 170), new Vector2(3, 6), (x, z) => Vector2.Distance(new Vector2(x, z), new Vector2(PX, PZ)) > PR + 25 && Mathf.Abs(x) > 18, new Color(0.5f, 0.42f, 0.38f));
      // the smoke of a great furnace, lit from far below
      w.Column(new Vector3(PX, -60, PZ), 14, 150, new Color(1, 0.3f, 0.06f)); w.Glow(new Vector3(PX, -14, PZ), new Color(1, 0.35f, 0.08f), 9, 75, 0.2f);
      for (int i = 0; i < 6; i++) w.Fire(new Vector3(PX + N.R(-8, 8), -30, PZ + N.R(-8, 8)), 6, false);
      // bound in everlasting chains under darkness (Jude 1:6): the giants on the walls
      for (int i = 0; i < 7; i++) {
        float a = i / 7f * Mathf.PI * 2 + 0.4f, y = -8 - (i % 3) * 7 - N.R(0, 3); var p = new Vector3(PX + Mathf.Cos(a) * (PR - 1.6f), y, PZ + Mathf.Sin(a) * (PR - 1.6f));
        var b = Soul.Frozen(w.root, Soul.Ids[i % 3], Soul.Poses[i % Soul.Poses.Length], p, Mathf.Atan2(PX - p.x, PZ - p.z) * Mathf.Rad2Deg, Skin.Burnt, 500 + i); b.transform.localScale = Vector3.one * 2.6f;
        foreach (int k in new[] { -1, 1 }) { float aa = a + k * 0.12f; w.Chain(p + Vector3.up * 3.4f + Quaternion.Euler(0, -a * Mathf.Rad2Deg, 0) * Vector3.forward * k * 1.2f, new Vector3(PX + Mathf.Cos(aa) * (PR + 1.5f), RIM, PZ + Mathf.Sin(aa) * (PR + 1.5f))); }
      }
      // the ones who crawled to the edge
      edge = Pts(26, new Rect(PX - PR - 14, PZ - PR - 14, (PR + 14) * 2, (PR + 14) * 2), (x, z) => { float r = Vector2.Distance(new Vector2(x, z), new Vector2(PX, PZ)); return r > PR + 2 && r < PR + 13 && !(Mathf.Abs(x) < 4 && z > PZ); }, (x, z) => Mathf.Atan2(PX - x, PZ - z) * Mathf.Rad2Deg);
      Soul.Crowd(w, edge, Skin.Burnt);
      legion = Legion.Make(w, w.On(6.5f, 14)); flight = LocustFlight.Make(w, new Vector3(PX, 4, PZ), 6);
      w.Air(true, 400, 30, 0.05f);
    }
    public override IEnumerator Run(World w, PF g) {
      Sfx.Loop("amb1", 0.12f, w.root); Sfx.NoiseBed(w.root, 0.2f, 500); Sfx.NoiseBed(w.root, 0.12f, 220, 0.2f); g.Go(Lament(w, 3, 6, 30));
      g.rig.killFloor = h => h.y < RIM - 4; g.Go(Murmurs(w, edge.FindAll(p => UnityEngine.Random.value < 0.3f), 2.4f)); g.Go(Rumbles());
      g.Go(LegionVoice(w, g));
      yield return Wait(3);
      g.Objective("Go to the edge of the pit.");
      yield return new WaitUntil(() => g.rig.head.position.z < 34); yield return g.Say("v_pit");
      yield return new WaitUntil(() => falling || Vector2.Distance(new Vector2(g.rig.head.position.x, g.rig.head.position.z), new Vector2(PX, PZ)) < PR + 6);
      if (!falling) {
        g.rig.canMove = false; Sfx.Play("d_roar2", new Vector3(PX, -20, PZ), 0.8f, 0.4f, 8);
        var buzz = Sfx.NoiseBed(w.root, 0, 900, 0.4f, 1.6f);
        for (float t = 0; t < 1; t += Time.deltaTime / 5) { flight.rise = t; flight.close = Mathf.Max(0, t - 0.4f) * 1.4f; buzz.volume = 0.3f * t; yield return null; }
        g.Go(Close(buzz)); yield return g.Say("v_seek"); yield return Wait(2);
      }
      // and the ground gives way
      Sfx.Play("d_roar3", new Vector3(PX, -5, PZ), 0.9f, 0.35f, 8); g.rig.Fade(1); g.rig.holdY = true;
      for (float t = 0, v = 0; t < 3; t += Time.deltaTime) { v += Time.deltaTime * 4; g.rig.transform.position += Vector3.down * v * Time.deltaTime; yield return null; }
    }
    IEnumerator Close(AudioSource buzz) { for (float t = 0; t < 1; t += Time.deltaTime / 4) { flight.close = Mathf.Lerp(0.84f, 1, t); buzz.volume = 0.3f + 0.15f * t; yield return null; } }
    public override bool OnFell(World w, PF g) { falling = true; return true; }
    IEnumerator Rumbles() { while (true) { yield return Wait(N.R(10, 20)); Sfx.Play(N.Pick(new[] { "d_roar1", "d_roar2", "d_monster1", "d_monster4" }), new Vector3(PX, -30, PZ), 0.5f, N.R(0.35f, 0.45f), 8); } }
    IEnumerator LegionVoice(World w, PF g) {
      bool named = false; var m = new[] { "moan1", "moan2", "moan3", "moan4", "moan5", "c_hurt3", "c_hurt5" };
      while (true) { yield return Wait(N.R(1.5f, 3.5f)); float d = Sight.Dist(legion.transform.position); if (d > 30) continue;
        for (int k = 0; k < 3; k++) Sfx.Play(N.Pick(m), legion.HeadPos, 0.35f, 0.55f + k * 0.15f, 3);
        if (!named && d < 9) { named = true; foreach (var r in new[] { 1f, 0.93f, 0.86f }) Sfx.Play("l_legion", legion.HeadPos, 1.1f, r, 3, voice: true); g.Caption("l_legion", 6); } }
    }
  }

  // ================================================================== 3. GEHENNA  (Mark 9:44, Luke 16)
  public class Gehenna : Chapter {
    public override string Title => "GEHENNA"; public override string Sub => "The valley where the fires were never put out.";
    static float M(float z) => 6 * Mathf.Sin(z / 40); const float G0 = -102, G1 = -118;
    static float H(float x, float z) { float dx = Mathf.Abs(x - M(z)), walls = 18 * N.Smooth(6, 36, dx) + 5 * N.Ridged(x / 12, z / 12) * N.Smooth(10, 30, dx); float h = walls + 1.2f * N.Fbm(x / 8, z / 8) + 0.25f * N.Fbm(x / 2, z / 2) + z * 0.02f; float gulf = N.Smooth(G0 + 2, G0 - 2, z) * (1 - N.Smooth(G1 + 2, G1 - 2, z)); return h - 70 * gulf; }
    List<Vector3> heaps = new List<Vector3>(); Vector2 wake;
    public override void Build(World w) {
      spawn = new Vector3(0, 0, 40);
      w.Atmosphere(new Color(0.06f, 0.02f, 0.012f), 0.02f, new Color(0.9f, 0.38f, 0.18f), new Color(0.3f, 0.1f, 0.05f), new Color(0.04f, 0.01f, 0.01f), new Color(0.02f, 0.005f, 0.003f), new Color(0.3f, 0.08f, 0.03f), new Color(1, 0.75f, 0.45f), new Vector3(0, 0.15f, -1), 1.1f);
      w.Sun(new Color(1, 0.45f, 0.2f), 0.7f, new Vector3(30, 20, 0));
      w.Post(new Color(1, 0.85f, 0.78f), 1f, 0.35f, 18, -8, 0.22f);
      w.BuildTerrain(H, new Rect(-70, -150, 140, 200), 257, new[] { ("mud_cracked_dry_03", 4f), ("burned_ground_01", 6f), ("dark_rock", 5f) },
        (x, z, y, st) => new[] { N.Smooth(10, 4, Mathf.Abs(x - M(z))) * 2 + 0.2f, 1f, N.Smooth(22, 34, st) * 3 });
      Func<float, float, bool> floor = (x, z) => Mathf.Abs(x - M(z)) < 9 && z > G0 + 2;
      w.Scatter(World.Boulders, 50, new Rect(-50, -140, 100, 185), new Vector2(0.8f, 3f), (x, z) => Mathf.Abs(x - M(z)) > 8, new Color(0.6f, 0.48f, 0.42f));
      w.Scatter(World.Cliffs, 14, new Rect(-65, -145, 130, 190), new Vector2(3, 6), (x, z) => Mathf.Abs(x - M(z)) > 20, new Color(0.5f, 0.38f, 0.32f));
      w.Scatter(World.Dead, 24, new Rect(-40, -100, 80, 140), new Vector2(0.9f, 1.6f), (x, z) => Mathf.Abs(x - M(z)) > 5, new Color(0.25f, 0.2f, 0.18f), true, 0.05f);
      // the heaps of the dead
      int hk = 0;
      foreach (var c in Pts(12, new Rect(-10, G0 + 8, 20, 28 - G0), (x, z) => floor(x, z) && Mathf.Abs(x - M(z)) > 2.6f, (x, z) => 0)) {
        for (int i = 0; i < 4; i++) { float a = N.R(0, 6.28f), r = N.R(0, 1.2f); var p = new Vector3(c.x + Mathf.Cos(a) * r, w.Ground(c.x, c.z) + 0.15f + i * 0.28f, c.z + Mathf.Sin(a) * r);
          Soul.Frozen(w.root, Soul.Ids[(hk + i) % 3], Soul.Poses[(hk * 3 + i) % Soul.Poses.Length], p, N.R(0, 360), i % 2 == 0 ? Skin.Burnt : Skin.Raw, 700 + hk * 10 + i, true); }
        heaps.Add(c); hk++;
        var col = new GameObject("heap").AddComponent<CapsuleCollider>(); col.transform.SetParent(w.root, false); col.transform.position = w.On(c.x, c.z); col.radius = 1.4f; col.height = 2;
      }
      wake = new Vector2(heaps[0].x + 1.2f, heaps[0].z);
      Soul.Multitude(w, Pts(60, new Rect(-12, G0 + 4, 24, 34 - G0), (x, z) => floor(x, z) && Mathf.Abs(x - M(z)) > 3, (x, z) => N.R(0, 360)), Skin.Burnt, 8, true);
      // fire that is not quenched
      int lit = 0; foreach (var p in Pts(14, new Rect(-10, G0 + 6, 20, 34 - G0), floor, (x, z) => 0)) w.Fire(w.On(p.x, p.z), N.R(0.8f, 1.6f), true, false, lit++ < 4);
      foreach (var p in Pts(8, new Rect(-40, -100, 80, 140), (x, z) => Mathf.Abs(x - M(z)) > 14, (x, z) => 0)) w.Fire(w.On(p.x, p.z), N.R(2, 3.5f));
      foreach (var z in new[] { 20f, -20, -60, -95 }) w.Column(w.On(M(z) + N.R(-8, 8), z), 6, 60, new Color(0.9f, 0.35f, 0.1f));
      // across the great gulf, afar off: light
      var far = GameObject.CreatePrimitive(PrimitiveType.Quad); UnityEngine.Object.Destroy(far.GetComponent<Collider>()); far.transform.SetParent(w.root, false); far.transform.position = new Vector3(0, 30, -210); far.transform.localScale = Vector3.one * 60;
      var fm = new Material(Resources.Load<Material>("Materials/HaloAdd")); fm.SetColor("_Tint", new Color(1, 0.88f, 0.6f)); fm.SetFloat("_FogMul", 0); far.GetComponent<MeshRenderer>().sharedMaterial = fm; far.AddComponent<Billboard>();
      w.Air(true, 450, 30, 0.05f);
    }
    public override IEnumerator Run(World w, PF g) {
      Sfx.Loop("amb1", 0.12f, w.root); Sfx.NoiseBed(w.root, 0.18f, 260, 0.25f); g.Go(Lament(w, 2.5f));
      g.rig.killFloor = h => h.y < -25; g.Go(Murmurs(w, heaps, 2.6f));
      var kneel = Soul.Spawn(w.root, "doll", w.On(M(-24) + 3, -24), -90, "sad_pose", Skin.Raw); w.Fire(w.On(M(-24) + 4.2f, -24.5f), 0.8f, false);
      // one of the burnt gets up off a heap and comes after you
      var cs = Soul.Spawn(w.root, "mama", w.On(wake.x, wake.y), 0, "sad_pose", Skin.Burnt).Deform(2.8f, -1.45f); var crawl = Crawler.Make(w, cs);
      crawl.onCatch = () => g.Go(Caught(w, g, cs));
      // the rich man, at the very edge, in the flame, looking across
      float rx = M(G0 + 3.5f), rz = G0 + 3.5f; var rich = Soul.Spawn(w.root, "dale", w.On(rx, rz), 180, "sad_pose", Skin.Normal); w.Fire(w.On(rx, rz + 0.2f), 1.3f, true, false, true);
      yield return Wait(3);
      yield return g.Say("v_worm");
      g.Objective("Follow the valley down.");
      yield return new WaitUntil(() => g.rig.head.position.z < wake.y - 4);
      Sfx.Play("wet3", w.On(wake.x, wake.y, 1), 0.6f); Sfx.Play("c_hurt4", w.On(wake.x, wake.y, 1), 0.5f); crawl.on = true;
      yield return new WaitUntil(() => g.rig.head.position.z < G0 + 16);
      g.rig.canMove = false; crawl.on = false;
      rich.Play("agree"); yield return g.Say("r_rich", rich.Head, 1.4f); rich.Play("sad_pose");
      yield return Wait(1.5f); yield return g.Say("v_gulf"); yield return Wait(3);
    }
    IEnumerator Caught(World w, PF g, Soul cs) {
      var h = g.rig.head.position; g.rig.canMove = false; cs.Face(h); Sfx.Play("c_scream2", cs.Head, 0.7f, 1, 0.6f); g.Go(g.Say("s_take", cs.Head, 1.3f));
      g.rig.Fade(0.75f, new Color(0.2f, 0, 0)); yield return Wait(2.2f); g.rig.Fade(0); g.rig.canMove = true;
      var p = h - g.rig.Fwd * 16; cs.transform.position = w.On(p.x, p.z);
    }
  }

  // ================================================================== 4. THE LAKE OF FIRE  (Revelation 20:15, 14:11, Jude 1:13)
  public class Lake : Chapter {
    public override string Title => "THE LAKE OF FIRE"; public override string Sub => "Burning with brimstone. This is the second death.";
    const float LY = -1.6f;
    static float H(float x, float z) => 7 * N.Smooth(-40, 45, z) - 3.2f + 1.4f * N.Fbm(x / 10, z / 10) + 0.3f * N.Fbm(x / 2.5f, z / 2.5f) + 1.5f * N.Ridged(x / 20, z / 20) * N.Smooth(-10, 30, Mathf.Abs(x));
    public override void Build(World w) {
      spawn = new Vector3(0, 0, 40);
      w.Atmosphere(new Color(0.14f, 0.06f, 0.02f), 0.016f, new Color(1, 0.55f, 0.22f), new Color(0.4f, 0.17f, 0.06f), new Color(0.06f, 0.02f, 0.01f), new Color(0.01f, 0.004f, 0.002f), new Color(0.5f, 0.17f, 0.04f), new Color(1, 0.5f, 0.15f), new Vector3(0, 0.05f, -1), 1.1f);
      w.Sun(new Color(1, 0.55f, 0.22f), 0.9f, new Vector3(18, 180, 0));
      w.Post(new Color(1, 0.9f, 0.8f), 1.2f, 0.32f, 16, -5, 0.2f);
      w.BuildTerrain(H, new Rect(-110, -50, 220, 100), 257, new[] { ("mud_cracked_dry_03", 5f), ("burned_ground_01", 6f), ("dark_rock", 5f) },
        (x, z, y, st) => new[] { 1f, N.Smooth(0.5f, 0.7f, N.Fbm(x / 18, z / 18)), N.Smooth(20, 32, st) * 3 + N.Smooth(LY + 1.2f, LY, y) * 2 });
      w.Lava(new Vector3(0, LY, -120), 340, 140, 1.7f);
      w.Scatter(World.Boulders, 45, new Rect(-80, -30, 160, 75), new Vector2(0.5f, 2.6f), (x, z) => Mathf.Abs(x) > 4 && H(x, z) > LY, new Color(0.7f, 0.6f, 0.4f));
      w.Scatter(World.Cliffs, 10, new Rect(-105, -40, 210, 85), new Vector2(3, 6), (x, z) => Mathf.Abs(x) > 40, new Color(0.55f, 0.45f, 0.3f));
      // the multitude in the lake: those near the shore each their own; beyond, more than can be counted
      Soul.Crowd(w, Pts(22, new Rect(-24, -48, 48, 26), (x, z) => H(x, z) < LY - 0.8f, (x, z) => Mathf.Atan2(-x, 40 - z) * Mathf.Rad2Deg + N.R(-30, 30)), Skin.Burnt, false, 1.0f).ForEach(o => o.transform.position = new Vector3(o.transform.position.x, LY - N.R(0.5f, 1.0f), o.transform.position.z));
      foreach (var o in Soul.Multitude(w, Pts(160, new Rect(-100, -160, 200, 115), (x, z) => z < -46, (x, z) => N.R(0, 360)), Skin.Burnt, 10)) o.transform.position = new Vector3(o.transform.position.x, LY - N.R(0.6f, 1.4f), o.transform.position.z);
      // brimstone: blue sulphur flames on the shore; fire walking on the lake; smoke going up for ever
      foreach (var p in Pts(16, new Rect(-40, -20, 80, 40), (x, z) => Mathf.Abs(x) > 3, (x, z) => 0)) w.Fire(w.On(p.x, p.z), 0.5f, false, true);
      foreach (var p in Pts(12, new Rect(-90, -150, 180, 110), (x, z) => z < -32, (x, z) => 0)) w.Fire(new Vector3(p.x, LY, p.z), N.R(3, 5), false);
      foreach (var p in new[] { new Vector2(-60, -110), new Vector2(-15, -150), new Vector2(30, -125), new Vector2(70, -160), new Vector2(5, -80) }) w.Column(new Vector3(p.x, LY, p.y), 16, 170, new Color(1, 0.4f, 0.08f));
      w.Glow(new Vector3(0, 2, -32), new Color(1, 0.45f, 0.12f), 6, 60, 0.15f);
      w.Air(true, 700, 34, 0.05f);
    }
    public override IEnumerator Run(World w, PF g) {
      Sfx.Loop("amb1", 0.1f, w.root); Sfx.NoiseBed(w.root, 0.3f, 240, 0.25f); Sfx.NoiseBed(w.root, 0.08f, 600); g.Go(Lament(w, 1.6f, 15, 45)); g.Go(Screams());
      yield return Wait(3);
      yield return g.Say("v_book");
      g.Objective("Go down to the shore.");
      // they see you coming, and they wade out of the fire toward you
      var waders = new List<Soul>(); bool grabbed = false; Soul grabber = null;
      foreach (var (id, x, z) in new[] { ("mama", -5f, -34f), ("dale", 2f, -30f), ("doll", 7f, -38f), ("dale", -1f, -42f) }) { var s = Soul.Spawn(w.root, id, new Vector3(x, LY - 1.2f, z), 0, "walk", Skin.Burnt).Deform(2.2f, (UnityEngine.Random.value < 0.5f ? -1 : 1) * N.R(0.9f, 1.4f)); s.anim.speed = 0.7f; waders.Add(s); }
      g.Go(Wade());
      IEnumerator Wade() {
        while (!grabbed) { yield return null; var h = g.rig.head.position; if (h.z > 18) continue;
          foreach (var s in waders) { var d = h - s.transform.position; d.y = 0; if (d.magnitude < 1.0f) { grabbed = true; grabber = s; break; }
            var p = s.transform.position + d.normalized * 0.55f * Time.deltaTime; float gy = w.Ground(p.x, p.z); p.y = Mathf.Min(gy, Mathf.Max(LY - 1.2f, s.transform.position.y + Time.deltaTime * 0.25f)); if (gy < LY) p.y = Mathf.Min(p.y, LY - 0.9f); s.transform.position = p; s.Face(h); } }
      }
      yield return new WaitUntil(() => grabbed || g.rig.head.position.z < 8);
      yield return g.Say("v_smoke");
      yield return new WaitUntil(() => grabbed || g.rig.head.position.z < -14 || w.Ground(g.rig.head.position.x, g.rig.head.position.z) < LY + 0.6f);
      grabbed = true; if (grabber) { g.Go(g.Say("s_take", grabber.Head, 1.4f)); grabber.Play("idle"); }
      // cast in
      g.rig.canMove = false; g.rig.holdY = true; Sfx.Play("sting2", null, 0.3f);
      for (float t = 0; t < 2.5f; t += Time.deltaTime) { g.rig.transform.position += (Vector3.back * 0.6f + Vector3.down * 0.25f) * Time.deltaTime; yield return null; }
      g.rig.Fade(1, new Color(0.13f, 0.02f, 0)); yield return Wait(2); g.rig.Fade(1, Color.black); yield return Wait(1.5f);
      yield return g.Say("v_end"); yield return Wait(2);
      g.ending = "Day and night, for ever and ever.";
    }
    IEnumerator Screams() { var n = new[] { "c_scream1", "c_scream2", "scream1" }; while (true) { yield return Wait(N.R(3, 7)); var h = PF.I.rig.head.position; Sfx.Play(N.Pick(n), new Vector3(h.x + N.R(-40, 40), 0, h.z - N.R(40, 90)), N.R(0.15f, 0.3f), N.R(0.7f, 0.95f), 10); } }
  }

  public class Billboard : MonoBehaviour { void LateUpdate() { var c = PF.I.rig.head; transform.rotation = Quaternion.LookRotation(transform.position - c.position); } }
}
