using System.Collections.Generic;
using UnityEngine;
using UnityEngine.InputSystem;
using UnityEngine.InputSystem.XR;

namespace PureFear {
  // ---------------------------------------------------------------- haptics: the player feels it in their hands
  public static class Haptics {
    public static void Pulse(float amp, float dur, bool left = true, bool right = true) {
      if (!PF.I || !PF.I.rig.xr) return;
      if (left) InputSystem.GetDevice<XRControllerWithRumble>("LeftHand")?.SendImpulse(Mathf.Clamp01(amp), dur);
      if (right) InputSystem.GetDevice<XRControllerWithRumble>("RightHand")?.SendImpulse(Mathf.Clamp01(amp), dur);
    }
  }

  // ---------------------------------------------------------------- dread: a heartbeat in the ears and in the hands that rises as things close in
  public class Dread : MonoBehaviour {
    public float level, target; float beat; AudioSource heart;
    public static Dread Make(Transform parent) { var d = new GameObject("Dread").AddComponent<Dread>(); d.transform.SetParent(parent, false); return d; }
    void Update() {
      if (PF.I.paused) return; level = Mathf.MoveTowards(level, target, Time.deltaTime * 0.6f); target = Mathf.MoveTowards(target, 0, Time.deltaTime * 0.08f);
      if (level > 0.65f && Random.value < Time.deltaTime * 0.08f) Spatial.AtEar("breath1", 0.3f + level * 0.2f, N.R(0.7f, 0.9f));
      if (level < 0.15f) return; beat -= Time.deltaTime;
      if (beat <= 0) { float bpm = Mathf.Lerp(60, 150, level); beat = 60 / bpm;
        Sfx.Play("heart", null, 0.25f + level * 0.45f, 0.9f + level * 0.1f, 1, null, true); Haptics.Pulse(0.15f + level * 0.55f, 0.06f); PF.I.Invoke2(() => Haptics.Pulse(0.1f + level * 0.35f, 0.05f), 0.16f); }
    }
    public void Push(float v) { target = Mathf.Max(target, Mathf.Clamp01(v)); }
  }

  // ---------------------------------------------------------------- things you can take hold of
  public class Grabbable : MonoBehaviour { public Rigidbody rb; public System.Action onGrab; void Awake() { rb = GetComponent<Rigidbody>(); } }
  public class Climbable : MonoBehaviour { }
  public class HideZone : MonoBehaviour { public float radius = 1.6f; public static readonly List<HideZone> All = new List<HideZone>();
    void OnEnable() => All.Add(this); void OnDisable() => All.Remove(this);
    public static bool Inside(Vector3 p) { foreach (var z in All) if (z && Vector2.Distance(new Vector2(p.x, p.z), new Vector2(z.transform.position.x, z.transform.position.z)) < z.radius && Mathf.Abs(p.y - z.transform.position.y) < 2.5f) return true; return false; } }

  // a hand: grip to take hold of what is within reach (or to climb), release to let go (and throw)
  public class Hand : MonoBehaviour {
    public bool left; Grabbable held; Climbable climb; Vector3 prev, vel; Rig rig;
    public bool Climbing => climb != null;
    public static Hand Make(Transform t, bool left, Rig rig) { var h = t.gameObject.AddComponent<Hand>(); h.left = left; h.rig = rig; return h; }
    void Update() {
      if (PF.I.paused) return;
      float g = left ? rig.GripL : rig.GripR; bool down = g > 0.7f, wasDown = left ? rig.gripLWas : rig.gripRWas;
      var p = transform.position; vel = Vector3.Lerp(vel, (p - prev) / Mathf.Max(Time.deltaTime, 1e-4f), 0.5f);
      if (down && !wasDown) Take(p);
      if (!down && wasDown) Let();
      if (held) { held.rb.MovePosition(p + transform.forward * 0.1f); held.rb.MoveRotation(transform.rotation); }
      if (climb) rig.climbDelta += prev - p;
      prev = p;
    }
    void Take(Vector3 p) {
      Grabbable best = null; Climbable bc = null; float bd = 0.25f;
      foreach (var c in Physics.OverlapSphere(p, 0.25f, ~0, QueryTriggerInteraction.Collide)) {
        var gb = c.GetComponentInParent<Grabbable>(); var cl = c.GetComponentInParent<Climbable>(); float d = Vector3.Distance(c.ClosestPoint(p), p);
        if (gb && d <= bd) { best = gb; bc = null; bd = d; } else if (cl && d <= bd) { bc = cl; best = null; bd = d; }
      }
      if (best) { held = best; held.rb.isKinematic = true; held.onGrab?.Invoke(); Haptics.Pulse(0.4f, 0.05f, left, !left); Sfx.Play(N.Pick(new[] { "wet3", "squish2", "squish5" }), p, 0.5f); }
      else if (bc) { climb = bc; Haptics.Pulse(0.3f, 0.04f, left, !left); Sfx.Play("chain", p, 0.5f, N.R(0.9f, 1.1f)); }
    }
    void Let() { if (held) { held.rb.isKinematic = false; held.rb.linearVelocity = vel; held = null; } climb = null; }
  }

