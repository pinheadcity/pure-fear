using System;
using System.Collections;
using UnityEngine;

namespace PureFear {
  /// <summary>
  /// Playable opening prologue: hospital death, a seven-sin freefall, and a coffin escape.
  /// The chapter is depth zero and hands the player into the existing Outer Darkness chapter.
  /// All set dressing is generated from built-in primitives so this sequence has no new asset dependency.
  /// </summary>
  public sealed class HospitalPrologue : Chapter {
    public override string Title => "THE LAST BREATH";
    public override string Sub => "The body fails. Something has come to collect what remains.";
    public override Vector3 Spawn(World w) => new Vector3(0, -0.55f, -1.35f);
    public override void Build(World w) {
      PF.I.rig.canMove = false;
      PF.I.rig.holdY = true;
      BuildHospital(w);
    }

    Transform scene;
    Material wall, floor, steel, sheet, monitor, creature, flesh, voidMat;
    static readonly string[] Sins = { "PRIDE", "GREED", "LUST", "ENVY", "GLUTTONY", "WRATH", "SLOTH" };
    static readonly Color[] SinColors = {
      new Color(0.95f, 0.72f, 0.24f), new Color(1f, 0.48f, 0.08f),
      new Color(0.72f, 0.08f, 0.16f), new Color(0.12f, 0.8f, 0.24f),
      new Color(0.7f, 0.62f, 0.18f), new Color(1f, 0.12f, 0.04f),
      new Color(0.22f, 0.32f, 0.52f)
    };

    static Material Surface(string name, Material fallback) {
      var material = Resources.Load<Material>("Materials/" + name);
      return material ? material : fallback;
    }

    static Material MakeMat(Color c, float emission = 0) {
      var shader = Shader.Find("Universal Render Pipeline/Lit") ?? Shader.Find("Standard");
      var m = new Material(shader);
      if (m.HasProperty("_BaseColor")) m.SetColor("_BaseColor", c);
      if (m.HasProperty("_Color")) m.SetColor("_Color", c);
      if (emission > 0) {
        m.EnableKeyword("_EMISSION");
        if (m.HasProperty("_EmissionColor")) m.SetColor("_EmissionColor", c * emission);
      }
      return m;
    }

    static GameObject Part(Transform parent, PrimitiveType type, string name, Vector3 pos,
      Vector3 scale, Material mat, bool collider = false) {
      var o = GameObject.CreatePrimitive(type);
      o.name = name;
      o.transform.SetParent(parent, true);
      o.transform.position = pos;
      o.transform.localScale = scale;
      var r = o.GetComponent<Renderer>();
      if (r && mat) r.sharedMaterial = mat;
      if (!collider) {
        var c = o.GetComponent<Collider>();
        if (c) UnityEngine.Object.Destroy(c);
      }
      return o;
    }

    void NewSceneRoot(World w, string name) {
      scene = new GameObject(name).transform;
      scene.SetParent(w.root, false);
    }

