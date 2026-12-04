using System.Collections;
using UnityEngine;

namespace PureFear {
  // Full head-tracked spatial audio ("6D"): HRTF through the Meta XR Audio spatializer when present, sound that is
  // muffled behind rock, doppler on things rushing past, voices right at the ear and circling the head, a 360-degree
  // bed of wind and fire around you, and the echo of each place.
  public static class Spatial {
    // muffled when something solid stands between the sound and your head
    public class Occlusion : MonoBehaviour {
      AudioLowPassFilter lp; AudioSource src; float baseVol, t, cur = 22000;
      public static void Add(AudioSource s) { if (!s || s.spatialBlend < 0.5f) return; var o = s.gameObject.AddComponent<Occlusion>(); o.src = s; o.baseVol = s.volume; o.lp = s.gameObject.AddComponent<AudioLowPassFilter>(); o.lp.cutoffFrequency = 22000; }
      void Update() {
        t -= Time.deltaTime; if (t <= 0 && PF.I) { t = 0.1f; var h = PF.I.rig.head.position; var p = transform.position; var d = h - p;
          bool blocked = d.magnitude > 1.5f && Physics.Raycast(p, d.normalized, out var hit, d.magnitude - 0.5f, ~0, QueryTriggerInteraction.Ignore) && !hit.collider.GetComponentInParent<Rig>();
          float want = blocked ? 700 : 22000; cur = Mathf.Lerp(cur, want, 0.5f); }
        lp.cutoffFrequency = cur; src.volume = baseVol * (cur < 5000 ? 0.55f : 1);
      }
    }
    public static void Prepare(AudioSource s, bool spatial, bool doppler = false) {
      if (!spatial) return;
      s.spatialize = true; s.spatializePostEffects = true;     // HRTF through the active spatializer plugin (Meta XR Audio)
      s.dopplerLevel = doppler ? 1.2f : 0; s.spread = 0;
      Occlusion.Add(s);
    }
    // a whisper or a breath right beside your ear (left, right or behind), following your head
    public static void AtEar(string clip, float vol = 0.5f, float pitch = 1) {
      var head = PF.I.rig.head; var side = N.Pick(new[] { -1f, 1f }); var go = new GameObject("ear");
      go.transform.SetParent(head, false); go.transform.localPosition = new Vector3(side * 0.22f, N.R(-0.05f, 0.08f), N.R(-0.25f, 0.05f));
      var s = Sfx.Play(clip, go.transform.position, vol, pitch, 0.3f, go.transform, true); if (s) s.transform.localPosition = Vector3.zero;
      Object.Destroy(go, 8); Haptics.Pulse(0.15f, 0.08f, side < 0, side > 0);
    }
    // a voice that walks slowly around your head, close, passing behind you
    public static IEnumerator Circle(string clip, float vol = 0.5f, float radius = 0.6f, float secs = 4f) {
      var head = PF.I.rig.head; var go = new GameObject("circling"); float a0 = N.R(0, 6.28f), dir = N.Pick(new[] { -1f, 1f });
      go.transform.position = head.position; var s = Sfx.Play(clip, head.position, vol, N.R(0.85f, 1f), 0.4f, go.transform, true); if (s) { s.loop = true; s.transform.localPosition = Vector3.zero; }
      for (float t = 0; t < secs && head; t += Time.deltaTime) { float a = a0 + dir * t / secs * Mathf.PI * 2; go.transform.position = head.position + new Vector3(Mathf.Cos(a) * radius, -0.05f + Mathf.Sin(t * 3) * 0.05f, Mathf.Sin(a) * radius); yield return null; }
      Object.Destroy(go);
    }
    // a 360-degree bed: four voices of the same noise standing around you at a distance, so turning your head turns the world
    public static void Surround(Transform parent, float vol, float cutoff, float wobble = 0.3f, float dist = 9) {
      var anchor = new GameObject("surround"); anchor.transform.SetParent(parent, false); anchor.AddComponent<Follow>().target = PF.I.rig.head;
      for (int i = 0; i < 4; i++) { var s = Sfx.NoiseBed(anchor.transform, vol * 0.6f, cutoff * N.R(0.8f, 1.2f), wobble, N.R(0.95f, 1.05f)); float a = i * Mathf.PI / 2 + 0.4f;
        s.transform.localPosition = new Vector3(Mathf.Cos(a) * dist, i % 2 == 0 ? 1.5f : -0.5f, Mathf.Sin(a) * dist); s.spatialBlend = 1; s.minDistance = dist * 0.8f; s.maxDistance = 60; s.rolloffMode = AudioRolloffMode.Logarithmic; Prepare(s, true); }
    }
    // the echo of a place
    public static void Room(Transform parent, AudioReverbPreset preset) {
      var go = new GameObject("room"); go.transform.SetParent(parent, false); go.AddComponent<Follow>().target = PF.I.rig.head;
      var z = go.AddComponent<AudioReverbZone>(); z.reverbPreset = preset; z.minDistance = 500; z.maxDistance = 600;
    }
  }

  // footsteps under anything that walks: you hear them coming, and from where
  public class Footsteps : MonoBehaviour {
    public float stride = 0.75f; Vector3 last; float acc;
    void Start() { last = transform.position; }
    void Update() {
      var p = transform.position; acc += new Vector2(p.x - last.x, p.z - last.z).magnitude; last = p;
      if (acc > stride) { acc = 0; Sfx.Play(N.Pick(new[] { "step1", "step3", "step5" }), p + Vector3.up * 0.05f, N.R(0.35f, 0.55f), N.R(0.75f, 0.95f), 1.2f); }
    }
  }
}
