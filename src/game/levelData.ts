import { CutsceneSlide, EndingType, PlayBeat } from './types';

export interface ObstacleDef {
  id: string;
  x: number;
  y?: number;
  width: number;
  height: number;
  kind: 'cart_veg' | 'cart_fruit' | 'laundry' | 'chicken_cage' | 'water_tank';
  route?: 'street' | 'roof' | 'both';
}

export interface CrowdZoneDef {
  id: string;
  startX: number;
  endX: number;
  variant: 'bazaar' | 'tea_stall';
}

export interface RoofSegmentDef {
  id: string;
  startX: number;
  endX: number;
  y: number;
}

export interface HideSpotDef {
  id: string;
  x: number;
  width: number;
  kind: 'sack_pile' | 'hand_cart';
}

export const BEAT_TITLES: Record<PlayBeat, string> = {
  2: 'The Bread',
  3: 'Chase A: Bazaar Street',
  4: 'Blocked Alley',
  5: 'Chase B: Roofs or Crowd',
  6: 'The Locked Gate',
  7: 'Home Lane',
};

// Beat 2: Bazaar Square (1.5 screens: 0..18)
export const BEAT2_LAYOUT = {
  startX: 0.6,
  stallX: 12.0,
  exitX: 17.5,
  hideSpots: [
    { id: 'b2_sack', x: 4.0, width: 1.7, kind: 'sack_pile' },
    { id: 'b2_cart', x: 8.0, width: 1.9, kind: 'hand_cart' },
  ] as HideSpotDef[],
};

// Beat 3: Chase A, bazaar street (~400 u; scaled cleanly to crisp 1:1.65 world spacing for 60-75s thrilling pace)
// We keep spec units directly! At groundSpeed 5.4 u/s, 390 u / 5.4 ≈ 72 seconds — matches spec's 75 s!
export const BEAT3_LAYOUT = {
  length: 390,
  obstacles: [
    { id: 'b3_o1', x: 30, width: 2.1, height: 1.15, kind: 'cart_veg', route: 'both' },
    { id: 'b3_o2', x: 60, width: 2.2, height: 1.2, kind: 'laundry', route: 'both' },
    { id: 'b3_o3', x: 150, width: 2.1, height: 1.15, kind: 'cart_fruit', route: 'both' },
    { id: 'b3_o4', x: 170, width: 1.8, height: 1.0, kind: 'chicken_cage', route: 'both' },
    { id: 'b3_o5', x: 200, width: 2.2, height: 1.2, kind: 'laundry', route: 'both' },
    { id: 'b3_o6', x: 300, width: 2.1, height: 1.15, kind: 'cart_veg', route: 'both' },
    { id: 'b3_o7', x: 330, width: 2.2, height: 1.2, kind: 'laundry', route: 'both' },
    { id: 'b3_o8', x: 345, width: 2.1, height: 1.15, kind: 'cart_fruit', route: 'both' },
  ] as ObstacleDef[],
  crowds: [
    { id: 'b3_c1', startX: 90, endX: 120, variant: 'bazaar' },
    { id: 'b3_c2', startX: 230, endX: 270, variant: 'bazaar' },
  ] as CrowdZoneDef[],
};

// Beat 4: Blocked Alley (13 u arena)
export const BEAT4_LAYOUT = {
  minX: 0.6,
  maxX: 12.4,
  kaiStartX: 2.2,
  shopBoy1X: 11.4,
  shopBoy2X: 1.1,
  shopBoy2Delay: 3.0,
};

// Beat 5: Chase B, roofs or crowd (~470 u)
export const BEAT5_LAYOUT = {
  length: 470,
  ladderX: 20,
  roofY: 3.8,
  // Gaps are 4 u: Kai's roof jump covers about 5 u (see tuning.ts)
  roofs: [
    { id: 'b5_r1', startX: 20, endX: 120, y: 3.8 },
    { id: 'b5_r2', startX: 124, endX: 220, y: 3.8 },
    { id: 'b5_r3', startX: 224, endX: 300, y: 3.8 },
  ] as RoofSegmentDef[],
  obstacles: [
    { id: 'b5_tank', x: 150, y: 3.8, width: 1.9, height: 1.25, kind: 'water_tank', route: 'roof' },
    { id: 'b5_s1', x: 160, y: 0, width: 2.1, height: 1.15, kind: 'cart_veg', route: 'street' },
    { id: 'b5_s2', x: 190, y: 0, width: 2.2, height: 1.2, kind: 'laundry', route: 'street' },
    { id: 'b5_m1', x: 330, y: 0, width: 2.1, height: 1.15, kind: 'cart_fruit', route: 'both' },
    { id: 'b5_m2', x: 360, y: 0, width: 2.2, height: 1.2, kind: 'laundry', route: 'both' },
  ] as ObstacleDef[],
  crowds: [
    { id: 'b5_c1', startX: 30, endX: 140, variant: 'bazaar' },
    { id: 'b5_c2', startX: 200, endX: 280, variant: 'bazaar' },
    { id: 'b5_c3', startX: 390, endX: 420, variant: 'bazaar' },
  ] as CrowdZoneDef[],
};