    void BuildHospital(World w) {
      NewSceneRoot(w, "Hospital Prologue");
      wall = Surface("HospitalWall", MakeMat(new Color(0.19f, 0.2f, 0.2f)));
      floor = Surface("HospitalFloor", MakeMat(new Color(0.075f, 0.08f, 0.08f)));
      steel = Surface("HospitalSteel", MakeMat(new Color(0.22f, 0.25f, 0.26f), 0.05f));
      sheet = Surface("HospitalFabric", MakeMat(new Color(0.34f, 0.35f, 0.33f)));
      monitor = MakeMat(new Color(0.015f, 0.035f, 0.035f), 0.12f);
      creature = MakeMat(new Color(0.008f, 0.006f, 0.008f));
      flesh = MakeMat(new Color(0.19f, 0.12f, 0.11f));
      voidMat = MakeMat(Color.black);

      w.Atmosphere(new Color(0.012f, 0.016f, 0.018f), 0.018f,
        new Color(0.12f, 0.14f, 0.15f), new Color(0.055f, 0.06f, 0.065f),
        new Color(0.012f, 0.012f, 0.014f), Color.black,
        new Color(0.025f, 0.03f, 0.035f), new Color(0.2f, 0.24f, 0.25f),
        Vector3.down, 0.35f);

      const float y = -0.62f;
      Part(scene, PrimitiveType.Cube, "Hospital floor", new Vector3(0, y, 0), new Vector3(13, 0.2f, 22), floor, true);
      Part(scene, PrimitiveType.Cube, "Ceiling", new Vector3(0, 4.2f, 0), new Vector3(13, 0.2f, 22), wall);
      Part(scene, PrimitiveType.Cube, "Left wall", new Vector3(-6.4f, 1.8f, 0), new Vector3(0.2f, 4.8f, 22), wall);
      Part(scene, PrimitiveType.Cube, "Right wall", new Vector3(6.4f, 1.8f, 0), new Vector3(0.2f, 4.8f, 22), wall);
      Part(scene, PrimitiveType.Cube, "Rear wall", new Vector3(0, 1.8f, -10.8f), new Vector3(13, 4.8f, 0.2f), wall);
      // A dark open doorway frames the approaching shape.
      Part(scene, PrimitiveType.Cube, "Door left", new Vector3(-1.5f, 1.7f, 10.8f), new Vector3(3.0f, 4.5f, 0.25f), wall);
      Part(scene, PrimitiveType.Cube, "Door right", new Vector3(5.0f, 1.7f, 10.8f), new Vector3(3.0f, 4.5f, 0.25f), wall);
      Part(scene, PrimitiveType.Cube, "Door lintel", new Vector3(1.75f, 3.8f, 10.8f), new Vector3(3.5f, 0.35f, 0.25f), wall);
      Part(scene, PrimitiveType.Cube, "Corridor darkness", new Vector3(1.75f, 1.6f, 12.2f), new Vector3(3.2f, 4.2f, 0.2f), voidMat);

      // Bed, rails, blanket, and the patient's hands.
      Part(scene, PrimitiveType.Cube, "Bed frame", new Vector3(0, -0.25f, -0.15f), new Vector3(1.75f, 0.25f, 3.5f), steel);
      Part(scene, PrimitiveType.Cube, "Mattress", new Vector3(0, -0.02f, -0.15f), new Vector3(1.62f, 0.28f, 3.35f), sheet);
      Part(scene, PrimitiveType.Cube, "Blanket", new Vector3(0, 0.16f, 0.55f), new Vector3(1.55f, 0.18f, 1.8f), wall);
      Part(scene, PrimitiveType.Cube, "Bed headboard", new Vector3(0, 0.5f, -2.0f), new Vector3(1.9f, 1.1f, 0.12f), steel);
      Part(scene, PrimitiveType.Cylinder, "Left rail", new Vector3(-0.95f, 0.25f, -0.1f), new Vector3(0.055f, 1.6f, 0.055f), steel);
      Part(scene, PrimitiveType.Cylinder, "Right rail", new Vector3(0.95f, 0.25f, -0.1f), new Vector3(0.055f, 1.6f, 0.055f), steel);
      Part(scene, PrimitiveType.Capsule, "Patient left forearm", new Vector3(-0.42f, 0.26f, -0.1f), new Vector3(0.12f, 0.55f, 0.12f), flesh).transform.rotation = Quaternion.Euler(0, 0, -72);
      Part(scene, PrimitiveType.Capsule, "Patient right forearm", new Vector3(0.42f, 0.26f, -0.1f), new Vector3(0.12f, 0.55f, 0.12f), flesh).transform.rotation = Quaternion.Euler(0, 0, 72);
      Part(scene, PrimitiveType.Sphere, "Patient left hand", new Vector3(-0.68f, 0.29f, 0.18f), new Vector3(0.16f, 0.09f, 0.2f), flesh);
      Part(scene, PrimitiveType.Sphere, "Patient right hand", new Vector3(0.68f, 0.29f, 0.18f), new Vector3(0.16f, 0.09f, 0.2f), flesh);

      // Monitor and a cold, unreliable ceiling light.
      Part(scene, PrimitiveType.Cube, "Monitor stand", new Vector3(-3.7f, 0.35f, 1.6f), new Vector3(0.12f, 1.7f, 0.12f), steel);
      Part(scene, PrimitiveType.Cube, "Heart monitor", new Vector3(-3.7f, 1.65f, 1.6f), new Vector3(1.5f, 1.05f, 0.25f), steel);
      Part(scene, PrimitiveType.Cube, "Monitor glass", new Vector3(-3.7f, 1.68f, 1.45f), new Vector3(1.34f, 0.83f, 0.035f), monitor);
      var wave = new GameObject("ECG trace").AddComponent<LineRenderer>();
      wave.transform.SetParent(scene, false); wave.positionCount = 8; wave.useWorldSpace = true;
      wave.startWidth = wave.endWidth = 0.025f; wave.material = new Material(Shader.Find("Sprites/Default"));
      wave.startColor = wave.endColor = new Color(0.25f, 1f, 0.72f);
      Vector3[] pts = {
        new Vector3(-4.28f, 1.68f, 1.42f), new Vector3(-4.1f, 1.68f, 1.42f),
        new Vector3(-4.0f, 1.68f, 1.42f), new Vector3(-3.94f, 1.92f, 1.42f),
        new Vector3(-3.86f, 1.38f, 1.42f), new Vector3(-3.78f, 1.8f, 1.42f),
        new Vector3(-3.68f, 1.68f, 1.42f), new Vector3(-3.2f, 1.68f, 1.42f)
      };
      wave.SetPositions(pts);

      var lamp = new GameObject("Failing fluorescent").AddComponent<Light>();
      lamp.transform.SetParent(scene, false); lamp.transform.position = new Vector3(0, 3.65f, 1.5f);
      lamp.type = LightType.Point; lamp.range = 12; lamp.intensity = 1.4f; lamp.color = new Color(0.62f, 0.72f, 0.78f);
      lamp.shadows = LightShadows.None;
      var doorLamp = new GameObject("Doorway light").AddComponent<Light>();
      doorLamp.transform.SetParent(scene, false); doorLamp.transform.position = new Vector3(1.75f, 2.5f, 9.5f);
      doorLamp.type = LightType.Point; doorLamp.range = 5; doorLamp.intensity = 0.15f; doorLamp.color = new Color(0.4f, 0.08f, 0.06f);

      BuildCreature(new Vector3(1.75f, y + 0.1f, 9.0f));
    }

