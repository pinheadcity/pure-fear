using System.Collections.Generic;
using UnityEngine;
using UnityEngine.InputSystem;
using UnityEngine.InputSystem.XR;
using UnityEngine.XR;

namespace PureFear {
  // The player: XR head + hands (or a desktop camera), smooth locomotion on terrain, snap/smooth turn,
  // both-grips-2s pause, a pointing ray for menus, and a fade shell around the eyes.
  public class Rig : MonoBehaviour {
    public Transform head, offset, left, right; public Camera cam; public bool xr; public CharacterController cc;
    public bool canMove = true, holdY; public float speed = 1.5f;
    public LineRenderer ray; Material fadeMat; float fade = 1, fadeTarget = 1; Color fadeColor = Color.black;
    InputAction move, turn, trigR, trigL, gripR, gripL, aBtn, runBtn, kUse, kEsc, look, mClick;
    float yaw, pitch, gripHold, vy, snapLock; public System.Func<Vector3, bool> killFloor;
    // hands, climbing, crouching, noise
    public float GripL, GripR; public bool gripLWas, gripRWas; public Vector3 climbDelta; public Hand handL, handR; InputAction cup, kGrab;
    public bool CupHeld => cup.IsPressed(); public float Noise; Vector3 lastPos; float standH = 1.65f;
    public bool Crouched => (head.position.y - transform.position.y) < standH * 0.68f;
    Grabbable carry;
    public bool Climbing => (handL && handL.Climbing) || (handR && handR.Climbing);

