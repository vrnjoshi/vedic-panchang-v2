'use client';
import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { CameraViewPreset, PanchangData } from '../types';
import { VEDIC_NAKSHATRAS } from '../data/nakshatras';
import { TourChapterId } from '../data/tourChapters';
import { useLanguage } from '../context/LanguageContext';
import { SpaceTheme, useTheme } from '../context/ThemeContext';
import { createGoldenVimana, VimanaRig } from '../utils/vimanaBuilder';

export interface TourVisualState {
  active: boolean;
  chapterId: TourChapterId;
  chapterIndex: number;
  chapterProgress: number;
  chaseStartMoonDeg: number;
  chaseStartSunDeg: number;
}

interface CelestialCanvasProps {
  panchang: PanchangData;
  offsetDays?: number;
  cameraPreset?: CameraViewPreset;
  onCameraPresetChange?: (preset: CameraViewPreset) => void;
  selectedNakshatraIndex?: number | null;
  onSelectNakshatra?: (index: number | null) => void;
  tourState?: TourVisualState;
}

const ORBIT_RADIUS_SUN = 15;
const ORBIT_RADIUS_MOON = 5.4;
const NAKSHATRA_RING_RADIUS = ORBIT_RADIUS_SUN + 2.8;

const SKY_VERTEX_SHADER = `
  varying vec3 vWorldDir;
  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const SKY_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform float uThemeMix;
  varying vec3 vWorldDir;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.04 + vec3(0.17, 0.23, 0.11);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float yAbs = abs(dir.y);
    float horizonFactor = pow(1.0 - yAbs, 2.2);

    // Dark Mode: Deep Midnight Cosmos + Galactic Nebula Wisps
    vec3 darkZenith = vec3(0.014, 0.024, 0.065);
    vec3 darkHorizon = vec3(0.055, 0.088, 0.195);
    vec3 darkBase = mix(darkZenith, darkHorizon, horizonFactor);

    float band = exp(-pow((dir.y * 1.3 + dir.x * 0.45), 2.0) * 3.5);
    float n1 = fbm(dir * 2.6 + vec3(uTime * 0.008, 0.0, 0.0));
    float n2 = fbm(dir * 5.2 - vec3(0.0, uTime * 0.005, 0.0));
    vec3 nebulaIndigo = vec3(0.18, 0.22, 0.52) * band * smoothstep(0.38, 0.85, n1) * 0.52;
    vec3 nebulaAmber = vec3(0.45, 0.24, 0.12) * band * smoothstep(0.55, 0.92, n2) * 0.22;
    vec3 darkSky = darkBase + nebulaIndigo + nebulaAmber;

    // Light Mode: Solar Observatory Cerulean Sky Dome
    vec3 lightZenith = vec3(0.18, 0.38, 0.72);
    vec3 lightMid = vec3(0.42, 0.64, 0.88);
    vec3 lightHorizon = vec3(0.72, 0.85, 0.96);
    vec3 lightBase = mix(lightZenith, lightMid, smoothstep(0.85, 0.2, yAbs));
    lightBase = mix(lightBase, lightHorizon, horizonFactor);
    float cloudWisp = smoothstep(0.45, 0.85, n1) * 0.05;
    vec3 solarEclipticGlow = vec3(0.99, 0.88, 0.68) * pow(1.0 - yAbs, 4.0) * 0.16;
    vec3 lightSky = lightBase + vec3(cloudWisp) + solarEclipticGlow;

    vec3 finalColor = mix(darkSky, lightSky, clamp(uThemeMix, 0.0, 1.0));
    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

const ATMOSPHERE_VERTEX_SHADER = `
  varying vec3 vNormal;
  varying vec3 vViewPosition;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPosition = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const ATMOSPHERE_FRAGMENT_SHADER = `
  uniform float uThemeMix;
  varying vec3 vNormal;
  varying vec3 vViewPosition;
  void main() {
    vec3 viewDir = normalize(vViewPosition);
    float fresnel = pow(1.0 - max(dot(viewDir, vNormal), 0.0), 2.8);
    vec3 darkRim = vec3(0.22, 0.74, 0.97);
    vec3 lightRim = vec3(0.08, 0.52, 0.88);
    vec3 col = mix(darkRim, lightRim, uThemeMix);
    float alpha = fresnel * mix(0.68, 0.45, uThemeMix);
    gl_FragColor = vec4(col, alpha);
  }
`;