    static GameObject ChildPart(Transform parent, PrimitiveType type, string name, Vector3 localPos,
      Vector3 scale, Material mat) {
      var o = GameObject.CreatePrimitive(type);
      o.name = name;
      o.transform.SetParent(parent, false);
      o.transform.localPosition = localPos;
      o.transform.localScale = scale;
      var r = o.GetComponent<Renderer>();
      if (r && mat) r.sharedMaterial = mat;
      var c = o.GetComponent<Collider>();
      if (c) UnityEngine.Object.Destroy(c);
      return o;
    }

    Transform BuildCreature(Vector3 p) {
      var root = new GameObject("The thing at the door").transform;
      root.SetParent(scene, true); root.position = p; root.rotation = Quaternion.Euler(0, 180, 0);
      ChildPart(root, PrimitiveType.Capsule, "Torso", new Vector3(0, 1.25f, 0), new Vector3(0.48f, 0.9f, 0.34f), creature);
      ChildPart(root, PrimitiveType.Sphere, "Head", new Vector3(0, 2.35f, 0), new Vector3(0.38f, 0.48f, 0.34f), creature);
      ChildPart(root, PrimitiveType.Sphere, "Open mouth", new Vector3(0, 2.22f, 0.29f), new Vector3(0.23f, 0.3f, 0.08f), voidMat);
      for (int i = 0; i < 6; i++) {
        float x = (i - 2.5f) * 0.055f;
        ChildPart(root, PrimitiveType.Cube, "Teeth", new Vector3(x, 2.12f + (i % 2) * 0.035f, 0.36f), new Vector3(0.035f, 0.09f, 0.035f), sheet);
      }
      var eye = MakeMat(new Color(0.35f, 0.015f, 0.01f), 1.5f);
      ChildPart(root, PrimitiveType.Sphere, "Left eye", new Vector3(-0.13f, 2.42f, 0.29f), new Vector3(0.065f, 0.055f, 0.035f), eye);
      ChildPart(root, PrimitiveType.Sphere, "Right eye", new Vector3(0.13f, 2.42f, 0.29f), new Vector3(0.065f, 0.055f, 0.035f), eye);
      ChildPart(root, PrimitiveType.Capsule, "Left arm", new Vector3(-0.62f, 1.25f, -0.04f), new Vector3(0.14f, 0.86f, 0.14f), creature).transform.localRotation = Quaternion.Euler(0, 0, -18);
      ChildPart(root, PrimitiveType.Capsule, "Right arm", new Vector3(0.62f, 1.25f, -0.04f), new Vector3(0.14f, 0.86f, 0.14f), creature).transform.localRotation = Quaternion.Euler(0, 0, 18);
      ChildPart(root, PrimitiveType.Capsule, "Left leg", new Vector3(-0.22f, 0.35f, 0), new Vector3(0.18f, 0.55f, 0.18f), creature);
      ChildPart(root, PrimitiveType.Capsule, "Right leg", new Vector3(0.22f, 0.35f, 0), new Vector3(0.18f, 0.55f, 0.18f), creature);
      return root;
    }

