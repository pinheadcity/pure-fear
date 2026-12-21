using System;
using System.IO;
using System.Linq;
using System.Collections.Generic;
using UnityEditor;
using UnityEditor.Animations;
using UnityEditor.Build;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;
using Object = UnityEngine.Object;

namespace PureFear.EditorTools {
  // One click: Pure Fear > 1. Set Up Everything.  Then: Pure Fear > 2. Build APK for Quest.
  public static class PureFearSetup {
    const string R = "Assets/PureFear/Resources", SET = "Assets/PureFear/Settings", SCENE = "Assets/PureFear/Main.unity";
    static readonly (string id, float h)[] CAST = { ("mama", 1.7f), ("dale", 1.8f), ("doll", 1.63f) };
    static readonly List<string> Failures = new List<string>();

    [UnityEditor.MenuItem("Pure Fear/1. Set Up Everything", priority = 1)]
    public static void SetUpEverything() => RunSetup(true);
    public static void SetUpForCI() => RunSetup(false);

    static void RunSetup(bool interactive) {
      Failures.Clear();
      Step("render pipeline", RenderPipeline);
      Step("materials", Materials);
      Step("animator + cast prefabs", Cast);
      Step("player settings", Player);
      Step("XR (OpenXR, Meta Quest)", XR);
      Step("spatial audio (Meta XR Audio HRTF)", SpatialAudio);
      Step("scene", Scene);
      AssetDatabase.SaveAssets();
      if (Failures.Count > 0) {
        string report = "Setup is incomplete. Failed steps:\n\n" + string.Join("\n", Failures) +
          "\n\nOpen the Console, fix the reported issue, and run Set Up Everything again.";
        Debug.LogError("[Pure Fear] " + report);
        if (interactive) EditorUtility.DisplayDialog("Pure Fear — setup incomplete", report, "OK");
        else throw new Exception(report);
        return;
      }
      if (interactive) EditorUtility.DisplayDialog("Pure Fear", "Setup successful.\n\nPress Play to test in the editor (with Quest Link for VR), or use Pure Fear > 2. Build APK for Quest.\n\nIf Unity asked to restart for the new Input System, say yes and run this again.", "OK");
      else Debug.Log("[Pure Fear] CI setup completed successfully.");
    }

    public static void BuildForCI() {
      RunSetup(false);
      if (EditorUserBuildSettings.activeBuildTarget != BuildTarget.Android)
        throw new Exception("GameCI must invoke this method with the Android build target selected.");
      var scenes = EditorBuildSettings.scenes.Where(x => x.enabled).Select(x => x.path).ToArray();
      if (scenes.Length == 0) throw new Exception("No enabled Unity scenes were generated.");
      string projectRoot = Directory.GetParent(Application.dataPath).FullName;
      string outputDir = Path.Combine(projectRoot, "build", "Android");
      string outputPath = Path.Combine(outputDir, "PureFear.apk");
      Directory.CreateDirectory(outputDir);
      var report = BuildPipeline.BuildPlayer(new BuildPlayerOptions {
        scenes = scenes,
        locationPathName = outputPath,
        target = BuildTarget.Android,
        options = BuildOptions.None
      });
      if (report.summary.result != UnityEditor.Build.Reporting.BuildResult.Succeeded)
        throw new Exception("Quest APK build failed: " + report.summary.result + " (" + report.summary.totalErrors + " errors).");
      Debug.Log("[Pure Fear] CI APK created: " + outputPath);
    }

    static void Step(string name, Action a) {
      try { a(); Debug.Log("[Pure Fear] " + name + ": done"); }
      catch (Exception e) { Failures.Add(name + ": " + e.Message); Debug.LogError("[Pure Fear] " + name + " failed: " + e); }
    }