export const CelestialCanvas: React.FC<CelestialCanvasProps> = ({
  panchang,
  offsetDays = 0,
  cameraPreset = 'free',
  onCameraPresetChange,
  selectedNakshatraIndex = null,
  onSelectNakshatra,
  tourState,
}) => {
  const { language } = useLanguage();
  const { theme } = useTheme();

  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const composerRef = useRef<EffectComposer | null>(null);
  const bloomPassRef = useRef<UnrealBloomPass | null>(null);

  // Latest state refs for animation loop without re-initializing WebGL
  const themeRef = useRef<SpaceTheme>(theme);
  const themeMixRef = useRef<number>(theme === 'light' ? 1 : 0);
  const languageRef = useRef(language);
  const panchangRef = useRef(panchang);
  const cameraPresetRef = useRef<CameraViewPreset>(cameraPreset);
  const onCameraPresetChangeRef = useRef(onCameraPresetChange);
  const onSelectNakshatraRef = useRef(onSelectNakshatra);
  const selectedNakshatraRef = useRef<number | null>(selectedNakshatraIndex);
  const tourStateRef = useRef<TourVisualState | undefined>(tourState);

  useEffect(() => {
    tourStateRef.current = tourState;
  }, [tourState]);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  useEffect(() => {
    panchangRef.current = panchang;
  }, [panchang]);

  useEffect(() => {
    cameraPresetRef.current = cameraPreset;
  }, [cameraPreset]);

  useEffect(() => {
    onCameraPresetChangeRef.current = onCameraPresetChange;
  }, [onCameraPresetChange]);

  useEffect(() => {
    onSelectNakshatraRef.current = onSelectNakshatra;
  }, [onSelectNakshatra]);

  useEffect(() => {
    selectedNakshatraRef.current = selectedNakshatraIndex;
  }, [selectedNakshatraIndex]);

  // Celestial Objects & Lights
  const skyUniformsRef = useRef<{ uTime: { value: number }; uThemeMix: { value: number } } | null>(null);
  const atmosphereUniformsRef = useRef<{ uThemeMix: { value: number } } | null>(null);
  const ambientLightRef = useRef<THREE.AmbientLight | null>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight | null>(null);

  const earthTiltGroupRef = useRef<THREE.Group | null>(null);
  const earthMeshRef = useRef<THREE.Mesh | null>(null);
  const earthCloudsRef = useRef<THREE.Mesh | null>(null);
  const sunGroupRef = useRef<THREE.Group | null>(null);
  const sunMeshRef = useRef<THREE.Mesh | null>(null);
  const sunProminence1Ref = useRef<THREE.Sprite | null>(null);
  const sunProminence2Ref = useRef<THREE.Sprite | null>(null);
  const sunGlowRef = useRef<THREE.Sprite | null>(null);
  const sunGlowDarkTexRef = useRef<THREE.CanvasTexture | null>(null);
  const sunGlowLightTexRef = useRef<THREE.CanvasTexture | null>(null);
  const sunPointLightRef = useRef<THREE.PointLight | null>(null);
  const sunlightRef = useRef<THREE.DirectionalLight | null>(null);
  const moonMeshRef = useRef<THREE.Mesh | null>(null);
  const moonTrailRef = useRef<THREE.Line | null>(null);
  const tithiSectorRef = useRef<THREE.Mesh | null>(null);
  const starMatRef = useRef<THREE.PointsMaterial | null>(null);
  const astrolabeLinesRef = useRef<THREE.LineSegments | null>(null);

  // Tour 3D Props (Golden Vimana + Manim-style animated overlays)
  const vimanaRigRef = useRef<VimanaRig | null>(null);
  const tourSlicesRef = useRef<THREE.LineSegments | null>(null);
  const tourStartFlagRef = useRef<THREE.Group | null>(null);
  const tourGapArcRef = useRef<THREE.Line | null>(null);

  // Rings & Orbit lines
  const nakshatraRingLineRef = useRef<THREE.Line | null>(null);
  const nakshatraTicksRef = useRef<{ line: THREE.Line; major: boolean }[]>([]);
  const sunOrbitLineRef = useRef<THREE.Line | null>(null);
  const moonOrbitLineRef = useRef<THREE.Line | null>(null);

  // Nakshatra sprites + dual-cached textures
  const nakshatraSpritesRef = useRef<THREE.Sprite[]>([]);
  const nakshatraTexturesRef = useRef<{ dark: THREE.CanvasTexture[]; light: THREE.CanvasTexture[] }>({
    dark: [],
    light: [],
  });

  // Visual Sightline & Active Nakshatra Indicators
  const sightlineBeamRef = useRef<THREE.Line | null>(null);
  const activeSectorArcRef = useRef<THREE.Line | null>(null);
  const activeSectorBoundariesRef = useRef<THREE.LineSegments | null>(null);
  const activeNakshatraBeaconRef = useRef<THREE.Sprite | null>(null);
  const sightlineLabelRef = useRef<THREE.Sprite | null>(null);
  const sightlineLabelCacheRef = useRef<Record<string, THREE.CanvasTexture>>({});

  // Interaction state
  const isDraggingRef = useRef(false);
  const pointerDownPosRef = useRef({ x: 0, y: 0 });
  const previousPointerPosRef = useRef({ x: 0, y: 0 });
  const rotationVelocityRef = useRef({ x: 0, y: 0 });
  const targetSceneRotationRef = useRef({ x: 0.35, y: -0.4 });
  const targetCameraPosRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 16, 26));
  const defaultDistanceRef = useRef<number>(26);
  const defaultCamYRef = useRef<number>(16);

  // Solar Corona Halo Textures (Dark & Light)
  const createSunGlowTexture = (mode: SpaceTheme) => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, 256, 256);

    const grd = ctx.createRadialGradient(128, 128, 22, 128, 128, 128);
    if (mode === 'dark') {
      grd.addColorStop(0, 'rgba(255, 245, 215, 1)');
      grd.addColorStop(0.25, 'rgba(249, 115, 22, 0.9)');
      grd.addColorStop(0.55, 'rgba(220, 38, 38, 0.45)');
      grd.addColorStop(0.8, 'rgba(153, 27, 27, 0.12)');
      grd.addColorStop(1, 'rgba(0, 0, 0, 0)');
    } else {
      grd.addColorStop(0, 'rgba(255, 247, 200, 1)');
      grd.addColorStop(0.24, 'rgba(249, 115, 22, 0.88)');
      grd.addColorStop(0.52, 'rgba(234, 88, 12, 0.48)');
      grd.addColorStop(0.78, 'rgba(217, 119, 6, 0.16)');
      grd.addColorStop(1, 'rgba(217, 119, 6, 0)');
    }
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, 256, 256);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  // Pulsing Target Beacon Halo for Active Nakshatra
  const createActiveBeaconTexture = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, 256, 256);

    const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 120);
    grad.addColorStop(0, 'rgba(251, 191, 36, 0.85)');
    grad.addColorStop(0.4, 'rgba(245, 158, 11, 0.45)');
    grad.addColorStop(0.8, 'rgba(217, 119, 6, 0.15)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(128, 128, 120, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(128, 128, 112, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(245, 158, 11, 0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(128, 8);
    ctx.lineTo(128, 248);
    ctx.moveTo(8, 128);
    ctx.lineTo(248, 128);
    ctx.stroke();

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
  };

  // 3D Floating Label along the Earth -> Moon sightline (cached per lang+theme)
  const getSightlineLabelTexture = (lang: 'hi' | 'en', mode: SpaceTheme) => {
    const key = `${lang}-${mode}`;
    if (sightlineLabelCacheRef.current[key]) {
      return sightlineLabelCacheRef.current[key];
    }

    const canvas = document.createElement('canvas');
    canvas.width = 440;
    canvas.height = 80;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, 440, 80);

    ctx.fillStyle = mode === 'dark' ? 'rgba(2, 6, 23, 0.92)' : 'rgba(255, 255, 255, 0.98)';
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(10, 10, 420, 60, 20);
    } else {
      ctx.rect(10, 10, 420, 60);
    }
    ctx.fill();
    ctx.strokeStyle = mode === 'dark' ? 'rgba(56, 189, 248, 0.8)' : '#0284c7';
    ctx.lineWidth = mode === 'dark' ? 3.5 : 4.5;
    ctx.stroke();

    ctx.font = 'bold 25px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = mode === 'dark' ? '#38bdf8' : '#0f172a';
    ctx.textAlign = 'center';
    ctx.fillText(
      lang === 'hi' ? 'दृष्टि रेखा (पृथ्वी ➔ चन्द्र ➔ नक्षत्र)' : 'Lunar Sightline (Earth ➔ Moon)',
      220,
      49
    );

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    sightlineLabelCacheRef.current[key] = texture;
    return texture;
  };

  // Vedic Nakshatra Badge Texture (dark cosmic medallion OR light ivory astrolabe medallion)
  const createNakshatraBadgeTexture = (
    index: number,
    emoji: string,
    hindiName: string,
    englishName: string,
    mode: SpaceTheme
  ) => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, 512, 512);

    const bgGrad = ctx.createRadialGradient(256, 256, 40, 256, 256, 240);
    if (mode === 'dark') {
      bgGrad.addColorStop(0, 'rgba(26, 22, 68, 0.98)');
      bgGrad.addColorStop(0.7, 'rgba(15, 23, 42, 0.96)');
      bgGrad.addColorStop(1, 'rgba(217, 119, 6, 0.92)');
    } else {
      bgGrad.addColorStop(0, '#ffffff');
      bgGrad.addColorStop(0.74, '#fef3c7');
      bgGrad.addColorStop(1, '#f59e0b');
    }

    ctx.fillStyle = bgGrad;
    ctx.beginPath();
    ctx.arc(256, 256, 240, 0, Math.PI * 2);
    ctx.fill();

    // Outer metallic boundary ring
    ctx.strokeStyle = mode === 'dark' ? '#fbbf24' : '#78350f';
    ctx.lineWidth = mode === 'dark' ? 10 : 15;
    ctx.beginPath();
    ctx.arc(256, 256, 234, 0, Math.PI * 2);
    ctx.stroke();

    // Inner subtle ring
    ctx.strokeStyle = mode === 'dark' ? 'rgba(254, 240, 138, 0.6)' : 'rgba(180, 83, 9, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(256, 256, 222, 0, Math.PI * 2);
    ctx.stroke();

    // Illuminated backdrop disc behind emoji
    const iconDiscGrad = ctx.createRadialGradient(256, 172, 10, 256, 172, 115);
    if (mode === 'dark') {
      iconDiscGrad.addColorStop(0, 'rgba(255, 255, 255, 0.45)');
      iconDiscGrad.addColorStop(0.5, 'rgba(251, 191, 36, 0.3)');
      iconDiscGrad.addColorStop(0.85, 'rgba(129, 140, 248, 0.2)');
      iconDiscGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    } else {
      iconDiscGrad.addColorStop(0, 'rgba(251, 191, 36, 0.32)');
      iconDiscGrad.addColorStop(0.6, 'rgba(14, 165, 233, 0.14)');
      iconDiscGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    }
    ctx.fillStyle = iconDiscGrad;
    ctx.beginPath();
    ctx.arc(256, 172, 115, 0, Math.PI * 2);
    ctx.fill();

    const formattedEmoji = emoji.includes('\uFE0F') ? emoji : `${emoji}\uFE0F`;

    ctx.save();
    ctx.font = '135px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = mode === 'dark' ? '#ffffff' : '#0f172a';
    ctx.shadowColor = mode === 'dark' ? 'rgba(0, 0, 0, 0.95)' : 'rgba(180, 83, 9, 0.28)';
    ctx.shadowBlur = mode === 'dark' ? 14 : 8;

    const emojiMetrics = ctx.measureText(formattedEmoji);
    const emojiAscent = emojiMetrics.actualBoundingBoxAscent || 95;
    const emojiDescent = emojiMetrics.actualBoundingBoxDescent || 25;
    const emojiCenterY = 172 + (emojiAscent - emojiDescent) / 2;
    ctx.fillText(formattedEmoji, 256, emojiCenterY);
    ctx.restore();

    // Devanagari Hindi Name
    ctx.save();
    ctx.font = `${mode === 'dark' ? 'bold 64px' : '800 72px'} -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    ctx.fillStyle = mode === 'dark' ? '#fef08a' : '#090d16';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    if (mode === 'dark') {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
      ctx.shadowBlur = 10;
    }
    const hindiMetrics = ctx.measureText(hindiName);
    const hindiAscent = hindiMetrics.actualBoundingBoxAscent || 44;
    const hindiDescent = hindiMetrics.actualBoundingBoxDescent || 12;
    const hindiCenterY = 318 + (hindiAscent - hindiDescent) / 2;
    ctx.fillText(hindiName, 256, hindiCenterY);
    ctx.restore();

    // English Name & Lunar Mansion Number
    ctx.save();
    ctx.font = `${mode === 'dark' ? '700 44px' : '800 50px'} -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    ctx.fillStyle = mode === 'dark' ? '#ffffff' : '#1e1b4b';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    if (mode === 'dark') {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
      ctx.shadowBlur = 8;
    }
    const englishLabel = `${index + 1}. ${englishName}`;
    const engMetrics = ctx.measureText(englishLabel);
    const engAscent = engMetrics.actualBoundingBoxAscent || 32;
    const engDescent = engMetrics.actualBoundingBoxDescent || 10;
    const engCenterY = 396 + (engAscent - engDescent) / 2;
    ctx.fillText(englishLabel, 256, engCenterY);
    ctx.restore();

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
    return texture;
  };

  // Initialize Three.js Scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth;
    const height = container.clientHeight;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const isMobile = width < 640 || width < height;
    const initialDistance = isMobile ? 38 : 26;
    const initialCamY = isMobile ? 22 : 16;
    defaultDistanceRef.current = initialDistance;
    defaultCamYRef.current = initialCamY;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, initialCamY, initialDistance);
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;
    targetCameraPosRef.current.set(0, initialCamY, initialDistance);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(themeRef.current === 'dark' ? 0x060913 : 0xdbeafe, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    container.replaceChildren(renderer.domElement);
    rendererRef.current = renderer;

    // Post-Processing Pipeline (Render + Subtle Bloom + ToneMapped Output)
    const composer = new EffectComposer(renderer);
    const renderPass = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      themeRef.current === 'dark' ? 0.45 : 0.08,
      0.45,
      0.74
    );
    const outputPass = new OutputPass();
    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);
    composerRef.current = composer;
    bloomPassRef.current = bloomPass;

    // Sky-Dome GLSL Shader
    const skyUniforms = {
      uTime: { value: 0 },
      uThemeMix: { value: themeRef.current === 'light' ? 1.0 : 0.0 },
    };
    skyUniformsRef.current = skyUniforms;
    const skyGeo = new THREE.SphereGeometry(260, 48, 32);
    const skyMat = new THREE.ShaderMaterial({
      vertexShader: SKY_VERTEX_SHADER,
      fragmentShader: SKY_FRAGMENT_SHADER,
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
    });
    scene.add(new THREE.Mesh(skyGeo, skyMat));

    const textureLoader = new THREE.TextureLoader();

    const earthTexture = textureLoader.load('/textures/earth.jpg');
    earthTexture.colorSpace = THREE.SRGBColorSpace;
    const earthCloudsTexture = textureLoader.load('/textures/earth_clouds.png');
    const sunTexture = textureLoader.load('/textures/sun.jpg');
    sunTexture.colorSpace = THREE.SRGBColorSpace;
    const sunProminencesTexture = textureLoader.load('/textures/sun_prominences.png');
    sunProminencesTexture.colorSpace = THREE.SRGBColorSpace;
    const moonTexture = textureLoader.load('/textures/moon.jpg');
    moonTexture.colorSpace = THREE.SRGBColorSpace;

    // Lighting
    const ambientLight = new THREE.AmbientLight(0x334155, themeRef.current === 'dark' ? 0.45 : 1.2);
    scene.add(ambientLight);
    ambientLightRef.current = ambientLight;

    const hemiLight = new THREE.HemisphereLight(
      0xe0f2fe,
      0xfde68a,
      themeRef.current === 'dark' ? 0.14 : 0.72
    );
    scene.add(hemiLight);
    hemiLightRef.current = hemiLight;

    const dirSunLight = new THREE.DirectionalLight(0xffecd1, 2.5);
    dirSunLight.position.set(ORBIT_RADIUS_SUN, 0, 0);
    scene.add(dirSunLight);
    sunlightRef.current = dirSunLight;

    // 1. Earth
    const earthTiltGroup = new THREE.Group();
    earthTiltGroup.rotation.z = (23.44 * Math.PI) / 180;
    scene.add(earthTiltGroup);
    earthTiltGroupRef.current = earthTiltGroup;

    const earthGeo = new THREE.SphereGeometry(1.6, 64, 64);
    const earthMat = new THREE.MeshStandardMaterial({
      map: earthTexture,
      roughness: 0.65,
      metalness: 0.05,
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    earthTiltGroup.add(earthMesh);
    earthMeshRef.current = earthMesh;

    const cloudGeo = new THREE.SphereGeometry(1.63, 64, 64);
    const cloudMat = new THREE.MeshStandardMaterial({
      map: earthCloudsTexture,
      transparent: true,
      opacity: 0.65,
      blending: THREE.NormalBlending,
      depthWrite: false,
    });
    const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
    earthMesh.add(cloudMesh);
    earthCloudsRef.current = cloudMesh;

    // Fresnel Atmospheric Glow Shader
    const atmoUniforms = {
      uThemeMix: { value: themeRef.current === 'light' ? 1.0 : 0.0 },
    };
    atmosphereUniformsRef.current = atmoUniforms;
    const atmosphereGeo = new THREE.SphereGeometry(1.74, 48, 48);
    const atmosphereMat = new THREE.ShaderMaterial({
      vertexShader: ATMOSPHERE_VERTEX_SHADER,
      fragmentShader: ATMOSPHERE_FRAGMENT_SHADER,
      uniforms: atmoUniforms,
      transparent: true,
      side: THREE.BackSide,
      depthWrite: false,
    });
    earthMesh.add(new THREE.Mesh(atmosphereGeo, atmosphereMat));

    // 2. Sun
    const sunGroup = new THREE.Group();
    scene.add(sunGroup);
    sunGroupRef.current = sunGroup;

    const sunGeo = new THREE.SphereGeometry(2.2, 64, 64);
    const sunMat = new THREE.MeshBasicMaterial({ map: sunTexture });
    const sunMesh = new THREE.Mesh(sunGeo, sunMat);
    sunGroup.add(sunMesh);
    sunMeshRef.current = sunMesh;

    const sunPointLight = new THREE.PointLight(0xffedd5, 3.2, 250, 0.45);
    sunGroup.add(sunPointLight);
    sunPointLightRef.current = sunPointLight;

    const isDarkInit = themeRef.current === 'dark';
    const initialBlend = isDarkInit ? THREE.AdditiveBlending : THREE.NormalBlending;

    const promMat1 = new THREE.SpriteMaterial({
      map: sunProminencesTexture,
      color: isDarkInit ? 0xffffff : 0xf59e0b,
      transparent: true,
      blending: initialBlend,
      opacity: isDarkInit ? 0.95 : 0.72,
      depthWrite: false,
    });
    const promSprite1 = new THREE.Sprite(promMat1);
    promSprite1.scale.set(4.8, 4.8, 1);
    sunGroup.add(promSprite1);
    sunProminence1Ref.current = promSprite1;

    const promMat2 = new THREE.SpriteMaterial({
      map: sunProminencesTexture,
      color: isDarkInit ? 0xffaa44 : 0xea580c,
      transparent: true,
      blending: initialBlend,
      opacity: isDarkInit ? 0.65 : 0.52,
      depthWrite: false,
      rotation: Math.PI / 4,
    });
    const promSprite2 = new THREE.Sprite(promMat2);
    promSprite2.scale.set(5.0, 5.0, 1);
    sunGroup.add(promSprite2);
    sunProminence2Ref.current = promSprite2;

    const glowDarkTex = createSunGlowTexture('dark');
    const glowLightTex = createSunGlowTexture('light');
    sunGlowDarkTexRef.current = glowDarkTex;
    sunGlowLightTexRef.current = glowLightTex;

    const sunGlowMat = new THREE.SpriteMaterial({
      map: isDarkInit ? glowDarkTex : glowLightTex,
      color: 0xffffff,
      transparent: true,
      blending: initialBlend,
      opacity: isDarkInit ? 0.92 : 0.85,
      depthWrite: false,
      toneMapped: false,
    });
    const sunGlow = new THREE.Sprite(sunGlowMat);
    sunGlow.scale.set(8.8, 8.8, 1);
    sunGroup.add(sunGlow);
    sunGlowRef.current = sunGlow;

    // 3. Moon + Orbital Trail
    const moonGeo = new THREE.SphereGeometry(0.65, 48, 48);
    const moonMat = new THREE.MeshStandardMaterial({
      map: moonTexture,
      roughness: 0.85,
      metalness: 0.05,
    });
    const moonMesh = new THREE.Mesh(moonGeo, moonMat);
    scene.add(moonMesh);
    moonMeshRef.current = moonMesh;

    const moonTrailGeo = new THREE.BufferGeometry();
    const moonTrailMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
    });
    const moonTrail = new THREE.Line(moonTrailGeo, moonTrailMat);
    scene.add(moonTrail);
    moonTrailRef.current = moonTrail;

    // Tithi Sector Wedge
    const tithiGeo = new THREE.BufferGeometry();
    const tithiMat = new THREE.MeshBasicMaterial({
      color: isDarkInit ? 0x38bdf8 : 0x0284c7,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: isDarkInit ? 0.22 : 0.18,
      depthWrite: false,
      depthTest: true,
    });
    const tithiMesh = new THREE.Mesh(tithiGeo, tithiMat);
    tithiMesh.renderOrder = 5;
    scene.add(tithiMesh);
    tithiSectorRef.current = tithiMesh;

    // 4. Lunar Sightline Ray
    const sightlineGeo = new THREE.BufferGeometry();
    const sightlineMat = new THREE.LineDashedMaterial({
      color: isDarkInit ? 0x38bdf8 : 0x0369a1,
      dashSize: 0.5,
      gapSize: 0.2,
      transparent: true,
      opacity: 0.95,
    });
    const sightlineBeam = new THREE.Line(sightlineGeo, sightlineMat);
    scene.add(sightlineBeam);
    sightlineBeamRef.current = sightlineBeam;

    // Active Sector Arc
    const arcGeo = new THREE.BufferGeometry();
    const arcMat = new THREE.LineBasicMaterial({
      color: isDarkInit ? 0xfbbf24 : 0xd97706,
      transparent: true,
      opacity: 0.95,
    });
    const activeArc = new THREE.Line(arcGeo, arcMat);
    scene.add(activeArc);
    activeSectorArcRef.current = activeArc;

    // Active Sector Boundaries
    const boundGeo = new THREE.BufferGeometry();
    const boundMat = new THREE.LineBasicMaterial({
      color: isDarkInit ? 0xf59e0b : 0xb45309,
      transparent: true,
      opacity: isDarkInit ? 0.45 : 0.55,
    });
    const activeBoundaries = new THREE.LineSegments(boundGeo, boundMat);
    scene.add(activeBoundaries);
    activeSectorBoundariesRef.current = activeBoundaries;

    // Active Nakshatra Pulsing Target Beacon Halo
    const beaconMat = new THREE.SpriteMaterial({
      map: createActiveBeaconTexture(),
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: initialBlend,
    });
    const beaconSprite = new THREE.Sprite(beaconMat);
    beaconSprite.scale.set(4.2, 4.2, 1);
    scene.add(beaconSprite);
    activeNakshatraBeaconRef.current = beaconSprite;

    // Floating Sightline Label Sprite
    const sightLabelMat = new THREE.SpriteMaterial({
      map: getSightlineLabelTexture(languageRef.current, themeRef.current),
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      toneMapped: false,
    });
    const sightLabelSprite = new THREE.Sprite(sightLabelMat);
    sightLabelSprite.scale.set(3.4, 0.65, 1);
    scene.add(sightLabelSprite);
    sightlineLabelRef.current = sightLabelSprite;

    // 5. Astrolabe 12-Rashi Ecliptic Grid (subtle in dark, crisp celestial chart in light)
    const astrolabePoints: THREE.Vector3[] = [];
    for (let rIdx = 0; rIdx < 12; rIdx++) {
      const a = (rIdx * 30 * Math.PI) / 180;
      astrolabePoints.push(
        new THREE.Vector3(Math.cos(a) * ORBIT_RADIUS_MOON, -0.05, -Math.sin(a) * ORBIT_RADIUS_MOON),
        new THREE.Vector3(Math.cos(a) * NAKSHATRA_RING_RADIUS, -0.05, -Math.sin(a) * NAKSHATRA_RING_RADIUS)
      );
    }
    const astrolabeGeo = new THREE.BufferGeometry().setFromPoints(astrolabePoints);
    const astrolabeMat = new THREE.LineBasicMaterial({
      color: isDarkInit ? 0x6366f1 : 0x475569,
      transparent: true,
      opacity: isDarkInit ? 0.12 : 0.28,
    });
    const astrolabeLines = new THREE.LineSegments(astrolabeGeo, astrolabeMat);
    scene.add(astrolabeLines);
    astrolabeLinesRef.current = astrolabeLines;

    // 6. Nakshatra Ring + Dual-Cached Textures
    const nakshatraGroup = new THREE.Group();
    const circleGeo = new THREE.BufferGeometry();
    const circlePoints: THREE.Vector3[] = [];
    const circleSegments = 108;
    for (let i = 0; i <= circleSegments; i++) {
      const theta = (i / circleSegments) * Math.PI * 2;
      circlePoints.push(
        new THREE.Vector3(Math.cos(theta) * NAKSHATRA_RING_RADIUS, 0, -Math.sin(theta) * NAKSHATRA_RING_RADIUS)
      );
    }
    circleGeo.setFromPoints(circlePoints);
    const circleMat = new THREE.LineBasicMaterial({
      color: isDarkInit ? 0xf59e0b : 0xb45309,
      transparent: true,
      opacity: isDarkInit ? 0.5 : 0.65,
    });
    const ringLine = new THREE.Line(circleGeo, circleMat);
    nakshatraGroup.add(ringLine);
    nakshatraRingLineRef.current = ringLine;

    const nakshatraDegrees = 360 / 27;
    nakshatraSpritesRef.current = [];
    nakshatraTicksRef.current = [];
    const darkTexList: THREE.CanvasTexture[] = [];
    const lightTexList: THREE.CanvasTexture[] = [];

    for (let i = 0; i < 27; i++) {
      const angleDeg = i * nakshatraDegrees;
      const rad = (angleDeg * Math.PI) / 180;
      const innerR = NAKSHATRA_RING_RADIUS - 1.4;
      const outerR = NAKSHATRA_RING_RADIUS + 0.6;

      const p1 = new THREE.Vector3(Math.cos(rad) * innerR, 0, -Math.sin(rad) * innerR);
      const p2 = new THREE.Vector3(Math.cos(rad) * outerR, 0, -Math.sin(rad) * outerR);
      const tickGeo = new THREE.BufferGeometry().setFromPoints([p1, p2]);
      const major = i % 3 === 0;
      const tickMat = new THREE.LineBasicMaterial({
        color: major ? (isDarkInit ? 0xf59e0b : 0xb45309) : (isDarkInit ? 0x818cf8 : 0x475569),
        transparent: true,
        opacity: major ? 0.8 : 0.45,
      });
      const tickLine = new THREE.Line(tickGeo, tickMat);
      nakshatraGroup.add(tickLine);
      nakshatraTicksRef.current.push({ line: tickLine, major });

      const midAngleDeg = angleDeg + nakshatraDegrees / 2;
      const midRad = (midAngleDeg * Math.PI) / 180;
      const badgeR = NAKSHATRA_RING_RADIUS + 2.0;

      const nData = VEDIC_NAKSHATRAS[i];
      if (nData) {
        const darkTex = createNakshatraBadgeTexture(i, nData.emoji, nData.name, nData.transliteration, 'dark');
        const lightTex = createNakshatraBadgeTexture(i, nData.emoji, nData.name, nData.transliteration, 'light');
        darkTexList.push(darkTex);
        lightTexList.push(lightTex);

        const spriteMat = new THREE.SpriteMaterial({
          map: isDarkInit ? darkTex : lightTex,
          transparent: true,
          opacity: 1.0,
          depthWrite: false,
          toneMapped: false,
        });
        const sprite = new THREE.Sprite(spriteMat);
        sprite.userData = { nakshatraIndex: i };
        sprite.position.set(Math.cos(midRad) * badgeR, 0.3, -Math.sin(midRad) * badgeR);
        sprite.scale.set(2.5, 2.5, 1);
        nakshatraGroup.add(sprite);
        nakshatraSpritesRef.current.push(sprite);
      }
    }
    nakshatraTexturesRef.current = { dark: darkTexList, light: lightTexList };
    scene.add(nakshatraGroup);

    // 7. Orbit Paths
    const orbitGroup = new THREE.Group();
    const makeOrbitLine = (radius: number, color: number, opacity: number) => {
      const curve = new THREE.EllipseCurve(0, 0, radius, radius, 0, 2 * Math.PI, false, 0);
      const points = curve.getPoints(128).map((p) => new THREE.Vector3(p.x, 0, p.y));
      const geometry = new THREE.BufferGeometry().setFromPoints(points);
      const material = new THREE.LineDashedMaterial({
        color,
        transparent: true,
        opacity,
        dashSize: 0.5,
        gapSize: 0.2,
      });
      const line = new THREE.Line(geometry, material);
      line.computeLineDistances();
      return line;
    };
    const sunOrbitLine = makeOrbitLine(ORBIT_RADIUS_SUN, isDarkInit ? 0xf59e0b : 0xd97706, 0.45);
    const moonOrbitLine = makeOrbitLine(ORBIT_RADIUS_MOON, isDarkInit ? 0x60a5fa : 0x0284c7, 0.55);
    orbitGroup.add(sunOrbitLine);
    orbitGroup.add(moonOrbitLine);
    sunOrbitLineRef.current = sunOrbitLine;
    moonOrbitLineRef.current = moonOrbitLine;
    scene.add(orbitGroup);

    // 8. Starfield
    const starCount = 2500;
    const starGeo = new THREE.BufferGeometry();
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    const colorPalette = [
      new THREE.Color(0xffffff),
      new THREE.Color(0xdce6ff),
      new THREE.Color(0xffeedd),
      new THREE.Color(0xffd79e),
    ];

    for (let i = 0; i < starCount; i++) {
      const r = 120 + Math.random() * 80;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);

      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      starPositions[i * 3 + 2] = r * Math.cos(phi);

      const color = colorPalette[Math.floor(Math.random() * colorPalette.length)];
      const brightness = 0.5 + Math.random() * 0.5;
      starColors[i * 3] = color.r * brightness;
      starColors[i * 3 + 1] = color.g * brightness;
      starColors[i * 3 + 2] = color.b * brightness;
    }

    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const starMat = new THREE.PointsMaterial({
      size: 1.2,
      vertexColors: true,
      transparent: true,
      opacity: isDarkInit ? 0.85 : 0.25,
      color: isDarkInit ? 0xffffff : 0x334155,
    });
    starMatRef.current = starMat;
    scene.add(new THREE.Points(starGeo, starMat));

    // 9. Golden Vedic Vimana & 3D Tour Visualizers
    const vimanaRig = createGoldenVimana(themeRef.current);
    vimanaRig.root.visible = Boolean(tourStateRef.current?.active);
    scene.add(vimanaRig.root);
    vimanaRigRef.current = vimanaRig;

    // 12-deg Tithi Slice Dividers (Chapter 3)
    const sliceMat = new THREE.LineBasicMaterial({
      color: isDarkInit ? 0xfbbf24 : 0xd97706,
      transparent: true,
      opacity: 0.85,
    });
    const tourSlices = new THREE.LineSegments(new THREE.BufferGeometry(), sliceMat);
    tourSlices.visible = false;
    scene.add(tourSlices);
    tourSlicesRef.current = tourSlices;

    // Start Flag Beacon (Chapter 4 - Cosmic Chase)
    const flagGroup = new THREE.Group();
    const poleMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, toneMapped: false });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.8, 10), poleMat);
    pole.position.y = 1.4;
    flagGroup.add(pole);
    const pennantMat = new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const pennant = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.9, 3), pennantMat);
    pennant.rotation.z = -Math.PI / 2;
    pennant.position.set(0.45, 2.45, 0);
    flagGroup.add(pennant);
    flagGroup.visible = false;
    scene.add(flagGroup);
    tourStartFlagRef.current = flagGroup;

    // Animated Gap / Stepping Arc (Chapters 2, 4, 5)
    const gapArcMat = new THREE.LineBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.95,
    });
    const gapArc = new THREE.Line(new THREE.BufferGeometry(), gapArcMat);
    gapArc.visible = false;
    scene.add(gapArc);
    tourGapArcRef.current = gapArc;

    // Raycaster & Pointer controls
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const domEl = renderer.domElement;

    const getHitNakshatraIndex = (clientX: number, clientY: number): number | null => {
      const rect = domEl.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(nakshatraSpritesRef.current, false);
      if (hits.length > 0 && typeof hits[0].object.userData?.nakshatraIndex === 'number') {
        return hits[0].object.userData.nakshatraIndex as number;
      }
      return null;
    };

    const onPointerDown = (clientX: number, clientY: number) => {
      isDraggingRef.current = true;
      pointerDownPosRef.current = { x: clientX, y: clientY };
      previousPointerPosRef.current = { x: clientX, y: clientY };
      rotationVelocityRef.current = { x: 0, y: 0 };
    };

    const onPointerMove = (clientX: number, clientY: number) => {
      if (!isDraggingRef.current) {
        const hitIdx = getHitNakshatraIndex(clientX, clientY);
        domEl.style.cursor = hitIdx !== null ? 'pointer' : 'grab';
        return;
      }
      if (cameraPresetRef.current !== 'free' && onCameraPresetChangeRef.current) {
        onCameraPresetChangeRef.current('free');
      }
      const deltaX = clientX - previousPointerPosRef.current.x;
      const deltaY = clientY - previousPointerPosRef.current.y;
      previousPointerPosRef.current = { x: clientX, y: clientY };

      rotationVelocityRef.current = {
        x: deltaY * 0.004,
        y: deltaX * 0.004,
      };

      targetSceneRotationRef.current.y += deltaX * 0.006;
      targetSceneRotationRef.current.x += deltaY * 0.006;
      targetSceneRotationRef.current.x = Math.max(
        -Math.PI / 2.3,
        Math.min(Math.PI / 2.3, targetSceneRotationRef.current.x)
      );
    };

    const onPointerUp = (clientX?: number, clientY?: number) => {
      if (isDraggingRef.current && clientX !== undefined && clientY !== undefined) {
        const moveDist = Math.hypot(
          clientX - pointerDownPosRef.current.x,
          clientY - pointerDownPosRef.current.y
        );
        if (moveDist < 6) {
          const hitIdx = getHitNakshatraIndex(clientX, clientY);
          if (hitIdx !== null && onSelectNakshatraRef.current) {
            onSelectNakshatraRef.current(
              selectedNakshatraRef.current === hitIdx ? null : hitIdx
            );
          }
        }
      }
      isDraggingRef.current = false;
    };

    const handleMouseDown = (e: MouseEvent) => onPointerDown(e.clientX, e.clientY);
    const handleMouseMove = (e: MouseEvent) => onPointerMove(e.clientX, e.clientY);
    const handleMouseUp = (e: MouseEvent) => onPointerUp(e.clientX, e.clientY);

    let initialPinchDist = 0;
    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        onPointerDown(e.touches[0].clientX, e.touches[0].clientY);
      } else if (e.touches.length === 2) {
        isDraggingRef.current = false;
        initialPinchDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        onPointerMove(e.touches[0].clientX, e.touches[0].clientY);
      } else if (e.touches.length === 2 && initialPinchDist > 0) {
        const dist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        const delta = (initialPinchDist - dist) * 0.08;
        initialPinchDist = dist;

        const currentDist = targetCameraPosRef.current.length();
        const newDist = Math.max(14, Math.min(75, currentDist + delta));
        targetCameraPosRef.current.setLength(newDist);
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      const changed = e.changedTouches[0];
      onPointerUp(changed?.clientX, changed?.clientY);
      initialPinchDist = 0;
    };

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (cameraPresetRef.current !== 'free' && onCameraPresetChangeRef.current) {
        onCameraPresetChangeRef.current('free');
      }
      const zoomFactor = e.deltaY * 0.025;
      const currentDist = targetCameraPosRef.current.length();
      const newDist = Math.max(14, Math.min(75, currentDist + zoomFactor));
      targetCameraPosRef.current.setLength(newDist);
    };

    domEl.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    domEl.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd);
    domEl.addEventListener('wheel', handleWheel, { passive: false });

    // Animation Loop
    let animationFrameId: number;
    let prevAnimTime = performance.now() * 0.001;
    const vimanaTargetPos = new THREE.Vector3();
    const vimanaLookPos = new THREE.Vector3();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const time = performance.now() * 0.001;
      const dt = Math.min(Math.max(time - prevAnimTime, 0.001), 0.1);
      prevAnimTime = time;

      // Smoothly interpolate themeMix (0 = Dark Cosmos, 1 = Solar Observatory)
      const targetMix = themeRef.current === 'light' ? 1.0 : 0.0;
      themeMixRef.current += (targetMix - themeMixRef.current) * 0.07;
      const mixVal = themeMixRef.current;

      if (skyUniformsRef.current) {
        skyUniformsRef.current.uTime.value = time;
        skyUniformsRef.current.uThemeMix.value = mixVal;
      }
      if (atmosphereUniformsRef.current) {
        atmosphereUniformsRef.current.uThemeMix.value = mixVal;
      }
      if (bloomPassRef.current) {
        // Zero out bloom in Light Mode so white haze never blurs dark medallion/pill typography
        bloomPassRef.current.strength = 0.45 * (1 - mixVal);
        bloomPassRef.current.threshold = 0.74 + 0.24 * mixVal;
      }
      if (ambientLightRef.current) {
        ambientLightRef.current.intensity = 0.45 * (1 - mixVal) + 1.22 * mixVal;
      }
      if (hemiLightRef.current) {
        hemiLightRef.current.intensity = 0.14 * (1 - mixVal) + 0.72 * mixVal;
      }

      // Guided Golden Vimana Tour Flight & Camera Choreography
      const activeTour = tourStateRef.current;
      if (vimanaRigRef.current) {
        if (activeTour?.active) {
          vimanaRigRef.current.root.visible = true;
          const p = activeTour.chapterProgress;
          const moonRad = (panchangRef.current.angles.moonSidereal * Math.PI) / 180;
          const sunRad = (panchangRef.current.angles.sunSidereal * Math.PI) / 180;

          if (activeTour.chapterId === 'sightline') {
            // Swoop near Earth -> Moon sightline, aiming toward active Nakshatra
            const dist = THREE.MathUtils.lerp(3.2, 8.8, p);
            vimanaTargetPos.set(
              Math.cos(moonRad + 0.16) * dist,
              2.2 + Math.sin(time * 2.2) * 0.25,
              -Math.sin(moonRad + 0.16) * dist
            );
            vimanaLookPos.set(
              Math.cos(moonRad) * NAKSHATRA_RING_RADIUS,
              0.3,
              -Math.sin(moonRad) * NAKSHATRA_RING_RADIUS
            );
            if (!isDraggingRef.current) {
              targetSceneRotationRef.current.x = 0.28;
              targetSceneRotationRef.current.y = -(Math.PI / 2 - moonRad) + 0.28;
              targetCameraPosRef.current.set(0, defaultCamYRef.current * 0.8, defaultDistanceRef.current * 0.88);
            }
          } else if (activeTour.chapterId === 'nakshatras') {
            // Cruise along the outer Nakshatra ring
            const sweepAngle = moonRad + p * 0.55;
            const cruiseR = NAKSHATRA_RING_RADIUS - 1.6;
            vimanaTargetPos.set(
              Math.cos(sweepAngle) * cruiseR,
              2.1 + Math.sin(time * 2.8) * 0.35,
              -Math.sin(sweepAngle) * cruiseR
            );
            vimanaLookPos.set(
              Math.cos(sweepAngle + 0.35) * NAKSHATRA_RING_RADIUS,
              0.3,
              -Math.sin(sweepAngle + 0.35) * NAKSHATRA_RING_RADIUS
            );
            if (!isDraggingRef.current) {
              targetSceneRotationRef.current.x = 0.34;
              targetSceneRotationRef.current.y = -(Math.PI / 2 - sweepAngle) + 0.15;
              targetCameraPosRef.current.set(0, defaultCamYRef.current * 1.15, defaultDistanceRef.current * 1.05);
            }
          } else if (activeTour.chapterId === 'tithi') {
            // Rise overhead above the Sun-Moon pizza-slice wedge
            const midAngle = sunRad + (panchangRef.current.angles.relative * Math.PI) / 360;
            vimanaTargetPos.set(
              Math.cos(midAngle) * 10.2,
              4.2 + Math.sin(time * 2) * 0.3,
              -Math.sin(midAngle) * 10.2
            );
            vimanaLookPos.set(0, 0, 0);
            if (!isDraggingRef.current) {
              const aspect = cameraRef.current?.aspect || 1.6;
              const halfFovRad = (45 / 2) * (Math.PI / 180);
              const topY = Math.max(
                23 / Math.tan(halfFovRad),
                22 / (Math.tan(halfFovRad) * Math.max(aspect, 0.6))
              );
              targetCameraPosRef.current.set(0, topY * 0.9, 9);
              targetSceneRotationRef.current.x = 0.08;
            }
          } else if (activeTour.chapterId === 'chase') {
            // Escort the Moon chasing the Sun past the Start Flag
            vimanaTargetPos.set(
              Math.cos(moonRad - 0.25) * (ORBIT_RADIUS_MOON + 3.2),
              2.6 + Math.sin(time * 2.5) * 0.3,
              -Math.sin(moonRad - 0.25) * (ORBIT_RADIUS_MOON + 3.2)
            );
            vimanaLookPos.set(
              Math.cos(sunRad) * ORBIT_RADIUS_SUN,
              0,
              -Math.sin(sunRad) * ORBIT_RADIUS_SUN
            );
            if (!isDraggingRef.current) {
              targetSceneRotationRef.current.x = 0.36;
              targetSceneRotationRef.current.y = -(Math.PI / 2 - sunRad) + 0.2;
              targetCameraPosRef.current.set(0, defaultCamYRef.current * 1.12, defaultDistanceRef.current * 1.02);
            }
          } else {
            // Chapter 5: Hero orbit overlooking the full astrolabe & 11-day drift ring
            const heroAngle = sunRad + time * 0.35;
            vimanaTargetPos.set(
              Math.cos(heroAngle) * 12.2,
              4.6 + Math.sin(time * 1.8) * 0.35,
              -Math.sin(heroAngle) * 12.2
            );
            vimanaLookPos.set(
              Math.cos(heroAngle + 0.45) * 12.2,
              3.8,
              -Math.sin(heroAngle + 0.45) * 12.2
            );
            if (!isDraggingRef.current) {
              targetSceneRotationRef.current.x = 0.34;
              targetSceneRotationRef.current.y = -0.35 + Math.sin(time * 0.25) * 0.15;
              targetCameraPosRef.current.set(0, defaultCamYRef.current * 1.15, defaultDistanceRef.current * 1.05);
            }
          }

          vimanaRigRef.current.update(time, dt, vimanaTargetPos, vimanaLookPos, themeRef.current);
        } else {
          vimanaRigRef.current.root.visible = false;
        }
      }

      // Inertia & Smooth Dragging
      if (!isDraggingRef.current) {
        targetSceneRotationRef.current.y += rotationVelocityRef.current.y;
        targetSceneRotationRef.current.x += rotationVelocityRef.current.x;
        rotationVelocityRef.current.x *= 0.92;
        rotationVelocityRef.current.y *= 0.92;
      }

      scene.rotation.y += (targetSceneRotationRef.current.y - scene.rotation.y) * 0.1;
      scene.rotation.x += (targetSceneRotationRef.current.x - scene.rotation.x) * 0.1;

      if (earthMeshRef.current) earthMeshRef.current.rotation.y += 0.0008;
      if (earthCloudsRef.current) earthCloudsRef.current.rotation.y += 0.0012;
      if (sunMeshRef.current) sunMeshRef.current.rotation.y += 0.0014;

      if (sunProminence1Ref.current) {
        sunProminence1Ref.current.material.rotation += 0.00045;
        const pulse1 = 4.8 + Math.sin(time * 2.1) * 0.11 + Math.cos(time * 3.8) * 0.05;
        sunProminence1Ref.current.scale.set(pulse1, pulse1, 1);
        const baseOp1 = themeRef.current === 'dark' ? 0.9 : 0.7;
        sunProminence1Ref.current.material.opacity = baseOp1 + Math.sin(time * 1.7) * 0.07;
      }

      if (sunProminence2Ref.current) {
        sunProminence2Ref.current.material.rotation -= 0.00035;
        const pulse2 = 5.0 + Math.cos(time * 1.9) * 0.14 + Math.sin(time * 3.1) * 0.06;
        sunProminence2Ref.current.scale.set(pulse2, pulse2, 1);
        const baseOp2 = themeRef.current === 'dark' ? 0.62 : 0.5;
        sunProminence2Ref.current.material.opacity = baseOp2 + Math.cos(time * 2.3) * 0.08;
      }

      if (sunGlowRef.current) {
        const auraPulse = 8.8 + Math.sin(time * 1.4) * 0.35;
        sunGlowRef.current.scale.set(auraPulse, auraPulse, 1);
      }

      if (sunPointLightRef.current) {
        sunPointLightRef.current.intensity = 3.2 + Math.sin(time * 2.4) * 0.25;
      }

      if (activeNakshatraBeaconRef.current) {
        const beaconScale = 4.0 + Math.sin(time * 3.5) * 0.45;
        activeNakshatraBeaconRef.current.scale.set(beaconScale, beaconScale, 1);
        activeNakshatraBeaconRef.current.material.opacity = 0.75 + Math.sin(time * 3.5) * 0.25;
        activeNakshatraBeaconRef.current.material.rotation += 0.005;
      }

      if (cameraRef.current) {
        cameraRef.current.position.lerp(targetCameraPosRef.current, 0.06);
        cameraRef.current.lookAt(0, 0, 0);
      }

      composer.render();
    };

    animate();

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width: newWidth, height: newHeight } = entry.contentRect;
        if (newWidth > 0 && newHeight > 0 && cameraRef.current && rendererRef.current && composerRef.current) {
          cameraRef.current.aspect = newWidth / newHeight;
          cameraRef.current.updateProjectionMatrix();
          rendererRef.current.setSize(newWidth, newHeight);
          composerRef.current.setSize(newWidth, newHeight);
        }
      }
    });

    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      domEl.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      domEl.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      domEl.removeEventListener('wheel', handleWheel);
      vimanaRigRef.current?.dispose();
      composer.dispose();
      renderer.dispose();
    };
  }, []);

  // Apply discrete material/texture swaps on theme change (zero WebGL remount)
  useEffect(() => {
    const isDark = theme === 'dark';
    const blendMode = isDark ? THREE.AdditiveBlending : THREE.NormalBlending;

    if (rendererRef.current) {
      rendererRef.current.setClearColor(isDark ? 0x060913 : 0xdbeafe, 1);
    }

    if (sunProminence1Ref.current) {
      sunProminence1Ref.current.material.blending = blendMode;
      sunProminence1Ref.current.material.color.setHex(isDark ? 0xffffff : 0xf59e0b);
      sunProminence1Ref.current.material.needsUpdate = true;
    }
    if (sunProminence2Ref.current) {
      sunProminence2Ref.current.material.blending = blendMode;
      sunProminence2Ref.current.material.color.setHex(isDark ? 0xffaa44 : 0xea580c);
      sunProminence2Ref.current.material.needsUpdate = true;
    }
    if (ambientLightRef.current) {
      ambientLightRef.current.color.setHex(isDark ? 0x334155 : 0xcbd5e1);
    }
    if (sunGlowRef.current && sunGlowDarkTexRef.current && sunGlowLightTexRef.current) {
      sunGlowRef.current.material.blending = blendMode;
      sunGlowRef.current.material.map = isDark ? sunGlowDarkTexRef.current : sunGlowLightTexRef.current;
      sunGlowRef.current.material.opacity = isDark ? 0.92 : 0.85;
      sunGlowRef.current.material.needsUpdate = true;
    }
    if (activeNakshatraBeaconRef.current) {
      activeNakshatraBeaconRef.current.material.blending = blendMode;
      activeNakshatraBeaconRef.current.material.needsUpdate = true;
    }

    if (starMatRef.current) {
      starMatRef.current.color.setHex(isDark ? 0xffffff : 0x334155);
      starMatRef.current.opacity = isDark ? 0.85 : 0.24;
      starMatRef.current.needsUpdate = true;
    }
    if (astrolabeLinesRef.current) {
      const mat = astrolabeLinesRef.current.material as THREE.LineBasicMaterial;
      mat.color.setHex(isDark ? 0x6366f1 : 0x475569);
      mat.opacity = isDark ? 0.12 : 0.3;
    }

    if (nakshatraRingLineRef.current) {
      const mat = nakshatraRingLineRef.current.material as THREE.LineBasicMaterial;
      mat.color.setHex(isDark ? 0xf59e0b : 0xb45309);
      mat.opacity = isDark ? 0.5 : 0.65;
    }
    nakshatraTicksRef.current.forEach(({ line, major }) => {
      const mat = line.material as THREE.LineBasicMaterial;
      mat.color.setHex(major ? (isDark ? 0xf59e0b : 0xb45309) : (isDark ? 0x818cf8 : 0x475569));
    });

    if (sunOrbitLineRef.current) {
      (sunOrbitLineRef.current.material as THREE.LineDashedMaterial).color.setHex(isDark ? 0xf59e0b : 0xd97706);
    }
    if (moonOrbitLineRef.current) {
      (moonOrbitLineRef.current.material as THREE.LineDashedMaterial).color.setHex(isDark ? 0x60a5fa : 0x0284c7);
    }
    if (sightlineBeamRef.current) {
      (sightlineBeamRef.current.material as THREE.LineDashedMaterial).color.setHex(isDark ? 0x38bdf8 : 0x0369a1);
    }
    if (activeSectorArcRef.current) {
      (activeSectorArcRef.current.material as THREE.LineBasicMaterial).color.setHex(isDark ? 0xfbbf24 : 0xd97706);
    }
    if (activeSectorBoundariesRef.current) {
      const mat = activeSectorBoundariesRef.current.material as THREE.LineBasicMaterial;
      mat.color.setHex(isDark ? 0xf59e0b : 0xb45309);
      mat.opacity = isDark ? 0.45 : 0.55;
    }
    if (tithiSectorRef.current) {
      const mat = tithiSectorRef.current.material as THREE.MeshBasicMaterial;
      mat.color.setHex(isDark ? 0x38bdf8 : 0x0284c7);
      mat.opacity = isDark ? 0.22 : 0.18;
    }

    // Swap cached Nakshatra badge textures
    const texSet = isDark ? nakshatraTexturesRef.current.dark : nakshatraTexturesRef.current.light;
    nakshatraSpritesRef.current.forEach((sprite, idx) => {
      if (texSet[idx]) {
        sprite.material.map = texSet[idx];
        sprite.material.needsUpdate = true;
      }
    });

    if (sightlineLabelRef.current) {
      sightlineLabelRef.current.material.map = getSightlineLabelTexture(language, theme);
      sightlineLabelRef.current.material.needsUpdate = true;
    }

    vimanaRigRef.current?.setTheme(theme);
  }, [theme, language]);

  // Smooth Camera View Presets
  useEffect(() => {
    const baseDist = defaultDistanceRef.current;
    const baseY = defaultCamYRef.current;

    if (cameraPreset === 'top') {
      const aspect = cameraRef.current?.aspect || 1.6;
      const halfFovRad = (45 / 2) * (Math.PI / 180);
      // Ensure full 22.5-unit ring radius + HUD margins fit vertically and horizontally
      const minYVertical = 25.5 / Math.tan(halfFovRad);
      const minYHorizontal = 24.5 / (Math.tan(halfFovRad) * Math.max(aspect, 0.6));
      const topY = Math.max(minYVertical, minYHorizontal);
      targetCameraPosRef.current.set(0, topY, 3.5);
      targetSceneRotationRef.current.x = 0.02;
    } else if (cameraPreset === 'earth') {
      const moonRad = (panchangRef.current.angles.moonSidereal * Math.PI) / 180;
      targetCameraPosRef.current.set(0, baseY * 0.65, baseDist * 0.72);
      targetSceneRotationRef.current.x = 0.3;
      targetSceneRotationRef.current.y = -(Math.PI / 2 - moonRad);
    } else if (cameraPreset === 'sun') {
      const sunRad = (panchangRef.current.angles.sunSidereal * Math.PI) / 180;
      targetCameraPosRef.current.set(0, baseY * 0.85, baseDist * 0.92);
      targetSceneRotationRef.current.x = 0.26;
      targetSceneRotationRef.current.y = -(Math.PI / 2 - sunRad);
    } else if (cameraPreset === 'free') {
      targetCameraPosRef.current.set(0, baseY, baseDist);
    }
  }, [cameraPreset]);

  // Gently frame a clicked Nakshatra when selected
  useEffect(() => {
    if (selectedNakshatraIndex === null || selectedNakshatraIndex === undefined) return;
    const deg = selectedNakshatraIndex * (360 / 27) + 360 / 54;
    const rad = (deg * Math.PI) / 180;
    targetSceneRotationRef.current.y = -(Math.PI / 2 - rad);
  }, [selectedNakshatraIndex]);

  // Update Sun & Moon coordinates, Lunar Trail, Geocentric Sightline, Active Nakshatra & Tithi Wedge
  useEffect(() => {
    if (!sunGroupRef.current || !moonMeshRef.current || !tithiSectorRef.current) return;

    const sunLon = panchang.angles.sunSidereal;
    const moonLon = panchang.angles.moonSidereal;
    const relAngle = panchang.angles.relative;

    const sunRad = (sunLon * Math.PI) / 180;
    const moonRad = (moonLon * Math.PI) / 180;

    const sunX = Math.cos(sunRad) * ORBIT_RADIUS_SUN;
    const sunZ = -Math.sin(sunRad) * ORBIT_RADIUS_SUN;

    sunGroupRef.current.position.set(sunX, 0, sunZ);
    if (sunlightRef.current) {
      sunlightRef.current.position.set(sunX, 0, sunZ);
      sunlightRef.current.target.position.set(0, 0, 0);
      sunlightRef.current.target.updateMatrixWorld();
    }

    const moonX = Math.cos(moonRad) * ORBIT_RADIUS_MOON;
    const moonZ = -Math.sin(moonRad) * ORBIT_RADIUS_MOON;
    moonMeshRef.current.position.set(moonX, 0, moonZ);
    moonMeshRef.current.lookAt(0, 0, 0);

    // Lunar Orbital Trail (65° fading ribbon behind Moon)
    if (moonTrailRef.current) {
      const trailPoints: THREE.Vector3[] = [];
      const trailColors: number[] = [];
      const trailSteps = 44;
      const trailSweepRad = (65 * Math.PI) / 180;
      const baseColor = theme === 'dark' ? new THREE.Color(0x38bdf8) : new THREE.Color(0x0284c7);

      for (let i = 0; i <= trailSteps; i++) {
        const t = i / trailSteps;
        const a = moonRad - (1 - t) * trailSweepRad;
        trailPoints.push(
          new THREE.Vector3(Math.cos(a) * ORBIT_RADIUS_MOON, 0.02, -Math.sin(a) * ORBIT_RADIUS_MOON)
        );
        const fade = t * t;
        trailColors.push(baseColor.r * fade, baseColor.g * fade, baseColor.b * fade);
      }
      moonTrailRef.current.geometry.dispose();
      const tGeo = new THREE.BufferGeometry().setFromPoints(trailPoints);
      tGeo.setAttribute('color', new THREE.Float32BufferAttribute(trailColors, 3));
      moonTrailRef.current.geometry = tGeo;
    }

    // Diurnal axial rotation of Earth
    if (earthMeshRef.current) {
      const earthAngle = ((offsetDays || 0) * Math.PI * 2) % (Math.PI * 2);
      earthMeshRef.current.rotation.y = earthAngle;
    }
    if (earthCloudsRef.current) {
      const cloudAngle = ((offsetDays || 0) * Math.PI * 2 * 1.05) % (Math.PI * 2);
      earthCloudsRef.current.rotation.y = cloudAngle;
    }

    // Geocentric Lunar Sightline
    const sightDist = NAKSHATRA_RING_RADIUS + 4.2;
    const sightX = Math.cos(moonRad) * sightDist;
    const sightZ = -Math.sin(moonRad) * sightDist;

    if (sightlineBeamRef.current) {
      const sightPoints = [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(moonX, 0, moonZ),
        new THREE.Vector3(sightX, 0, sightZ),
      ];
      sightlineBeamRef.current.geometry.dispose();
      sightlineBeamRef.current.geometry = new THREE.BufferGeometry().setFromPoints(sightPoints);
      sightlineBeamRef.current.computeLineDistances();
    }

    if (sightlineLabelRef.current) {
      const labelDist = ORBIT_RADIUS_MOON + 5.2;
      sightlineLabelRef.current.position.set(
        Math.cos(moonRad) * labelDist,
        1.4,
        -Math.sin(moonRad) * labelDist
      );
      sightlineLabelRef.current.material.map = getSightlineLabelTexture(language, theme);
      sightlineLabelRef.current.material.needsUpdate = true;
    }

    // Active Nakshatra 13°20' Arc & Boundaries
    const activeIdx = panchang.nakshatra.index;
    const nakshatraDegrees = 360 / 27;
    const startDeg = activeIdx * nakshatraDegrees;
    const endDeg = (activeIdx + 1) * nakshatraDegrees;
    const midDeg = startDeg + nakshatraDegrees / 2;
    const midRad = (midDeg * Math.PI) / 180;

    if (activeSectorArcRef.current) {
      const arcPoints: THREE.Vector3[] = [];
      const arcSegments = 24;
      for (let s = 0; s <= arcSegments; s++) {
        const deg = startDeg + (s / arcSegments) * nakshatraDegrees;
        const r = (deg * Math.PI) / 180;
        arcPoints.push(
          new THREE.Vector3(
            Math.cos(r) * (NAKSHATRA_RING_RADIUS + 0.1),
            0.2,
            -Math.sin(r) * (NAKSHATRA_RING_RADIUS + 0.1)
          )
        );
      }
      activeSectorArcRef.current.geometry.dispose();
      activeSectorArcRef.current.geometry = new THREE.BufferGeometry().setFromPoints(arcPoints);
    }

    if (activeSectorBoundariesRef.current) {
      const r1 = (startDeg * Math.PI) / 180;
      const r2 = (endDeg * Math.PI) / 180;
      const boundPoints = [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(
          Math.cos(r1) * (NAKSHATRA_RING_RADIUS + 2.2),
          0,
          -Math.sin(r1) * (NAKSHATRA_RING_RADIUS + 2.2)
        ),
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(
          Math.cos(r2) * (NAKSHATRA_RING_RADIUS + 2.2),
          0,
          -Math.sin(r2) * (NAKSHATRA_RING_RADIUS + 2.2)
        ),
      ];
      activeSectorBoundariesRef.current.geometry.dispose();
      activeSectorBoundariesRef.current.geometry = new THREE.BufferGeometry().setFromPoints(boundPoints);
    }

    const badgeR = NAKSHATRA_RING_RADIUS + 2.0;
    const badgeX = Math.cos(midRad) * badgeR;
    const badgeZ = -Math.sin(midRad) * badgeR;

    if (activeNakshatraBeaconRef.current) {
      activeNakshatraBeaconRef.current.position.set(badgeX, 0.3, badgeZ);
    }

    if (nakshatraSpritesRef.current.length === 27) {
      nakshatraSpritesRef.current.forEach((sprite, idx) => {
        if (idx === activeIdx) {
          sprite.scale.set(4.0, 4.0, 1);
          sprite.material.opacity = 1.0;
        } else if (idx === selectedNakshatraIndex) {
          sprite.scale.set(3.4, 3.4, 1);
          sprite.material.opacity = 1.0;
        } else {
          sprite.scale.set(2.55, 2.55, 1);
          sprite.material.opacity = theme === 'dark' ? 0.84 : 1.0;
        }
      });
    }

    // Tithi Sector Mesh
    const segments = 64;
    const relAngleRad = (relAngle * Math.PI) / 180;
    const vertices: number[] = [];

    for (let i = 0; i < segments; i++) {
      const a1 = sunRad + (i / segments) * relAngleRad;
      const a2 = sunRad + ((i + 1) / segments) * relAngleRad;

      const x1 = Math.cos(a1) * (ORBIT_RADIUS_SUN + 0.3);
      const z1 = -Math.sin(a1) * (ORBIT_RADIUS_SUN + 0.3);
      const x2 = Math.cos(a2) * (ORBIT_RADIUS_SUN + 0.3);
      const z2 = -Math.sin(a2) * (ORBIT_RADIUS_SUN + 0.3);

      vertices.push(0, 0, 0);
      vertices.push(x1, 0, z1);
      vertices.push(x2, 0, z2);
    }

    tithiSectorRef.current.geometry.dispose();
    const newGeo = new THREE.BufferGeometry();
    newGeo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    newGeo.computeVertexNormals();
    tithiSectorRef.current.geometry = newGeo;

    // 3D Manim-style Tour Overlays (Slices, Start Flag, Catch-Up Gap Arc)
    if (tourSlicesRef.current) {
      if (tourState?.active && tourState.chapterId === 'tithi') {
        const slicePts: THREE.Vector3[] = [];
        const numSlices = Math.max(1, Math.floor(relAngle / 12));
        for (let s = 0; s <= numSlices; s++) {
          const sliceRad = sunRad + (s * 12 * Math.PI) / 180;
          slicePts.push(
            new THREE.Vector3(0, 0.06, 0),
            new THREE.Vector3(
              Math.cos(sliceRad) * (ORBIT_RADIUS_SUN + 0.3),
              0.06,
              -Math.sin(sliceRad) * (ORBIT_RADIUS_SUN + 0.3)
            )
          );
        }
        tourSlicesRef.current.geometry.dispose();
        tourSlicesRef.current.geometry = new THREE.BufferGeometry().setFromPoints(slicePts);
        (tourSlicesRef.current.material as THREE.LineBasicMaterial).color.setHex(
          theme === 'dark' ? 0xfbbf24 : 0xd97706
        );
        tourSlicesRef.current.visible = true;
      } else {
        tourSlicesRef.current.visible = false;
      }
    }

    if (tourStartFlagRef.current) {
      if (tourState?.active && tourState.chapterId === 'chase') {
        const flagRad = (tourState.chaseStartMoonDeg * Math.PI) / 180;
        tourStartFlagRef.current.position.set(
          Math.cos(flagRad) * (ORBIT_RADIUS_MOON + 0.85),
          0,
          -Math.sin(flagRad) * (ORBIT_RADIUS_MOON + 0.85)
        );
        tourStartFlagRef.current.visible = true;
      } else {
        tourStartFlagRef.current.visible = false;
      }
    }

    if (tourGapArcRef.current) {
      if (tourState?.active && tourState.chapterId === 'chase' && tourState.chapterProgress > 0.35) {
        const startSunRad = (tourState.chaseStartSunDeg * Math.PI) / 180;
        const deltaDeg = ((sunLon - tourState.chaseStartSunDeg + 360) % 360);
        const sweepRad = (Math.min(deltaDeg, 45) * Math.PI) / 180;
        const arcPts: THREE.Vector3[] = [];
        const arcSegs = 28;
        for (let i = 0; i <= arcSegs; i++) {
          const a = startSunRad + (i / arcSegs) * sweepRad;
          arcPts.push(
            new THREE.Vector3(
              Math.cos(a) * (ORBIT_RADIUS_SUN + 0.8),
              0.25,
              -Math.sin(a) * (ORBIT_RADIUS_SUN + 0.8)
            )
          );
        }
        tourGapArcRef.current.geometry.dispose();
        tourGapArcRef.current.geometry = new THREE.BufferGeometry().setFromPoints(arcPts);
        (tourGapArcRef.current.material as THREE.LineBasicMaterial).color.setHex(0xf43f5e);
        tourGapArcRef.current.visible = true;
      } else if (tourState?.active && tourState.chapterId === 'adhika') {
        // Highlight the 11-day (~10.8°) solar drift arc on the Sun's orbit
        const arcPts: THREE.Vector3[] = [];
        const arcSegs = 24;
        const driftSweepRad = ((11 / 365.25) * Math.PI * 2) * (0.4 + 0.6 * tourState.chapterProgress);
        for (let i = 0; i <= arcSegs; i++) {
          const a = sunRad + (i / arcSegs) * driftSweepRad;
          arcPts.push(
            new THREE.Vector3(
              Math.cos(a) * (ORBIT_RADIUS_SUN + 0.85),
              0.25,
              -Math.sin(a) * (ORBIT_RADIUS_SUN + 0.85)
            )
          );
        }
        tourGapArcRef.current.geometry.dispose();
        tourGapArcRef.current.geometry = new THREE.BufferGeometry().setFromPoints(arcPts);
        (tourGapArcRef.current.material as THREE.LineBasicMaterial).color.setHex(0xf59e0b);
        tourGapArcRef.current.visible = true;
      } else {
        tourGapArcRef.current.visible = false;
      }
    }
  }, [panchang, offsetDays, language, theme, selectedNakshatraIndex, tourState]);

  return (
    <div className="absolute inset-0 w-full h-full overflow-hidden">
      <div
        ref={containerRef}
        id="canvas-container"
        className="w-full h-full cursor-grab active:cursor-grabbing select-none"
        style={{ touchAction: 'none' }}
      />
    </div>
  );
};
