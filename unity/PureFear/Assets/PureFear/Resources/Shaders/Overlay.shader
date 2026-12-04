// Full-view fade: a quad in front of the eyes, drawn last, through everything.
Shader "PureFear/Overlay" {
  Properties { _Color ("Color", Color) = (0,0,0,1) }
  SubShader {
    Tags { "Queue"="Overlay+10" "RenderType"="Transparent" "RenderPipeline"="UniversalPipeline" "IgnoreProjector"="True" }
    ZTest Always ZWrite Off Cull Off Blend SrcAlpha OneMinusSrcAlpha
    Pass {
      HLSLPROGRAM
      #pragma vertex vert
      #pragma fragment frag
      #pragma multi_compile_instancing
      #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
      CBUFFER_START(UnityPerMaterial) float4 _Color; CBUFFER_END
      struct A { float4 pos : POSITION; UNITY_VERTEX_INPUT_INSTANCE_ID };
      struct V { float4 pos : SV_POSITION; UNITY_VERTEX_OUTPUT_STEREO };
      V vert (A a) { V o; UNITY_SETUP_INSTANCE_ID(a); UNITY_INITIALIZE_VERTEX_OUTPUT_STEREO(o); o.pos = TransformObjectToHClip(a.pos.xyz); return o; }
      half4 frag (V i) : SV_Target { return _Color; }
      ENDHLSL
    }
  }
}
