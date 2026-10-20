// Må lastes før alt annet som lager farger (første import i main.js).
// three.js r152+ regner hex-farger om fra sRGB til lineær automatisk. Settle ble laget med r128, der farger var lineære
// og koden selv kaller convertSRGBToLinear() der det trengs, så den automatiske omregningen slås av for å beholde fargene.
import * as THREE from 'three';

THREE.ColorManagement.enabled = false;

// r155+ bruker fysisk riktige lys; de gamle styrkene må ganges med π for samme lysnivå som før
export const LIGHT = Math.PI;