    public override IEnumerator Run(World w, PF g) {
      g.rig.canMove = false;
      g.rig.holdY = true;
      g.rig.Fade(0, Color.black, true);
      var heart = Sfx.Loop("amb1", 0.08f, scene);
      yield return new WaitForSeconds(1.5f);
      g.Objective("HOSPITAL ROOM 06  —  02:17 AM");
      yield return new WaitForSeconds(2.5f);
      g.Objective("You can hear the monitor. You cannot move.");
      float elapsed = 0;
      float beat = 0.9f;
      while (elapsed < 7.5f) {
        Sfx.Play("heart", null, 0.45f, 0.9f + elapsed * 0.025f, 1.5f, scene);
        beat = Mathf.Lerp(0.9f, 0.58f, elapsed / 7.5f);
        yield return new WaitForSeconds(beat);
        elapsed += beat;
      }
      g.Objective("A sound in the corridor.");
      yield return new WaitForSeconds(1.0f);
      yield return g.SayText("x_ps116", "PSALM 116:3", "The sorrows of death compassed me, and the pains of hell gat hold upon me.");
      yield return new WaitForSeconds(1.5f);
      var fluorescent = scene.Find("Failing fluorescent")?.GetComponent<Light>();
      if (fluorescent) {
        // Slow, irregular power failure; deliberately not a rapid strobe.
        for (int i = 0; i < 3; i++) {
          fluorescent.intensity = 0.08f;
          yield return new WaitForSeconds(0.38f);
          fluorescent.intensity = 1.05f;
          yield return new WaitForSeconds(0.52f + i * 0.08f);
        }
        fluorescent.intensity = 0.24f;
      }
      var monster = scene.Find("The thing at the door");
      if (monster) {
        for (int i = 0; i < 3; i++) {
          Sfx.Play("step1", new Vector3(monster.position.x, -0.45f, monster.position.z), 0.55f, 0.7f, 4, scene);
          yield return new WaitForSeconds(1.25f);
        }
        // It waits in the doorway long enough for the player to notice it.
        yield return new WaitForSeconds(2.0f);
        g.dread.Push(0.8f);
        while (monster.position.z > 1.15f) {
          monster.position = Vector3.MoveTowards(monster.position, new Vector3(0, monster.position.y, 1.15f), Time.deltaTime * 0.58f);
          monster.rotation = Quaternion.Slerp(monster.rotation, Quaternion.Euler(0, 180, -4), Time.deltaTime * 0.25f);
          yield return null;
        }
        yield return new WaitForSeconds(1.2f);
        monster.rotation = Quaternion.Euler(28, 180, 0);
        Sfx.Play("c_scream1", g.rig.head.position, 0.5f, 0.72f, 2, scene, true);
        yield return new WaitForSeconds(0.65f);
        monster.position = new Vector3(0, monster.position.y + 0.2f, 0.0f);
        monster.rotation = Quaternion.Euler(40, 180, 0);
        Sfx.Play("c_eat1", g.rig.head.position, 0.9f, 0.72f, 2, scene, true);
        yield return new WaitForSeconds(0.8f);
        Sfx.Play("c_eat3", g.rig.head.position, 0.9f, 0.85f, 2, scene, true);
      }
      g.rig.Fade(1, new Color(0.18f, 0, 0), true);
      yield return new WaitForSeconds(2.0f);

      BuildSinDescent(w);
      g.rig.Teleport(new Vector3(0, -0.55f, 0), 0);
      g.rig.holdY = true;
      g.rig.Fade(PF.I.reducedMotion ? 0.45f : 0f, Color.black, true);
      g.Objective("THE SEVEN DEADLY SINS");
      yield return new WaitForSeconds(1.0f);
      // Accelerating descent through seven distinct rings; the world moves past the player, not random actors.
      float fall = 0;
      float duration = PF.I.reducedMotion ? 13f : 10.5f;
      while (fall < duration) {
        float dt = Time.deltaTime;
        fall += dt;
        float speed = PF.I.reducedMotion ? Mathf.Lerp(1.8f, 6.5f, fall / duration) : Mathf.Lerp(3.5f, 15f, fall / duration);
        g.rig.transform.position += Vector3.down * speed * dt;
        if (Mathf.FloorToInt(fall / 1.5f) < Sins.Length) {
          int n = Mathf.Clamp(Mathf.FloorToInt(fall / 1.5f), 0, Sins.Length - 1);
          if (Mathf.Abs((fall % 1.5f) - dt) < 0.04f) g.Objective(Sins[n]);
        }
        g.dread.target = Mathf.Clamp01(fall / duration);
        yield return null;
      }
      g.rig.Fade(1, Color.black, true);
      yield return new WaitForSeconds(1.0f);

      BuildCoffin(w);
      g.rig.Teleport(new Vector3(0, -0.55f, 0), 0);
      g.rig.holdY = true;
      g.rig.canMove = false;
      g.rig.Fade(0, Color.black, true);
      yield return new WaitForSeconds(2.0f);
      g.Objective("YOU ARE DEAD.");
      Sfx.Play("breath1", g.rig.head.position, 0.3f, 0.8f, 1.5f, scene, true);
      yield return g.SayText("x_ps88", "PSALM 88:6", "Thou hast laid me in the lowest pit, in darkness, in the deeps.");
      yield return new WaitForSeconds(1.5f);
      g.Objective("The lid is above you. Break out.");
      var lid = scene.Find("Coffin lid");
      int hits = 0;
      float wait = 0;
      while (hits < 7) {
        if (g.rig.UsePressed) {
          hits++;
          if (lid) lid.localRotation = Quaternion.Euler(-hits * 3.5f, 0, (hits % 2 == 0 ? 1 : -1) * hits * 0.5f);
          Sfx.Play("thud5", g.rig.head.position, 0.65f + hits * 0.04f, 0.75f, 2, scene);
          Haptics.Pulse(0.55f + hits * 0.05f, 0.12f);
          g.dread.Push(0.25f);
        }
        wait += Time.deltaTime;
        if (wait > 24f) { hits = 7; break; }
        yield return null;
      }
      g.Objective("AGAIN. HARDER.");
      yield return new WaitForSeconds(0.7f);
      if (lid) {
        for (float t = 0; t < 0.7f; t += Time.deltaTime) {
          lid.localRotation = Quaternion.Slerp(lid.localRotation, Quaternion.Euler(-78, 0, 0), t / 0.7f);
          yield return null;
        }
        UnityEngine.Object.Destroy(lid.gameObject);
      }
      Sfx.Play("thud2", g.rig.head.position, 1, 0.7f, 2, scene, true);
      Haptics.Pulse(1, 0.5f);
      // Remove the coffin sides only after the player has forced the lid off.
      foreach (var name in new[] { "Coffin left", "Coffin right", "Coffin foot", "Coffin head" }) {
        var part = scene.Find(name);
        if (part) UnityEngine.Object.Destroy(part.gameObject);
      }
      g.rig.canMove = true;
      g.rig.holdY = false;
      g.Objective("Climb out. Follow the fire.");
      Vector3 start = g.rig.head.position;
      float escape = 0;
      while (Vector2.Distance(new Vector2(start.x, start.z), new Vector2(g.rig.head.position.x, g.rig.head.position.z)) < 1.8f && escape < 18f) {
        escape += Time.deltaTime;
        yield return null;
      }
      g.rig.Fade(1, Color.black, true);
      yield return new WaitForSeconds(1.2f);
      g.rig.canMove = true;
      g.rig.holdY = false;
    }

