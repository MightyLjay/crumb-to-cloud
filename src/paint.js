// The one material of the world. Light was worked out in Blender, so this only shows it, and adds what depends on where you stand: shine.
import { Color, ShaderMaterial, SRGBColorSpace, Vector3 } from 'three';

const vertex = /* glsl */ `
#ifdef MAPPED
varying vec2 vUv;
#endif
attribute vec4 color;
varying vec4 vPaint;
varying vec3 vNormal, vAt;
void main() {
  #ifdef MAPPED
  vUv = uv;
  #endif
  vPaint = color;
  vNormal = mat3(modelMatrix) * normal;
  vec4 at = modelMatrix * vec4(position, 1.);
  vAt = at.xyz;
  gl_Position = projectionMatrix * viewMatrix * at;
}`;

const fragment = /* glsl */ `
#ifdef MAPPED
varying vec2 vUv;
uniform sampler2D light;
#endif
varying vec4 vPaint;
varying vec3 vNormal, vAt;
uniform vec3 tint, sun, high, low;
uniform float baked, glow;
void main() {
  vec3 c = vPaint.rgb * vPaint.rgb * 2.;   // colours travel as square roots, at half strength where the light is already in them
  float lit = 1.;
  #ifdef MAPPED
  vec3 l = texture2D(light, vUv).rgb;
  c *= l;
  lit = min(1., dot(l, vec3(.66)));
  #endif
  // Bread that is not won yet is still dough
  float grey = dot(c, vec3(.35, .5, .15));
  c = mix(vec3(1., .83, .56) * (.4 + grey * .75), c, baked);
  c = mix(c * tint, tint, glow);
  vec3 n = normalize(vNormal), v = normalize(cameraPosition - vAt), r = reflect(-v, n);
  float edge = pow(1. - max(dot(n, v), 0.), 4.);
  vec3 sky = mix(low, high, smoothstep(-.1, .7, r.y)) * step(-.25, r.y);
  float spark = pow(max(dot(r, sun), 0.), 90.) * 1.6;
  c += vPaint.a * (1. - glow) * lit * (sky * (.05 + edge * .5) + spark);
  c = mix(c, .62 + .38 * (1. - exp((.62 - c) / .38)), step(.62, c));   // bright spots roll off softly instead of burning out
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}`;

const shared = {
  sun: { value: new Vector3(-0.52, 0.78, 0.62).normalize() },
  high: { value: new Color('#5cb8f5') },
  low: { value: new Color('#eaf7ff') },
};

/** `light`: the picture with this piece's light. Without one, the light is already mixed into its colours. */
export function paint(light = null) {
  if (light) Object.assign(light, { colorSpace: SRGBColorSpace, flipY: false, generateMipmaps: true, anisotropy: 4 });
  return new ShaderMaterial({
    vertexShader: vertex, fragmentShader: fragment, defines: light ? { MAPPED: 1 } : {},
    uniforms: { ...shared, light: { value: light }, tint: { value: new Color(1, 1, 1) }, baked: { value: 1 }, glow: { value: 0 } },
  });
}