    [UnityEditor.MenuItem("Pure Fear/0. Verify Project", priority = 0)]
    public static void Preflight() {
      var issues = new List<string>();
      if (!File.Exists("Packages/manifest.json")) issues.Add("Missing Packages/manifest.json.");
      else {
        string json = File.ReadAllText("Packages/manifest.json");
        foreach (var package in new[] { "com.unity.inputsystem", "com.unity.xr.management", "com.unity.xr.openxr", "com.unity.render-pipelines.universal", "com.meta.xr.sdk.audio" })
          if (!json.Contains(package)) issues.Add("Package not declared: " + package);
      }
      foreach (var asset in new[] { R + "/Anim/Moves.fbx", R + "/Cast/mama.fbx", R + "/Cast/dale.fbx", R + "/Cast/doll.fbx", R + "/Textures/dark_rock_d.jpg", R + "/Textures/dark_rock_n.jpg" })
        if (!File.Exists(asset)) issues.Add("Missing source asset: " + asset);
      foreach (var script in new[] { "Scripts/PF.cs", "Scripts/Rig.cs", "Scripts/Descent.cs", "Scripts/HospitalPrologue.cs" })
        if (!File.Exists("Assets/PureFear/" + script)) issues.Add("Missing runtime script: " + script);
      if (!File.Exists(SCENE)) issues.Add("Main scene has not been generated. Run Set Up Everything.");
      foreach (var id in CAST) if (!File.Exists(R + "/Cast/" + id.id + "_prefab.prefab"))
        issues.Add("Missing generated cast prefab: " + id.id + ". Run Set Up Everything.");
      if (Application.unityVersion != "6000.0.32f1")
        issues.Add("Authored for Unity 6000.0.32f1; current editor is " + Application.unityVersion + ".");
      string report = issues.Count == 0
        ? "Preflight passed. Required packages, source assets, runtime scripts, scene, and cast prefabs are present. This does not replace a Unity build or Quest device test."
        : "Preflight found " + issues.Count + " issue(s):\n\n" + string.Join("\n", issues);
      Debug.Log("[Pure Fear] " + report);
      EditorUtility.DisplayDialog("Pure Fear — project verification", report, "OK");
    }

    // ---------------------------------------------------------------- URP tuned for Quest
    static void RenderPipeline() {
      Directory.CreateDirectory(SET);
      var rd = AssetDatabase.LoadAssetAtPath<UniversalRendererData>(SET + "/Renderer.asset");
      if (!rd) { rd = ScriptableObject.CreateInstance<UniversalRendererData>(); var ppd = AssetDatabase.LoadAssetAtPath<PostProcessData>("Packages/com.unity.render-pipelines.universal/Runtime/Data/PostProcessData.asset"); if (ppd) rd.postProcessData = ppd; AssetDatabase.CreateAsset(rd, SET + "/Renderer.asset"); }
      var a = AssetDatabase.LoadAssetAtPath<UniversalRenderPipelineAsset>(SET + "/URP.asset");
      if (!a) { a = UniversalRenderPipelineAsset.Create(rd); AssetDatabase.CreateAsset(a, SET + "/URP.asset"); }
      a.msaaSampleCount = 4; a.supportsHDR = false; a.renderScale = 1; a.supportsCameraDepthTexture = false; a.supportsCameraOpaqueTexture = false;
      EditorUtility.SetDirty(a);
      GraphicsSettings.defaultRenderPipeline = a;
      for (int i = 0; i < QualitySettings.names.Length; i++) { QualitySettings.SetQualityLevel(i, false); QualitySettings.renderPipeline = a; }
    }

