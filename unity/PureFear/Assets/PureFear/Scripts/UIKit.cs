using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.UI;

namespace PureFear {
  // In-world UI drawn above everything (including the fade): menu panels operated with a controller ray, and captions.
  public static class UIKit {
    static Font font; static Material mat;
    public static Font F => font ? font : (font = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf"));
    public static Material M { get {
      if (mat) return mat; mat = new Material(Shader.Find("UI/Default")); mat.SetInt("unity_GUIZTestMode", (int)CompareFunction.Always); mat.renderQueue = 4100; return mat; } }
    public static Canvas Canvas(string name, Vector2 size, float metres, Transform parent = null) {
      var go = new GameObject(name); if (parent) go.transform.SetParent(parent, false);
      var c = go.AddComponent<Canvas>(); c.renderMode = RenderMode.WorldSpace; var rt = go.GetComponent<RectTransform>(); rt.sizeDelta = size; go.transform.localScale = Vector3.one * (metres / size.x);
      return c;
    }
    public static Text Text(Transform p, string s, int size, Color col, Vector2 pos, Vector2 box, TextAnchor a = TextAnchor.MiddleCenter, FontStyle st = FontStyle.Normal) {
      var go = new GameObject("text"); go.transform.SetParent(p, false); var t = go.AddComponent<Text>(); t.font = F; t.fontSize = size; t.color = col; t.alignment = a; t.text = s; t.material = M; t.fontStyle = st;
      t.horizontalOverflow = HorizontalWrapMode.Wrap; t.verticalOverflow = VerticalWrapMode.Overflow; var rt = t.rectTransform; rt.anchoredPosition = pos; rt.sizeDelta = box; return t;
    }
    public static Image Box(Transform p, Color col, Vector2 pos, Vector2 size) {
      var go = new GameObject("box"); go.transform.SetParent(p, false); var i = go.AddComponent<Image>(); i.color = col; i.material = M; var rt = i.rectTransform; rt.anchoredPosition = pos; rt.sizeDelta = size; return i;
    }
  }

  public class MenuItem { public Func<string> label; public Action fn; public bool disabled; public MenuItem(string l, Action f, bool d = false) { label = () => l; fn = f; disabled = d; } public MenuItem(Func<string> l, Action f) { label = l; fn = f; } }

