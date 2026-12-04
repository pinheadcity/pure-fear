using UnityEngine;

namespace PureFear {
  // Deterministic value noise, fractal sums and ridges, the same family used to sculpt every landscape.
  public static class N {
    static readonly int[] P = Build();
    static int[] Build() { var p = new int[512]; var a = new int[256]; for (int i = 0; i < 256; i++) a[i] = i; var r = new System.Random(1337); for (int i = 255; i > 0; i--) { int j = r.Next(i + 1); (a[i], a[j]) = (a[j], a[i]); } for (int i = 0; i < 512; i++) p[i] = a[i & 255]; return p; }
    static float H(int x, int y) => P[(P[x & 255] + (y & 255)) & 511] / 255f;
    public static float Noise(float x, float y) {
      int xi = Mathf.FloorToInt(x), yi = Mathf.FloorToInt(y); float xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      return Mathf.Lerp(Mathf.Lerp(H(xi, yi), H(xi + 1, yi), u), Mathf.Lerp(H(xi, yi + 1), H(xi + 1, yi + 1), u), v);
    }
    public static float Fbm(float x, float y, int o = 5) { float a = 0, w = 0.5f, f = 1; for (int i = 0; i < o; i++) { a += w * Noise(x * f + i * 7.1f, y * f - i * 3.3f); w *= 0.5f; f *= 2.03f; } return a; }
    public static float Ridged(float x, float y) { float a = 0, w = 0.5f, f = 1; for (int i = 0; i < 4; i++) { a += w * (1 - Mathf.Abs(Noise(x * f, y * f) * 2 - 1)); w *= 0.5f; f *= 2.1f; } return a; }
    public static float Smooth(float a, float b, float x) { float t = Mathf.Clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); }
    public static float R(float a, float b) => Random.Range(a, b);
    public static T Pick<T>(T[] arr) => arr[Random.Range(0, arr.Length)];
    public static float Hash(float n) { float s = Mathf.Sin(n) * 43758.5453f; return s - Mathf.Floor(s); }
  }
}
