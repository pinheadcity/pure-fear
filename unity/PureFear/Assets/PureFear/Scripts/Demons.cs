using System.Collections;
using System.Collections.Generic;
using UnityEngine;

namespace PureFear {
  public static class Sight {
    // is p within the player's view (cone = cosine of the half-angle)
    public static bool Seen(Vector3 p, float cone = 0.2f) { var h = PF.I.rig.head; var d = p - h.position; d.y = 0; float l = d.magnitude; if (l < 0.6f) return true; var f = PF.I.rig.Fwd; return Vector3.Dot(f, d / l) > cone; }
    public static float Dist(Vector3 p) { var h = PF.I.rig.head.position; return Vector2.Distance(new Vector2(p.x, p.z), new Vector2(h.x, h.z)); }
  }

  // One of the dead follows you. Each time you look away it is closer. When you turn and find it right behind you
  // it stares; look away again and it is gone, far back, starting over.
  public class Stalker : MonoBehaviour {
    Soul s; World w; float d, far = 18, near = 1.4f, wait = 1.4f, t, quiet = 3; bool met, on;
    public static Stalker Make(World w, string id, Skin skin, float far = 18, float wait = 1.4f) {
      var s = Soul.Spawn(w.root, id, new Vector3(0, -500, 0), 0, "sad_pose", skin).Deform(2.4f, id == "mama" ? 1.35f : -1.2f);
      var st = s.gameObject.AddComponent<Stalker>(); st.s = s; st.w = w; st.far = far; st.d = far; st.wait = wait; s.gameObject.SetActive(false); return st;
    }
    public void Begin() { on = true; Put(); }
    void Put() { var h = PF.I.rig.head.position; var f = PF.I.rig.Fwd; float a = Mathf.Atan2(-f.x, -f.z) + N.R(-0.7f, 0.7f);
      var p = new Vector3(h.x + Mathf.Sin(a) * d, 0, h.z + Mathf.Cos(a) * d); transform.position = w.On(p.x, p.z); s.gameObject.SetActive(true); s.Face(h); s.Play("sad_pose", 0.5f, 0); }
    void Update() {
      if (!on || PF.I.paused) return; var h = PF.I.rig.head.position; float dist = Sight.Dist(transform.position);
      if (Sight.Seen(transform.position, 0.15f)) {
        t = 0; s.Face(h);
        if (dist < near * 1.6f && !met) { met = true; s.Play("idle", 0.3f, 0); Sfx.Play("sting1", s.Head, 0.3f); Sfx.Play("breath1", s.Head, 0.6f, 0.8f, 0.8f); }
        return;
      }
      t += Time.deltaTime; quiet -= Time.deltaTime;
      if (dist < 4 && quiet <= 0) { quiet = N.R(4, 8); if (dist < 2.2f) Spatial.AtEar("breath1", 0.5f, N.R(0.7f, 0.85f)); else Sfx.Play("breath1", s.Head, 0.45f, N.R(0.7f, 0.9f), 0.8f); }
      if (t > wait || dist > far * 1.6f) { t = 0; d = met ? far : Mathf.Max(near, d * 0.7f); met = false; Put(); }
    }
  }

  // It only moves while you are not looking at it.
  public class Crawler : MonoBehaviour {
    Soul s; World w; public bool on; float lockT; public System.Action onCatch; float speed = 1.5f;
    public static Crawler Make(World w, Soul s) { s.gameObject.AddComponent<Footsteps>().stride = 0.55f; var c = s.gameObject.AddComponent<Crawler>(); c.s = s; c.w = w; return c; }
    void Update() {
      if (!on || PF.I.paused) return; lockT -= Time.deltaTime; var h = PF.I.rig.head.position; float dist = Sight.Dist(transform.position);
      if (Sight.Seen(transform.position, 0.2f) || lockT > 0) { s.anim.speed = 0; s.Face(h); return; }
      s.anim.speed = 1.2f; if (!s.anim.GetCurrentAnimatorStateInfo(0).IsName("walk")) s.anim.Play("walk");
      var d = h - transform.position; d.y = 0; var mv = d.normalized * Mathf.Min(d.magnitude, speed * Time.deltaTime); var p = transform.position + mv; transform.position = w.On(p.x, p.z); s.Face(h);
      if (dist < 1.1f) { lockT = 4; onCatch?.Invoke(); }
    }
  }

