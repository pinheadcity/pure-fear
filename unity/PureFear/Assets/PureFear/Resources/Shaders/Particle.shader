// Soft particles for fire, smoke, embers, ash and locusts. Blend set per material (additive or alpha).
Shader "PureFear/Particle" {
  Properties { _MainTex ("Texture", 2D) = "white" {} _Tint ("Tint", Color) = (1,1,1,1) [Enum(UnityEngine.Rendering.BlendMode)] _Src ("Src", Float) = 5 [Enum(UnityEngine.Rendering.BlendMode)] _Dst ("Dst", Float) = 10 _FogMul ("Fog", Float) = 1 }
  SubShader {
    Tags { "Queue"="Transparent" "RenderType"="Transparent" "RenderPipeline"="UniversalPipeline" "IgnoreProjector"="True" }
    ZWrite Off Cull Off Blend [_Src] [_Dst]
    Pass {
      HLSLPROGRAM
      #pragma vertex vert
      #pragma fragment frag
      #pragma multi_compile_instancing
      #pragma multi_compile_fog
      #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
      TEXTURE2D(_MainTex); SAMPLER(sampler_MainTex);
      CBUFFER_START(UnityPerMaterial) float4 _MainTex_ST; float4 _Tint; float _FogMul; float _Src; float _Dst; CBUFFER_END
      struct A { float4 pos : POSITION; float4 col : COLOR; float2 uv : TEXCOORD0; UNITY_VERTEX_INPUT_INSTANCE_ID };
      struct V { float4 pos : SV_POSITION; float4 col : COLOR; float2 uv : TEXCOORD0; float fog : TEXCOORD1; UNITY_VERTEX_OUTPUT_STEREO };
      V vert (A a) { V o; UNITY_SETUP_INSTANCE_ID(a); UNITY_INITIALIZE_VERTEX_OUTPUT_STEREO(o); o.pos = TransformObjectToHClip(a.pos.xyz); o.col = a.col * _Tint; o.uv = a.uv; o.fog = ComputeFogFactor(o.pos.z); return o; }
      half4 frag (V i) : SV_Target {
        half4 c = SAMPLE_TEXTURE2D(_MainTex, sampler_MainTex, i.uv) * i.col;
        // additive (dst = one) fades toward black in fog; alpha blending fogs its colour
        if (_Dst < 1.5) c.rgb *= lerp(1, i.fog, _FogMul); else c.rgb = MixFog(c.rgb, lerp(1, i.fog, _FogMul));
        return c;
      }
      ENDHLSL
    }
  }
}
