using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;

namespace PureFear {
  public enum Skin { Normal, Corpse, Burnt, Raw, Ash }

  // A living (animated) member of the damned: humanoid animation from the shared library, plus wrongness:
  // the neck drawn out, the head hanging at an angle no living neck allows, and twitching.
  public class Soul : MonoBehaviour {
    public Animator anim; Transform headB, neckB; Vector3 headP0; float stretch = 1, roll, twitch, tT; Quaternion jerk = Quaternion.identity, jerkT = Quaternion.identity;
    static string[] ids;
    // the cast: whatever the setup found (built-in three plus any humanoid characters added to Resources/Cast)
    public static string[] Ids { get { if (ids != null) return ids; var t = Resources.Load<TextAsset>("Cast/cast.txt"); ids = t ? t.text.Split(new[] { '\n' }, System.StringSplitOptions.RemoveEmptyEntries) : new[] { "mama", "dale", "doll" }; if (ids.Length == 0) ids = new[] { "mama", "dale", "doll" }; return ids; } }
    public static Soul Spawn(Transform parent, string id, Vector3 pos, float yaw, string state = "idle", Skin skin = Skin.Normal) {
      var pf = Resources.Load<GameObject>("Cast/" + id + "_prefab"); var go = Instantiate(pf, parent); go.transform.SetPositionAndRotation(pos, Quaternion.Euler(0, yaw, 0));
      var s = go.AddComponent<Soul>(); s.anim = go.GetComponentInChildren<Animator>(); s.anim.applyRootMotion = false; s.anim.cullingMode = AnimatorCullingMode.AlwaysAnimate;
      s.headB = s.anim.GetBoneTransform(HumanBodyBones.Head); s.neckB = s.anim.GetBoneTransform(HumanBodyBones.Neck); if (s.headB) s.headP0 = s.headB.localPosition;
      SkinIt(go, skin); s.Play(state, Random.value); return s;
    }
    public Soul Deform(float stretch = 2.2f, float roll = 1.2f, float twitch = 1) { this.stretch = stretch; this.roll = roll; this.twitch = twitch; return this; }
    public void Play(string state, float t = 0, float speed = 1) { anim.speed = speed; anim.Play(state, 0, t); }
    public void Face(Vector3 p) { var d = p - transform.position; d.y = 0; if (d.sqrMagnitude > 1e-4f) transform.rotation = Quaternion.LookRotation(d); }
    public Vector3 Head => headB ? headB.position : transform.position + Vector3.up * 1.6f;
    void LateUpdate() { Apply(Time.deltaTime); }
    public void Apply(float dt) {
      if (!headB || (stretch == 1 && roll == 0)) return;
      tT -= dt; if (twitch > 0 && tT <= 0) { tT = 0.12f + Random.value * (Random.value < 0.3f ? 0.2f : 1.8f); jerkT = Quaternion.AngleAxis((Random.value - 0.5f) * 40 * twitch, Random.onUnitSphere); }
      jerk = Quaternion.Slerp(jerk, jerkT, Mathf.Min(1, dt * 25));
      headB.localPosition = headP0 * stretch;
      headB.rotation = Quaternion.AngleAxis(roll * Mathf.Rad2Deg, transform.forward) * jerk * headB.rotation;
    }