// Beat 6: The Locked Gate (13 u puzzle courtyard)
export const BEAT6_LAYOUT = {
  minX: 0.6,
  maxX: 13.4,
  kaiStartX: 2.0,
  crateStartX: 4.0,
  crateWidth: 1.15,
  crateHeight: 1.15,
  wallX: 9.0,
  wallWidth: 1.2,
  wallHeight: 2.55,
  ropeX: 9.0,
  gateX: 11.2,
  exitX: 13.0,
};

// Beat 7: Home Lane (~210 u)
export const BEAT7_LAYOUT = {
  length: 210,
  doorX: 210,
  obstacles: [
    { id: 'b7_o1', x: 30, width: 2.1, height: 1.15, kind: 'cart_veg', route: 'both' },
    { id: 'b7_o2', x: 140, width: 2.2, height: 1.2, kind: 'laundry', route: 'both' },
  ] as ObstacleDef[],
  crowds: [
    { id: 'b7_c1', startX: 60, endX: 100, variant: 'tea_stall' },
  ] as CrowdZoneDef[],
};

// Beat 1: Hungry Night cutscene script
export const INTRO_CUTSCENE: CutsceneSlide[] = [
  {
    panel: 'cs1_panel_01',
    line: 'A cracked room on the edge of Ashpur. Moonlight slips through the tin roof where Lia curls beneath a thin blanket.',
    music: 'sad_piano',
  },
  {
    panel: 'cs1_panel_02',
    speaker: 'Lia',
    portrait: 'lia_sad',
    line: "Bhaiya... I'm not hungry. Really.",
    sfx: 'sfx_stomach_growl',
  },
  {
    panel: 'cs1_panel_03',
    speaker: 'Kai',
    portrait: 'kai_sad',
    line: 'Three days...',
    sfx: 'sfx_tin_empty',
  },
  {
    panel: 'cs1_panel_04',
    speaker: 'Kai',
    portrait: 'kai_normal',
    line: "Stay here. I'll be back before you wake up.",
  },
  {
    panel: 'cs1_panel_05',
    line: 'Dawn breaks over the spice stalls and clay ovens of Ashpur Bazaar. Grub is already lifting fresh rotis from the tandoor.',
    music: 'bazaar_amb',
  },
];

// Beat 8: 3 Endings
export const ENDING_CUTSCENES: Record<
  EndingType,
  { title: string; subtitle: string; slides: CutsceneSlide[] }
> = {
  caught: {
    title: 'Pakra Gaya',
    subtitle: 'Caught in the bazaar',
    slides: [
      {
        panel: 'end_caught_01',
        speaker: 'Grub',
        portrait: 'grub_angry',
        line: 'Got you, little street rat! Hand back my bread!',
        sfx: 'vo_grub_catch',
        music: 'sad_piano',
      },
      {
        panel: 'end_caught_02',
        speaker: 'Kai',
        portrait: 'kai_sad',
        line: "I'm sorry, Lia.",
        sfx: 'sfx_body_fall',
      },
    ],
  },
  followed: {
    title: 'Peecha Kiya Gaya',
    subtitle: 'Followed all the way home',
    slides: [
      {
        panel: 'end_followed_01',
        speaker: 'Lia',
        portrait: 'lia_happy',
        line: "Warm roti! Bhaiya, you found so much—wait... who's at the door?",
        music: 'sad_piano',
      },
      {
        panel: 'end_followed_02',
        speaker: 'Grub',
        portrait: 'grub_smug',
        line: 'Now I know where you rats live.',
        sfx: 'sfx_door_bang',
      },
    ],
  },
  happy: {
    title: 'Khushi',
    subtitle: 'Safe before sunrise fades',
    slides: [
      {
        panel: 'end_happy_01',
        speaker: 'Lia',
        portrait: 'lia_happy',
        line: "It's still warm! Eat with me, Bhaiya—don't give me the whole piece!",
        music: 'happy_end',
      },
      {
        panel: 'end_happy_02',
        speaker: 'Kai',
        portrait: 'kai_normal',
        line: "I can't do this every day.",
      },
    ],
  },
};