  public class Panel {
    Canvas canvas; RectTransform root; Text title, body; readonly List<(MenuItem item, Image bg, Text txt, RectTransform rt)> buttons = new List<(MenuItem, Image, Text, RectTransform)>();
    int hover = -1; public bool Open => canvas && canvas.gameObject.activeSelf;
    const float W = 1000, H = 900;
    public Panel() {
      canvas = UIKit.Canvas("panel", new Vector2(W, H), 1.1f); root = canvas.GetComponent<RectTransform>();
      UIKit.Box(root, new Color(0.02f, 0.01f, 0.01f, 0.88f), Vector2.zero, new Vector2(W, H));
      title = UIKit.Text(root, "", 64, new Color(0.8f, 0.15f, 0.1f), new Vector2(0, 360), new Vector2(940, 100), TextAnchor.MiddleCenter, FontStyle.Bold);
      body = UIKit.Text(root, "", 30, new Color(0.8f, 0.76f, 0.7f), new Vector2(0, 250), new Vector2(900, 140));
      canvas.gameObject.SetActive(false);
    }
    public void Show(string t, string b, List<MenuItem> items) {
      foreach (var x in buttons) UnityEngine.Object.Destroy(x.rt.gameObject); buttons.Clear();
      title.text = t; body.text = b ?? ""; float top = string.IsNullOrEmpty(b) ? 220 : 140; int cols = items.Count > 6 ? 2 : 1; float bw = cols == 1 ? 700 : 450, bh = 68;
      for (int i = 0; i < items.Count; i++) {
        int c = i % cols, r = i / cols; var pos = new Vector2(cols == 1 ? 0 : (c == 0 ? -235 : 235), top - r * (bh + 14));
        var bg = UIKit.Box(root, new Color(0.12f, 0.05f, 0.04f, 0.95f), pos, new Vector2(bw, bh));
        var tx = UIKit.Text(bg.transform, items[i].label(), 32, items[i].disabled ? new Color(0.4f, 0.37f, 0.35f) : new Color(0.9f, 0.86f, 0.8f), Vector2.zero, new Vector2(bw - 20, bh));
        buttons.Add((items[i], bg, tx, bg.rectTransform));
      }
      canvas.gameObject.SetActive(true); Place();
    }
    public void Hide() { if (canvas) canvas.gameObject.SetActive(false); }
    public void Place() {
      var cam = PF.I.rig.head; var f = cam.forward; f.y = 0; if (f.sqrMagnitude < 1e-4f) f = Vector3.forward; f.Normalize();
      canvas.transform.position = cam.position + f * 1.3f + Vector3.down * 0.05f; canvas.transform.rotation = Quaternion.LookRotation(f, Vector3.up);
    }
    public void Follow() {
      var cam = PF.I.rig.head; var to = canvas.transform.position - cam.position; var f = cam.forward; f.y = 0; f.Normalize(); var t2 = to; t2.y = 0;
      if (to.magnitude > 2.2f || to.magnitude < 0.6f || Vector3.Dot(t2.normalized, f) < 0.75f || Mathf.Abs(to.y) > 0.5f) Place();
    }
    // ray: origin + direction from the pointing hand (or the camera on desktop). click: pressed this frame.
    public void Tick(Ray ray, bool click, LineRenderer line) {
      if (!Open) return; hover = -1; var plane = new Plane(-canvas.transform.forward, canvas.transform.position);
      if (plane.Raycast(ray, out float d)) {
        var hit = ray.GetPoint(d); if (line) { line.SetPosition(0, ray.origin); line.SetPosition(1, hit); }
        for (int i = 0; i < buttons.Count; i++) { var lp = (Vector2)buttons[i].rt.InverseTransformPoint(hit); if (buttons[i].rt.rect.Contains(lp)) { hover = i; break; } }
      } else if (line) { line.SetPosition(0, ray.origin); line.SetPosition(1, ray.GetPoint(3)); }
      for (int i = 0; i < buttons.Count; i++) { buttons[i].bg.color = i == hover && !buttons[i].item.disabled ? new Color(0.45f, 0.08f, 0.05f, 0.95f) : new Color(0.12f, 0.05f, 0.04f, 0.95f); buttons[i].txt.text = buttons[i].item.label(); }
      if (click && hover >= 0 && !buttons[hover].item.disabled) { Sfx.Play("step1", null, 0.4f, 1.6f, voice: true); buttons[hover].item.fn(); }
    }
  }

  // Captions and messages: a small panel low in view that lazily follows the head.
  public class Captions {
    Canvas canvas; Text sub, msg; Image bg; float subT, msgT;
    public Captions() {
      canvas = UIKit.Canvas("captions", new Vector2(1000, 400), 1.0f);
      bg = UIKit.Box(canvas.transform, new Color(0, 0, 0, 0.55f), new Vector2(0, -110), new Vector2(900, 130));
      sub = UIKit.Text(canvas.transform, "", 30, Color.white, new Vector2(0, -110), new Vector2(860, 130));
      msg = UIKit.Text(canvas.transform, "", 46, new Color(0.75f, 0.12f, 0.08f), new Vector2(0, 90), new Vector2(950, 120), TextAnchor.MiddleCenter, FontStyle.Bold);
    }
    public void Sub(string who, string text, Color c, float dur) { sub.text = string.IsNullOrEmpty(who) ? text : who + ":  " + text; sub.color = c; subT = dur; }
    public void Msg(string t, float dur) { msg.text = t; msgT = dur; }
    public void Tick(Transform head, float dt) {
      subT -= dt; msgT -= dt; sub.enabled = bg.enabled = subT > 0; msg.enabled = msgT > 0;
      var f = head.forward; var target = head.position + f * 1.6f - head.up * 0.18f;
      var t = canvas.transform; t.position = Vector3.Lerp(t.position, target, Mathf.Min(1, dt * 4)); t.rotation = Quaternion.Slerp(t.rotation, Quaternion.LookRotation(f, Vector3.up), Mathf.Min(1, dt * 4));
    }
  }
}
