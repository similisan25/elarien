import * as THREE from 'three';

// How far in front of the feet (towards the camera) the picture is drawn, in world units:
// enough that the ground right behind the feet (a step, a slope) never covers the figure.
const DEPTH_NUDGE = 0.35;

// Pixel picture of a character, standing on the ground with its feet at the origin.
// It always lies flat towards the screen, so it never looks skewed at the screen edges,
// and the whole picture is drawn at the depth of its feet: a higher ledge right behind
// the figure no longer cuts its upper half away ("sinking into the grass").
export function createBillboard(texture, width = 1) {
  const material = new THREE.SpriteMaterial({ map: texture, alphaTest: 0.5 });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <logdepthbuf_vertex>',
      `{
        vec4 feet = modelViewMatrix[ 3 ];
        feet.z += ${DEPTH_NUDGE.toFixed(2)};
        vec4 feetClip = projectionMatrix * feet;
        gl_Position.z = feetClip.z / feetClip.w * gl_Position.w;
      }
      #include <logdepthbuf_vertex>`,
    );
  };
  material.customProgramCacheKey = () => 'billboard-feet-depth';
  const sprite = new THREE.Sprite(material);
  sprite.center.set(0.5, 0); // anchor at the bottom middle (the feet)
  sprite.scale.set(width, width, 1);
  return sprite;
}