    static void ClearSky(World w) {
      for (int i = w.root.childCount - 1; i >= 0; i--) {
        var child = w.root.GetChild(i);
        if (child.name != "Sky") continue;
        var renderer = child.GetComponent<Renderer>();
        if (renderer && renderer.sharedMaterial) UnityEngine.Object.Destroy(renderer.sharedMaterial);
        UnityEngine.Object.Destroy(child.gameObject);
      }
    }

    void BuildSinDescent(World w) {
      UnityEngine.Object.Destroy(scene.gameObject);
      ClearSky(w);
      NewSceneRoot(w, "Seven Deadly Sins Descent");
      voidMat = MakeMat(new Color(0.004f, 0.002f, 0.006f));
      for (int i = 0; i < Sins.Length; i++) {
        float y = -i * 13f;
        var c = SinColors[i];
        var glow = MakeMat(c * 0.65f, 1.8f);
        for (int j = 0; j < 10; j++) {
          float a = j * Mathf.PI * 2 / 10f;
          var p = new Vector3(Mathf.Cos(a) * 5.4f, y, Mathf.Sin(a) * 5.4f);
          var ring = Part(scene, PrimitiveType.Cube, Sins[i] + " vortex shard", p,
            new Vector3(1.35f, 0.22f, 0.32f), glow);
          ring.transform.rotation = Quaternion.Euler(0, -a * Mathf.Rad2Deg, 18);
          var orbit = ring.AddComponent<SinOrbit>();
          orbit.Set(new Vector3(0, y, 0), 5.4f, 0.42f + i * 0.055f, a, 0.8f);
        }
        for (int j = 0; j < 5; j++) {
          float a = (j + 0.5f) * Mathf.PI * 2 / 5f;
          var p = new Vector3(Mathf.Cos(a) * 7.4f, y + (j % 2 == 0 ? 2.1f : -2.1f), Mathf.Sin(a) * 7.4f);
          var type = i == 1 ? PrimitiveType.Cylinder : (i == 3 || i == 4 ? PrimitiveType.Sphere : PrimitiveType.Cube);
          var prop = Part(scene, type, Sins[i] + " debris", p, new Vector3(0.55f, 0.55f, 0.55f), glow);
          var orbit = prop.AddComponent<SinOrbit>();
          orbit.Set(new Vector3(0, y, 0), 7.4f, -0.65f - i * 0.07f, a, 1.6f);
        }
        BuildSinEmblem(i, y, glow);
        var label = new GameObject(Sins[i] + " title").AddComponent<TextMesh>();
        label.transform.SetParent(scene, false);
        label.transform.position = new Vector3(0, y + 2.4f, 7.2f);
        label.transform.rotation = Quaternion.Euler(0, 180, 0);
        label.text = Sins[i]; label.font = UIKit.F; label.fontSize = 72; label.characterSize = 0.045f;
        label.anchor = TextAnchor.MiddleCenter; label.alignment = TextAlignment.Center; label.color = c;
      }
      w.Atmosphere(new Color(0.003f, 0.001f, 0.006f), 0.008f,
        new Color(0.08f, 0.015f, 0.09f), new Color(0.02f, 0.005f, 0.03f),
        Color.black, Color.black, new Color(0.08f, 0.01f, 0.04f), new Color(0.8f, 0.04f, 0.12f),
        Vector3.down, 0.25f);
      var light = new GameObject("Vortex core light").AddComponent<Light>();
      light.transform.SetParent(scene, false); light.transform.position = new Vector3(0, -42, 0);
      light.type = LightType.Point; light.range = 70; light.intensity = 3; light.color = new Color(0.65f, 0.08f, 0.12f);
    }