    // ---------------------------------------------------------------- materials + generated particle textures
    static void Materials() {
      Directory.CreateDirectory(R + "/Materials"); Directory.CreateDirectory(R + "/Textures/Gen");
      var puff = Tex("puff", (u, v) => { float r = Mathf.Clamp01(1 - Vector2.Distance(new Vector2(u, v), new Vector2(0.5f, 0.5f)) * 2); float n = Mathf.PerlinNoise(u * 6, v * 6) * 0.6f + Mathf.PerlinNoise(u * 13 + 3, v * 13) * 0.4f; return new Color(1, 1, 1, Mathf.Clamp01(Mathf.Pow(r, 1.4f) * (0.4f + n))); });
      var dot = Tex("dot", (u, v) => { float r = Mathf.Clamp01(1 - Vector2.Distance(new Vector2(u, v), new Vector2(0.5f, 0.5f)) * 2); return new Color(1, 1, 1, r * r); });
      var halo = Tex("halo", (u, v) => { float r = Mathf.Clamp01(1 - Vector2.Distance(new Vector2(u, v), new Vector2(0.5f, 0.5f)) * 2); return new Color(1, 1, 1, Mathf.Pow(r, 3)); });
      var flame = Tex("flame", (u, v) => { float x = (u - 0.5f) * 2, y = v; float w = (1 - y) * 0.8f * (0.6f + Mathf.PerlinNoise(u * 5, v * 3) * 0.6f); float a = Mathf.Clamp01(1 - Mathf.Abs(x) / Mathf.Max(0.05f, w)) * Mathf.Clamp01(y * 6) * Mathf.Clamp01((1 - y) * 1.5f); return new Color(1, 1, 1, a); });
      Mat("FireAdd", "PureFear/Particle", m => { m.SetTexture("_MainTex", flame); m.SetFloat("_Src", 5); m.SetFloat("_Dst", 1); });
      Mat("EmberAdd", "PureFear/Particle", m => { m.SetTexture("_MainTex", dot); m.SetFloat("_Src", 5); m.SetFloat("_Dst", 1); });
      Mat("HaloAdd", "PureFear/Particle", m => { m.SetTexture("_MainTex", halo); m.SetFloat("_Src", 5); m.SetFloat("_Dst", 1); });
      Mat("SmokeAlpha", "PureFear/Particle", m => { m.SetTexture("_MainTex", puff); m.SetFloat("_Src", 5); m.SetFloat("_Dst", 10); });
      Mat("AshAlpha", "PureFear/Particle", m => { m.SetTexture("_MainTex", dot); m.SetFloat("_Src", 5); m.SetFloat("_Dst", 10); });
      Mat("Lava", "PureFear/Lava", m => { });
      Mat("EmberCoal", "Universal Render Pipeline/Lit", m => { m.SetColor("_BaseColor", new Color(0.1f, 0.03f, 0.02f)); m.EnableKeyword("_EMISSION"); m.SetColor("_EmissionColor", new Color(3.2f, 1.0f, 0.25f)); m.SetFloat("_Smoothness", 0.2f); });
      Mat("TerrainLit", "Universal Render Pipeline/Terrain/Lit", m => { });
      Mat("RockLit", "Universal Render Pipeline/Lit", m => { m.SetTexture("_BaseMap", Load("dark_rock_d")); m.SetTexture("_BumpMap", Load("dark_rock_n")); m.EnableKeyword("_NORMALMAP"); m.SetTextureScale("_BaseMap", new Vector2(4, 4)); m.SetColor("_BaseColor", new Color(0.7f, 0.62f, 0.58f)); m.SetFloat("_Smoothness", 0.1f); });
      Mat("Iron", "Universal Render Pipeline/Lit", m => { m.SetColor("_BaseColor", new Color(0.16f, 0.12f, 0.1f)); m.SetFloat("_Metallic", 0.7f); m.SetFloat("_Smoothness", 0.35f); });
      Mat("Gold", "Universal Render Pipeline/Lit", m => { m.SetColor("_BaseColor", new Color(0.85f, 0.62f, 0.2f)); m.SetFloat("_Metallic", 1); m.SetFloat("_Smoothness", 0.7f); m.EnableKeyword("_EMISSION"); m.SetColor("_EmissionColor", new Color(0.25f, 0.15f, 0.02f)); });
      Mat("Chitin", "Universal Render Pipeline/Lit", m => { m.SetColor("_BaseColor", new Color(0.08f, 0.04f, 0.03f)); m.SetFloat("_Smoothness", 0.65f); });
      Mat("WingCutout", "Universal Render Pipeline/Lit", m => { m.SetFloat("_AlphaClip", 1); m.SetFloat("_Cutoff", 0.3f); m.EnableKeyword("_ALPHATEST_ON"); m.SetFloat("_Cull", 0); m.renderQueue = (int)RenderQueue.AlphaTest; m.SetFloat("_Smoothness", 0.3f); });

      // Low-cost, tileable hospital surface maps. Generated in the Editor, never at runtime.
      Surface("HospitalWall", "hospital_wall", new Color(0.72f, 0.69f, 0.63f), 0.08f, 0f, new Vector2(3, 3));
      Surface("HospitalFloor", "hospital_floor", new Color(0.34f, 0.35f, 0.34f), 0.18f, 0.02f, new Vector2(5, 5));
      Surface("HospitalFabric", "hospital_fabric", new Color(0.72f, 0.71f, 0.66f), 0.42f, 0f, new Vector2(2, 2));
      Surface("HospitalSteel", "hospital_steel", new Color(0.55f, 0.59f, 0.6f), 0.62f, 0.72f, new Vector2(3, 3));
    }
    static Texture2D Load(string n) => AssetDatabase.LoadAssetAtPath<Texture2D>($"{R}/Textures/{n}.jpg");
    static Texture2D Tex(string name, Func<float, float, Color> f) {
      string p = $"{R}/Textures/Gen/{name}.png"; int S = 128; var t = new Texture2D(S, S, TextureFormat.RGBA32, false);
      for (int y = 0; y < S; y++) for (int x = 0; x < S; x++) t.SetPixel(x, y, f((x + 0.5f) / S, (y + 0.5f) / S));
      File.WriteAllBytes(p, t.EncodeToPNG()); AssetDatabase.ImportAsset(p);
      var ti = (TextureImporter)AssetImporter.GetAtPath(p); ti.alphaIsTransparency = true; ti.wrapMode = TextureWrapMode.Clamp; ti.SaveAndReimport();
      return AssetDatabase.LoadAssetAtPath<Texture2D>(p);
    }
    static void Surface(string materialName, string textureName, Color tint, float smoothness, float metallic, Vector2 tiling) {
      var tex = SurfaceTex(textureName, (u, v) => {
        float broad = Mathf.PerlinNoise(u * 5.3f + 11.2f, v * 5.3f + 3.7f);
        float fine = Mathf.PerlinNoise(u * 47.1f + 2.4f, v * 47.1f + 19.8f);
        float grain = Mathf.PerlinNoise(u * 113f + 7f, v * 113f + 31f);
        float stain = Mathf.Pow(Mathf.Clamp01(1f - Mathf.Abs(broad - 0.43f) * 2.1f), 5f);
        float value = 0.78f + broad * 0.15f + fine * 0.055f + grain * 0.025f - stain * 0.12f;
        if (textureName == "hospital_floor") value -= Mathf.Pow(Mathf.Clamp01(1f - Mathf.Abs(fine - 0.5f) * 2f), 9f) * 0.13f;
        if (textureName == "hospital_fabric") value = 0.88f + fine * 0.07f + ((Mathf.Sin(u * 900f) + Mathf.Sin(v * 900f)) * 0.01f);
        if (textureName == "hospital_steel") value = 0.9f + fine * 0.08f + grain * 0.02f;
        return new Color(value, value, value, 1f);
      });
      Mat(materialName, "Universal Render Pipeline/Lit", m => {
        m.SetTexture("_BaseMap", tex); m.SetTextureScale("_BaseMap", tiling);
        m.SetColor("_BaseColor", tint); m.SetFloat("_Smoothness", smoothness); m.SetFloat("_Metallic", metallic);
      });
    }
    static Texture2D SurfaceTex(string name, Func<float, float, Color> f) {
      string path = $"{R}/Textures/Gen/{name}.png"; const int size = 256;
      var texture = new Texture2D(size, size, TextureFormat.RGB24, false, true);
      texture.name = name; texture.wrapMode = TextureWrapMode.Repeat; texture.filterMode = FilterMode.Bilinear;
      for (int y = 0; y < size; y++) for (int x = 0; x < size; x++)
        texture.SetPixel(x, y, f((x + 0.5f) / size, (y + 0.5f) / size));
      File.WriteAllBytes(path, texture.EncodeToPNG()); Object.DestroyImmediate(texture);
      AssetDatabase.ImportAsset(path, ImportAssetOptions.ForceUpdate);
      var importer = (TextureImporter)AssetImporter.GetAtPath(path);
      importer.sRGBTexture = true; importer.mipmapEnabled = true; importer.wrapMode = TextureWrapMode.Repeat;
      importer.textureCompression = TextureImporterCompression.Compressed; importer.SaveAndReimport();
      return AssetDatabase.LoadAssetAtPath<Texture2D>(path);
    }

