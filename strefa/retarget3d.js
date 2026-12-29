import * as THREE from './lib/three.module.min.js?v=0.6.2';

// World-space retarget of donor clips (rig with Body bone + IK feet) onto the Modular Men rig.
const _q = () => new THREE.Quaternion();
function boneMap(root) {
  const m = new Map();
  root.traverse(o => { if (o.isBone && !m.has(o.name)) m.set(o.name, o); });
  return m;
}
function depthOf(o) { let d = 0; while (o.parent) { d++; o = o.parent; } return d; }

export function retargetClips(donorRoot, targetRoot, clips) {
  const D = boneMap(donorRoot), T = boneMap(targetRoot);
  // remember donor pose
  const saved = [];
  donorRoot.traverse(o => saved.push([o, o.position.clone(), o.quaternion.clone(), o.scale.clone()]));
  const savedT = [];
  targetRoot.traverse(o => savedT.push([o, o.position.clone(), o.quaternion.clone()]));
  donorRoot.updateMatrixWorld(true);
  targetRoot.updateMatrixWorld(true);
  const dRestW = new Map(), tRestW = new Map();
  for (const [n, b] of D) dRestW.set(n, b.getWorldQuaternion(_q()));
  for (const [n, b] of T) tRestW.set(n, b.getWorldQuaternion(_q()));
  const hipsD = D.get('Hips'), hipsT = T.get('Hips');
  const dHipsRestP = hipsD.getWorldPosition(new THREE.Vector3());
  const tHipsRestP = hipsT.position.clone();
  const ratio = Math.abs(hipsT.getWorldPosition(new THREE.Vector3()).y - targetRoot.getWorldPosition(new THREE.Vector3()).y) /
                Math.max(1e-4, Math.abs(dHipsRestP.y - donorRoot.getWorldPosition(new THREE.Vector3()).y));
  const order = [...T.values()].filter(b => D.has(b.name)).sort((a, b) => depthOf(a) - depthOf(b));

  const mixer = new THREE.AnimationMixer(donorRoot);
  const out = [];
  for (const clip of clips) {
    const fps = 30;
    const n = Math.max(2, Math.round(clip.duration * fps) + 1);
    const times = new Float32Array(n);
    const rot = new Map(order.map(b => [b.name, new Float32Array(n * 4)]));
    const hipPos = new Float32Array(n * 3);
    const action = mixer.clipAction(clip);
    action.play();
    for (let i = 0; i < n; i++) {
      const t = Math.min(clip.duration, i / fps);
      times[i] = t;
      mixer.setTime(t);
      donorRoot.updateMatrixWorld(true);
      // compute target local rotations in hierarchy order
      const worldOut = new Map();
      for (const tb of order) {
        const db = D.get(tb.name);
        const dAnim = db.getWorldQuaternion(_q());
        const delta = dAnim.multiply(dRestW.get(tb.name).clone().invert());
        const desired = delta.multiply(tRestW.get(tb.name).clone());
        // parent world rotation on target: parent's current (already retargeted) world rotation
        const pw = tb.parent.getWorldQuaternion(_q());
        const local = pw.invert().multiply(desired);
        tb.quaternion.copy(local);
        tb.updateMatrixWorld(true);
        const arr = rot.get(tb.name);
        arr[i * 4] = local.x; arr[i * 4 + 1] = local.y; arr[i * 4 + 2] = local.z; arr[i * 4 + 3] = local.w;
      }
      const hp = hipsD.getWorldPosition(new THREE.Vector3()).sub(dHipsRestP).multiplyScalar(ratio);
      // hips parent is Root; convert world delta into parent space
      const parentInv = hipsT.parent.getWorldQuaternion(_q()).invert();
      hp.applyQuaternion(parentInv);
      const lp = tHipsRestP.clone().add(hp);
      hipPos[i * 3] = lp.x; hipPos[i * 3 + 1] = lp.y; hipPos[i * 3 + 2] = lp.z;
      // restore target rest for next sample? not needed, overwritten
    }
    action.stop();
    mixer.uncacheClip(clip);
    const tracks = [];
    for (const tb of order) {
      tracks.push(new THREE.QuaternionKeyframeTrack(tb.name + '.quaternion', times, rot.get(tb.name)));
    }
    tracks.push(new THREE.VectorKeyframeTrack(hipsT.name + '.position', times, hipPos));
    out.push(new THREE.AnimationClip(clip.name, clip.duration, tracks));
  }
  for (const [o, p, q, s] of saved) { o.position.copy(p); o.quaternion.copy(q); o.scale.copy(s); }
  donorRoot.updateMatrixWorld(true);
  for (const [o, p, q] of savedT) { o.position.copy(p); o.quaternion.copy(q); }
  targetRoot.updateMatrixWorld(true);
  return out;
}
