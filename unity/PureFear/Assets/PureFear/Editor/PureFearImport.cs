using UnityEditor;
using UnityEngine;

namespace PureFear.EditorTools {
  // Import rules: the cast and the move library are humanoid; the moves loop where they should and never drift;
  // normal maps are normal maps.
  public class PureFearImport : AssetPostprocessor {
    void OnPreprocessModel() {
      var mi = (ModelImporter)assetImporter; string p = assetPath.Replace('\\', '/');
      if (p.Contains("/Resources/Cast/") || p.Contains("/Resources/Anim/")) {
        mi.animationType = ModelImporterAnimationType.Human; mi.avatarSetup = ModelImporterAvatarSetup.CreateFromThisModel;
        mi.materialImportMode = ModelImporterMaterialImportMode.ImportViaMaterialDescription; mi.importAnimation = p.Contains("/Anim/");
        mi.useFileUnits = true; mi.importBlendShapes = false;
      }
      if (p.Contains("/Resources/Env/")) { mi.animationType = ModelImporterAnimationType.None; mi.importAnimation = false; mi.isReadable = false; mi.meshCompression = ModelImporterMeshCompression.Medium; }
    }
    void OnPreprocessAnimation() {
      var mi = (ModelImporter)assetImporter; if (!assetPath.Contains("/Resources/Anim/")) return;
      var clips = mi.defaultClipAnimations; if (clips == null || clips.Length == 0) return;
      foreach (var c in clips) {
        string n = Short(c.name); c.name = n;
        c.loopTime = n != "agree" && n != "headShake"; c.lockRootRotation = true; c.lockRootHeightY = true; c.lockRootPositionXZ = true;
        c.keepOriginalOrientation = true; c.keepOriginalPositionY = true; c.keepOriginalPositionXZ = true;
      }
      mi.clipAnimations = clips;
    }
    public static string Short(string n) { int i = n.LastIndexOf('|'); return i >= 0 ? n.Substring(i + 1) : n; }
    void OnPreprocessTexture() {
      var ti = (TextureImporter)assetImporter; string p = assetPath.ToLowerInvariant();
      if (p.EndsWith("_n.jpg") || p.Contains("nor_gl") || p.Contains("_normal")) ti.textureType = TextureImporterType.NormalMap;
      ti.maxTextureSize = Mathf.Min(ti.maxTextureSize, 1024);
      ti.SetPlatformTextureSettings(new TextureImporterPlatformSettings { name = "Android", overridden = true, maxTextureSize = 1024, format = TextureImporterFormat.ASTC_6x6 });
    }
  }
}
