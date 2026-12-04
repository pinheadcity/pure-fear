// Molten lake / river: procedural, slowly churning, self-lit, crust floating on it. Fogged.
Shader "PureFear/Lava" {
  Properties { _Speed ("Speed", Float) = 0.05 _Scale ("Scale", Float) = 0.12 _Bright ("Brightness", Float) = 1.6 _Hot ("Hot", Color) = (1,0.55,0.12,1) _Cool ("Crust", Color) = (0.05,0.01,0.005,1) }
  SubShader {
    Tags { "Queue"="Geometry" "RenderType"="Opaque" "RenderPipeline"="UniversalPipeline" }
    Pass {
      HLSLPROGRAM
      #pragma vertex vert
      #pragma fragment frag
      #pragma multi_compile_instancing
      #pragma multi_compile_fog
      #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
      CBUFFER_START(UnityPerMaterial) float _Speed, _Scale, _Bright; float4 _Hot, _Cool; CBUFFER_END
      struct A { float4 pos : POSITION; UNITY_VERTEX_INPUT_INSTANCE_ID };
      struct V { float4 pos : SV_POSITION; float3 w : TEXCOORD0; float fog : TEXCOORD1; UNITY_VERTEX_OUTPUT_STEREO };
      float h2(float2 p) { p = frac(p * float2(123.34, 456.21)); p += dot(p, p + 45.32); return frac(p.x * p.y); }
      float vn(float2 p) { float2 i = floor(p), f = frac(p); f = f * f * (3 - 2 * f); return lerp(lerp(h2(i), h2(i + float2(1,0)), f.x), lerp(h2(i + float2(0,1)), h2(i + float2(1,1)), f.x), f.y); }
      float fbm(float2 p) { float a = 0, w = 0.5; for (int k = 0; k < 5; k++) { a += w * vn(p); p = p * 2.03 + 17.1; w *= 0.5; } return a; }
      V vert (A a) { V o; UNITY_SETUP_INSTANCE_ID(a); UNITY_INITIALIZE_VERTEX_OUTPUT_STEREO(o);
        float3 w = TransformObjectToWorld(a.pos.xyz); float t = _Time.y * _Speed;
        w.y += (fbm(w.xz * 0.05 + t) - 0.5) * 0.5; o.w = w; o.pos = TransformWorldToHClip(w); o.fog = ComputeFogFactor(o.pos.z); return o; }
      half4 frag (V i) : SV_Target {
        float t = _Time.y * _Speed; float2 p = i.w.xz * _Scale;
        float2 q = float2(fbm(p + t), fbm(p + 5.2 - t * 0.7));
        float n = fbm(p + q * 1.8 + t * 0.3);
        float vein = 1 - saturate(abs(n - 0.5) * 6);              // glowing seams between crust plates
        float heat = saturate(pow(vein, 1.5) + smoothstep(0.62, 0.8, n) * 0.8);
        float3 c = lerp(_Cool.rgb, _Hot.rgb, heat) * (_Bright * (0.6 + heat));
        c += float3(1, 0.9, 0.5) * pow(heat, 6) * 2;
        c = MixFog(c, i.fog * 0.6 + 0.4);
        return half4(c, 1);
      }
      ENDHLSL
    }
  }
}
