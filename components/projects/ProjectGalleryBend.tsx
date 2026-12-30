"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import gsap from "gsap";

const START_SCALE = 0.65;
const GSAP_START_SCALE = 0.9;

const BEND_STRENGTH = 0.58;
const DEPTH_STRENGTH = 1.25;
const MAX_DPR = 1.5;

const VERTEX_SHADER = `
  uniform float uBend;
  uniform float uWidth;
  uniform float uDepth;

  varying vec2 vUv;

  void main() {
    vUv = uv;

    vec3 p = position;

    float curvature =
      uBend * mix(0.55, 1.0, uv.y);

    if (curvature > 0.0001) {
      float angle = uv.x * curvature;

      p.x = -0.5 + sin(angle) / curvature;

      p.z =
        -(1.0 - cos(angle)) /
        curvature *
        uWidth *
        uDepth;
    }

    gl_Position =
      projectionMatrix *
      modelViewMatrix *
      vec4(p, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  uniform sampler2D uTexture;

  varying vec2 vUv;

  void main() {
    gl_FragColor = texture2D(uTexture, vUv);
    #include <colorspace_fragment>
  }
`;

export default function ProjectGalleryBend({ src }: { src: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvasElement = canvasRef.current;
    const wrapperElement = canvasElement?.parentElement;
    const imageElement = wrapperElement?.querySelector<HTMLImageElement>("img");

    if (!canvasElement || !wrapperElement || !imageElement) return;

    const canvas: HTMLCanvasElement = canvasElement;
    const wrapper: HTMLElement = wrapperElement;
    const image: HTMLImageElement = imageElement;

    if (wrapper.dataset.bendStatus === "fallback") return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      wrapper.dataset.bendStatus = "fallback";
      return;
    }

    wrapper.dataset.bendStatus = "pending";

    let renderer: THREE.WebGLRenderer;

    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
        // The canvas stays in the gallery after its ticker has stopped.
        preserveDrawingBuffer: true,
      });
    } catch {
      wrapper.dataset.bendStatus = "fallback";
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_DPR));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 20000);
    const geometry = new THREE.PlaneGeometry(1, 1, 48, 24);

    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      toneMapped: false,
      uniforms: {
        uTexture: { value: null },
        uBend: { value: 0 },
        uWidth: { value: 1 },
        uDepth: { value: DEPTH_STRENGTH },
      },
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    scene.add(mesh);

    const originalOpacity = image.style.opacity;

    let disposed = false;
    let ready = false;
    let finished = false;
    let visible = false;
    let ticking = false;

    let width = 0;
    let height = 0;
    let canvasWidth = 0;
    let canvasHeight = 0;

    let texture: THREE.Texture | null = null;

    canvas.style.visibility = "hidden";

    const readOpacity = () =>
      THREE.MathUtils.clamp(Number(wrapper.style.opacity || "1"), 0, 1);

    const measure = () => {
      width = wrapper.clientWidth;
      height = wrapper.clientHeight;

      const nextWidth = canvas.clientWidth;
      const nextHeight = canvas.clientHeight;

      if (!nextWidth || !nextHeight) return;

      if (nextWidth === canvasWidth && nextHeight === canvasHeight) {
        return;
      }

      canvasWidth = nextWidth;
      canvasHeight = nextHeight;

      renderer.setSize(canvasWidth, canvasHeight, false);
      camera.aspect = canvasWidth / canvasHeight;

      camera.position.z =
        canvasHeight / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));

      camera.updateProjectionMatrix();
    };

    const stopTicker = () => {
      if (!ticking) return;

      gsap.ticker.remove(draw);
      ticking = false;
    };

    const dispose = () => {
      if (disposed) return;

      disposed = true;
      stopTicker();
      observer.disconnect();
      statusObserver.disconnect();
      canvas.removeEventListener("webglcontextlost", fallback);

      canvas.style.visibility = "hidden";
      image.style.opacity = originalOpacity;

      texture?.dispose();
      material.dispose();
      geometry.dispose();
      scene.clear();
      renderer.dispose();
    };

    function fallback() {
      if (disposed) return;

      wrapper.dataset.bendStatus = "fallback";
      dispose();
    }

    function draw() {
      if (disposed || !ready) return;

      if (wrapper.dataset.bendStatus === "fallback") {
        dispose();
        return;
      }

      if (!width || !height || !canvasWidth || !canvasHeight) return;

      const opacity = readOpacity();

      // Never replace a DOM image after a fallback reveal has started.
      if (!visible && opacity > 0.08) {
        fallback();
        return;
      }

      const wrapperScale = Math.max(
        0.001,
        Number(gsap.getProperty(wrapper, "scaleX")) || 1,
      );

      const progress = finished
        ? 1
        : THREE.MathUtils.clamp(
            (wrapperScale - GSAP_START_SCALE) / (1 - GSAP_START_SCALE),
            0,
            1,
          );

      const visualScale = THREE.MathUtils.lerp(START_SCALE, 1, progress);
      const localScale = visualScale / wrapperScale;

      const bend = BEND_STRENGTH * Math.pow(1 - progress, 0.45);

      const meshWidth = width * localScale;
      const meshHeight = height * localScale;

      mesh.scale.set(meshWidth, meshHeight, 1);

      material.uniforms.uWidth.value = meshWidth;
      material.uniforms.uBend.value = bend;

      if (finished || opacity >= 0.9999) {
        finished = true;
        mesh.scale.set(width, height, 1);
        material.uniforms.uWidth.value = width;
        material.uniforms.uBend.value = 0;
      }

      try {
        renderer.render(scene, camera);

        if (renderer.getContext().isContextLost()) {
          fallback();
          return;
        }
      } catch {
        fallback();
        return;
      }

      if (!visible) {
        // The source image is decoded and the first WebGL frame is drawn.
        // Only now hide the DOM image and release the gallery reveal.
        canvas.style.visibility = "visible";
        image.style.opacity = "0";

        visible = true;
        wrapper.dataset.bendStatus = "ready";
      }

      if (finished) {
        stopTicker();
      }
    }

    const observer = new ResizeObserver(() => {
      if (disposed) return;

      measure();

      if (ready && finished) {
        draw();
      }
    });

    const statusObserver = new MutationObserver(() => {
      if (wrapper.dataset.bendStatus === "fallback") {
        dispose();
      }
    });

    statusObserver.observe(wrapper, {
      attributes: true,
      attributeFilter: ["data-bend-status"],
    });

    observer.observe(wrapper);
    measure();

    canvas.addEventListener("webglcontextlost", fallback);

    const prepare = async () => {
      // Decode the same HTML image that maintains the gallery layout.
      // No second TextureLoader request or placeholder aspect ratio.
      try {
        await image.decode();
      } catch {
        fallback();
        return;
      }

      if (disposed) return;

      if (
        wrapper.dataset.bendStatus === "fallback" ||
        !image.complete ||
        !image.naturalWidth ||
        !image.naturalHeight ||
        !image.crossOrigin ||
        readOpacity() > 0.08
      ) {
        fallback();
        return;
      }

      measure();

      texture = new THREE.Texture(image);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.generateMipmaps = false;
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.needsUpdate = true;

      material.uniforms.uTexture.value = texture;

      try {
        // Upload and compile before starting the visible image animation.
        renderer.initTexture(texture);
        renderer.compile(scene, camera);
      } catch {
        fallback();
        return;
      }

      if (disposed) return;

      ready = true;
      draw();

      if (!disposed && !finished) {
        ticking = true;
        gsap.ticker.add(draw);
      }
    };

    void prepare();

    return dispose;
  }, [src]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute block"
      style={{
        left: "-10%",
        top: "-10%",
        width: "120%",
        height: "120%",
        visibility: "hidden",
      }}
    />
  );
}
