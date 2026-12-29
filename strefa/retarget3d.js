import * as THREE from './lib/three.module.min.js?v=0.6.3';
// Retarget donor clips onto the Modular Men rig by matching limb directions.
// The donor rest pose already has lowered arms, while Modular Men rest is a T-pose,
// so applying only the delta from the donor rest leaves the arms stuck sideways.

function boneMap(root) {
  const m = new Map();
  root.traverse(o => { if (o.isBone && !m.has(o.name)) m.set(o.name, o); });
  return m;
}
function depthOf(o) { let d = 0; while (o.parent) { d++; o = o.parent; } return d; }

const CHILD = {
  Hips: 'Abdomen', Abdomen: 'Torso', Torso: 'Chest', Chest: 'Neck', Neck: 'Head',
  ShoulderL: 'UpperArmL', UpperArmL: 'LowerArmL', LowerArmL: 'HandL',
  ShoulderR: 'UpperArmR', UpperArmR: 'LowerArmR', LowerArmR: 'HandR',
  UpperLegL: 'LowerLegL', LowerLegL: 'FootL',
  UpperLegR: 'LowerLegR', LowerLegR: 'FootR'
};

export function retargetClips(donorRoot, targetRoot, clips) {
  const D = boneMap(donorRoot), T = boneMap(targetRoot);
  const saved = [];
  donorRoot.traverse(o => saved.push([o, o.position.clone(), o.quaternion.clone(), o.scale.clone()]));
  const savedT = [];
  targetRoot.traverse(o => savedT.push([o, o.position.clone(), o.quaternion.clone()]));
  donorRoot.updateMatrixWorld(true);
  targetRoot.updateMatrixWorld(true);

  const tRestW = new Map();
  for (const [n, b] of T) tRestW.set(n, b.getWorldQuaternion(new THREE.Quaternion()));
  const tRestDir = new Map();
  for (const [n, child] of Object.entries(CHILD)) {
    if (!T.has(n) || !T.has(child)) continue;
    const a = T.get(n).getWorldPosition(new THREE.Vector3());
    const b = T.get(child).getWorldPosition(new THREE.Vector3());
    tRestDir.set(n, b.sub(a).normalize());
  }
  const hipsT = T.get('Hips');
  const tHipsRestP = hipsT.position.clone();
  const hipsD = D.get('Hips');
  const dHipsRestP = hipsD.getWorldPosition(new THREE.Vector3());
  const ratio = Math.abs(hipsT.getWorldPosition(new THREE.Vector3()).y - targetRoot.getWorldPosition(new THREE.Vector3()).y) /
                Math.max(1e-4, Math.abs(dHipsRestP.y - donorRoot.getWorldPosition(new THREE.Vector3()).y));

  const order = [...T.values()].filter(b => D.has(b.name)).sort((a, b) => depthOf(a) - depthOf(b));
  const mixer = new THREE.AnimationMixer(donorRoot);
  const out = [];
  const swing = new THREE.Quaternion();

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

      // Hips orientation: copy donor hips world rotation relative to its rest, applied to target rest.
      // Direction matching is used for limbs; hips use the donor delta so the torso turns with the stride.
      for (const tb of order) {
        const db = D.get(tb.name);
        let desired;
        const childName = CHILD[tb.name];
        if (childName && D.has(childName) && tRestDir.has(tb.name)) {
          const a = db.getWorldPosition(new THREE.Vector3());
          const b = D.get(childName).getWorldPosition(new THREE.Vector3());
          const dir = b.sub(a).normalize();
          swing.setFromUnitVectors(tRestDir.get(tb.name), dir);
          desired = swing.clone().multiply(tRestW.get(tb.name));
        } else {
          // Feet, hands, head: keep target rest orientation relative to parent after parent is posed.
          desired = null;
        }
        if (desired) {
          const pw = tb.parent.getWorldQuaternion(new THREE.Quaternion());
          tb.quaternion.copy(pw.invert().multiply(desired));
        } else {
          // keep rest local rotation
        }
        tb.updateMatrixWorld(true);
        const arr = rot.get(tb.name);
        arr[i * 4] = tb.quaternion.x; arr[i * 4 + 1] = tb.quaternion.y; arr[i * 4 + 2] = tb.quaternion.z; arr[i * 4 + 3] = tb.quaternion.w;
      }
      // Vertical bob only, scaled. Drop horizontal root motion so the body stays over the ring.
      const hp = hipsD.getWorldPosition(new THREE.Vector3()).sub(dHipsRestP).multiplyScalar(ratio);
      const parentInv = hipsT.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
      hp.applyQuaternion(parentInv);
      hipPos[i * 3] = tHipsRestP.x;
      hipPos[i * 3 + 1] = tHipsRestP.y + THREE.MathUtils.clamp(hp.y, -0.08, 0.08);
      hipPos[i * 3 + 2] = tHipsRestP.z;
    }
    action.stop();
    mixer.uncacheClip(clip);
    const tracks = [];
    for (const tb of order) tracks.push(new THREE.QuaternionKeyframeTrack(tb.name + '.quaternion', times, rot.get(tb.name)));
    tracks.push(new THREE.VectorKeyframeTrack(hipsT.name + '.position', times, hipPos));
    out.push(new THREE.AnimationClip(clip.name, clip.duration, tracks));
  }
  for (const [o, p, q, s] of saved) { o.position.copy(p); o.quaternion.copy(q); o.scale.copy(s); }
  donorRoot.updateMatrixWorld(true);
  for (const [o, p, q] of savedT) { o.position.copy(p); o.quaternion.copy(q); }
  targetRoot.updateMatrixWorld(true);
  return out;
}