    public static Rig Build() {
      var go = new GameObject("Player"); var r = go.AddComponent<Rig>(); r.Init(); return r;
    }
    void Init() {
      xr = XRSettings.isDeviceActive;
      cc = gameObject.AddComponent<CharacterController>(); cc.radius = 0.22f; cc.height = 1.7f; cc.center = new Vector3(0, 0.85f, 0); cc.stepOffset = 0.45f; cc.slopeLimit = 55; cc.skinWidth = 0.03f;
      offset = new GameObject("Offset").transform; offset.SetParent(transform, false);
      var camGo = new GameObject("Head"); camGo.tag = "MainCamera"; camGo.transform.SetParent(offset, false); head = camGo.transform;
      cam = camGo.AddComponent<Camera>(); cam.nearClipPlane = 0.08f; cam.farClipPlane = 260; cam.clearFlags = CameraClearFlags.SolidColor; cam.backgroundColor = Color.black;
      camGo.AddComponent<AudioListener>();
      if (xr) {
        var tpd = camGo.AddComponent<TrackedPoseDriver>();
        tpd.positionInput = new InputActionProperty(Act("<XRHMD>/centerEyePosition", "Vector3")); tpd.rotationInput = new InputActionProperty(Act("<XRHMD>/centerEyeRotation", "Quaternion"));
        left = Hand("Left", "{LeftHand}"); right = Hand("Right", "{RightHand}"); handL = PureFear.Hand.Make(left, true, this); handR = PureFear.Hand.Make(right, false, this);
        var subs = new List<XRInputSubsystem>(); SubsystemManager.GetSubsystems(subs); foreach (var s in subs) s.TrySetTrackingOriginMode(TrackingOriginModeFlags.Floor);
      } else { head.localPosition = new Vector3(0, 1.65f, 0); Cursor.lockState = CursorLockMode.Locked; }
      // inputs: XR usages first, then keyboard/mouse/gamepad
      move = Act("<XRController>{LeftHand}/{Primary2DAxis}", "Vector2"); move.AddCompositeBinding("2DVector").With("Up", "<Keyboard>/w").With("Down", "<Keyboard>/s").With("Left", "<Keyboard>/a").With("Right", "<Keyboard>/d"); move.AddBinding("<Gamepad>/leftStick");
      turn = Act("<XRController>{RightHand}/{Primary2DAxis}", "Vector2"); turn.AddBinding("<Gamepad>/rightStick");
      trigR = Act("<XRController>{RightHand}/{TriggerButton}", "Button"); trigL = Act("<XRController>{LeftHand}/{TriggerButton}", "Button");
      gripR = Act("<XRController>{RightHand}/{Grip}", "Value"); gripL = Act("<XRController>{LeftHand}/{Grip}", "Value");
      aBtn = Act("<XRController>{RightHand}/{PrimaryButton}", "Button"); aBtn.AddBinding("<Gamepad>/buttonSouth");
      runBtn = Act("<XRController>{LeftHand}/{Primary2DAxisClick}", "Button"); runBtn.AddBinding("<Keyboard>/leftShift"); runBtn.AddBinding("<Gamepad>/leftStickPress");
      kUse = Act("<Keyboard>/e", "Button"); kUse.AddBinding("<Keyboard>/enter"); kEsc = Act("<Keyboard>/escape", "Button"); kEsc.AddBinding("<Gamepad>/start");
      look = Act("<Mouse>/delta", "Vector2"); mClick = Act("<Mouse>/leftButton", "Button");
      cup = Act("<Keyboard>/f", "Button"); cup.AddBinding("<Gamepad>/leftShoulder"); kGrab = Act("<Keyboard>/c", "Button"); kGrab.AddBinding("<Gamepad>/buttonEast");
      // the pointing ray
      ray = new GameObject("Ray").AddComponent<LineRenderer>(); ray.transform.SetParent(transform, false); ray.positionCount = 2; ray.startWidth = 0.004f; ray.endWidth = 0.002f; ray.useWorldSpace = true;
      ray.material = UIKit.M; ray.startColor = ray.endColor = new Color(0.8f, 0.3f, 0.2f, 0.7f); ray.enabled = false;
      // fade shell
      var q = GameObject.CreatePrimitive(PrimitiveType.Quad); Destroy(q.GetComponent<Collider>()); q.name = "Fade"; q.transform.SetParent(head, false); q.transform.localPosition = new Vector3(0, 0, 0.12f); q.transform.localScale = Vector3.one * 2f;
      fadeMat = new Material(Shader.Find("PureFear/Overlay")); q.GetComponent<MeshRenderer>().sharedMaterial = fadeMat; q.GetComponent<MeshRenderer>().shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
    }
    InputAction Act(string binding, string type) {
      var a = type == "Button" ? new InputAction(type: InputActionType.Button, binding: binding) : new InputAction(type: InputActionType.Value, binding: binding, expectedControlType: type == "Value" ? "Axis" : type);
      a.Enable(); return a;
    }
    Transform Hand(string name, string usage) {
      var t = new GameObject(name).transform; t.SetParent(offset, false);
      var tpd = t.gameObject.AddComponent<TrackedPoseDriver>();
      tpd.positionInput = new InputActionProperty(Act($"<XRController>{usage}/devicePosition", "Vector3")); tpd.rotationInput = new InputActionProperty(Act($"<XRController>{usage}/deviceRotation", "Quaternion"));
      var m = GameObject.CreatePrimitive(PrimitiveType.Capsule); Destroy(m.GetComponent<Collider>()); m.transform.SetParent(t, false); m.transform.localScale = new Vector3(0.05f, 0.06f, 0.05f); m.transform.localRotation = Quaternion.Euler(70, 0, 0);
      m.GetComponent<MeshRenderer>().sharedMaterial = new Material(Shader.Find("Universal Render Pipeline/Lit")) { color = new Color(0.15f, 0.12f, 0.11f) };
      return t;
    }
    // ---- queries used by the game
    public bool UsePressed => trigR.WasPressedThisFrame() || trigL.WasPressedThisFrame() || kUse.WasPressedThisFrame() || mClick.WasPressedThisFrame() || aBtn.WasPressedThisFrame();
    public bool PausePressed => kEsc.WasPressedThisFrame();
    public Ray PointRay => xr && right ? new Ray(right.position, right.forward) : new Ray(head.position, head.forward);
    public Vector3 Fwd { get { var f = head.forward; f.y = 0; return f.sqrMagnitude < 1e-4f ? Vector3.forward : f.normalized; } }
    public void Fade(float target, Color? c = null, bool now = false) { fadeTarget = target; if (c.HasValue) fadeColor = c.Value; if (now) fade = target; }
    public float FadeValue => fade;
    public void Teleport(Vector3 p, float yawDeg) {
      cc.enabled = false;
      if (xr) { transform.rotation = Quaternion.Euler(0, yawDeg - head.localEulerAngles.y, 0); var hp = head.position; transform.position += new Vector3(p.x - hp.x, 0, p.z - hp.z); transform.position = new Vector3(transform.position.x, p.y, transform.position.z); }
      else { transform.position = p; transform.rotation = Quaternion.identity; yaw = yawDeg; pitch = 0; }
      vy = 0; cc.enabled = true;
    }
    void Update() {
      float dt = Time.deltaTime;
      fade = Mathf.MoveTowards(fade, fadeTarget, dt * 1.2f); var c = fadeColor; c.a = fade; fadeMat.SetColor("_Color", c);
      if (!xr && Cursor.lockState == CursorLockMode.Locked) { var d = look.ReadValue<Vector2>() * 0.12f; yaw += d.x; pitch = Mathf.Clamp(pitch - d.y, -80, 80); }
      if (!xr) { var g = turn.ReadValue<Vector2>(); yaw += g.x * 120 * dt; pitch = Mathf.Clamp(pitch - g.y * 90 * dt, -80, 80); head.localRotation = Quaternion.Euler(pitch, 0, 0); transform.rotation = Quaternion.Euler(0, yaw, 0); }
      if (!xr && mClick.WasPressedThisFrame()) Cursor.lockState = CursorLockMode.Locked;
      // both grips held for 2 seconds: pause, always
      if (xr) { if (gripL.ReadValue<float>() > 0.8f && gripR.ReadValue<float>() > 0.8f) { gripHold += dt; if (gripHold > 2) { gripHold = -999; PF.I.TogglePause(); } } else gripHold = 0; }
      if (PausePressed) PF.I.TogglePause();
      gripLWas = GripL > 0.7f; gripRWas = GripR > 0.7f; GripL = gripL.ReadValue<float>(); GripR = gripR.ReadValue<float>();
      if (!xr) { head.localPosition = new Vector3(0, kGrab.IsPressed() ? 1.0f : 1.65f, 0); }   // desktop: C / B crouches
      if (PF.I.paused) return;
      // noise: how fast the head moves (running, thrashing) — what the blind hunters listen for
      var hp = head.position; float sp = new Vector2(hp.x - lastPos.x, hp.z - lastPos.z).magnitude / Mathf.Max(dt, 1e-4f); lastPos = hp; Noise = Mathf.Lerp(Noise, Mathf.Clamp01((sp - 0.6f) / 1.6f) * (Crouched ? 0.4f : 1), dt * 4);
      // turn (VR): snap 45 by default, smooth optional
      if (xr) {
        float tx = turn.ReadValue<Vector2>().x; snapLock -= dt;
        if (PF.I.smoothTurn) { if (Mathf.Abs(tx) > 0.2f) transform.RotateAround(head.position, Vector3.up, tx * 90 * dt); }
        else if (Mathf.Abs(tx) > 0.7f && snapLock <= 0) { transform.RotateAround(head.position, Vector3.up, Mathf.Sign(tx) * 45); snapLock = 0.35f; }
      }
      // keep the capsule under the head (room-scale)
      var hl = transform.InverseTransformPoint(head.position); cc.center = new Vector3(hl.x, 0.85f, hl.z);
      offset.localPosition = new Vector3(0, xr && PF.I.seated ? 0.45f : 0, 0);
      Vector3 mv = Vector3.zero;
      if (canMove) { var m = move.ReadValue<Vector2>(); if (m.sqrMagnitude > 0.02f) { var f = Fwd; var rgt = Vector3.Cross(Vector3.up, f); mv = (f * m.y + rgt * m.x) * speed * (runBtn.IsPressed() ? 1.5f : 1); } }
      if (holdY) { climbDelta = Vector3.zero; return; }
      // desktop: W/S climbs a chain within reach; E drags the nearest body in front of you
      if (!xr) {
        bool nearChain = false; foreach (var cl in Physics.OverlapSphere(head.position, 0.9f, ~0, QueryTriggerInteraction.Collide)) if (cl.GetComponentInParent<Climbable>()) { nearChain = true; break; }
        if (nearChain && Mathf.Abs(move.ReadValue<Vector2>().y) > 0.2f) { vy = 0; cc.Move(Vector3.up * move.ReadValue<Vector2>().y * 1.4f * dt); return; }
        if (kUse.WasPressedThisFrame()) { if (carry) { carry.rb.isKinematic = false; carry = null; } else foreach (var cl in Physics.OverlapSphere(head.position + Fwd * 1f, 1f)) { var gb = cl.GetComponentInParent<Grabbable>(); if (gb) { carry = gb; gb.rb.isKinematic = true; gb.onGrab?.Invoke(); break; } } }
        if (carry) carry.rb.MovePosition(head.position + Fwd * 1.1f + Vector3.down * 0.6f);
      }
      if (Climbing) { vy = 0; cc.Move(climbDelta + mv * 0.2f * dt); climbDelta = Vector3.zero; }
      else { climbDelta = Vector3.zero; vy = cc.isGrounded ? -1f : vy - 9.8f * dt; cc.Move((mv + Vector3.up * vy) * dt); }
      if (killFloor != null && killFloor(head.position)) PF.I.Fell();
    }
    public void ShowRay(bool on) { ray.enabled = on; }
  }
}