  // LEGION — "My name is Legion: for we are many" (Mark 5:9). Bodies fused into one writhing mass that turns to face you.
  public class Legion : MonoBehaviour {
    readonly List<(Transform pivot, Vector3 baseE, float ph, float sp)> limbs = new List<(Transform, Vector3, float, float)>(); float yaw; Transform core;
    public Vector3 HeadPos => transform.position + Vector3.up * 2.4f;
    public static Legion Make(World w, Vector3 pos, Skin skin = Skin.Corpse, float scale = 1.35f) {
      var go = new GameObject("Legion"); go.transform.SetParent(w.root, false); go.transform.position = pos; var L = go.AddComponent<Legion>();
      var core = Soul.Frozen(go.transform, "dale", ("idle", 0.3f), Vector3.zero, 0, skin, 11); core.transform.localPosition = Vector3.zero; core.transform.localScale = new Vector3(1.25f, 1.1f, 1.25f) * scale; L.core = core.transform;
      var spec = new (string id, string st, float t)[] { ("mama", "sad_pose", 0.5f), ("doll", "agree", 0.7f), ("dale", "sneak_pose", 0.5f), ("mama", "headShake", 0.5f), ("doll", "idle", 0.7f), ("dale", "walk", 0.55f), ("mama", "idle", 0.3f), ("dale", "agree", 0.7f), ("doll", "sneak_pose", 0.5f), ("mama", "walk", 0.15f) };
      for (int i = 0; i < spec.Length; i++) {
        var pv = new GameObject("limb").transform; pv.SetParent(go.transform, false); pv.localPosition = Vector3.up * (0.9f + (i % 4) * 0.28f) * scale;
        var b = Soul.Frozen(pv, spec[i].id, (spec[i].st, spec[i].t), Vector3.zero, 0, skin, 100 + i * 7); b.transform.localPosition = Vector3.up * 0.35f * scale; b.transform.localRotation = Quaternion.Euler(0, 0, 180); b.transform.localScale = Vector3.one * scale * (0.8f + (i % 4) * 0.07f);
        float a = i * 360f / spec.Length; var e = new Vector3(-(110 + (i % 3) * 20), a, 0); pv.localEulerAngles = e; L.limbs.Add((pv, e, i * 1.7f, 0.6f + (i % 3) * 0.35f));
      }
      var col = go.AddComponent<CapsuleCollider>(); col.height = 3; col.radius = 1.2f; col.center = Vector3.up * 1.5f; return L;
    }
    void Update() {
      var h = PF.I.rig.head.position; float want = Mathf.Atan2(h.x - transform.position.x, h.z - transform.position.z) * Mathf.Rad2Deg; yaw = Mathf.LerpAngle(yaw, want, Time.deltaTime * 0.6f); transform.rotation = Quaternion.Euler(0, yaw, 0);
      float t = Time.time; foreach (var l in limbs) { float j = Mathf.Sin(t * 9 + l.ph) > 0.97f ? 9 : 0; l.pivot.localEulerAngles = l.baseE + new Vector3(Mathf.Sin(t * l.sp + l.ph) * 12 + j, 0, Mathf.Cos(t * l.sp * 0.8f + l.ph) * 10); }
      core.localRotation = Quaternion.Euler(0, Mathf.Sin(t * 0.5f) * 14, 0);
    }
  }

