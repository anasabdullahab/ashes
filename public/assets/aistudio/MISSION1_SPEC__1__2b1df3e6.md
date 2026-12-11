# Mission 1 "Bhook" — Full Production Spec

Where this spec and TASKS.md differ, **this spec wins**.

**Visual approach (updated): 2.5D.** Side-scrolling gameplay on one line with a side-view camera, but characters and the near play area are **3D** (low-poly, anime cel-shading + outlines). Far background = 2D painted parallax layers. 3D models start as **placeholders** and are swapped later for final GLB files with the same names and animation names.

## Rules: zero budget, few rebuilds
- Built once, from this spec, free tools and free assets only. Assets only CC0, MIT, Pixabay License, or "free for commercial use"; CC-BY only with credit; never NonCommercial. Every asset goes into `CREDITS.txt` (file, source link, license).
- Placeholders first, art later: real art/sound replaces placeholders by dropping in files with the exact names below — no code change.
- All tunable numbers live in `data/mission1_tuning.tres` (owner edits them in the Inspector).
- "Only change X, don't touch anything else."

## Mission at a glance (about 7–8 minutes)
| # | Beat | Type | Time | Teaches |
| --- | --- | --- | --- | --- |
| 0 | Title card | Screen | 5 s | — |
| 1 | Hungry night | Cutscene (comic panels + dialogue) | 60 s | Story, Kai and Lia |
| 2 | The bread | Stealth, free walking | 45 s | Walk, hide, Grub's eye |
| 3 | Chase A: bazaar street | Runner | 75 s | Jump, slide, crowd, Nazar meter |
| 4 | Blocked alley | Arena lock (small fight) | 45 s | Push combo, dodge |
| 5 | Chase B: roofs or crowd | Runner with route choice | 90 s | Ladder, roofs, gaps, route choice |
| 6 | The locked gate | Puzzle stop | 45 s | Push, climb, use the world |
| 7 | Home lane | Runner, final | 40 s | Hiding before home |
| 8 | Ending | Cutscene (1 of 3) | 30–40 s | Choices matter |

Fail (3 hearts lost, or Grub catches Kai) restarts from the **last checkpoint**: start of beats 3, 4, 5, 6, 7.

## Beat by beat

### Beat 0: Title card (5 s)
Black screen, fade in "Chapter 1: Ashpur", then "Mission 1: Bhook". `amb_wind_night` quietly. Tap skips.

### Beat 1: Hungry night (cutscene, 60 s)
Panels `cs1_panel_01`–`05`, slow zoom, dialogue box + portraits at bottom. Music `mus_sad_piano`.
1. Panel 1: broken room at night, moonlight, Lia under a thin blanket.
2. Panel 2: Lia holding her stomach. `sfx_stomach_growl`. **Lia** (sad): "Bhaiya... I'm not hungry. Really."
3. Panel 3: Kai's hand shakes an empty tin. `sfx_tin_empty`. **Kai** (sad): "Three days..."
4. Panel 4: Kai tucks the blanket. **Kai** (normal): "Stay here. I'll be back before you wake up."
5. Panel 5: sunrise over the bazaar. Music fades into `amb_bazaar_day`.
Tap / Enter = next line. Skip button top-right.

### Beat 2: The bread (stealth, 45 s)
- Kai walks freely (no auto-run), left/right. Camera follows slowly.
- Grub at his stall talks to customers, turns around every 4–6 s (random). Eye icon over his head: open = watching, closed = looking away.
- Hide spots: sack pile, hand cart (standing behind = hidden).
- At the stall press interact (E / tap bread icon): grab 3 rotis, `sfx_grab`.
- Seen in the open: chase starts anyway but Nazar meter starts at 60 instead of 20.
- Grub turns, sees Kai, camera shake. **Grub** (angry): "THIEF! Stop that boy!" `vo_grub_thief`. Music `mus_chase` starts.

### Beat 3: Chase A, bazaar street (runner, 75 s)
- Auto-run, Grub behind. Hints in order: "Swipe up / Space to jump" (first cart), "Swipe down / Down to slide" (first laundry), "Crowds hide you" (first crowd). Nazar meter appears with a hint.
- Sounds: `sfx_step_ground` (with run), `sfx_jump`, `sfx_land`, `sfx_slide`, `sfx_hit`, `sfx_heart_lost`, `amb_crowd` (louder near crowds), `sfx_chicken` at the cage.

### Beat 4: Blocked alley (arena lock, 45 s)
- Two of Grub's **shop boys** (teenagers, sticks) block the alley. Camera stops, zooms in 10%, invisible walls on. Music `mus_fight`. **Shop boy 1**: "Where do you think you're going?"
- Kai's street moves: **attack (J / tap button) x3 = push → push → kick** (third knocks down), input buffering. **Dodge (Down / swipe down)** = quick roll, short invincibility.
- Enemies: 3 hits each; walk in, wind up 0.6 s (flash white), swing.
- Hit feel: 0.05 s hit-stop, small screen shake, knockback. `sfx_whoosh`, `sfx_punch_hit`, `sfx_kick_hit`, `sfx_body_fall`, `sfx_stick_swing`.
- Both down: walls off, zoom back, auto-run resumes, Grub gap +20. Phone: attack button visible only during fights.

