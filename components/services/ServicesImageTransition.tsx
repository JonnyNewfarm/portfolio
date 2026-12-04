"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useTexture, useVideoTexture } from "@react-three/drei";
import * as THREE from "three";

const IMAGE_WIDTH = 440;
const MORPH_SMOOTHING = 7;
const MORPH_STRENGTH = 0.2;
const IMAGE_HEIGHT_FACTOR = 1;

const IMAGES = ["/services_1.jpg", "/services_2.jpg"];
const VIDEO_SRC = "/work/services-3.mp4";

type Props = {
  progressRef: { current: number };
  visible: boolean;
};

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = `
  uniform sampler2D uTexture;
  uniform sampler2D uNextTexture;
  uniform float uMorph;
  uniform float uTime;
  uniform float uStrength;
  uniform bool uFromVideo;
  uniform bool uToVideo;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }
  vec4 sampleFrom(vec2 uv) {
    vec4 color = texture2D(uTexture, uv);
    return uFromVideo ? sRGBTransferEOTF(color) : color;
  }
  vec4 sampleTo(vec2 uv) {
    vec4 color = texture2D(uNextTexture, uv);
    return uToVideo ? sRGBTransferEOTF(color) : color;
  }
  void main() {
    float p = clamp(uMorph, 0.0, 1.0);
    if (p <= 0.0001) {
      gl_FragColor = sampleFrom(vUv);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      return;
    }
    if (p >= 0.9999) {
      gl_FragColor = sampleTo(vUv);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      return;
    }
    vec2 flow = vec2(
      noise(vUv * vec2(3.0, 4.5) + vec2(uTime * 0.08, -p)) - 0.5,
      noise(vUv * vec2(4.2, 3.1) + vec2(p, uTime * 0.06)) - 0.5
    );
    flow += vec2(
      sin(vUv.y * 12.0 + vUv.x * 3.0 - p * 3.14159265),
      cos(vUv.x * 9.0 - vUv.y * 4.0 + p * 3.14159265)
    ) * 0.22;
    vec2 fromUv = clamp(vUv + flow * uStrength * p, 0.002, 0.998);
    vec2 toUv = clamp(vUv - flow * uStrength * (1.0 - p), 0.002, 0.998);
    vec4 fromColor = sampleFrom(fromUv);
    vec4 toColor = sampleTo(toUv);
    float reveal = smoothstep(0.0, 1.0, p);
    gl_FragColor = mix(fromColor, toColor, reveal);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function getAspect(texture: THREE.Texture) {
  const image = texture.image as
    | {
        width?: number;
        height?: number;
        naturalWidth?: number;
        naturalHeight?: number;
        videoWidth?: number;
        videoHeight?: number;
      }
    | undefined;
  if (!image) return 1;
  const width = image.videoWidth || image.naturalWidth || image.width || 1;
  const height = image.videoHeight || image.naturalHeight || image.height || 1;
  return width / height;
}

function MorphPlane({ progressRef, visible }: Props) {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const { viewport } = useThree();
  const images = useTexture(IMAGES);
  const videoTexture = useVideoTexture(VIDEO_SRC, {
    muted: true,
    loop: true,
    playsInline: true,
    start: false,
  });
  const textures = useMemo(
    () => [images[0], images[1], videoTexture],
    [images, videoTexture],
  );
  const uniforms = useMemo(
    () => ({
      uTexture: { value: textures[0] },
      uNextTexture: { value: textures[1] },
      uMorph: { value: 0 },
      uTime: { value: 0 },
      uStrength: { value: MORPH_STRENGTH },
      uFromVideo: { value: false },
      uToVideo: { value: false },
    }),
    [textures],
  );
  const smoothProgress = useRef(0);
  const videoPlaying = useRef(false);

  useEffect(() => {
    textures.forEach((texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.needsUpdate = true;
    });
    const video = videoTexture.image as HTMLVideoElement;
    const onError = () =>
      console.error("Services video:", VIDEO_SRC, video.error);
    video.addEventListener("error", onError);
    return () => {
      video.removeEventListener("error", onError);
      video.pause();
      videoPlaying.current = false;
    };
  }, [textures, videoTexture]);

  useEffect(() => {
    if (!visible) {
      (videoTexture.image as HTMLVideoElement).pause();
      videoPlaying.current = false;
    }
  }, [visible, videoTexture]);

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    const material = materialRef.current;
    if (!mesh || !material) return;

    const dt = Math.min(delta, 0.05);
    const target = THREE.MathUtils.clamp(
      progressRef.current,
      0,
      textures.length - 1,
    );
    smoothProgress.current = THREE.MathUtils.damp(
      smoothProgress.current,
      target,
      MORPH_SMOOTHING,
      dt,
    );
    if (Math.abs(smoothProgress.current - target) < 0.0001)
      smoothProgress.current = target;

    const progress = smoothProgress.current;
    const fromIndex = Math.min(Math.floor(progress), textures.length - 1);
    const toIndex = Math.min(fromIndex + 1, textures.length - 1);
    const morph = THREE.MathUtils.clamp(progress - fromIndex, 0, 1);
    const fromTexture = textures[fromIndex];
    const toTexture = textures[toIndex];

    // Use the real video texture as the third media — no image fallback.
    const u = material.uniforms;
    u.uTexture.value = fromTexture;
    u.uNextTexture.value = toTexture;
    u.uMorph.value = morph;
    u.uTime.value += dt;
    u.uFromVideo.value = fromTexture === videoTexture;
    u.uToVideo.value = toTexture === videoTexture;

    const maxWidth = viewport.width;
    const maxHeight = viewport.height * IMAGE_HEIGHT_FACTOR;
    function getSize(aspect: number) {
      const width = Math.min(maxWidth, maxHeight * aspect);
      return { width, height: width / aspect };
    }
    const fromSize = getSize(getAspect(fromTexture));
    const toSize = getSize(getAspect(toTexture));
    const sizeProgress = THREE.MathUtils.smoothstep(morph, 0, 1);
    mesh.scale.set(
      THREE.MathUtils.lerp(fromSize.width, toSize.width, sizeProgress),
      THREE.MathUtils.lerp(fromSize.height, toSize.height, sizeProgress),
      1,
    );

    // Keep the actual plane anchored bottom-left regardless of aspect ratio.
    mesh.position.set(
      -viewport.width / 2 + mesh.scale.x / 2,
      -viewport.height / 2 + mesh.scale.y / 2,
      0,
    );

    // Begin playback before the video morph, and keep playing at progress 2.
    const shouldPlay = visible && (target > 0.85 || progress > 0.85);
    if (shouldPlay !== videoPlaying.current) {
      videoPlaying.current = shouldPlay;
      const video = videoTexture.image as HTMLVideoElement;
      if (shouldPlay)
        video
          .play()
          .catch((error) => console.warn("Services video playback:", error));
      else video.pause();
    }
  });

  return (
    <mesh ref={meshRef}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        side={THREE.DoubleSide}
        toneMapped={false}
        depthWrite={false}
      />
    </mesh>
  );
}

export default function ServicesImageTransition({
  progressRef,
  visible,
}: Props) {
  return (
    <div
      className="relative h-[clamp(145px,19vw,300px)] w-full"
      style={{ maxWidth: IMAGE_WIDTH }}
    >
      <Canvas
        flat
        orthographic
        camera={{ position: [0, 0, 5], zoom: 100 }}
        dpr={[1, 1.5]}
        frameloop={visible ? "always" : "never"}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        }}
        style={{ display: "block", pointerEvents: "none" }}
      >
        <Suspense fallback={null}>
          <MorphPlane progressRef={progressRef} visible={visible} />
        </Suspense>
      </Canvas>
    </div>
  );
}