  // THE NEPHILIM — "There were giants in the earth in those days" (Genesis 6:4). Starved giants at the edge of sight,
  // facing you, never where you last saw them. Look straight at one up close and it is not there.
  public class Nephilim : MonoBehaviour {
    World w; readonly List<(GameObject g, float t)> gs = new List<(GameObject, float)>(); bool on;
    public static Nephilim Make(World w, int n = 3) {
      var go = new GameObject("Nephilim"); go.transform.SetParent(w.root, false); var ne = go.AddComponent<Nephilim>(); ne.w = w;
      for (int i = 0; i < n; i++) { var b = Soul.Frozen(go.transform, i % 2 == 0 ? "dale" : "mama", i % 2 == 0 ? ("idle", 0.3f) : ("sad_pose", 0.5f), Vector3.zero, 0, Skin.Ash, 300 + i * 13); b.transform.localScale = new Vector3(0.95f, 2.7f, 0.95f); b.SetActive(false); ne.gs.Add((b, 99)); }
      return ne;
    }
    public void Begin() { on = true; for (int i = 0; i < gs.Count; i++) Put(i); }
    void Put(int i) { var h = PF.I.rig.head.position; var f = PF.I.rig.Fwd; float a = Mathf.Atan2(f.x, f.z) + N.R(-0.95f, 0.95f), r = N.R(38, 60);
      var g = gs[i].g; var p = new Vector3(h.x + Mathf.Sin(a) * r, 0, h.z + Mathf.Cos(a) * r); g.transform.position = w.On(p.x, p.z, -0.3f); g.SetActive(true); gs[i] = (g, 0); Sfx.Play("thud5", g.transform.position + Vector3.up * 2, 0.5f, 0.45f, 10); }
    void Update() {
      if (!on) return; var h = PF.I.rig.head.position;
      for (int i = 0; i < gs.Count; i++) {
        var (g, t) = gs[i]; var p = g.transform.position; float l = Sight.Dist(p); bool vis = g.activeSelf && Sight.Seen(p, 0.2f);
        var d = h - p; d.y = 0; if (d.sqrMagnitude > 0.01f) g.transform.rotation = Quaternion.LookRotation(d);
        t = vis ? 0 : t + Time.deltaTime; gs[i] = (g, t);
        if (vis && l < 26) { g.SetActive(false); gs[i] = (g, 0); continue; }
        if (!g.activeSelf ? t > 3 : ((l < 26 && !vis) || t > 9)) Put(i);
      }
    }
  }