    // ---------------------------------------------------------------- skins
    static readonly Dictionary<string, Material> mats = new Dictionary<string, Material>();
    static Texture2D cracks;
    public static Texture2D Cracks() {
      if (cracks) return cracks; int S = 512; cracks = new Texture2D(S, S, TextureFormat.RGBA32, true); var px = new Color32[S * S];
      for (int y = 0; y < S; y++) for (int x = 0; x < S; x++) { float n = N.Fbm(x / 40f, y / 40f, 4), c = 1 - Mathf.Clamp01(Mathf.Abs(n - 0.5f) * 30), big = N.Fbm(x / 120f + 9, y / 120f); c *= N.Smooth(0.4f, 0.65f, big); byte b = (byte)(c * 255); px[y * S + x] = new Color32(b, (byte)(b * 0.35f), (byte)(b * 0.05f), 255); }
      cracks.SetPixels32(px); cracks.Apply(true); cracks.wrapMode = TextureWrapMode.Repeat; return cracks;
    }
    public static Material SkinMat(Material src, Skin skin) {
      if (skin == Skin.Normal) return src; string key = src.GetInstanceID() + "-" + skin; if (mats.TryGetValue(key, out var m)) return m;
      m = new Material(src); m.SetFloat("_Smoothness", skin == Skin.Raw ? 0.55f : 0.15f); m.SetFloat("_Metallic", 0);
      switch (skin) {
        case Skin.Corpse: m.SetColor("_BaseColor", new Color(0.52f, 0.56f, 0.5f)); break;
        case Skin.Ash: m.SetColor("_BaseColor", new Color(0.33f, 0.31f, 0.3f)); break;
        case Skin.Raw: m.SetColor("_BaseColor", new Color(0.75f, 0.2f, 0.16f)); break;
        case Skin.Burnt: m.SetColor("_BaseColor", new Color(0.09f, 0.07f, 0.06f)); m.EnableKeyword("_EMISSION"); m.globalIlluminationFlags = MaterialGlobalIlluminationFlags.None; m.SetTexture("_EmissionMap", Cracks()); m.SetColor("_EmissionColor", new Color(2.2f, 0.9f, 0.25f)); break;
      }
      // hair / lash cards: cut out, never blended (blended cards flicker in VR)
      if (m.HasProperty("_Surface") && m.GetFloat("_Surface") > 0.5f) { m.SetFloat("_Surface", 0); m.SetFloat("_AlphaClip", 1); m.EnableKeyword("_ALPHATEST_ON"); m.DisableKeyword("_SURFACE_TYPE_TRANSPARENT"); m.renderQueue = (int)RenderQueue.AlphaTest; m.SetFloat("_Cutoff", 0.5f); m.SetOverrideTag("RenderType", "TransparentCutout"); }
      mats[key] = m; return m;
    }
    public static void SkinIt(GameObject go, Skin skin) {
      foreach (var r in go.GetComponentsInChildren<Renderer>()) { var ms = r.sharedMaterials; for (int i = 0; i < ms.Length; i++) if (ms[i]) ms[i] = SkinMat(ms[i], skin); r.sharedMaterials = ms; r.shadowCastingMode = ShadowCastingMode.On; }
    }

