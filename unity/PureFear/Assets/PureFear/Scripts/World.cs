using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace PureFear {
  // Builders for every place: atmosphere, sculpted terrain, scanned rock and dead trees, fire, smoke, ash, lava, chains.
  public class World {
    public Transform root; public UnityEngine.Terrain terrain; public Func<float, float, float> H;
    public World(Transform root) { this.root = root; }
    public float Ground(float x, float z) => terrain ? terrain.SampleHeight(new Vector3(x, 0, z)) + terrain.transform.position.y : (H != null ? H(x, z) : 0);
    public Vector3 On(float x, float z, float dy = 0) => new Vector3(x, Ground(x, z) + dy, z);

    // ---------------------------------------------------------------- air
    public void Atmosphere(Color fog, float density, Color sky, Color equator, Color ground, Color top, Color horizon, Color glow, Vector3 glowDir, float ambient = 1) {
      RenderSettings.fog = true; RenderSettings.fogMode = FogMode.ExponentialSquared; RenderSettings.fogColor = fog; RenderSettings.fogDensity = density;
      RenderSettings.ambientMode = AmbientMode.Trilight; RenderSettings.ambientSkyColor = sky * ambient; RenderSettings.ambientEquatorColor = equator * ambient; RenderSettings.ambientGroundColor = ground * ambient;
      PF.I.rig.cam.backgroundColor = fog;
      var dome = GameObject.CreatePrimitive(PrimitiveType.Sphere); UnityEngine.Object.Destroy(dome.GetComponent<Collider>()); dome.name = "Sky"; dome.transform.SetParent(root, false); dome.transform.localScale = Vector3.one * 480;
      var m = new Material(Shader.Find("PureFear/Sky")); m.SetColor("_Top", top); m.SetColor("_Mid", horizon); m.SetColor("_Bottom", Color.black); m.SetColor("_Glow", glow); m.SetVector("_GlowDir", glowDir.normalized);
      var mr = dome.GetComponent<MeshRenderer>(); mr.sharedMaterial = m; mr.shadowCastingMode = ShadowCastingMode.Off; mr.receiveShadows = false;
      dome.AddComponent<Follow>().target = PF.I.rig.head;
    }
    public Light Sun(Color c, float intensity, Vector3 euler, bool shadows = true) {
      var l = new GameObject("Sun").AddComponent<Light>(); l.transform.SetParent(root, false); l.type = LightType.Directional; l.color = c; l.intensity = intensity; l.transform.rotation = Quaternion.Euler(euler);
      l.shadows = shadows ? LightShadows.Soft : LightShadows.None; l.shadowStrength = 0.85f; return l;
    }
    public Light Glow(Vector3 p, Color c, float intensity, float range, float flicker = 0.15f) {
      var l = new GameObject("Glow").AddComponent<Light>(); l.transform.SetParent(root, false); l.transform.position = p; l.type = LightType.Point; l.color = c; l.intensity = intensity; l.range = range; l.shadows = LightShadows.None;
      if (flicker > 0) l.gameObject.AddComponent<Flicker>().Set(intensity, flicker); return l;
    }
    public void Post(Color tint, float bloom, float vignette, float contrast = 20, float saturation = -10, float grain = 0.25f) {
      var go = new GameObject("Post"); go.transform.SetParent(root, false); var v = go.AddComponent<Volume>(); v.isGlobal = true;
      var p = ScriptableObject.CreateInstance<VolumeProfile>(); v.profile = p;
      var t = p.Add<Tonemapping>(true); t.mode.Override(TonemappingMode.ACES);
      var ca = p.Add<ColorAdjustments>(true); ca.contrast.Override(contrast); ca.saturation.Override(saturation); ca.colorFilter.Override(tint); ca.postExposure.Override(0.3f);
      var b = p.Add<Bloom>(true); b.intensity.Override(bloom); b.threshold.Override(0.9f); b.scatter.Override(0.65f); b.highQualityFiltering.Override(false);
      var vg = p.Add<Vignette>(true); vg.intensity.Override(vignette); vg.smoothness.Override(0.5f);
      var fg = p.Add<FilmGrain>(true); fg.type.Override(FilmGrainLookup.Medium1); fg.intensity.Override(grain);
    }

    // ---------------------------------------------------------------- terrain
    public UnityEngine.Terrain BuildTerrain(Func<float, float, float> h, Rect area, int res, (string tex, float tile)[] layers, Func<float, float, float, float, float[]> paint, Func<float, float, bool> hole = null) {
      H = h; float min = float.MaxValue, max = float.MinValue; var hs = new float[res, res];
      for (int j = 0; j < res; j++) for (int i = 0; i < res; i++) { float x = area.xMin + area.width * i / (res - 1), z = area.yMin + area.height * j / (res - 1), y = h(x, z); hs[j, i] = y; min = Mathf.Min(min, y); max = Mathf.Max(max, y); }
      float span = Mathf.Max(1, max - min);
      for (int j = 0; j < res; j++) for (int i = 0; i < res; i++) hs[j, i] = (hs[j, i] - min) / span;
      var td = new TerrainData(); td.heightmapResolution = res; td.size = new Vector3(area.width, span, area.height); td.SetHeights(0, 0, hs);
      var tl = new TerrainLayer[layers.Length];
      for (int k = 0; k < layers.Length; k++) tl[k] = new TerrainLayer { diffuseTexture = Resources.Load<Texture2D>("Textures/" + layers[k].tex + "_d"), normalMapTexture = Resources.Load<Texture2D>("Textures/" + layers[k].tex + "_n"), tileSize = Vector2.one * layers[k].tile, normalScale = 1.2f };
      td.terrainLayers = tl;
      int ar = 256; td.alphamapResolution = ar; var am = new float[ar, ar, layers.Length];
      for (int j = 0; j < ar; j++) for (int i = 0; i < ar; i++) {
        float x = area.xMin + area.width * i / (ar - 1), z = area.yMin + area.height * j / (ar - 1);
        float steep = td.GetSteepness((float)i / (ar - 1), (float)j / (ar - 1)); var w = paint(x, z, h(x, z), steep); float s = 0; foreach (var f in w) s += f;
        for (int k = 0; k < layers.Length; k++) am[j, i, k] = w[k] / Mathf.Max(1e-4f, s);
      }
      td.SetAlphamaps(0, 0, am);
      if (hole != null) { int hr = td.holesResolution; var holes = new bool[hr, hr]; for (int j = 0; j < hr; j++) for (int i = 0; i < hr; i++) holes[j, i] = !hole(area.xMin + area.width * (i + 0.5f) / hr, area.yMin + area.height * (j + 0.5f) / hr); td.SetHoles(0, 0, holes); }
      var go = UnityEngine.Terrain.CreateTerrainGameObject(td); go.transform.SetParent(root, false); go.transform.position = new Vector3(area.xMin, min, area.yMin);
      terrain = go.GetComponent<UnityEngine.Terrain>(); terrain.materialTemplate = Resources.Load<Material>("Materials/TerrainLit"); terrain.heightmapPixelError = 4; terrain.basemapDistance = 60; terrain.drawInstanced = true;
      return terrain;
    }

    // ---------------------------------------------------------------- scanned props
    static readonly Dictionary<string, GameObject> props = new Dictionary<string, GameObject>();
    public GameObject Prop(string name, Vector3 pos, float scale, float yaw, bool collide = true, Color? tint = null, float sink = 0.1f) {
      if (!props.TryGetValue(name, out var pf)) { pf = Resources.Load<GameObject>("Env/" + name); props[name] = pf; }
      if (!pf) return null;
      var o = UnityEngine.Object.Instantiate(pf, root); o.transform.position = pos; o.transform.rotation = Quaternion.Euler(N.R(-4, 4), yaw, N.R(-4, 4)); o.transform.localScale = Vector3.one * scale;
      var b = Bounds(o); o.transform.position += Vector3.up * (pos.y - b.min.y - sink * b.size.y);
      foreach (var r in o.GetComponentsInChildren<MeshRenderer>()) { r.shadowCastingMode = ShadowCastingMode.On; if (tint.HasValue) { var mats = r.materials; foreach (var m in mats) { if (m.HasProperty("_BaseColor")) m.SetColor("_BaseColor", m.GetColor("_BaseColor") * tint.Value); } r.materials = mats; } }
      if (collide) foreach (var mf in o.GetComponentsInChildren<MeshFilter>()) mf.gameObject.AddComponent<MeshCollider>().sharedMesh = mf.sharedMesh;
      return o;
    }
    public static Bounds Bounds(GameObject o) { var rs = o.GetComponentsInChildren<Renderer>(); var b = rs.Length > 0 ? rs[0].bounds : new Bounds(o.transform.position, Vector3.zero); foreach (var r in rs) b.Encapsulate(r.bounds); return b; }
    public static readonly string[] Boulders = { "namaqualand_boulder_02", "namaqualand_boulder_04", "boulder_01", "rock_09", "moon_rock_03" };
    public static readonly string[] Cliffs = { "namaqualand_cliff_01", "namaqualand_cliff_02", "coastal_cliff_04", "rock_face_01" };
    public static readonly string[] Dead = { "dead_tree_trunk", "dead_tree_trunk_02", "dead_quiver_trunk", "root_cluster_01" };
    public void Scatter(string[] set, int n, Rect area, Vector2 scale, Func<float, float, bool> keep, Color? tint = null, bool collide = true, float sink = 0.12f) {
      int k = 0; for (int i = 0; i < n * 20 && k < n; i++) { float x = N.R(area.xMin, area.xMax), z = N.R(area.yMin, area.yMax); if (!keep(x, z)) continue; Prop(N.Pick(set), On(x, z), N.R(scale.x, scale.y), N.R(0, 360), collide, tint, sink); k++; }
    }

    // ---------------------------------------------------------------- particles
    static Material Mat(string name) => Resources.Load<Material>("Materials/" + name);
    public static ParticleSystem PS(Transform parent, Vector3 pos, string mat, int max) {
      var go = new GameObject("fx " + mat); go.transform.SetParent(parent, false); go.transform.position = pos; var ps = go.AddComponent<ParticleSystem>(); ps.Stop(true, ParticleSystemStopBehavior.StopEmittingAndClear);
      var m = ps.main; m.maxParticles = max; m.simulationSpace = ParticleSystemSimulationSpace.World; m.playOnAwake = true; m.loop = true; m.prewarm = true;
      var r = go.GetComponent<ParticleSystemRenderer>(); r.sharedMaterial = Mat(mat); r.renderMode = ParticleSystemRenderMode.Billboard; r.shadowCastingMode = ShadowCastingMode.Off; r.receiveShadows = false; r.sortingFudge = 0;
      return ps;
    }
    static Gradient Grad(params (Color c, float t)[] keys) { var g = new Gradient(); var ck = new GradientColorKey[keys.Length]; var ak = new GradientAlphaKey[keys.Length]; for (int i = 0; i < keys.Length; i++) { ck[i] = new GradientColorKey(keys[i].c, keys[i].t); ak[i] = new GradientAlphaKey(keys[i].c.a, keys[i].t); } g.SetKeys(ck, ak); return g; }
    public void Fire(Vector3 p, float s = 1, bool smoke = true, bool blue = false, bool light = false) {
      if (!blue) Ember.Fires.Add(p + Vector3.up * 0.4f);
      var f = PS(root, p, "FireAdd", 120); var m = f.main; m.startLifetime = new ParticleSystem.MinMaxCurve(0.5f, 1.1f); m.startSpeed = new ParticleSystem.MinMaxCurve(0.6f * s, 1.6f * s); m.startSize = new ParticleSystem.MinMaxCurve(0.35f * s, 0.8f * s); m.startRotation = new ParticleSystem.MinMaxCurve(0, 6.28f);
      var em = f.emission; em.rateOverTime = 40 * s; var sh = f.shape; sh.shapeType = ParticleSystemShapeType.Cone; sh.angle = 12; sh.radius = 0.3f * s;
      var col = f.colorOverLifetime; col.enabled = true; col.color = blue ? Grad((new Color(0.3f, 0.45f, 1, 0), 0), (new Color(0.4f, 0.55f, 1, 0.9f), 0.15f), (new Color(0.1f, 0.15f, 0.8f, 0.4f), 0.6f), (new Color(0, 0, 0.3f, 0), 1)) : Grad((new Color(1, 0.85f, 0.5f, 0), 0), (new Color(1, 0.7f, 0.25f, 1), 0.12f), (new Color(0.9f, 0.25f, 0.04f, 0.6f), 0.55f), (new Color(0.3f, 0.02f, 0, 0), 1));
      var sz = f.sizeOverLifetime; sz.enabled = true; sz.size = new ParticleSystem.MinMaxCurve(1, AnimationCurve.EaseInOut(0, 1, 1, 0.2f));
      var no = f.noise; no.enabled = true; no.strength = 0.5f * s; no.frequency = 1.2f; no.scrollSpeed = 1.5f;
      var rot = f.rotationOverLifetime; rot.enabled = true; rot.z = new ParticleSystem.MinMaxCurve(-1.5f, 1.5f);
      f.Play();
      if (smoke) Smoke(p + Vector3.up * 1.2f * s, s);
      if (light) Glow(p + Vector3.up * 0.8f * s, blue ? new Color(0.4f, 0.5f, 1) : new Color(1, 0.45f, 0.12f), 2.5f * s, 7 * s);
    }
    public void Smoke(Vector3 p, float s = 1, float height = 1, Color? c = null, float alpha = 0.5f) {
      var f = PS(root, p, "SmokeAlpha", 160); var m = f.main; m.startLifetime = new ParticleSystem.MinMaxCurve(5 * height, 9 * height); m.startSpeed = new ParticleSystem.MinMaxCurve(0.8f * s, 1.6f * s); m.startSize = new ParticleSystem.MinMaxCurve(1.2f * s, 2.4f * s); m.startRotation = new ParticleSystem.MinMaxCurve(0, 6.28f);
      var cc = c ?? new Color(0.06f, 0.045f, 0.04f); var em = f.emission; em.rateOverTime = 7 * s; var sh = f.shape; sh.shapeType = ParticleSystemShapeType.Cone; sh.angle = 10; sh.radius = 0.4f * s;
      var col = f.colorOverLifetime; col.enabled = true; col.color = Grad((new Color(cc.r, cc.g, cc.b, 0), 0), (new Color(cc.r, cc.g, cc.b, alpha), 0.15f), (new Color(cc.r * 0.6f, cc.g * 0.6f, cc.b * 0.6f, alpha * 0.6f), 0.6f), (new Color(0, 0, 0, 0), 1));
      var sz = f.sizeOverLifetime; sz.enabled = true; sz.size = new ParticleSystem.MinMaxCurve(1, AnimationCurve.Linear(0, 0.6f, 1, 3.5f));
      var no = f.noise; no.enabled = true; no.strength = 0.4f * s; no.frequency = 0.25f;
      var vel = f.velocityOverLifetime; vel.enabled = true; vel.space = ParticleSystemSimulationSpace.World; vel.x = new ParticleSystem.MinMaxCurve(0.3f, 0.6f); vel.y = new ParticleSystem.MinMaxCurve(0, 0); vel.z = new ParticleSystem.MinMaxCurve(0, 0);
      var rot = f.rotationOverLifetime; rot.enabled = true; rot.z = new ParticleSystem.MinMaxCurve(-0.3f, 0.3f);
      f.Play();
    }
    // a tower of smoke, lit from beneath (a furnace, a lake burning)
    public void Column(Vector3 p, float w, float h, Color under) {
      var f = PS(root, p, "SmokeAlpha", 220); var m = f.main; m.startLifetime = new ParticleSystem.MinMaxCurve(h / 4, h / 2.5f); m.startSpeed = new ParticleSystem.MinMaxCurve(3, 5); m.startSize = new ParticleSystem.MinMaxCurve(w * 0.8f, w * 1.6f); m.startRotation = new ParticleSystem.MinMaxCurve(0, 6.28f);
      var em = f.emission; em.rateOverTime = 18; var sh = f.shape; sh.shapeType = ParticleSystemShapeType.Circle; sh.radius = w * 0.5f; sh.rotation = new Vector3(-90, 0, 0);
      var col = f.colorOverLifetime; col.enabled = true; col.color = Grad((new Color(under.r, under.g, under.b, 0), 0), (new Color(under.r, under.g, under.b, 0.75f), 0.08f), (new Color(0.06f, 0.04f, 0.035f, 0.7f), 0.35f), (new Color(0.02f, 0.015f, 0.012f, 0), 1));
      var sz = f.sizeOverLifetime; sz.enabled = true; sz.size = new ParticleSystem.MinMaxCurve(1, AnimationCurve.Linear(0, 0.7f, 1, 2.6f));
      var no = f.noise; no.enabled = true; no.strength = 1.5f; no.frequency = 0.08f; f.Play();
    }
    // embers rising / ash falling all around the player
    public void Air(bool embers, int n = 500, float area = 30, float size = 0.06f) {
      var f = PS(PF.I.rig.transform, PF.I.rig.transform.position + Vector3.up * (embers ? -2 : 10), embers ? "EmberAdd" : "AshAlpha", n); f.transform.localPosition = new Vector3(0, embers ? -2 : 10, 0);
      var m = f.main; m.startLifetime = new ParticleSystem.MinMaxCurve(6, 12); m.startSpeed = new ParticleSystem.MinMaxCurve(0.2f, 0.9f); m.startSize = new ParticleSystem.MinMaxCurve(size * 0.5f, size * 1.4f); m.gravityModifier = embers ? -0.03f : 0.015f;
      m.startColor = embers ? new ParticleSystem.MinMaxGradient(new Color(1, 0.55f, 0.15f), new Color(1, 0.3f, 0.05f)) : new ParticleSystem.MinMaxGradient(new Color(0.35f, 0.32f, 0.3f, 0.8f), new Color(0.15f, 0.14f, 0.13f, 0.8f));
      var em = f.emission; em.rateOverTime = n / 9f; var sh = f.shape; sh.shapeType = ParticleSystemShapeType.Box; sh.scale = new Vector3(area, 1, area);
      var no = f.noise; no.enabled = true; no.strength = 0.6f; no.frequency = 0.3f;
      var col = f.colorOverLifetime; col.enabled = true; col.color = Grad((new Color(1, 1, 1, 0), 0), (new Color(1, 1, 1, 1), 0.1f), (new Color(1, 1, 1, 1), 0.8f), (new Color(1, 1, 1, 0), 1)); f.Play();
    }

    // ---------------------------------------------------------------- lava, walls, chains
    public GameObject Lava(Vector3 c, float size, int seg = 120, float bright = 1.6f) {
      var mesh = new Mesh(); mesh.indexFormat = IndexFormat.UInt32; var v = new Vector3[(seg + 1) * (seg + 1)]; var t = new int[seg * seg * 6];
      for (int j = 0; j <= seg; j++) for (int i = 0; i <= seg; i++) v[j * (seg + 1) + i] = new Vector3((i / (float)seg - 0.5f) * size, 0, (j / (float)seg - 0.5f) * size);
      int k = 0; for (int j = 0; j < seg; j++) for (int i = 0; i < seg; i++) { int a = j * (seg + 1) + i; t[k++] = a; t[k++] = a + seg + 1; t[k++] = a + 1; t[k++] = a + 1; t[k++] = a + seg + 1; t[k++] = a + seg + 2; }
      mesh.vertices = v; mesh.triangles = t; mesh.RecalculateNormals(); mesh.bounds = new Bounds(Vector3.zero, new Vector3(size, 4, size));
      var go = new GameObject("Lava"); go.transform.SetParent(root, false); go.transform.position = c; go.AddComponent<MeshFilter>().sharedMesh = mesh;
      var m = new Material(Mat("Lava")); m.SetFloat("_Bright", bright); go.AddComponent<MeshRenderer>().sharedMaterial = m; return go;
    }
    // inward-facing rough rock wall around a pit
    public GameObject PitWall(Vector3 c, float r0, float r1, float depth, float rough = 1) {
      int seg = 96, rows = 48; var mesh = new Mesh(); mesh.indexFormat = IndexFormat.UInt32; var v = new List<Vector3>(); var uv = new List<Vector2>(); var tri = new List<int>();
      for (int j = 0; j <= rows; j++) for (int i = 0; i <= seg; i++) {
        float a = i / (float)seg * Mathf.PI * 2, y = -j / (float)rows * depth, r = Mathf.Lerp(r0, r1, j / (float)rows);
        float d = 1 + (N.Fbm(Mathf.Cos(a) * 3 + 9, Mathf.Sin(a) * 3 + y * 0.05f) - 0.5f) * 0.3f * rough * N.Smooth(0, 6, -y) + (N.Ridged(Mathf.Cos(a) * 8, Mathf.Sin(a) * 8 + y * 0.15f) - 0.5f) * 0.12f * rough * N.Smooth(0, 6, -y);
        v.Add(new Vector3(Mathf.Cos(a) * r * d, y, Mathf.Sin(a) * r * d)); uv.Add(new Vector2(a * r0 / 6, y / 6));
      }
      for (int j = 0; j < rows; j++) for (int i = 0; i < seg; i++) { int a = j * (seg + 1) + i; tri.AddRange(new[] { a, a + 1, a + seg + 1, a + 1, a + seg + 2, a + seg + 1 }); }
      mesh.SetVertices(v); mesh.SetUVs(0, uv); mesh.SetTriangles(tri, 0); mesh.RecalculateNormals(); mesh.RecalculateTangents();
      var go = new GameObject("PitWall"); go.transform.SetParent(root, false); go.transform.position = c; go.AddComponent<MeshFilter>().sharedMesh = mesh;
      var m = new Material(Mat("RockLit")); go.AddComponent<MeshRenderer>().sharedMaterial = m; go.AddComponent<MeshCollider>().sharedMesh = mesh; return go;
    }
    static Mesh linkMesh;
    public void Chain(Vector3 a, Vector3 b, float link = 0.3f) {
      if (!linkMesh) { var t = GameObject.CreatePrimitive(PrimitiveType.Capsule); linkMesh = t.GetComponent<MeshFilter>().sharedMesh; UnityEngine.Object.Destroy(t); }
      var go = new GameObject("Chain"); go.transform.SetParent(root, false); float L = Vector3.Distance(a, b); int n = Mathf.Max(2, (int)(L / (link * 0.8f)));
      var mat = Mat("Iron");
      for (int i = 0; i < n; i++) { float t = i / (float)(n - 1); var p = Vector3.Lerp(a, b, t) + Vector3.down * Mathf.Sin(t * Mathf.PI) * L * 0.06f;
        var l = new GameObject("link"); l.transform.SetParent(go.transform, false); l.transform.position = p; l.transform.rotation = Quaternion.FromToRotation(Vector3.up, b - a) * Quaternion.Euler(0, i % 2 * 90, 0); l.transform.localScale = new Vector3(link * 0.35f, link * 0.5f, link * 0.12f);
        l.AddComponent<MeshFilter>().sharedMesh = linkMesh; l.AddComponent<MeshRenderer>().sharedMaterial = mat; }
    }
  }

  public class Follow : MonoBehaviour { public Transform target; void LateUpdate() { if (target) transform.position = target.position; } }
  public class Flicker : MonoBehaviour {
    Light l; float baseI, amt, ph; public void Set(float i, float a) { l = GetComponent<Light>(); baseI = i; amt = a; ph = UnityEngine.Random.value * 10; }
    void Update() { if (l) l.intensity = baseI * (1 - amt + amt * (Mathf.PerlinNoise(Time.time * 3 + ph, 0) * 2)); }
  }
}