### Beat 5: Chase B, roofs or crowd (90 s)
- Ladder hint: "Swipe up at the ladder to climb".
- Roof route: faster, gaps, water tanks, meter rises fast; `amb_wind_roof`, `sfx_step_roof`.
- Street route: long crowd under the roofs, slower but hidden. Routes meet at the gate.

### Beat 6: The locked gate (puzzle, 45 s)
- Camera stops. Timer bar 40 s (runs out = Grub catches Kai). Kai walks freely.
- Pieces: pushable wooden crate (hold interact + walk), high wall next to gate (too tall to jump), rope with hanging laundry above.
- Solution: push crate to wall → jump on crate → jump to wall top → pull rope (laundry drops on the gate path, Grub tangled, gap +25 ≈ 10 s) → drop down the other side.
- Without pulling the rope the mission continues, no bonus.
- `sfx_crate_push` (loop), `sfx_rope_pull`, `sfx_cloth_drop`, `sfx_puzzle_solved`.

### Beat 7: Home lane (40 s)
One crowd at a tea stall, one open stretch, warm glowing door far away. Reaching the door ends the run; Nazar meter at that moment picks the ending.

### Beat 8: Ending (30–40 s)
| Condition | Ending | What happens | After |
| --- | --- | --- | --- |
| Caught | **Pakra gaya** | Grub grabs Kai, takes the bread, shoves him. Night, Kai outside the door: "I'm sorry, Lia." `mus_sad_piano`, `sfx_body_fall`, `vo_grub_catch` | Retry from checkpoint |
| Home, meter ≥ 50 | **Peecha kiya gaya** | Lia eats happily. Door bangs, Grub takes everything: "Now I know where you rats live." `sfx_door_bang` | Retry from Beat 7 |
| Home, meter < 50 | **Khushi** | Kai and Lia share the bread, Lia laughs. Kai at the window: "I can't do this every day." `mus_happy_end` | Complete, stars |

Stars: 1 = complete, 2 = no heart lost, 3 = meter never above 50 during the chase.

## Level layout
Units: **1 unit = 100 px**. Start speeds: ground 5.4 u/s, roof 7.4, crowd 4.2 (tunable).

**Beat 2 square (1.5 screens):** 0 Kai enters · 4 sack pile (hide) · 8 hand cart (hide) · 12 Grub's stall · 18 exit to street.

**Beat 3 (~400 u):**
| Unit | Object | Action |
| --- | --- | --- |
| 30 | Vegetable cart | Jump |
| 60 | Laundry line | Slide |
| 90–120 | Crowd | Hide |
| 150 | Fruit cart | Jump |
| 170 | Chicken cage | Jump |
| 200 | Laundry line | Slide |
| 230–270 | Crowd | Hide |
| 300 | Cart | Jump |
| 330 + 345 | Laundry then cart | Slide, jump |
| 390 | Alley entrance | Checkpoint → Beat 4 |

**Beat 4 arena (13 u):** walls at 0 and 13; Kai enters at 2; shop boy 1 from 12, shop boy 2 from 1 after 3 s.

**Beat 5 (~480 u):**
| Unit | Roof route | Street route |
| --- | --- | --- |
| 20 | Ladder up | — |
| 20–120 | Roof 1 | Crowd 30–140 |
| 120–128 | Gap (jump) | — |
| 128–220 | Roof 2, tank at 150 | Cart 160, laundry 190 |
| 220–228 | Gap (jump) | Crowd 200–280 |
| 228–300 | Roof 3 (last), safe drop at end | — |
| 330 | Cart (both) | Jump |
| 360 | Laundry | Slide |
| 390–420 | Crowd | Hide |
| 470 | Locked gate | Checkpoint → Beat 6 |

**Beat 6 (13 u):** 2 Kai enters · 4 crate (1 u tall) · 9 high wall 2.5 u (Kai jumps 1.5) · 9 top: rope + laundry · 11 gate · 13 exit.

**Beat 7 (~210 u):** 30 cart · 60–100 tea stall crowd · 100–190 open lane · 140 laundry · 210 Kai's door.

**Grub gap:** starts 110 in Beat 3; arena +20; rope trick +25; carries across beats. Existing rates (meter +0.07 ground, +0.22 roof, −0.55 crowd per frame; 3 hearts; hit = −1 heart, gap −28) stay unless tuned.

