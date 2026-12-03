// PROTOTYPE — voqea joyi: yangi foto-ko'zdan kechirish (standart) yoki eski 3D xona (?variant=3d).
import React from 'react';
import { ScenePhotoInspection } from './ScenePhotoInspection';

export const SceneVariantSwitch: React.FC<{ legacy3d: React.ReactNode }> = ({ legacy3d }) => {
  let v = 'photo';
  try {
    v = new URLSearchParams(window.location.search).get('variant') === '3d' ? '3d' : 'photo';
  } catch {
    /* default */
  }
  return v === '3d' ? <>{legacy3d}</> : <ScenePhotoInspection />;
};
