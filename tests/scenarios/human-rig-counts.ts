/** Source vertex counts of the resident human rig (pawnGeometry), shared by the
 * presentation tests so that a sculpting change is recorded in one place.
 * Since the female bust (2 December 2026) the reference torso carries the bust
 * facets on every rig; its sides and flat back are cut at the same crests so
 * the closed surface keeps no T-junction, and plate armour follows them. */
export const HUMAN_RIG_VERTICES={ordinary:6939,smithing:7638} as const;
/** Each resident weapon family adds its own exact count to the rig. */
export const WEAPON_FAMILY_VERTICES={mace:216,longsword:216,spear:252} as const;
/** Plate armour pieces inside the smithing rig. */
export const PLATE_ARMOR_VERTICES=627;
/** The single closed surface of the shared reference torso. */
export const REFERENCE_TORSO_VERTICES=240;
/** Positions of the PawnLayer feedback source (shared, indexed rig) for an
 * ordinary colony and after each resident family extension. */
export const HUMAN_LAYER_VERTICES={
  ordinary:4313,
  smithing:4728,
  smithingMace:4872,
  smithingMaceLongsword:5016,
  smithingMaceLongswordSpear:5184,
} as const;