## Characters and animations
3D characters (GLB, one humanoid rig, animations **in place**; code moves the character; run playback speed tied to movement speed so feet don't slide). Placeholders first; final models replace them by file name.
- Files: `assets/models/kai.glb`, `grub.glb`, `shopboy.glb`, `crowd_1..4.glb`; props in `assets/props/`.

**Kai animations:** sprint (loop) · look_back_run (loop) · tired_run (loop) · stumble · hop_jump · parkour_jump · air_tuck (loop) · long_jump · vault · fall (loop) · land · land_roll · hard_land · slide · climb_ladder (loop) · climb_up · drop_down · idle (loop) · walk (loop) · sneak (loop) · hide_crouch (loop) · grab · fight_idle (loop) · push_1 · push_2 · kick · dodge_roll · hit · knockdown · get_up · push_crate (loop) · pull_rope · caught · celebrate_small.
**Grub:** idle_talk (loop) · turn_look · shout · run (loop) · grab · tangled (loop).
**Shop boys (one model, 2 colour variants):** idle · walk · windup (0.6 s, flash white) · swing · hit · knockdown.
**Crowd:** 4 townspeople (man, woman with shawl, old man, kid) × 2 colours; idle sway + walk_slow.
**Animals:** chicken in a cage, stray cat (simple).
Lia/Omar: cutscenes only (2D portraits + panels).

## Backgrounds, props, UI
Far background = 2D parallax layers 1920×1080, seamless left-right, transparent except sky (near play area is 3D, built from low-poly props):
- Bazaar: `bazaar_sky`, `bazaar_far_city`, `bazaar_near_buildings`, `bazaar_stalls`, `bazaar_foreground` (beats 2, 3, 5)
- Roof: `roof_sky`, `roof_far_city`, `roof_water_tanks_far`, `roof_foreground` (beat 5 roof)
- Alley: `alley_back_wall`, `alley_pipes_windows`, `alley_foreground` (beats 4, 6)
- Lane: `lane_sky`, `lane_houses`, `lane_tea_stall`, `lane_foreground` (beat 7)
3D props (GLB, low-poly): `prop_cart_veg`, `prop_cart_fruit`, `prop_laundry_line`, `prop_chicken_cage`, `prop_water_tank`, `prop_ladder`, `prop_crate`, `prop_rope_laundry` (+ dropped version), `prop_gate_locked`, `prop_sack_pile`, `prop_bread_stall`, `prop_bread_stack`, `prop_door_home`, `prop_shadow`, market stalls, buildings, rooftops, alley walls.
UI: `ui_heart_full/empty`, `ui_eye_open/closed`, `ui_meter_bar`, `ui_progress_bar`, `ui_home_icon`, `ui_btn_attack/skip/pause`, `ui_dialogue_box`, `ui_name_tag`, `ui_star_full/empty`. Fonts: `dialogue.ttf`, `title.ttf`.
Portraits 512×512 `portrait_<name>_<mood>.png`: Kai normal/sad/scared/angry/happy; Lia sad/happy; Grub angry/smug; shopboy smug.
Panels 1920×1080: `cs1_panel_01`–`05`, `end_caught_01/02`, `end_followed_01/02`, `end_happy_01/02`.
**Settings menu** (music + SFX volume sliders): in the **pause menu** (also reachable from the title card).

## Sounds and music
Music OGG, ambience OGG, effects WAV. Missing files must not crash.
- Music `assets/sounds/music/`: `mus_sad_piano`, `mus_chase`, `mus_fight`, `mus_happy_end`
- Ambience `assets/sounds/amb/`: `amb_wind_night`, `amb_bazaar_day`, `amb_crowd`, `amb_wind_roof`, `amb_alley`
- SFX `assets/sounds/sfx/`: `sfx_step_ground_1/2/3`, `sfx_step_roof_1/2/3`, `sfx_jump`, `sfx_land`, `sfx_slide`, `sfx_climb`, `sfx_roll`, `sfx_hit`, `sfx_heart_lost`, `sfx_breath_tired`, `sfx_whoosh`, `sfx_punch_hit`, `sfx_kick_hit`, `sfx_body_fall`, `sfx_stick_swing`, `sfx_chicken`, `sfx_cart_bump`, `sfx_cloth_rustle`, `sfx_crate_push`, `sfx_rope_pull`, `sfx_cloth_drop`, `sfx_door_bang`, `sfx_tin_empty`, `sfx_stomach_growl`, `sfx_grab`, `sfx_ui_click`, `sfx_ui_next_line`, `sfx_puzzle_solved`, `sfx_star`, `sfx_mission_complete`
- Voice `assets/sounds/vo/`: `vo_grub_thief`, `vo_grub_catch`, `vo_shopboy_taunt`, `vo_kai_effort_1/2/3`
Dialogue is text only.

## Folders
```
assets/characters/{kai,grub,shopboy,crowd,animals}/
assets/backgrounds/{bazaar,roof,alley,lane}/
assets/ground/  assets/props/  assets/ui/  assets/portraits/  assets/cutscenes/  assets/fonts/
assets/sounds/{music,amb,sfx,vo}/  assets/test/
data/mission1_tuning.tres  data/dialogue/mission1_intro.json, mission1_endings.json
CREDITS.txt
```

## Build order
1. **Phase A (Claude Code):** all 9 beats playable with placeholders, checkpoints, endings, stars, tuning file, sound names connected.
2. **Phase B (owner):** play 5×, tune numbers, one bug list → then gameplay frozen.
3. Phase C: drop in sounds. 4. Phase D: Task 6 story (dialogue, portraits, intro, endings). 5. Phase E: art (final 3D Kai + animations first, then 3D props/bazaar, Grub/shop boys/crowd, 2D far layers, UI, portraits, panels). 6. Phase F: Android build (web version: Capacitor).