    static void Mat(string name, string shader, Action<Material> set) {
      string p = $"{R}/Materials/{name}.mat"; var sh = Shader.Find(shader); if (!sh) throw new Exception("Required shader not found: " + shader);
      var m = AssetDatabase.LoadAssetAtPath<Material>(p); if (!m) { m = new Material(sh); AssetDatabase.CreateAsset(m, p); } else m.shader = sh;
      set(m); EditorUtility.SetDirty(m);
    }

    // ---------------------------------------------------------------- the move library and the cast
    static void Cast() {
      AssetDatabase.ImportAsset(R + "/Anim/Moves.fbx", ImportAssetOptions.ForceUpdate);
      foreach (var (id, _) in CAST) AssetDatabase.ImportAsset($"{R}/Cast/{id}.fbx", ImportAssetOptions.ForceUpdate);
      var clips = AssetDatabase.LoadAllAssetsAtPath(R + "/Anim/Moves.fbx").OfType<AnimationClip>().Where(c => !c.name.StartsWith("__preview__")).ToArray();
      if (clips.Length == 0) throw new Exception("no clips found in Moves.fbx");
      string cp = R + "/Cast/Cast.controller"; AssetDatabase.DeleteAsset(cp);
      var ac = AnimatorController.CreateAnimatorControllerAtPath(cp); var sm = ac.layers[0].stateMachine;
      foreach (var c in clips) { var st = sm.AddState(PureFearImport.Short(c.name)); st.motion = c; if (PureFearImport.Short(c.name) == "idle") sm.defaultState = st; }
      // the built-in three, plus any humanoid FBX you drop into Resources/Cast (e.g. a horror character pack)
      var all = CAST.ToList(); foreach (var f in Directory.GetFiles(R + "/Cast", "*.fbx")) { var id = Path.GetFileNameWithoutExtension(f); if (!all.Any(c => c.id == id)) { all.Add((id, 1.78f)); var mi = (ModelImporter)AssetImporter.GetAtPath(f.Replace('\\', '/')); if (mi && mi.animationType != ModelImporterAnimationType.Human) { mi.animationType = ModelImporterAnimationType.Human; mi.avatarSetup = ModelImporterAvatarSetup.CreateFromThisModel; mi.SaveAndReimport(); } } }
      var ids = new List<string>();
      foreach (var (id, h) in all) {
        var src = AssetDatabase.LoadAssetAtPath<GameObject>($"{R}/Cast/{id}.fbx"); if (!src) { Debug.LogError("[Pure Fear] missing cast model " + id); continue; }
        var avatarOk = src.GetComponentInChildren<Animator>()?.avatar; if (avatarOk == null || !avatarOk.isHuman) { Debug.LogWarning("[Pure Fear] " + id + " is not a valid humanoid; skipped"); continue; }
        ids.Add(id);
        var go = (GameObject)PrefabUtility.InstantiatePrefab(src); var root = new GameObject(id); go.transform.SetParent(root.transform, false);
        var an = go.GetComponentInChildren<Animator>() ?? go.AddComponent<Animator>(); an.runtimeAnimatorController = ac; an.applyRootMotion = false;
        var b = Bounds(go); float s = h / Mathf.Max(0.01f, b.size.y); go.transform.localScale *= s; b = Bounds(go);
        go.transform.localPosition -= new Vector3(b.center.x, b.min.y, b.center.z);
        PrefabUtility.SaveAsPrefabAsset(root, $"{R}/Cast/{id}_prefab.prefab"); Object.DestroyImmediate(root);
      }
      File.WriteAllText(R + "/Cast/cast.txt", string.Join("\n", ids)); AssetDatabase.ImportAsset(R + "/Cast/cast.txt");
    }
    static Bounds Bounds(GameObject o) { var rs = o.GetComponentsInChildren<Renderer>(); var b = rs[0].bounds; foreach (var r in rs) b.Encapsulate(r.bounds); return b; }

