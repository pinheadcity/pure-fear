using System.Collections;
using System.Collections.Generic;
using UnityEngine;

namespace PureFear {
  // PURE FEAR: hell as Scripture describes it. The one component in the scene; everything else is built at runtime.
  public class PF : MonoBehaviour {
    public static PF I; public Rig rig; public bool paused, smoothTurn, seated; public string ending; public Ember ember; public Dread dread; public int checkpoint;
    Panel panel; Captions captions; Runner runner; World world; Chapter chapter; int index = -1; Coroutine run; bool busy;
    readonly Chapter[] chapters = { new OuterDarkness(), new Pit(), new Gehenna(), new Lake() };
    Chapter Make(int i) => i switch { 0 => new OuterDarkness(), 1 => new Pit(), 2 => new Gehenna(), _ => new Lake() };

    void Awake() {
      I = this; Application.targetFrameRate = 90; QualitySettings.vSyncCount = 0;
      smoothTurn = PlayerPrefs.GetInt("pf.smooth", 0) == 1; seated = PlayerPrefs.GetInt("pf.seated", 0) == 1; Sfx.Volume = PlayerPrefs.GetFloat("pf.vol", 1);
      rig = Rig.Build(); panel = new Panel(); captions = new Captions(); dread = Dread.Make(transform);
    }
    void Start() { StartCoroutine(Boot()); }
    IEnumerator Boot() { yield return null; ToMenu(); }

    void Update() {
      float dt = Time.unscaledDeltaTime; captions.Tick(rig.head, dt);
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
      int unlocked = PlayerPrefs.GetInt("pf.unlocked", 1), cont = PlayerPrefs.GetInt("pf.chapter", -1);
      var items = new List<MenuItem>();
      if (cont >= 0 && cont < chapters.Length) items.Add(new MenuItem("CONTINUE  (" + chapters[cont].Title + ")", () => Load(cont, PlayerPrefs.GetInt("pf.cp", 0))));
      items.Add(new MenuItem("BEGIN", () => Load(0)));
      items.Add(new MenuItem("CHAPTERS", () => { var l = new List<MenuItem>(); for (int i = 0; i < chapters.Length; i++) { int k = i; l.Add(new MenuItem((i + 1) + ".  " + chapters[i].Title, () => Load(k), i >= unlocked)); } l.Add(new MenuItem("BACK", MainMenu)); panel.Show("CHAPTERS", null, l); }));
      items.Add(new MenuItem("OPTIONS", () => Options(MainMenu)));
      items.Add(new MenuItem("QUIT", Application.Quit));
      panel.Show("PURE FEAR", "OUTER DARKNESS  ·  THE PIT  ·  GEHENNA  ·  THE LAKE OF FIRE\nPoint and pull the trigger. Hold both grips for 2 seconds to pause.", items);
    }
    void Options(System.Action back) {
      panel.Show("OPTIONS", null, new List<MenuItem> {
        new MenuItem(() => "TURN: " + (smoothTurn ? "SMOOTH" : "SNAP"), () => { smoothTurn = !smoothTurn; PlayerPrefs.SetInt("pf.smooth", smoothTurn ? 1 : 0); }),
        new MenuItem(() => "SEATED: " + (seated ? "ON" : "OFF"), () => { seated = !seated; PlayerPrefs.SetInt("pf.seated", seated ? 1 : 0); }),
        new MenuItem(() => "VOLUME: " + Mathf.RoundToInt(Sfx.Volume * 100) + "%", () => { Sfx.Volume = Sfx.Volume >= 1 ? 0.25f : Sfx.Volume + 0.25f; AudioListener.volume = Sfx.Volume; PlayerPrefs.SetFloat("pf.vol", Sfx.Volume); }),
        new MenuItem("BACK", () => back()) });
    }

    // ---------------------------------------------------------------- chapters
    public void Load(int i, int cp = 0) { panel.Hide(); StartCoroutine(LoadRoutine(i, cp)); }
    IEnumerator LoadRoutine(int i, int cp) {
      busy = true; rig.Fade(1); yield return new WaitForSecondsRealtime(0.9f);
      NewWorld(); index = i; checkpoint = cp; chapter = Make(i); chapter.cp = cp; PlayerPrefs.SetInt("pf.chapter", i); PlayerPrefs.SetInt("pf.cp", cp); PlayerPrefs.Save();
      chapter.Build(world); yield return null;
      rig.Teleport(chapter.Spawn(world), chapter.spawnYaw);
      if (cp == 0) { captions.Msg(new[] { "I", "II", "III", "IV" }[i] + ".  " + chapter.Title, 4); StartCoroutine(Later(2, () => captions.Sub("", chapter.Sub, new Color(0.8f, 0.75f, 0.7f), 6))); }
      yield return new WaitForSeconds(0.6f); rig.Fade(0); busy = false;
      run = StartCoroutine(RunChapter());
    }
    IEnumerator RunChapter() {
      yield return chapter.Run(world, this);
      // done: straight down into the next one (never a menu that can drift away into the dark)
      PlayerPrefs.SetInt("pf.unlocked", Mathf.Max(PlayerPrefs.GetInt("pf.unlocked", 1), index + 2)); rig.Fade(1); yield return new WaitForSeconds(2.5f);
      if (index + 1 < chapters.Length) { Load(index + 1); yield break; }
      PlayerPrefs.SetInt("pf.chapter", -1); PlayerPrefs.Save();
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
      panel.Show("PAUSED", chapter?.Title, new List<MenuItem> { new MenuItem("RESUME", Resume), new MenuItem("RESTART CHAPTER", () => { Resume(); Load(index); }), new MenuItem("OPTIONS", () => Options(PauseMenu)), new MenuItem("QUIT TO MENU", () => { Resume(); ToMenu(); }) });
    }
    void Resume() { paused = false; Time.timeScale = 1; AudioListener.pause = false; panel.Hide(); }

    // ---------------------------------------------------------------- voices
    public IEnumerator Say(string id, Vector3? pos = null, float vol = 1) {
      var clip = Sfx.Clip(id); float dur = clip ? clip.length : 3;
      Caption(id, dur + 0.5f);
      if (clip) Sfx.Play(id, pos, vol, 1, pos.HasValue ? 2.5f : 1.5f, null, true);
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
