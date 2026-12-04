// Gradient sky dome: top / horizon / below, with a glow band. Unaffected by fog.
Shader "PureFear/Sky" {
  Properties { _Top ("Top", Color) = (0,0,0,1) _Mid ("Horizon", Color) = (0.2,0.03,0.01,1) _Bottom ("Below", Color) = (0,0,0,1) _Glow ("Glow", Color) = (0.6,0.1,0.02,1) _GlowDir ("Glow Dir", Vector) = (0,0,-1,0) }
  SubShader {
    Tags { "Queue"="Background" "RenderType"="Background" "RenderPipeline"="UniversalPipeline" }
    ZWrite Off Cull Front
    Pass {
      HLSLPROGRAM
      #pragma vertex vert
      #pragma fragment frag
      #pragma multi_compile_instancing
      #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
      CBUFFER_START(UnityPerMaterial) float4 _Top, _Mid, _Bottom, _Glow, _GlowDir; CBUFFER_END
      struct A { float4 pos : POSITION; UNITY_VERTEX_INPUT_INSTANCE_ID };
      struct V { float4 pos : SV_POSITION; float3 dir : TEXCOORD0; UNITY_VERTEX_OUTPUT_STEREO };
      V vert (A a) { V o; UNITY_SETUP_INSTANCE_ID(a); UNITY_INITIALIZE_VERTEX_OUTPUT_STEREO(o); o.pos = TransformObjectToHClip(a.pos.xyz); o.dir = a.pos.xyz; return o; }
      half4 frag (V i) : SV_Target {
        float3 d = normalize(i.dir); float y = d.y;
        float3 c = y > 0 ? lerp(_Mid.rgb, _Top.rgb, pow(saturate(y * 2.2), 0.6)) : lerp(_Mid.rgb, _Bottom.rgb, saturate(-y * 6));
        float g = pow(saturate(dot(d, normalize(_GlowDir.xyz))), 6) * saturate(1 - abs(y) * 3);
        c += _Glow.rgb * g;
        return half4(c, 1);
      }
      ENDHLSL
    }
  }
}
