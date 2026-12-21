using System.Collections;
using System.Collections.Generic;
using UnityEngine;

namespace PureFear {
  // PURE FEAR: hell as Scripture describes it. The one component in the scene; everything else is built at runtime.
  public class PF : MonoBehaviour {
    public static PF I; public Rig rig; public bool paused, smoothTurn, seated, reducedMotion; public string ending; public Ember ember; public Dread dread; public int checkpoint;
    Panel panel; Captions captions; Runner runner; World world; Chapter chapter; int index = -1; float depthStart; Coroutine run; bool busy;
    Chapter Make(int depth) => Depths.Make(depth);   // index is the depth, 1..66
    float playTime; float saveT;

    void Awake() {
      I = this; Application.targetFrameRate = 90; QualitySettings.vSyncCount = 0;
      smoothTurn = PlayerPrefs.GetInt("pf.smooth", 0) == 1; seated = PlayerPrefs.GetInt("pf.seated", 0) == 1; reducedMotion = PlayerPrefs.GetInt("pf.reducedMotion", 0) == 1; Sfx.Volume = PlayerPrefs.GetFloat("pf.vol", 1);
      rig = Rig.Build(); panel = new Panel(); captions = new Captions(); dread = Dread.Make(transform);
    }
    void Start() { StartCoroutine(Boot()); }
    IEnumerator Boot() { yield return null; ToMenu(); }

    void Update() {
      float dt = Time.unscaledDeltaTime; captions.Tick(rig.head, dt);
      if (index > 0 && !paused) { playTime += dt; saveT += dt; if (saveT > 10) { PlayerPrefs.SetFloat("pf.time", PlayerPrefs.GetFloat("pf.time", 0) + playTime); playTime = 0; saveT = 0; } }
      bool menu = panel.Open; rig.ShowRay(menu && rig.xr);
      if (menu) { panel.Follow(); panel.Tick(rig.PointRay, rig.UsePressed, rig.ray); }
    }

    // ---------------------------------------------------------------- world
    void NewWorld() {
      if (run != null) StopCoroutine(run); run = null; if (world != null && world.root) Destroy(world.root.gameObject);
      var wr = new GameObject("World"); runner = wr.AddComponent<Runner>(); world = new World(wr.transform);
      rig.canMove = true; rig.holdY = false; rig.killFloor = null; rig.speed = 1.5f; ending = null; captions.Sub("", "", Color.white, 0);
      Ember.Fires.Clear(); if (ember) Destroy(ember.gameObject); ember = null; dread.level = dread.target = 0;
      RenderSettings.fog = false; Time.timeScale = 1; AudioListener.pause = false; paused = false;
    }
    public void ToMenu() {
      NewWorld(); index = -1; rig.Fade(1, Color.black, true);
      var w = world; w.Atmosphere(new Color(0.01f, 0.003f, 0.003f), 0.08f, new Color(0.2f, 0.07f, 0.05f), new Color(0.05f, 0.02f, 0.015f), Color.black, Color.black, new Color(0.06f, 0.01f, 0.005f), new Color(0.5f, 0.08f, 0.02f), Vector3.forward, 1);
      var floor = GameObject.CreatePrimitive(PrimitiveType.Plane); floor.transform.SetParent(w.root, false); floor.transform.localScale = Vector3.one * 6; floor.GetComponent<MeshRenderer>().sharedMaterial = Resources.Load<Material>("Materials/RockLit");
      w.Fire(new Vector3(0, 0, 4.5f), 1.2f, true, false, true); w.Air(false, 200, 14, 0.03f);
      rig.Teleport(Vector3.zero, 0); rig.Fade(0);
      Sfx.Loop("amb1", 0.25f, w.root); MainMenu();
    }
    void MainMenu() {
      int unlocked = PlayerPrefs.GetInt("pf.unlocked", 1), cont = PlayerPrefs.GetInt("pf.depth", 0);
      var items = new List<MenuItem>();
      if (cont >= 1 && cont <= Depths.Count) items.Add(new MenuItem("CONTINUE  (DEPTH " + Depths.Roman(cont) + ")", () => Load(cont, PlayerPrefs.GetInt("pf.cp", 0))));
      items.Add(new MenuItem("BEGIN THE DESCENT", () => Load(0)));
      items.Add(new MenuItem("DEPTHS REACHED", () => DepthMenu(0, unlocked)));
      items.Add(new MenuItem("OPTIONS", () => Options(MainMenu)));
      items.Add(new MenuItem("QUIT", Application.Quit));
      panel.Show("PURE FEAR", "Sixty-six depths. Time in hell so far: " + Clock(PlayerPrefs.GetFloat("pf.time", 0)) + "\nPoint and pull the trigger. Hold both grips for 2 seconds to pause.", items);
    }
    void DepthMenu(int page, int unlocked) {
      var l = new List<MenuItem>(); int from = page * 11 + 1, to = Mathf.Min(Depths.Count, from + 10);
      for (int i = from; i <= to; i++) { int k = i; l.Add(new MenuItem(Depths.Roman(i) + ".  " + Make(i).Title, () => Load(k), i > unlocked)); }
      if (to < Depths.Count) l.Add(new MenuItem("DEEPER", () => DepthMenu(page + 1, unlocked))); l.Add(new MenuItem(page > 0 ? "BACK UP" : "BACK", () => { if (page > 0) DepthMenu(page - 1, unlocked); else MainMenu(); }));
      panel.Show("DEPTHS", null, l);
    }
    public static string Clock(float s) { int m = (int)(s / 60); return (m / 60) + "h " + (m % 60).ToString("00") + "m";
    }
    void Options(System.Action back) {
      panel.Show("OPTIONS", null, new List<MenuItem> {
        new MenuItem(() => "TURN: " + (smoothTurn ? "SMOOTH" : "SNAP"), () => { smoothTurn = !smoothTurn; PlayerPrefs.SetInt("pf.smooth", smoothTurn ? 1 : 0); }),
        new MenuItem(() => "SEATED: " + (seated ? "ON" : "OFF"), () => { seated = !seated; PlayerPrefs.SetInt("pf.seated", seated ? 1 : 0); }),
        new MenuItem(() => "FALL MOTION: " + (reducedMotion ? "REDUCED" : "FULL"), () => { reducedMotion = !reducedMotion; PlayerPrefs.SetInt("pf.reducedMotion", reducedMotion ? 1 : 0); }),
        new MenuItem(() => "VOLUME: " + Mathf.RoundToInt(Sfx.Volume * 100) + "%", () => { Sfx.Volume = Sfx.Volume >= 1 ? 0.25f : Sfx.Volume + 0.25f; AudioListener.volume = Sfx.Volume; PlayerPrefs.SetFloat("pf.vol", Sfx.Volume); }),
        new MenuItem("BACK", () => back()) });
    }

