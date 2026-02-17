/**
 * 模型工厂模块 - 玩家/敌人模型创建、模板包装、职业着色、挂件
 */
import * as THREE from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { polishMaterialForLighting as polishMaterialForLightingUtil } from '../models';
import { createPrimitiveEnemy as createPrimitiveEnemyUtil } from '../models';
import { getTeamColor } from '../team-utils';
import type { EnemyTypeConfig } from '../../runtime-config';
import type { PlayerClassId, TeamId } from '../types';
import type { ClassVisualStyle } from '../types';

export interface IModelFactoryContext {
  playerTemplate: THREE.Object3D | null;
  enemyTemplate: THREE.Object3D | null;
  bossTemplate: THREE.Object3D | null;
  enemyTypeTemplates: Map<string, THREE.Object3D | null>;
  getClassVisualStyle: (classId: PlayerClassId) => ClassVisualStyle;
}

export function wrapModelTemplate(template: THREE.Object3D, targetHeight: number): THREE.Group {
  const clone = cloneSkeleton(template);
  const bounds = new THREE.Box3().setFromObject(clone);
  const size = new THREE.Vector3();
  bounds.getSize(size);
  if (size.y > 0.0001) {
    const scale = targetHeight / size.y;
    clone.scale.setScalar(scale);
  }

  const scaledBounds = new THREE.Box3().setFromObject(clone);
  const center = new THREE.Vector3();
  scaledBounds.getCenter(center);
  clone.position.sub(center);
  clone.position.y += targetHeight * 0.5;

  clone.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const material of materials) {
        polishMaterialForLightingUtil(material);
      }
    }
  });

  const group = new THREE.Group();
  group.add(clone);
  group.position.y = 0.86;
  return group;
}

export function applyClassTintToModel(
  model: THREE.Group,
  classId: PlayerClassId,
  teamId: TeamId,
  isRemote: boolean,
  getClassVisualStyle: (id: PlayerClassId) => ClassVisualStyle
): void {
  const style = getClassVisualStyle(classId);
  const accent = new THREE.Color(style.emblem);
  const teamTint = new THREE.Color(getTeamColor(teamId));
  const palette = [style.body, style.robe, style.trim, style.mane];
  let index = 0;

  model.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;

    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const tint = new THREE.Color(palette[index % palette.length]);
    const nextMaterials = materials.map((material) => {
      const cloned = material.clone();
      if (cloned instanceof THREE.MeshStandardMaterial || cloned instanceof THREE.MeshPhysicalMaterial) {
        cloned.color.lerp(tint, 0.58);
        cloned.emissive.lerp(accent, 0.2);
        if (isRemote && teamId !== 'free') {
          cloned.emissive.lerp(teamTint, 0.2);
          cloned.emissiveIntensity = Math.max(cloned.emissiveIntensity, 0.22);
        }
      }
      return cloned;
    });
    mesh.material = Array.isArray(mesh.material) ? nextMaterials : nextMaterials[0];
    index += 1;
  });
}

export function attachClassAccessory(
  model: THREE.Group,
  classId: PlayerClassId,
  teamId: TeamId,
  isRemote: boolean,
  getClassVisualStyle: (id: PlayerClassId) => ClassVisualStyle
): void {
  const style = getClassVisualStyle(classId);
  const glow = new THREE.MeshStandardMaterial({
    color: style.emblem,
    emissive: style.emblem,
    emissiveIntensity: 0.85,
    roughness: 0.28,
    metalness: 0.58
  });

  const accessory = new THREE.Group();
  switch (classId) {
    case 'marksman': {
      const quiver = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 0.16), glow.clone());
      quiver.position.set(0, 0.28, -0.42);
      accessory.add(quiver);
      break;
    }
    case 'stormlancer': {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.22, 8), glow.clone());
      shaft.rotation.z = Math.PI / 2;
      shaft.position.set(0.34, 0.16, 0.05);
      accessory.add(shaft);
      break;
    }
    case 'blazeguard': {
      const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.07, 14), glow.clone());
      shield.rotation.x = Math.PI / 2;
      shield.position.set(0, 0.18, 0.48);
      accessory.add(shield);
      break;
    }
    case 'mystic': {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), glow.clone());
      orb.position.set(0.34, 0.5, 0.06);
      accessory.add(orb);
      break;
    }
    case 'warden': {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.11, 0.14), glow.clone());
      plate.position.set(0, 0.44, -0.02);
      accessory.add(plate);
      break;
    }
    case 'saboteur': {
      const satchelL = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), glow.clone());
      satchelL.position.set(-0.24, 0.02, -0.2);
      const satchelR = satchelL.clone();
      satchelR.position.x = 0.24;
      accessory.add(satchelL, satchelR);
      break;
    }
    case 'assassin': {
      const bladeL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 0.06), glow.clone());
      bladeL.position.set(-0.3, 0.08, 0.06);
      bladeL.rotation.z = 0.3;
      const bladeR = bladeL.clone();
      bladeR.position.x = 0.3;
      bladeR.rotation.z = -0.3;
      accessory.add(bladeL, bladeR);
      break;
    }
    case 'support': {
      const pennant = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.04), glow.clone());
      pennant.position.set(-0.34, 0.32, -0.06);
      accessory.add(pennant);
      break;
    }
  }

  if (accessory.children.length > 0) {
    accessory.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
    model.add(accessory);
  }

  if (isRemote && teamId !== 'free') {
    const teamColor = getTeamColor(teamId);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.86, 0.045, 10, 28),
      new THREE.MeshStandardMaterial({
        color: teamColor,
        emissive: teamColor,
        emissiveIntensity: 0.7,
        transparent: true,
        opacity: 0.75
      })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.7;
    model.add(ring);
  }
}