    void BuildSinEmblem(int index, float y, Material glow) {
      // One unmistakable icon per sin makes the seven stages legible at a glance.
      switch (index) {
        case 0: { // Pride: a crown.
          for (int i = -2; i <= 2; i++) {
            var spike = Part(scene, PrimitiveType.Cylinder, "Pride crown point",
              new Vector3(i * 0.52f, y + 1.25f + (2 - Mathf.Abs(i)) * 0.24f, 5.8f),
              new Vector3(0.12f, 0.72f, 0.12f), glow);
            spike.transform.rotation = Quaternion.Euler(0, 0, -i * 12);
          }
          Part(scene, PrimitiveType.Cube, "Pride crown band", new Vector3(0, y + 0.72f, 5.8f),
            new Vector3(2.3f, 0.18f, 0.28f), glow);
          break;
        }
        case 1: { // Greed: a stack of coins.
          for (int i = 0; i < 5; i++) {
            var coin = Part(scene, PrimitiveType.Cylinder, "Greed coin",
              new Vector3(0, y + 0.2f + i * 0.22f, 5.8f),
              new Vector3(0.92f - i * 0.06f, 0.09f, 0.92f - i * 0.06f), glow);
            coin.transform.rotation = Quaternion.Euler(90, 0, 0);
          }
          break;
        }
        case 2: { // Lust: a symbolic rose-like cluster, not explicit imagery.
          for (int i = 0; i < 7; i++) {
            float a = i * Mathf.PI * 2 / 7f;
            Part(scene, PrimitiveType.Sphere, "Lust petal",
              new Vector3(Mathf.Cos(a) * 0.62f, y + 1.1f + Mathf.Sin(a) * 0.62f, 5.8f),
              new Vector3(0.5f, 0.5f, 0.22f), glow);
          }
          Part(scene, PrimitiveType.Sphere, "Lust heart", new Vector3(0, y + 1.1f, 5.65f),
            new Vector3(0.38f, 0.38f, 0.25f), glow);
          break;
        }
        case 3: { // Envy: two watching eyes.
          for (int i = -1; i <= 1; i += 2) {
            Part(scene, PrimitiveType.Sphere, "Envy eye", new Vector3(i * 0.52f, y + 1.2f, 5.8f),
              new Vector3(0.62f, 0.36f, 0.2f), glow);
            Part(scene, PrimitiveType.Sphere, "Envy pupil", new Vector3(i * 0.52f, y + 1.2f, 5.57f),
              new Vector3(0.16f, 0.22f, 0.08f), voidMat);
          }
          break;
        }
        case 4: { // Gluttony: a mouth that never closes.
          Part(scene, PrimitiveType.Sphere, "Gluttony mouth", new Vector3(0, y + 1.1f, 5.8f),
            new Vector3(1.55f, 0.78f, 0.18f), voidMat);
          for (int i = -3; i <= 3; i++) {
            Part(scene, PrimitiveType.Cube, "Gluttony tooth", new Vector3(i * 0.19f, y + 1.39f, 5.56f),
              new Vector3(0.13f, 0.24f, 0.1f), glow);
          }
          break;
        }
        case 5: { // Wrath: crossed blades.
          for (int i = -1; i <= 1; i += 2) {
            var blade = Part(scene, PrimitiveType.Cube, "Wrath blade", new Vector3(0, y + 1.1f, 5.8f),
              new Vector3(0.18f, 2.1f, 0.18f), glow);
            blade.transform.rotation = Quaternion.Euler(0, 0, i * 42);
          }
          break;
        }
        case 6: { // Sloth: a clock whose hands have stopped.
          var clock = Part(scene, PrimitiveType.Cylinder, "Sloth clock face", new Vector3(0, y + 1.2f, 5.9f),
            new Vector3(1.35f, 0.12f, 1.35f), glow);
          clock.transform.rotation = Quaternion.Euler(90, 0, 0);
          Part(scene, PrimitiveType.Cube, "Sloth clock hand", new Vector3(0, y + 1.55f, 5.72f),
            new Vector3(0.08f, 0.72f, 0.08f), voidMat);
          Part(scene, PrimitiveType.Cube, "Sloth clock hand", new Vector3(0.25f, y + 1.15f, 5.72f),
            new Vector3(0.55f, 0.08f, 0.08f), voidMat);
          break;
        }
      }
    }