    // ---------------------------------------------------------------- Android / Quest player settings
    static void Player() {
      PlayerSettings.companyName = "pinheadcity"; PlayerSettings.productName = "Pure Fear";
      PlayerSettings.SetApplicationIdentifier(NamedBuildTarget.Android, "com.pinheadcity.purefear");
      PlayerSettings.SetScriptingBackend(NamedBuildTarget.Android, ScriptingImplementation.IL2CPP);
      PlayerSettings.Android.targetArchitectures = AndroidArchitecture.ARM64;
      PlayerSettings.Android.minSdkVersion = (AndroidSdkVersions)32;
      PlayerSettings.colorSpace = ColorSpace.Linear;
      PlayerSettings.SetUseDefaultGraphicsAPIs(BuildTarget.Android, false); PlayerSettings.SetGraphicsAPIs(BuildTarget.Android, new[] { GraphicsDeviceType.Vulkan });
      EditorUserBuildSettings.androidBuildSubtarget = MobileTextureSubtarget.ASTC;
      // the new Input System only
      var ps = AssetDatabase.LoadAllAssetsAtPath("ProjectSettings/ProjectSettings.asset").FirstOrDefault();
      if (ps) { var so = new SerializedObject(ps); var p = so.FindProperty("activeInputHandler"); if (p != null && p.intValue != 1) { p.intValue = 1; so.ApplyModifiedProperties(); } }
    }