export function createPrimitivePlayer(
  classId: PlayerClassId,
  isRemote: boolean,
  teamId: TeamId,
  getClassVisualStyle: (id: PlayerClassId) => ClassVisualStyle
): THREE.Group {
  const style = getClassVisualStyle(classId);
  const group = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.52, 0.8, 5, 10),
    new THREE.MeshStandardMaterial({
      color: style.body,
      roughness: 0.12,
      metalness: 0.72,
      emissive: style.emblem,
      emissiveIntensity: 0.18
    })
  );
  body.castShadow = true;

  const robe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.68, 1.18, 12),
    new THREE.MeshStandardMaterial({ color: style.robe, roughness: 0.32, metalness: 0.38 })
  );
  robe.position.y = -0.33;
  robe.castShadow = true;

  const emblem = new THREE.Mesh(
    new THREE.CircleGeometry(0.15, 12),
    new THREE.MeshStandardMaterial({
      color: style.emblem,
      emissive: style.emblem,
      emissiveIntensity: 0.52,
      metalness: 0.82,
      roughness: 0.2
    })
  );
  emblem.position.set(0, 0.02, 0.54);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.8, 0.15);

  const cranium = new THREE.Mesh(
    new THREE.BoxGeometry(0.35, 0.4, 0.4),
    new THREE.MeshStandardMaterial({ color: style.body, metalness: 0.72, roughness: 0.24 })
  );

  const snout = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.25, 0.5),
    new THREE.MeshStandardMaterial({ color: style.trim, metalness: 0.62, roughness: 0.36 })
  );
  snout.position.set(0, -0.05, 0.3);

  const earL = new THREE.Mesh(
    new THREE.ConeGeometry(0.08, 0.25, 4),
    new THREE.MeshStandardMaterial({ color: style.robe })
  );
  earL.position.set(-0.15, 0.25, 0);

  const earR = earL.clone();
  earR.position.set(0.15, 0.25, 0);

  const mane = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.6, 0.25),
    new THREE.MeshStandardMaterial({ color: style.mane, emissive: style.emblem, emissiveIntensity: 0.42 })
  );
  mane.position.set(0, -0.1, -0.2);

  headGroup.add(cranium, snout, earL, earR, mane);
  group.add(body, robe, emblem, headGroup);

  attachClassAccessory(group, classId, teamId, isRemote, getClassVisualStyle);

  group.position.set(0, 0.86, 0);
  return group;
}

export function createPlayerModel(
  ctx: IModelFactoryContext,
  classId: PlayerClassId,
  teamId: TeamId,
  isRemote: boolean
): THREE.Group {
  if (ctx.playerTemplate) {
    const model = wrapModelTemplate(ctx.playerTemplate, 1.8);
    applyClassTintToModel(model, classId, teamId, isRemote, ctx.getClassVisualStyle);
    attachClassAccessory(model, classId, teamId, isRemote, ctx.getClassVisualStyle);
    return model;
  }
  return createPrimitivePlayer(classId, isRemote, teamId, ctx.getClassVisualStyle);
}

export function createEnemyModel(
  ctx: IModelFactoryContext,
  enemyType: EnemyTypeConfig,
  isBoss: boolean
): THREE.Group {
  const specificTemplate = ctx.enemyTypeTemplates.get(enemyType.id) ?? null;
  const template = specificTemplate ?? (isBoss ? ctx.bossTemplate ?? ctx.enemyTemplate : ctx.enemyTemplate);
  if (template) {
    return wrapModelTemplate(template, isBoss ? 2.8 : 1.6);
  }
  return createPrimitiveEnemyUtil(enemyType.behavior, isBoss);
}