    void BuildCoffin(World w) {
      UnityEngine.Object.Destroy(scene.gameObject);
      ClearSky(w);
      NewSceneRoot(w, "Burial Coffin");
      var wood = MakeMat(new Color(0.075f, 0.045f, 0.03f));
      var edge = MakeMat(new Color(0.18f, 0.11f, 0.07f));
      var nails = MakeMat(new Color(0.24f, 0.22f, 0.19f), 0.03f);
      var darkness = MakeMat(new Color(0.003f, 0.002f, 0.002f));
      w.Atmosphere(new Color(0.002f, 0.001f, 0.001f), 0.006f, Color.black,
        Color.black, Color.black, Color.black, Color.black, new Color(0.1f, 0.02f, 0.01f), Vector3.down, 0.05f);
      Part(scene, PrimitiveType.Cube, "Earth floor", new Vector3(0, -0.72f, 0), new Vector3(8, 0.2f, 8), darkness, true);
      Part(scene, PrimitiveType.Cube, "Coffin base", new Vector3(0, -0.48f, 0), new Vector3(1.55f, 0.16f, 2.45f), wood, true);
      Part(scene, PrimitiveType.Cube, "Coffin left", new Vector3(-0.78f, 0.35f, 0), new Vector3(0.14f, 1.7f, 2.55f), edge, true);
      Part(scene, PrimitiveType.Cube, "Coffin right", new Vector3(0.78f, 0.35f, 0), new Vector3(0.14f, 1.7f, 2.55f), edge, true);
      Part(scene, PrimitiveType.Cube, "Coffin foot", new Vector3(0, 0.35f, 1.28f), new Vector3(1.65f, 1.7f, 0.14f), edge, true);
      Part(scene, PrimitiveType.Cube, "Coffin head", new Vector3(0, 0.35f, -1.28f), new Vector3(1.65f, 1.7f, 0.14f), edge, true);
      var lid = Part(scene, PrimitiveType.Cube, "Coffin lid", new Vector3(0, 1.32f, 0), new Vector3(1.72f, 0.18f, 2.7f), wood, true);
      for (int i = 0; i < 8; i++) {
        float x = i % 2 == 0 ? -0.72f : 0.72f;
        float z = -1.0f + (i / 2) * 0.65f;
        Part(scene, PrimitiveType.Sphere, "Coffin nail", new Vector3(x, 1.42f, z), Vector3.one * 0.045f, nails);
      }
      Part(scene, PrimitiveType.Cube, "Lid seam", new Vector3(0, 1.22f, 0), new Vector3(1.5f, 0.025f, 2.5f), edge);
      Part(scene, PrimitiveType.Sphere, "Breath dust", new Vector3(0, 1.15f, 0.3f), new Vector3(0.06f, 0.06f, 0.06f), MakeMat(new Color(0.55f, 0.12f, 0.035f), 1.2f));
      var emberLight = new GameObject("Coffin ember light").AddComponent<Light>();
      emberLight.transform.SetParent(scene, false); emberLight.transform.position = new Vector3(0, 1.02f, 0.25f);
      emberLight.type = LightType.Point; emberLight.range = 2.4f; emberLight.intensity = 0.38f;
      emberLight.color = new Color(0.55f, 0.16f, 0.07f); emberLight.shadows = LightShadows.None;
      Sfx.Loop("amb1", 0.035f, scene);
    }
  }

  /// <summary>Moves a sin's debris around a descending spiral rather than spinning in place.</summary>
  public sealed class SinOrbit : MonoBehaviour {
    Vector3 center; float radius, speed, phase, vertical, age;
    public void Set(Vector3 c, float r, float s, float p, float v) {
      center = c; radius = r; speed = s; phase = p; vertical = v;
    }
    void Update() {
      age += Time.deltaTime;
      float a = phase + age * speed;
      transform.position = center + new Vector3(Mathf.Cos(a) * radius,
        Mathf.Sin(a * 0.72f) * vertical, Mathf.Sin(a) * radius);
      transform.Rotate(Vector3.one, Time.deltaTime * 45f, Space.Self);
    }
  }
}