    // ---------------------------------------------------------------- the frozen damned: pose, reshape, bake to a static mesh
    public static readonly (string state, float t)[] Poses = { ("sad_pose", 0.5f), ("idle", 0.2f), ("idle", 0.7f), ("sneak_pose", 0.5f), ("agree", 0.5f), ("headShake", 0.4f), ("walk", 0.15f), ("walk", 0.6f) };
    // seed decides everything about this body: build, bend, twist, height, holes burned through
    public static GameObject Frozen(Transform parent, string id, (string state, float t) pose, Vector3 pos, float yaw, Skin skin, int seed, bool lie = false) {
      var s = Spawn(null, id, Vector3.zero, 0, pose.state, Skin.Normal); s.anim.speed = 0; s.anim.Play(pose.state, 0, pose.t); s.anim.Update(0);
      float h(float k) => N.Hash(seed * 1.37f + k * 17.1f);
      s.Deform(1.5f + h(1) * 1.2f, (h(2) - 0.5f) * 3.2f, 0); s.Apply(0);
      var go = new GameObject("damned"); go.transform.SetParent(parent, false);
      var rootInv = s.transform.worldToLocalMatrix;
      float thin = Mathf.Lerp(0.55f, 1.3f, h(3) * h(3)), bend = Mathf.Lerp(-0.45f, 1.0f, h(4)), twist = h(5) > 0.5f ? Mathf.Lerp(-1.4f, 1.4f, h(6)) : 0, tall = Mathf.Lerp(0.88f, 1.3f, h(7));
      bool holes = h(8) > 0.55f; float hx = h(9) * 50;
      foreach (var smr in s.GetComponentsInChildren<SkinnedMeshRenderer>()) {
        var mesh = new Mesh(); smr.BakeMesh(mesh); var v = mesh.vertices;
        // BakeMesh's handling of the renderer's scale has changed between Unity versions: pick whichever transform gives a human height
        var full = rootInv * smr.transform.localToWorldMatrix; var unscaled = rootInv * Matrix4x4.TRS(smr.transform.position, smr.transform.rotation, Vector3.one);
        float hf = Span(v, full), hu = Span(v, unscaled); var m2w = Mathf.Abs(Mathf.Log(Mathf.Max(hf, 1e-4f) / 1.7f)) < Mathf.Abs(Mathf.Log(Mathf.Max(hu, 1e-4f) / 1.7f)) ? full : unscaled;
        for (int i = 0; i < v.Length; i++) {
          var p = m2w.MultiplyPoint3x4(v[i]); float y = p.y;
          float body = N.Smooth(0.5f, 1.0f, y) * (1 - N.Smooth(1.35f, 1.65f, y)); float k = Mathf.Lerp(1, thin, body); p.x *= k; p.z *= k;
          float b = N.Smooth(0.8f, 1.9f, y) * bend; p.z += b * (y - 0.8f); p.y -= Mathf.Abs(b) * (y - 0.8f) * 0.4f;
          float tw = twist * N.Smooth(0.7f, 1.6f, y); float cs = Mathf.Cos(tw), sn = Mathf.Sin(tw); p = new Vector3(cs * p.x - sn * p.z, p.y, sn * p.x + cs * p.z);
          p.y *= tall; v[i] = p;
        }
        mesh.vertices = v;
        if (holes) { // burned right through: drop triangles inside noise blobs
          var tris = mesh.triangles; var keep = new List<int>(tris.Length);
          for (int t = 0; t < tris.Length; t += 3) { var c = (v[tris[t]] + v[tris[t + 1]] + v[tris[t + 2]]) / 3; if (N.Fbm(c.x * 2.4f + hx, c.y * 2.4f + c.z * 1.7f) < 0.66f) keep.AddRange(new[] { tris[t], tris[t + 1], tris[t + 2] }); }
          mesh.triangles = keep.ToArray();
        }
        mesh.RecalculateNormals(); mesh.RecalculateBounds();
        var part = new GameObject(smr.name); part.transform.SetParent(go.transform, false); part.AddComponent<MeshFilter>().sharedMesh = mesh;
        var mr = part.AddComponent<MeshRenderer>(); var ms = smr.sharedMaterials; for (int i = 0; i < ms.Length; i++) ms[i] = SkinMat(ms[i], skin); mr.sharedMaterials = ms; mr.shadowCastingMode = ShadowCastingMode.On;
        if (holes) foreach (var mm in mr.sharedMaterials) mm.SetFloat("_Cull", 0);
      }
      DestroyImmediate(s.gameObject);
      go.transform.position = pos; go.transform.rotation = lie ? Quaternion.Euler(0, yaw, 0) * Quaternion.Euler(-90, 0, 0) : Quaternion.Euler(0, yaw, 0);
      return go;
    }
    static float Span(Vector3[] v, Matrix4x4 m) { float lo = 1e9f, hi = -1e9f; for (int i = 0; i < v.Length; i += 7) { float y = m.MultiplyPoint3x4(v[i]).y; lo = Mathf.Min(lo, y); hi = Mathf.Max(hi, y); } return hi - lo; }
    // the far multitude: a handful of baked bodies, repeated with different turns and sizes (cheap enough for hundreds)
    public static List<GameObject> Multitude(World w, List<Vector3> at, Skin skin, int variants, bool lie = false) {
      var proto = new List<GameObject>(); for (int i = 0; i < variants; i++) { var o = Frozen(w.root, Ids[i % Ids.Length], Poses[(i * 3) % Poses.Length], new Vector3(0, -500, 0), 0, skin, 9000 + i * 31, lie); proto.Add(o); }
      var list = new List<GameObject>(); int k = 0;
      foreach (var p in at) { var o = Object.Instantiate(proto[k++ % proto.Count], w.root); o.transform.position = new Vector3(p.x, w.Ground(p.x, p.z) + (lie ? 0.15f : 0), p.z);
        o.transform.rotation = lie ? Quaternion.Euler(0, p.y, 0) * Quaternion.Euler(-90, 0, 0) : Quaternion.Euler(0, p.y, 0); o.transform.localScale = Vector3.one * N.R(0.9f, 1.12f); list.Add(o); }
      foreach (var o in proto) Object.Destroy(o);
      return list;
    }
    // a crowd of the frozen damned, every one different
    public static List<GameObject> Crowd(World w, List<Vector3> at, Skin skin, bool lie = false, float sink = 0) {
      var list = new List<GameObject>(); int k = 0;
      foreach (var p in at) { int seed = Mathf.Abs((int)(p.x * 73.1f + p.z * 191.7f)) + k; var pose = Poses[seed % Poses.Length];
        var o = Frozen(w.root, Ids[seed % Ids.Length], pose, new Vector3(p.x, w.Ground(p.x, p.z) - sink + (lie ? 0.15f : 0), p.z), p.y, skin, seed, lie); list.Add(o); k++; }
      return list;
    }
  }
}