namespace PureFear {
  using System.Collections.Generic;
  public static class WorldMore {
    // a cairn of dead embers: touch your ember to it and it burns (a checkpoint and a place to feed your light)
    public static GameObject Cairn(this World w, Vector3 p, System.Action onLit) {
      var go = new GameObject("Cairn"); go.transform.SetParent(w.root, false); go.transform.position = p;
      for (int i = 0; i < 7; i++) { var st = w.Prop(N.Pick(World.Boulders), p + new Vector3(Mathf.Cos(i * 0.9f) * 0.7f, 0, Mathf.Sin(i * 0.9f) * 0.7f), N.R(0.25f, 0.4f), N.R(0, 360), true, new Color(0.35f, 0.3f, 0.28f)); }
      var coals = GameObject.CreatePrimitive(PrimitiveType.Sphere); UnityEngine.Object.Destroy(coals.GetComponent<Collider>()); coals.transform.SetParent(go.transform, false); coals.transform.localPosition = Vector3.up * 0.25f; coals.transform.localScale = new Vector3(0.9f, 0.3f, 0.9f);
      coals.GetComponent<MeshRenderer>().sharedMaterial = Resources.Load<Material>("Materials/EmberCoal");
      // a faint red smoulder you can just make out from far off in the dark
      var halo = GameObject.CreatePrimitive(PrimitiveType.Quad); UnityEngine.Object.Destroy(halo.GetComponent<Collider>()); halo.transform.SetParent(go.transform, false); halo.transform.localPosition = Vector3.up * 0.5f; halo.transform.localScale = Vector3.one * 1.4f;
      var hm = new Material(Resources.Load<Material>("Materials/HaloAdd")); hm.SetColor("_Tint", new Color(0.8f, 0.18f, 0.05f)); hm.SetFloat("_FogMul", 0.35f); halo.GetComponent<MeshRenderer>().sharedMaterial = hm; halo.AddComponent<Billboard>();
      w.Glow(p + Vector3.up * 0.5f, new Color(1, 0.3f, 0.08f), 0.35f, 3, 0.4f);
      go.AddComponent<CairnLogic>().Set(w, p, onLit); return go;
    }
    // a spiral ledge cut into the wall of a round pit: segment k runs one turn down, then a drop you climb down a chain
    public static void Ledge(this World w, Vector3 c, float wallR, float top, int turns, float drop, float fall, float width, System.Action<int, Vector3> onSegmentEnd) {
      float y = top;
      for (int k = 0; k < turns; k++) {
        int seg = 96; var v = new List<Vector3>(); var uv = new List<Vector2>(); var tri = new List<int>();
        for (int i = 0; i <= seg; i++) {
          float t = i / (float)seg, a = (k + t) * Mathf.PI * 2 * 0.92f, yy = y - t * fall;
          float ro = wallR + 0.3f, ri = wallR - width; var o = new Vector3(Mathf.Cos(a), 0, Mathf.Sin(a));
          v.Add(c + o * ro + Vector3.up * yy); v.Add(c + o * ri + Vector3.up * yy); v.Add(c + o * ri + Vector3.up * (yy - 0.9f));
          uv.Add(new Vector2(t * 30, 0)); uv.Add(new Vector2(t * 30, width / 2)); uv.Add(new Vector2(t * 30, width / 2 + 0.5f));
          if (i < seg) { int b = i * 3; tri.AddRange(new[] { b, b + 3, b + 1, b + 1, b + 3, b + 4, b + 1, b + 4, b + 2, b + 2, b + 4, b + 5 }); }
        }
        var m = new Mesh(); m.SetVertices(v); m.SetUVs(0, uv); m.SetTriangles(tri, 0); m.RecalculateNormals(); m.RecalculateTangents();
        var go = new GameObject("Ledge" + k); go.transform.SetParent(w.root, false); go.AddComponent<MeshFilter>().sharedMesh = m; go.AddComponent<MeshRenderer>().sharedMaterial = Resources.Load<Material>("Materials/RockLit"); go.AddComponent<MeshCollider>().sharedMesh = m;
        float ea = (k + 1) * Mathf.PI * 2 * 0.92f; var end = c + new Vector3(Mathf.Cos(ea), 0, Mathf.Sin(ea)) * (wallR - width * 0.5f) + Vector3.up * (y - fall);
        onSegmentEnd?.Invoke(k, end);
        y = y - fall - drop;
      }
    }
    // a chain hanging straight down that you can climb, hand over hand
    public static void ClimbChain(this World w, Vector3 top, float length) {
      w.Chain(top, top + Vector3.down * length, 0.22f);
      var go = new GameObject("ClimbChain"); go.transform.SetParent(w.root, false); go.transform.position = top + Vector3.down * length / 2; go.AddComponent<Climbable>();
      var col = go.AddComponent<CapsuleCollider>(); col.isTrigger = true; col.radius = 0.25f; col.height = length + 0.5f;
    }
    public static void Hollow(this World w, Vector3 p, float r = 1.5f) { var go = new GameObject("Hollow"); go.transform.SetParent(w.root, false); go.transform.position = p; go.AddComponent<HideZone>().radius = r; }
    // a flat slab of cooled crust you can stand on, floating in the fire
    public static GameObject Crust(this World w, Vector3 p, float size) {
      var o = w.Prop(N.Pick(new[] { "rock_09", "moon_rock_03", "namaqualand_boulder_04" }), p, size, N.R(0, 360), true, new Color(0.25f, 0.2f, 0.18f), 0.55f); return o;
    }
  }
  public class CairnLogic : MonoBehaviour {
    World w; Vector3 p; System.Action onLit; public bool lit;
    public void Set(World w, Vector3 p, System.Action a) { this.w = w; this.p = p; onLit = a; }
    void Update() {
      if (lit || !PF.I.ember || !PF.I.ember.Lit) return;
      if (Vector3.Distance(PF.I.ember.transform.position, p + Vector3.up * 0.4f) < 1.0f) {
        lit = true; w.Fire(p + Vector3.up * 0.2f, 1.1f, true, false, true); Sfx.Play("d_howl", p, 0.3f, 1.6f, 3); Haptics.Pulse(0.6f, 0.25f); onLit?.Invoke();
      }
    }
  }
}
