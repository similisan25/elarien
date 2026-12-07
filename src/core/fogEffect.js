import * as THREE from 'three';

const GREY = 0.88; // how much colour the fog takes away (1 = fully grey)
const RING = 0.06; // width of the bright front of a wave, in screen heights

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const fragmentShader = `
  uniform sampler2D picture;
  uniform float greyOutside;
  uniform float greyInside;
  uniform vec2 center;
  uniform float radius;
  uniform float aspect;
  uniform float ring;
  varying vec2 vUv;
  void main() {
    vec4 color = texture2D(picture, vUv);
    float dist = length((vUv - center) * vec2(aspect, 1.0));
    float inside = 1.0 - smoothstep(radius - ${RING.toFixed(2)}, radius, dist);
    float grey = mix(greyOutside, greyInside, inside);
    float light = dot(color.rgb, vec3(0.299, 0.587, 0.114));
    vec3 mist = mix(vec3(light), vec3(0.55, 0.57, 0.62), 0.2);
    color.rgb = mix(color.rgb, mist, grey * ${GREY.toFixed(2)});
    float front = inside * (1.0 - inside) * 4.0; // 1 at the middle of the wave's edge
    color.rgb += front * ring * vec3(0.5, 0.45, 0.25);
    gl_FragColor = color;
    #include <colorspace_fragment>
  }
`;

// The fog of forgetting (design.md, section 2): areas in the fog lose their colour.
// The picture is drawn into a texture first and then shown greyed. A wave can bring the
// colour back (or take it away), growing in a circle from a point in the world.
// Without fog and without a wave the scene is drawn straight to the screen, as before.
export function createFogEffect(renderer) {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const target = new THREE.WebGLRenderTarget(size.x, size.y, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    generateMipmaps: false,
  });
  const uniforms = {
    picture: { value: target.texture },
    greyOutside: { value: 0 },
    greyInside: { value: 0 },
    center: { value: new THREE.Vector2(0.5, 0.5) },
    radius: { value: 0 },
    aspect: { value: size.x / size.y },
    ring: { value: 0 },
  };
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader }));
  quad.frustumCulled = false;
  const postScene = new THREE.Scene();
  postScene.add(quad);
  const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  let grey = 0; // 0 = full colour, 1 = in the fog
  let wave = null; // { point, from, to, time, duration, done }
  const projected = new THREE.Vector3();

  window.addEventListener('resize', () => {
    renderer.getDrawingBufferSize(size);
    target.setSize(size.x, size.y);
    uniforms.aspect.value = size.x / size.y;
  });

  return {
    // Fog on or off at once (e.g. when entering an area).
    setGrey(on) {
      wave?.done();
      wave = null;
      grey = on ? 1 : 0;
    },
    isGrey: () => grey > 0,
    // A wave from a point in the world; resolves when it has covered the whole screen.
    wave(point, toGrey, duration = 3) {
      wave?.done();
      return new Promise((done) => {
        wave = { point: point.clone(), from: grey, to: toGrey ? 1 : 0, time: 0, duration, done };
      });
    },
    render(scene, camera, dt) {
      if (wave) {
        wave.time += dt;
        const t = Math.min(1, wave.time / wave.duration);
        projected.copy(wave.point).project(camera);
        uniforms.center.value.set(projected.x * 0.5 + 0.5, projected.y * 0.5 + 0.5);
        uniforms.radius.value = t * t * 2.2 + RING; // starts slowly, then sweeps over everything
        uniforms.greyOutside.value = wave.from;
        uniforms.greyInside.value = wave.to;
        uniforms.ring.value = 1 - t;
        if (t >= 1) {
          grey = wave.to;
          wave.done();
          wave = null;
        }
      }
      if (!wave) {
        uniforms.greyOutside.value = grey;
        uniforms.greyInside.value = grey;
        uniforms.ring.value = 0;
      }
      if (!wave && grey === 0) {
        renderer.render(scene, camera); // nothing to grey: no extra step
        return;
      }
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(postScene, postCamera);
    },
  };
}