  // ---------------------------------------------------------------- the ember in your hand: your only light, dying, that also gives you away
  public class Ember : MonoBehaviour {
    public float fuel = 1, burn = 1f / 150; public bool cupped; public Light light; Transform coal; float flick;
    public static readonly List<Vector3> Fires = new List<Vector3>();
    public bool Lit => fuel > 0.01f;
    public float Exposure => Lit ? (cupped ? 0.15f : 0.3f + fuel * 0.7f) : 0;   // how visible you are
    public static Ember Make(Transform hand) {
      var e = new GameObject("Ember").AddComponent<Ember>(); e.transform.SetParent(hand, false); e.transform.localPosition = new Vector3(0, 0.02f, 0.06f);
      var c = GameObject.CreatePrimitive(PrimitiveType.Sphere); Destroy(c.GetComponent<Collider>()); c.transform.SetParent(e.transform, false); c.transform.localScale = new Vector3(0.05f, 0.035f, 0.045f); e.coal = c.transform;
      c.GetComponent<MeshRenderer>().sharedMaterial = Resources.Load<Material>("Materials/EmberCoal");
      e.light = new GameObject("light").AddComponent<Light>(); e.light.transform.SetParent(e.transform, false); e.light.type = LightType.Point; e.light.color = new Color(1, 0.45f, 0.15f); e.light.range = 7; e.light.shadows = LightShadows.None;
      return e;
    }
    void Update() {
      if (PF.I.paused) return; var rig = PF.I.rig;
      cupped = rig.xr ? rig.GripL > 0.4f && rig.GripL < 0.95f || rig.CupHeld : rig.CupHeld;
      fuel = Mathf.Max(0, fuel - burn * (cupped ? 0.3f : 1) * Time.deltaTime);
      foreach (var f in Fires) if (Vector3.Distance(transform.position, f) < 1.2f) { if (fuel < 0.98f) Haptics.Pulse(0.2f, 0.03f, true, false); fuel = Mathf.Min(1, fuel + Time.deltaTime * 0.5f); }
      flick = Mathf.Lerp(flick, N.R(0.8f, 1.15f), 0.2f);
      float i = Lit ? (0.4f + fuel * 1.6f) * flick * (cupped ? 0.2f : 1) : 0; light.intensity = i; light.range = 2.5f + fuel * 5;
      coal.localScale = new Vector3(0.05f, 0.035f, 0.045f) * (0.5f + fuel * 0.5f);
    }
  }

