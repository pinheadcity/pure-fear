using System.Collections.Generic;
using UnityEngine;

namespace PureFear {
  // Sound: one-shots (spatial or not), loops, and procedural noise beds (wind, the roar of fire).
  public static class Sfx {
    static readonly Dictionary<string, AudioClip> cache = new Dictionary<string, AudioClip>();
    public static float Volume = 1f; public static bool Doppler;
    static int live;
    public static AudioClip Clip(string name) {
      if (cache.TryGetValue(name, out var c)) return c;
      c = Resources.Load<AudioClip>("Audio/" + name) ?? Resources.Load<AudioClip>("VO/" + name);
      cache[name] = c; return c;
    }
    public static AudioSource Play(string name, Vector3? pos = null, float vol = 1, float pitch = 1, float minDist = 1.5f, Transform parent = null, bool voice = false) {
      var clip = Clip(name); if (clip == null) return null;
      if (!voice && live >= 14) return null;
      var go = new GameObject("sfx " + name); if (parent) go.transform.SetParent(parent, false);
      if (pos.HasValue) go.transform.position = pos.Value;
      var s = go.AddComponent<AudioSource>(); s.clip = clip; s.volume = vol * Volume; s.pitch = pitch;
      s.spatialBlend = pos.HasValue ? 1 : 0; s.rolloffMode = AudioRolloffMode.Logarithmic; s.minDistance = minDist; s.maxDistance = 80; s.dopplerLevel = 0;
      Spatial.Prepare(s, pos.HasValue, Doppler); s.Play(); live++; Object.Destroy(go, clip.length / Mathf.Max(0.05f, pitch) + 0.1f);
      go.AddComponent<Releaser>(); return s;
    }
    class Releaser : MonoBehaviour { void OnDestroy() { live = Mathf.Max(0, live - 1); } }
    public static AudioSource Loop(string name, float vol, Transform parent = null) {
      var clip = Clip(name); if (clip == null) return null;
      var go = new GameObject("loop " + name); if (parent) go.transform.SetParent(parent, false);
      var s = go.AddComponent<AudioSource>(); s.clip = clip; s.loop = true; s.volume = vol * Volume; s.spatialBlend = 0; s.Play(); return s;
    }
    // filtered noise that drifts: wind, distant fire, a swarm
    static AudioClip noise;
    public static AudioSource NoiseBed(Transform parent, float vol, float cutoff, float wobble = 0.3f, float pitch = 1) {
      if (noise == null) { int n = 44100 * 4; var d = new float[n]; var r = new System.Random(7); float b = 0; for (int i = 0; i < n; i++) { b = b * 0.97f + ((float)r.NextDouble() * 2 - 1) * 0.3f; d[i] = b; } noise = AudioClip.Create("noise", n, 1, 44100, false); noise.SetData(d, 0); }
      var go = new GameObject("bed"); go.transform.SetParent(parent, false);
      var s = go.AddComponent<AudioSource>(); s.clip = noise; s.loop = true; s.volume = vol * Volume; s.pitch = pitch; s.spatialBlend = 0; s.time = Random.Range(0, 3f); s.Play();
      var lp = go.AddComponent<AudioLowPassFilter>(); lp.cutoffFrequency = cutoff;
      go.AddComponent<Wobble>().Set(lp, cutoff, wobble); return s;
    }
    class Wobble : MonoBehaviour {
      AudioLowPassFilter f; float c, w, ph;
      public void Set(AudioLowPassFilter f, float c, float w) { this.f = f; this.c = c; this.w = w; ph = Random.value * 10; }
      void Update() { if (f) f.cutoffFrequency = c * (1 + Mathf.Sin(Time.time * 0.13f + ph) * w * 0.6f + Mathf.Sin(Time.time * 0.41f + ph * 2) * w * 0.3f); }
    }
  }
}