    // ---------------------------------------------------------------- chapters
    public void Load(int i, int cp = 0) { panel.Hide(); StartCoroutine(LoadRoutine(i, cp)); }
    IEnumerator LoadRoutine(int i, int cp) {
      busy = true; rig.Fade(1); yield return new WaitForSecondsRealtime(0.9f);
      NewWorld(); index = i; checkpoint = cp; chapter = Make(i); chapter.cp = cp; PlayerPrefs.SetInt("pf.depth", i); PlayerPrefs.SetInt("pf.cp", cp); PlayerPrefs.Save();
      chapter.Build(world); yield return null;
      rig.Teleport(chapter.Spawn(world), chapter.spawnYaw);
      depthStart = Time.unscaledTime;
      if (cp == 0) { captions.Msg(i == 0 ? chapter.Title : "THE " + Depths.Roman(i) + " DEPTH:  " + chapter.Title, 4); StartCoroutine(Later(2, () => captions.Sub("", chapter.Sub, new Color(0.8f, 0.75f, 0.7f), 6))); }
      yield return new WaitForSeconds(0.6f); rig.Fade(0); busy = false;
      run = StartCoroutine(RunChapter());
    }
    IEnumerator RunChapter() {
      yield return chapter.Run(world, this);
      // done: straight down into the next one (never a menu that can drift away into the dark)
      PlayerPrefs.SetInt("pf.unlocked", Mathf.Max(PlayerPrefs.GetInt("pf.unlocked", 1), index + 1)); PlayerPrefs.SetFloat("pf.d" + index, Time.unscaledTime - depthStart); rig.Fade(1); yield return new WaitForSeconds(2.5f);
      Debug.Log($"[Pure Fear] depth {index} took {(Time.unscaledTime - depthStart) / 60:0.0} min");
      if (index < Depths.Count) { Load(index + 1); yield break; }
      PlayerPrefs.SetInt("pf.depth", 0); PlayerPrefs.Save();
      panel.Show("PURE FEAR", (ending ?? "") + "\n\nScripture: King James Version. Voices: ElevenLabs. Characters: Sketchfab / Renderpeople. Rock and textures: Poly Haven.", new List<MenuItem> { new MenuItem("MENU", ToMenu) });
    }
    IEnumerator Later(float s, System.Action f) { yield return new WaitForSeconds(s); f(); }
    public void Fell() { if (busy || index < 0) return; if (chapter != null && chapter.OnFell(world, this)) return; StartCoroutine(FellRoutine()); }
    IEnumerator FellRoutine() { busy = true; rig.Fade(1); captions.Msg("FALLEN", 3); Haptics.Pulse(1, 0.5f); yield return new WaitForSeconds(2.5f); Load(index, checkpoint); }
    public void Checkpoint(int k) { if (k <= checkpoint) return; checkpoint = k; PlayerPrefs.SetInt("pf.cp", k); PlayerPrefs.Save(); Haptics.Pulse(0.3f, 0.1f); }
    // taken: it is in your face, then the dark, then back to the last place you were safe
    public void Caught(Soul s, string msg) { if (busy) return; StartCoroutine(CaughtRoutine(s, msg)); }
    IEnumerator CaughtRoutine(Soul s, string msg) {
      busy = true; rig.canMove = false; var h = rig.head.position; var f = rig.Fwd;
      if (s) { s.transform.position = new Vector3(h.x + f.x * 0.55f, world.Ground(h.x + f.x * 0.55f, h.z + f.z * 0.55f), h.z + f.z * 0.55f); s.Face(h); s.Play("idle", 0, 1); var hn = s.GetComponent<Hunter>(); if (hn) hn.on = false; }
      Sfx.Play(N.Pick(new[] { "c_scream2", "c_scream1" }), h + f * 0.5f, 0.9f, 0.9f, 0.6f, null, true); Sfx.Play("sting2", null, 0.5f, 1, 1, null, true); Haptics.Pulse(1, 0.8f);
      yield return new WaitForSeconds(0.7f); rig.Fade(0.85f, new Color(0.25f, 0, 0), true); Sfx.Play("thud5", null, 0.8f, 1, 1, null, true);
      yield return new WaitForSeconds(1.2f); rig.Fade(1, Color.black); captions.Msg(msg, 3.5f);
      yield return new WaitForSeconds(3); Load(index, checkpoint);
    }
    // the ember: in your left hand in VR, low in view on desktop
    public Ember GiveEmber() { if (ember) Destroy(ember.gameObject); ember = Ember.Make(rig.xr && rig.left ? rig.left : rig.head); if (!rig.xr) ember.transform.localPosition = new Vector3(-0.22f, -0.28f, 0.45f); return ember; }