    // ---------------------------------------------------------------- XR: OpenXR with the Meta Quest feature (by reflection, so this file compiles even if a package API moves)
    static void XR() {
      foreach (var g in new[] { BuildTargetGroup.Android, BuildTargetGroup.Standalone }) {
        var perT = T("UnityEditor.XR.Management.XRGeneralSettingsPerBuildTarget"); var genT = T("UnityEngine.XR.Management.XRGeneralSettings");
        string key = (string)genT.GetField("k_SettingsKey").GetValue(null);
        EditorBuildSettings.TryGetConfigObject(key, out Object per);
        if (!per) { Directory.CreateDirectory("Assets/XR"); per = ScriptableObject.CreateInstance(perT); AssetDatabase.CreateAsset(per, "Assets/XR/XRGeneralSettingsPerBuildTarget.asset"); EditorBuildSettings.AddConfigObject(key, per, true); }
        if (!(bool)Call(per, "HasSettingsForBuildTarget", g)) Call(per, "CreateDefaultSettingsForBuildTarget", g);
        if (!(bool)Call(per, "HasManagerSettingsForBuildTarget", g)) Call(per, "CreateDefaultManagerSettingsForBuildTarget", g);
        var gen = Call(per, "SettingsForBuildTarget", g); genT.GetProperty("InitManagerOnStart").SetValue(gen, true);
        var mgr = genT.GetProperty("Manager").GetValue(gen);
        T("UnityEditor.XR.Management.Metadata.XRPackageMetadataStore").GetMethod("AssignLoader").Invoke(null, new object[] { mgr, "UnityEngine.XR.OpenXR.OpenXRLoader", g });
        var oxT = T("UnityEngine.XR.OpenXR.OpenXRSettings"); var ox = oxT.GetMethod("GetSettingsForBuildTargetGroup").Invoke(null, new object[] { g });
        foreach (var f in (Array)oxT.GetMethod("GetFeatures", Type.EmptyTypes).Invoke(ox, null)) {
          string n = f.GetType().Name; bool want = n == "OculusTouchControllerProfile" || n == "MetaQuestTouchPlusControllerProfile" || n == "MetaQuestTouchProControllerProfile" || (g == BuildTargetGroup.Android && n == "MetaQuestFeature");
          if (want) f.GetType().GetProperty("enabled").SetValue(f, true);
        }
        var rm = oxT.GetProperty("renderMode"); if (rm != null) rm.SetValue(ox, Enum.Parse(rm.PropertyType, "SinglePassInstanced"));
        EditorUtility.SetDirty((Object)ox); EditorUtility.SetDirty(per);
      }
    }
    static Type T(string full) { foreach (var a in AppDomain.CurrentDomain.GetAssemblies()) { var t = a.GetType(full); if (t != null) return t; } throw new Exception("type not found: " + full + " (is the package installed?)"); }
    static object Call(object o, string m, params object[] a) => o.GetType().GetMethod(m).Invoke(o, a);

