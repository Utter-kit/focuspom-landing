#version 300 es
// Silk, adapted for FocusPom from David Haz's React Bits (2026).
// https://github.com/DavidHDev/react-bits/blob/main/src/content/Backgrounds/Silk/Silk.jsx
// MIT + Commons Clause. See public/react-bits-license.txt.
precision highp float;
uniform vec2 uView;
uniform float uTime;
uniform vec2 uPointer;
uniform vec2 uViewport;
uniform vec3 uLens;
uniform vec4 uWave;
out vec4 outColor;

float noise(vec2 texCoord) {
  const float e = 2.718281828;
  vec2 r = e * sin(e * texCoord);
  return fract(r.x * r.y * (1.0 + texCoord.x));
}

vec2 rotateUvs(vec2 uv, float angle) {
  float c = cos(angle);
  float s = sin(angle);
  return mat2(c, -s, s, c) * uv;
}

// React Bits' two travelling waves form the large folds and the fine ripples.
float silk(vec2 uv) {
  vec2 tex = rotateUvs(uv, 1.02) + vec2(.13, -.23);
  tex.y += .042 * sin(8.0 * tex.x - uTime);
  float folds = tex.x + tex.y + cos(3.0 * tex.x + 5.0 * tex.y) + .02 * uTime;
  float ripple = sin(20.0 * (tex.x + tex.y - .10 * uTime));
  return .6 + .4 * sin(5.0 * folds + .74 * ripple);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uView;
  // Work in CSS pixels so the wave is circular at any render resolution.
  vec2 pixel = vec2(uv.x, 1.0 - uv.y) * uViewport;
  vec2 toLens = pixel - uLens.xy;
  float spot = uLens.z * exp(-dot(toLens, toLens) / 21200.);
  vec2 shift = -.095 * spot * toLens;
  float crest = 0.;
  if (uWave.w > 0.) {
    vec2 delta = pixel - uWave.xy;
    float dist = length(delta);
    float edgeDistance = dist - uWave.z;
    float wave = uWave.w * exp(-edgeDistance * edgeDistance / 600.);
    shift += delta / max(dist, 1.) * wave * sin(edgeDistance * .115) * 22.;
    crest = wave * (.4 + .6 * cos(edgeDistance * .2));
  }
  uv += shift * vec2(1., -1.) / uViewport;
  float portrait = 1.0 - smoothstep(.65, 1.25, uView.x / uView.y);
  vec2 coord = (uv - .5) * mix(vec2(1.14, .90), vec2(.70, 1.18), portrait) + .5;
  coord += (uPointer - .5) * vec2(.045, .028);
  float pattern = silk(coord);
  float n = clamp((pattern - .2) / .8, 0.0, 1.0);
  vec2 stepSize = 1.4 / uView;
  float gx = silk(coord + vec2(stepSize.x, 0.0)) - pattern;
  float gy = silk(coord + vec2(0.0, stepSize.y)) - pattern;
  vec3 normal = normalize(vec3(-gx * 32.0, -gy * 32.0, 1.0));
  vec3 light = normalize(vec3(-.6, .72, .85) + vec3(uPointer - .5, 0.0) * .5);
  float relief = max(.1, 1.0 + (dot(normal, light) - light.z) * 1.2);
  vec3 halfway = normalize(light + vec3(0.0, 0.0, 1.0));
  float gloss = pow(max(dot(normal, halfway), 0.0), 36.0) * smoothstep(.3, .9, n);

  // Keep a pool of ink behind the copy and let silver crests wrap around the phone.
  vec2 center = mix(vec2(.77, .49), vec2(.59, .30), portrait);
  vec2 distanceToLight = (uv - center) * vec2(1.24, 1.0);
  float pool = exp(-3.1 * dot(distanceToLight, distanceToLight));
  float edge = smoothstep(.28, .67, length(uv - .5));
  float exposure = .19 + .62 * pool + .15 * edge;
  vec3 ink = vec3(.021, .035, .064) + vec3(.012, .035, .085) * pool;
  vec3 satin = vec3(.13, .20, .38) * (pow(n, 1.75) * relief);
  vec3 sheen = vec3(.51, .67, .96) * (.42 * gloss + .13 * pow(n, 6.0));

  // A folded edge widens at the ends and catches light as it travels.
  float t = uTime * .42;
  float x = uv.x + .018 * (uPointer.x - .5);
  float wave = .062 * sin(x * 5.1 + t) + .037 * sin(7.5 * x - t * .73);
  float bend = mix(.15 + .52 * x, .32 - .15 * x, portrait);
  float d = uv.y - bend - wave - .028 * (uPointer.y - .5);
  float span = .037 + .068 * (1. + cos(4.5 * x + t));
  float lightBand = exp(-abs(d) / span) * (.44 + .56 * smoothstep(-.02, .01, d));
  float filament = exp(-abs(d) / (.004 + .07 * span));
  vec3 blue = mix(vec3(.14,.33,.85), vec3(.30,.68,1.), .5 + .5 * sin(x * 5. - t));
  vec3 current = (blue * lightBand + vec3(.46,.66,1.) * filament * .69) * (.09 + .64 * pool);
  float grain = (noise(gl_FragCoord.xy) - .5) * .025;
  vec3 illumination = (satin + sheen) * min(1.1, exposure + .8 * spot);
  vec3 glow = vec3(.14, .37, .84) * spot * (.13 + .21 * n)
            + vec3(.40, .67, 1.) * (.55 * crest);
  outColor = vec4(ink + illumination + current + glow + grain, 1.0);
}