    // ---------------------------------------------------------------- pause (both grips 2 s, or Esc)
    public void TogglePause() {
      if (index < 0) return;
      if (paused) { Resume(); return; }
      paused = true; Time.timeScale = 0; AudioListener.pause = true;
      PauseMenu();
    }
    void PauseMenu() {
      panel.Show("PAUSED", (chapter?.Title ?? "PAUSED") + "\nTime in hell: " + Clock(PlayerPrefs.GetFloat("pf.time", 0)), new List<MenuItem> { new MenuItem("RESUME", Resume), new MenuItem("RESTART CHAPTER", () => { Resume(); Load(index); }), new MenuItem("OPTIONS", () => Options(PauseMenu)), new MenuItem("QUIT TO MENU", () => { Resume(); ToMenu(); }) });
    }
    void Resume() { paused = false; Time.timeScale = 1; AudioListener.pause = false; panel.Hide(); }

    // ---------------------------------------------------------------- voices
    public IEnumerator Say(string id, Vector3? pos = null, float vol = 1) {
      var clip = Sfx.Clip(id); float dur = clip ? clip.length : 3;
      Caption(id, dur + 0.5f);
      if (clip) Sfx.Play(id, pos, vol, 1, pos.HasValue ? 2.5f : 1.5f, null, true);
      yield return new WaitForSeconds(dur + 0.25f);
    }
    // a verse: voiced if there is a recording of it, otherwise only shown, for as long as it takes to read
    public IEnumerator SayText(string id, string where, string text) {
      var clip = Sfx.Clip(id); float dur = clip ? clip.length : Mathf.Max(4, text.Length * 0.065f);
      captions.Sub(where, text, new Color(0.85f, 0.78f, 0.66f), dur + 0.5f); if (clip) Sfx.Play(id, null, 1, 1, 1.5f, null, true);
      yield return new WaitForSeconds(dur + 0.25f);
    }
    public void Caption(string id, float dur) { if (Lines.All.TryGetValue(id, out var l)) captions.Sub(l.who, l.text, l.color, dur); }
    public void Objective(string t) { captions.Msg(t, 5); }
    public void Invoke2(System.Action a, float s) { StartCoroutine(Later(s, a)); }
    // chapter coroutines live on the world: destroying the world stops them
    public Coroutine Go(IEnumerator e) => runner ? runner.StartCoroutine(e) : StartCoroutine(e);
  }

  public class Runner : MonoBehaviour { }
}