  // ---------------------------------------------------------------- a hunter: sees (more when your light is uncovered), hears (more when you run), chases, takes
  public class Hunter : MonoBehaviour {
    public Soul s; World w; public float sight = 14, hearing = 8, walk = 0.9f, run = 2.3f, fov = 0.25f; public bool blind;
    enum St { Wander, Listen, Chase } St st; Vector3 goal, last; float t, alert, voiceT = 4; public bool on = true; public System.Action onTake; public string[] voice = { "moan3", "c_hurt3", "c_cough2" };
    public Rect range;
    public static Hunter Make(World w, Soul s, Rect range) { var h = s.gameObject.AddComponent<Hunter>(); s.gameObject.AddComponent<Footsteps>(); h.s = s; h.w = w; h.range = range; h.goal = s.transform.position; return h; }
    bool CanSee(out float vis) {
      vis = 0; var rig = PF.I.rig; var me = s.Head; var you = rig.head.position; float d = Vector3.Distance(me, you);
      float exposure = PF.I.ember ? PF.I.ember.Exposure : 0.5f; float range = (blind ? 0 : sight) * (0.4f + exposure) * (rig.Crouched ? 0.55f : 1);
      if (HideZone.Inside(you)) range *= 0.25f;
      if (d > range) return false; var f = transform.forward; var dir = (you - me); dir.y = 0; if (d > 2 && Vector3.Dot(f, dir.normalized) < fov) return false;
      if (Physics.Linecast(me, you, out var hit) && hit.distance < d - 0.6f && !hit.collider.GetComponentInParent<Rig>()) return false;
      vis = 1 - d / Mathf.Max(range, 0.1f); return true;
    }
    bool CanHear() { var rig = PF.I.rig; float d = Vector3.Distance(transform.position, rig.transform.position); return d < hearing * Mathf.Clamp01(rig.Noise); }
    void Update() {
      if (!on || PF.I.paused) return; var you = PF.I.rig.head.position; float d = Sight.Dist(transform.position); t += Time.deltaTime; voiceT -= Time.deltaTime;
      bool sees = CanSee(out float vis), hears = CanHear();
      if (sees) { alert = Mathf.Min(1, alert + Time.deltaTime * (1 + vis * 3)); last = you; } else alert = Mathf.Max(0, alert - Time.deltaTime * 0.15f);
      if (hears) { last = you + Random.insideUnitSphere * 2; if (st == St.Wander) { st = St.Listen; t = 0; } }
      if (alert > 0.6f && st != St.Chase) { st = St.Chase; Sfx.Play(N.Pick(new[] { "c_scream2", "d_howl" }), s.Head, 0.8f, N.R(0.8f, 1f), 3); Haptics.Pulse(0.8f, 0.3f); }
      PF.I.dread.Push(st == St.Chase ? 1 : Mathf.Clamp01(1 - d / 18) * (st == St.Listen ? 0.8f : 0.5f));
      if (voiceT <= 0) { voiceT = N.R(4, 9); Sfx.Play(N.Pick(voice), s.Head, st == St.Chase ? 0.8f : 0.45f, N.R(0.75f, 0.95f), 2.5f); }
      Vector3 target; float speed;
      switch (st) {
        case St.Chase: target = sees ? you : last; speed = run; if (!sees && Vector3.Distance(transform.position, last) < 1.5f) { st = St.Listen; t = 0; } if (alert <= 0.05f) st = St.Wander; break;
        case St.Listen: target = last; speed = walk * 1.3f; if (t > 9) st = St.Wander; break;
        default: if (Vector3.Distance(transform.position, goal) < 1.5f || t > 20) { goal = w.On(N.R(range.xMin, range.xMax), N.R(range.yMin, range.yMax)); t = 0; } target = goal; speed = walk; break;
      }
      Step(target, speed);
      if (d < 1.0f && Mathf.Abs(you.y - s.Head.y) < 1.5f) { on = false; onTake?.Invoke(); }
    }
    void Step(Vector3 target, float speed) {
      var dir = target - transform.position; dir.y = 0; if (dir.sqrMagnitude < 0.04f) { s.Play("idle"); return; }
      dir.Normalize(); var eye = transform.position + Vector3.up * 0.9f;
      if (Physics.SphereCast(eye, 0.35f, dir, out var hit, 1.6f) && !hit.collider.GetComponentInParent<Rig>()) { var side = Vector3.Cross(Vector3.up, dir); dir = (dir + side * (Vector3.Dot(side, hit.normal) > 0 ? 1.4f : -1.4f)).normalized; }
      transform.rotation = Quaternion.Slerp(transform.rotation, Quaternion.LookRotation(dir), Time.deltaTime * 4);
      var p = transform.position + transform.forward * speed * Time.deltaTime; transform.position = w.On(p.x, p.z);
      string want = speed > 1.6f ? "run" : "walk"; if (!s.anim.GetCurrentAnimatorStateInfo(0).IsName(want)) s.anim.CrossFade(want, 0.25f); s.anim.speed = speed > 1.6f ? 1 : speed / 1.1f;
    }
  }
}