    // ---------------------------------------------------------------- HRTF: route every 3D sound through the Meta XR Audio spatializer
    static void SpatialAudio() {
      var names = AudioSettings.GetSpatializerPluginNames(); var meta = names.FirstOrDefault(n => n.ToLowerInvariant().Contains("meta") || n.ToLowerInvariant().Contains("oculus"));
      if (meta != null) AudioSettings.SetSpatializerPluginName(meta); else Debug.LogWarning("[Pure Fear] Meta XR Audio spatializer not found (is com.meta.xr.sdk.audio installed?). Sound will use Unity's basic panning. Found: " + string.Join(", ", names));
    }

    // ---------------------------------------------------------------- the scene: one object; the game builds the rest
    static void Scene() {
      var sc = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
      new GameObject("Pure Fear").AddComponent<PF>();
      EditorSceneManager.SaveScene(sc, SCENE);
      EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene(SCENE, true) };
    }

    [UnityEditor.MenuItem("Pure Fear/2. Build APK for Quest", priority = 2)]
    public static void Build() {
      var missing = new List<string>();
      if (!File.Exists(SCENE)) missing.Add("Main scene is missing. Run Set Up Everything.");
      foreach (var id in CAST) if (!File.Exists(R + "/Cast/" + id.id + "_prefab.prefab")) missing.Add("Cast prefab missing: " + id.id);
      if (missing.Count > 0) {
        EditorUtility.DisplayDialog("Pure Fear — cannot build", string.Join("\n", missing), "OK");
        return;
      }
      if (EditorUserBuildSettings.activeBuildTarget != BuildTarget.Android) EditorUserBuildSettings.SwitchActiveBuildTarget(BuildTargetGroup.Android, BuildTarget.Android);
      Directory.CreateDirectory("Builds");
      var r = BuildPipeline.BuildPlayer(new BuildPlayerOptions { scenes = new[] { SCENE }, locationPathName = "Builds/PureFear.apk", target = BuildTarget.Android, options = BuildOptions.None });
      EditorUtility.DisplayDialog("Pure Fear", r.summary.result == UnityEditor.Build.Reporting.BuildResult.Succeeded ? "Built: Builds/PureFear.apk\n\nInstall it with Meta Quest Developer Hub (drag the APK onto your headset)." : "Build failed. See the Console.", "OK");
    }
  }
}
