/**
 * Procedural sky dome: gradient, sun disc with glow, horizon haze that matches
 * the fog colour (so buildings melt into the sky), and stars at night.
 */
import * as THREE from 'three';

export class Sky {
  readonly mesh: THREE.Mesh;
  readonly uniforms = {
    uZenith: { value: new THREE.Color('#1b3a4a') },
    uHorizon: { value: new THREE.Color('#d98a5c') },
    uFog: { value: new THREE.Color('#8a8a80') },
    uSunDir: { value: new THREE.Vector3(0.3, 0.2, -1).normalize() },
    uSunColor: { value: new THREE.Color('#ffd7a0') },
    uNight: { value: 0 },
    uStorm: { value: 0 },
    uTime: { value: 0 },
  };

  constructor() {
    const geo = new THREE.SphereGeometry(1, 32, 16);
    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          gl_Position = p.xyww; // always at far plane
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uZenith, uHorizon, uFog, uSunDir, uSunColor;
        uniform float uNight, uStorm, uTime;
        varying vec3 vDir;
        float hash(vec3 p){ p = fract(p*0.3183099+.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
        void main() {
          vec3 d = normalize(vDir);
          float h = clamp(d.y, -1.0, 1.0);
          vec3 col = mix(uHorizon, uZenith, pow(max(h, 0.0), 0.55));
          // horizon haze blends into fog colour
          float haze = exp(-max(h, 0.0) * 9.0);
          col = mix(col, uFog, haze * 0.85);
          if (h < 0.0) col = uFog;
          float sd = max(dot(d, normalize(uSunDir)), 0.0);
          float disc = smoothstep(0.9993, 0.9997, sd) * (1.0 - uStorm);
          float glow = pow(sd, 64.0) * 0.6 + pow(sd, 8.0) * 0.25;
          col += uSunColor * (disc * 3.0 + glow * (1.0 - uStorm * 0.7));
          // stars
          if (uNight > 0.01 && h > 0.0) {
            vec3 cell = floor(d * 420.0);
            float s = step(0.9985, hash(cell));
            float tw = 0.6 + 0.4 * sin(uTime * 2.0 + hash(cell + 3.1) * 40.0);
            col += vec3(s * tw * uNight * (1.0 - uStorm) * smoothstep(0.0, 0.25, h));
          }
          // storm: flatten towards grey-green
          col = mix(col, uFog * 0.9, uStorm * 0.6);
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -10;
    this.mesh.scale.setScalar(900);
  }

  follow(cam: THREE.Camera): void {
    this.mesh.position.copy(cam.position);
  }
}
