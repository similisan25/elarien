import * as THREE from 'three';

// Collects textured quads and turns them into one BufferGeometry (one draw call).
export class QuadBuilder {
  constructor() {
    this.positions = [];
    this.normals = [];
    this.uvs = [];
    this.indices = [];
  }

  // corners: 4 points [x, y, z], counter-clockwise seen from the front,
  // starting bottom-left. uv: { u0, u1, v0, v1 }.
  add(corners, normal, uv) {
    const start = this.positions.length / 3;
    const uvCorners = [[uv.u0, uv.v0], [uv.u1, uv.v0], [uv.u1, uv.v1], [uv.u0, uv.v1]];
    for (let i = 0; i < 4; i++) {
      this.positions.push(...corners[i]);
      this.normals.push(...normal);
      this.uvs.push(...uvCorners[i]);
    }
    this.indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }

  build() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    geometry.setIndex(this.indices);
    geometry.computeBoundingSphere();
    return geometry;
  }
}