  // THE LOCUSTS OF THE ABYSS (Revelation 9:7-10): faces of men, crowns like gold, wings, tails like scorpions with stings.
  public class Locust : MonoBehaviour {
    Transform[] wings; Transform[] tail; float ph;
    static Texture2D wingTex; static Material wingMat, gold, chitin;
    static Material WingMat() {
      if (wingMat) return wingMat; int W = 256, H = 128; wingTex = new Texture2D(W, H, TextureFormat.RGBA32, true); var px = new Color32[W * H];
      for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) { float u = x / (float)W, v = y / (float)H; float edge = 0.45f * Mathf.Sin(Mathf.PI * Mathf.Pow(u, 0.7f)) * (1 - u * 0.3f); float dv = Mathf.Abs(v - 0.5f);
        bool inside = dv < edge; float vein = Mathf.Abs(Mathf.Sin((v - 0.5f) * 40 + u * 6)) < 0.08f || Mathf.Abs(Mathf.Sin(u * 30 + v * 3)) < 0.05f ? 1 : 0;
        px[y * W + x] = inside ? new Color32((byte)(70 - vein * 50), (byte)(45 - vein * 30), (byte)(32 - vein * 20), (byte)(150 + vein * 100)) : new Color32(0, 0, 0, 0); }
      wingTex.SetPixels32(px); wingTex.Apply(true);
      wingMat = new Material(Resources.Load<Material>("Materials/WingCutout")); wingMat.SetTexture("_BaseMap", wingTex); return wingMat;
    }
    public static Locust Make(World w) {
      var go = new GameObject("Locust"); go.transform.SetParent(w.root, false); var L = go.AddComponent<Locust>(); L.ph = Random.value * 10;
      var body = Soul.Frozen(go.transform, "dale", ("sneak_pose", 0.5f), Vector3.zero, 0, Skin.Burnt, Random.Range(0, 9999)); body.transform.localRotation = Quaternion.Euler(90, 0, 0); body.transform.localPosition = new Vector3(0, 0.35f, -0.9f);
      gold = gold ? gold : new Material(Resources.Load<Material>("Materials/Gold")); chitin = chitin ? chitin : new Material(Resources.Load<Material>("Materials/Chitin"));
      var crown = Prim(PrimitiveType.Cylinder, go.transform, new Vector3(0, 0.42f, 0.95f), new Vector3(0.24f, 0.04f, 0.24f), gold); crown.localRotation = Quaternion.Euler(20, 0, 0);
      L.wings = new Transform[2];
      for (int k = 0; k < 2; k++) { float sd = k == 0 ? -1 : 1; var pv = new GameObject("wing").transform; pv.SetParent(go.transform, false); pv.localPosition = new Vector3(sd * 0.15f, 0.55f, 0.25f);
        var q = Prim(PrimitiveType.Quad, pv, new Vector3(sd * 0.95f, 0, 0), new Vector3(1.9f * sd, 0.9f, 1), WingMat()); q.localRotation = Quaternion.Euler(90, 0, 0); L.wings[k] = pv; }
      L.tail = new Transform[9]; Transform par = go.transform;
      for (int i = 0; i < 9; i++) { float s = 0.17f - i * 0.013f; var pv = new GameObject("seg").transform; pv.SetParent(par, false); pv.localPosition = i == 0 ? new Vector3(0, 0.35f, -0.95f) : new Vector3(0, 0, -s * 2.4f);
        Prim(PrimitiveType.Sphere, pv, Vector3.zero, new Vector3(s * 2, s * 2, s * 3.2f), chitin); L.tail[i] = pv; par = pv; }
      var buzz = Sfx.NoiseBed(go.transform, 0.35f, 1500, 0.5f, 1.8f); buzz.spatialBlend = 1; buzz.minDistance = 1; buzz.maxDistance = 40; buzz.rolloffMode = AudioRolloffMode.Logarithmic; Spatial.Prepare(buzz, true, true);
      var sting = Prim(PrimitiveType.Capsule, par, new Vector3(0, 0, -0.22f), new Vector3(0.05f, 0.18f, 0.05f), chitin); sting.localRotation = Quaternion.Euler(90, 0, 0);
      return L;
    }
    static Transform Prim(PrimitiveType t, Transform p, Vector3 pos, Vector3 scale, Material m) { var o = GameObject.CreatePrimitive(t); Object.Destroy(o.GetComponent<Collider>()); o.transform.SetParent(p, false); o.transform.localPosition = pos; o.transform.localScale = scale; o.GetComponent<MeshRenderer>().sharedMaterial = m; return o.transform; }
    void Update() { float t = Time.time + ph, fl = Mathf.Sin(t * 38) * 45; wings[0].localRotation = Quaternion.Euler(0, 0, fl); wings[1].localRotation = Quaternion.Euler(0, 0, -fl); for (int i = 0; i < tail.Length; i++) tail[i].localRotation = Quaternion.Euler(19 + Mathf.Sin(t * 2 + i * 0.5f) * 5, 0, 0); }
  }
  public class LocustFlight : MonoBehaviour {
    readonly List<(Locust l, float a, float r, float h, float sp)> L = new List<(Locust, float, float, float, float)>(); Vector3 ctr; public float rise, close;
    public static LocustFlight Make(World w, Vector3 ctr, int n) { var go = new GameObject("Flight"); go.transform.SetParent(w.root, false); var f = go.AddComponent<LocustFlight>(); f.ctr = ctr;
      for (int i = 0; i < n; i++) { var l = Locust.Make(w); l.gameObject.SetActive(false); f.L.Add((l, i * Mathf.PI * 2 / n, N.R(12, 20), N.R(0, 6), N.R(0.35f, 0.6f))); } return f; }
    void Update() {
      if (rise <= 0) return; var h = PF.I.rig.head.position;
      for (int i = 0; i < L.Count; i++) { var (l, a, r, hh, sp) = L[i]; a += Time.deltaTime * sp * (1 + close); L[i] = (l, a, r, hh, sp);
        float rr = r * (1 - close * 0.78f); var c = Vector3.Lerp(ctr, h, close); var p = new Vector3(c.x + Mathf.Cos(a) * rr, ctr.y - 30 * (1 - rise) + hh * (1 - close * 0.6f) + (h.y - ctr.y) * close + Mathf.Sin(Time.time * 2 + a) * 0.8f, c.z + Mathf.Sin(a) * rr);
        var prev = l.transform.position; l.transform.position = p; var d = p - prev; if (d.sqrMagnitude > 1e-6f) l.transform.rotation = Quaternion.LookRotation(d); l.gameObject.SetActive(true); }
    }
  }
}
