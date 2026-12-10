---
title: Assignment 3 — UI, second level and optimization
description: Platformer Gold · items and collectibles, a second level with a boss, all screens and the HUD, Tracy profiling
---

<link rel="stylesheet" href="{{ '/assets/tasks.css' | relative_url }}">

[← Home]({{ '/' | relative_url }}){: .back-home} · [中文]({{ '/zh/assignment3/' | relative_url }}){: .lang-switch}

# Assignment 3 — Task list

[Coding tasks](#coding) · [Art tasks](#art) · [Dependencies](#deps)

# Coding tasks {#coding}

The **coding tasks**, taken from the assignment brief (*GameDevelopment_Assignment3.pdf*) and the current code, grouped by module. Worth 25% of the final grade; this is the last delivery and builds on the Assignment 2 version.

**Already in place:** the `Objects` layer of `dungeon.tmx` already holds 20 `Coin`, 2 `Heart`, 1 `LifeCrystal`, `LevelGoal` (id 74), `BossTrigger` (id 106) and `Guardian` (id 107); two `Chest` objects (id 103 drops 5 coins, id 153 drops a key), a locked `Door` before the goal (id 73, `kind=locked`) and two boss-room gates (id 104 / 105, `group=boss`). `Assets/Textures/items/` has sprites and `.tsx` files for coin (6 frames) / heart / life_crystal / key (4 frames each, all 24×24), **but no sprite for the skill pickup yet**. `Assets/Textures/enemies/` has the boss sprites `guardian` (240×184, 48 frames), `bone` and `shockwave`. `Assets/Textures/ui/` has button and panel frames; `Assets/Audio/bgm/` has `bgm_menu`, `bgm_dungeon` and `bgm_boss`. `Audio` already has `SetMusicVolume()` / `SetSFXVolume()`, and the F11 frame cap was done in A1.

**Status legend:** ⬜ not started · 🟨 in progress (owner assigned) · ✅ done (issue closed)

**How to use:** same as before. Click **⬜ Claim** on a row, submit the issue that opens (its title starts with `[A3 Code #N]`) and assign an owner in it. When done, click **🟨 Done →** and *Close issue* on the issue page.

---

## Read first: three decisions that affect everything

1. **Agree on the screen state machine first.** Almost every task hangs off the six screens (Intro / Title / Gameplay / Pause / Die / End). It can be an `enum class GameScreen { INTRO, TITLE, GAMEPLAY, PAUSE, DIE, END }` in `Scene`, or one Module per screen. Decide together, then each of you adds to it. Every switch goes through a fade (#23), never an instant cut.
2. **Items work like enemies: fixed ID + deactivate instead of delete.** Coins, hearts and skill pickups all use the Tiled object `id`. When picked up they are only deactivated (no draw, no update, collider off) and the save decides whether they come back on load. Same reason as note 2 on the A2 page.
3. **The save file must know which level it is in.** Right now `save.xml` only stores one map's state. A3 adds the level number on the root node (e.g. `<save level="2">`), plus `<items>`, the player's lives / coins and the boss state. On load, **load the right map first, then apply the save**. Also update `Save-Load Format Protocol.md` in the repo so both of you write the same format.

---

## Tier 1: a few lines each

| # | Status | Owner | Task | Useful resources | Hints |
|---|---|---|---|---|---|
| 1 | ⬜ | | Add the new entities to `EntityType` | `enum class EntityType` in `Entity.h`, the switch in `EntityManager::CreateEntity()` | Coins, heal / extra-life items, skill pickup, boss; or keep a single `ITEM` and use subtypes |
| 2 | ⬜ | | New asset paths in `config.xml` | `Audio::LoadFx()`, how A1 #3 reads them | Level 2 map, BGM per level + boss BGM, pickup / death / level change / finish / button sounds, UI textures |
| 3 | ⬜ | | Give the player lives (or health) and a coin count | `Player.h`, `Die()` / `Respawn()` from A1 | Just variables + LOG output at first; the HUD (#33) and the Die screen (#29) hook in later |
| 4 | ⬜ | | Add F8 to the help menu (H) | `HELP_TEXT` | The brief requires H to list every key |
| 5 | ⬜ | | Integrate Tracy | Add `tracy` to `vcpkg.json`, `#include <tracy/Tracy.hpp>`, `FrameMark` at the end of the main loop | **Define `TRACY_ENABLE` in both Debug and Release** (Project properties → C/C++ → Preprocessor). The Tracy Profiler app must match the library version from vcpkg or it won't connect |
| 6 | ⬜ | | Initial volume and fullscreen values in `config.xml` | `Audio::SetMusicVolume()` / `SetSFXVolume()`, `Window::Awake()` | Ideally the settings panel (#26) writes them back so they survive a restart |

## Tier 2: items and collectibles

| # | Status | Owner | Task | Useful resources | Hints |
|---|---|---|---|---|---|
| 7 | ⬜ | | Read items from the `Objects` layer and create them | The `type ==` branches that read enemies / checkpoints in `Map.cpp`, object `id` | `Map.cpp` still has template code that reads a `Coins` layer, which the map doesn't have. Read `type="Coin"` / `Heart` / `LifeCrystal` from the `Objects` layer instead. Hard-coded positions count as “poorly implemented” |
| 8 | ⬜ | | Coin: touch → coins +1, sound, deactivate | Sensor collider, add `ITEM` or `COIN` to `ColliderType`, `coin.tsx` animation | See note 2: deactivate, don't delete |
| 9 | ⬜ | | Heal / extra-life items | `Heart` + `heart.tsx` (heal), `LifeCrystal` + `life_crystal.tsx` (extra life) | Health is counted in hearts: a heart restores 1, a life crystal raises the maximum by 1. Give feedback (sound + the HUD reacts) |
| 10 | ⬜ | | Skill pickup: grants an ability when collected | A new object in Tiled, e.g. `type="PowerUp"`; it needs a new sprite (open an art task) | The brief's examples: a weapon, a temporary ability, something that changes how the game plays. **Decide together what it is**; a temporary ability must depend on dt |
| 11 | ⬜ | | Save and load items | Note 3, `Entity::SaveState()` / `LoadState()` | Each item's ID + picked-up flag; whether chests and doors are open and whether the player holds a key; the player's hearts, coins and acquired skills. Test: pick up → F5 → pick up another → F6; the second must come back and the coin count must return to its F5 value |

## Tier 3: second level and level changes

| # | Status | Owner | Task | Useful resources | Hints |
|---|---|---|---|---|---|
| 12 | ⬜ | | Build the level 2 map in Tiled | Copy the layer structure of `dungeon.tmx`, same tileset | **The boss is in level 2**: move the boss room from `dungeon.tmx` (gates 104 / 105 around x ≈ 4768–5440, `BossTrigger` 106, `Guardian` 107) to level 2 and turn that spot in level 1 into a normal section. Level 2 also needs a **locked goal door** (`Door`, `kind=locked`) + `LevelGoal` after the boss room. It needs `NavGround` / `NavAir` / `OneWay` / `Colliders` / `Objects` layers, or the A2 pathfinding and one-way platforms won't work there |
| 13 | ⬜ | | Level change: unload the current level, load the next | `Scene::LoadLevel()` / `UnLoadLevel()`, clearing `EntityManager`, destroying Box2D bodies | Map file names in the config, chosen by level number; the new level spawns at `PlayerStart`. **The change must fade out and in** (#23) |
| 14 | ⬜ | | Key, locked door, goal → next level | `Chest` (id 153, `loot=key`), `key.tsx`, `Door` (id 73, `kind=locked`), `LevelGoal` (id 74) | **Both levels' goal doors need a key.** Level 1's key is in chest 153 (open the chest with a key press → the key drops); level 2's key is dropped by the boss (#20). Touching the door with a key → the key is used and the door opens; without one, show a hint. Level 1 goal → level 2; level 2 goal → End screen. “The second level exists but can't be reached by playing” counts as poorly implemented |
| 15 | ⬜ | | Save across levels | Note 3, `<save level="N">` | The teacher's test: **save in level 2 → quit → relaunch → CONTINUE → back in level 2**. F6 must also load across levels |
| 16 | ⬜ | | Different BGM per level, boss music for the fight | `Audio::PlayMusic()` (has a built-in fade), `bgm_dungeon` / `bgm_boss`, `BossTrigger` (id 106) | Switch to `bgm_boss` on entering the boss room; the title screen uses `bgm_menu` |

## Tier 4: boss

| # | Status | Owner | Task | Useful resources | Hints |
|---|---|---|---|---|---|
| 17 | ⬜ | | Boss stats and moves in `config.xml` | `Guardian` (id 107), `guardian.tsx` / `bone.tsx` | “Dungeon Guardian”: 30 HP, 2 contact damage; **charge attack** (0.5 s wind-up, up to 2.2 s charge, 2.4 s cooldown, 0.9 s recovery) + **throws a bone every 3 s**; the head is the weak point (stomp deals 3), can't be knocked back; detection range 12 tiles. This is phase 1; phases 2 and 3 are #45. It must be reachable by playing from the start of level 1, and beatable |
| 18 | ⬜ | | `Boss` class with its own state machine | States: Dormant → Intro → Walk ⇄ ChargeWindup → Charge → Recover / Throw, Death; written like the enemy state machine | Every attack **telegraphs** first (wind-up animation or a flash); when cornered it breaks away in the other direction. “An ordinary enemy with more health” counts as poorly implemented |
| 19 | ⬜ | | Boss arena | `BossTrigger`, gate `Door`s (`group=boss`), camera lock | When the player enters, close both gates and switch the music (#16); reopen them after the win |
| 20 | ⬜ | | Boss damage, health bar and death | Stomp / skill-pickup attacks, invincibility after a hit, `key.tsx` | Show the health bar on screen; on defeat → the gates open and **the level 2 key drops** (#14) |
| 21 | ⬜ | | Boss state in the save | Note 3 | HP and dead flag; loading (F6) a save from before the fight brings the boss back at full HP |

## Tier 5: screens and GUI

| # | Status | Owner | Task | Useful resources | Hints |
|---|---|---|---|---|---|
| 22 | ⬜ | | Screen state machine | Note 1 | Screens other than Gameplay don't update entities or physics; ESC opens Pause only during Gameplay |
| 23 | ⬜ | | Fade transitions | A full-screen black rectangle + alpha, `SDL_SetRenderDrawBlendMode` | Fade to black → switch on that frame → fade in. Every screen change and level change uses it; the duration depends on dt |
| 24 | ⬜ | | Intro screen | Team name / logo image | Shows for a few seconds (or until a key press), then goes to Title |
| 25 | ⬜ | | `GuiControl` / `GuiButton`: four states + click event | The GUI template from the lectures (L16–L19), `frame_button.png`, mouse position and buttons from `Input` | States NORMAL / FOCUSED (hover) / PRESSED / DISABLED, each looking different. A click **notifies the scene** (e.g. `Scene::OnGuiMouseClickEvent(GuiControl*)`, handled by button id) instead of each button acting on its own |
| 26 | ⬜ | | Settings panel: two sliders + fullscreen checkbox | `GuiSlider`, `GuiCheckBox`, `Audio::SetMusicVolume()` / `SetSFXVolume()`, `SDL_SetWindowFullscreen()` | Title and Pause **share the same panel**. “The sliders move but the volume doesn't change” counts as poorly implemented |
| 27 | ⬜ | | Title screen: PLAY / CONTINUE / SETTINGS / CREDITS / EXIT | `std::filesystem::exists(save path)`, the buttons from #25 | CONTINUE is **enabled only when a save exists** and looks clearly different when disabled; CREDITS opens a panel with both names; EXIT quits the game |
| 28 | ⬜ | | Pause menu (ESC): RESUME / SETTINGS / BACK TO TITLE / EXIT | #25, #26 | While paused the game stops completely (entities, physics and the timer) |
| 29 | ⬜ | | Die screen | Lives from #3, death sound | Out of lives → Die screen → back to Title or retry |
| 30 | ⬜ | | End screen | Finish sound | Level complete / game finished; show coins and time, then return to Title |
| 31 | ⬜ | | F8: show GUI bounds and button states | `Render::DrawRectangle()`, one colour per state | A debug view only, like F9 |
| 32 | ⬜ | | Hover and click sounds on buttons | `Audio::PlayFx()` | The brief says “optional but recommended”; play the hover sound only **when hovering starts** |

## Tier 6: HUD

| # | Status | Owner | Task | Useful resources | Hints |
|---|---|---|---|---|---|
| 33 | ⬜ | | HUD: lives / health bar, coins, timer | `icons.png` / `icons.tsx`, `SDL_RenderDebugText()` or a font | Contents: hearts, coins, key, timer, boss health bar, hint text (e.g. “key needed”). Drawn in **screen coordinates**, not following the camera. The timer can be time spent or time remaining and stops while paused; the coin count must survive save and load |
| 34 | ⬜ | | A HUD that reacts | Timers + scale / flash, sounds | “The HUD must not be static”: the coin number pops on pickup, the hearts flash or shake when a life is lost, with sounds. Look at platformers you like for reference |
| 35 | ⬜ | | (Optional) score / high score | Score from time + coins, high score saved to a file | Marked optional in the brief |

## Tier 7: optimization and Tracy

| # | Status | Owner | Task | Useful resources | Hints |
|---|---|---|---|---|---|
| 36 | ⬜ | | Frustum culling | `Map::Draw()`, camera position, window size | `Map::Draw()` already draws only the tiles inside the camera; mention it in the release notes and measure the difference with Tracy. What's missing is culling **entities** (enemies, items) outside the screen |
| 37 | ⬜ | | Lazy updates | `EntityManager::Update()`, distance to the camera | Only update objects near the camera; enemies / items / traps far off-screen don't update. Record “total vs actually updated” with Tracy for the release notes |
| 38 | ⬜ | | Limit how often pathfinding runs | The A2 re-pathing code | Each enemy re-paths at most every 0.5 s, **and** only when the player has moved more than 2 tiles (or it has no usable path) |
| 39 | ⬜ | | Tracy zones | `ZoneScoped` / `ZoneScopedN("Map::Draw")` | Add zones to each module's Update / Draw, `Map::Draw`, pathfinding and the physics step. The teacher opens a capture of the **Release build** and looks for your own zones; “Tracy linked but nothing instrumented” counts as poorly implemented |
| 40 | ⬜ | | Measure before and after | Tracy screenshots, ms per frame | Record a “before / after” pair for each optimization and put it in the release notes (#42). “Optimizations claimed but not visible in the code” counts as poorly implemented |

## Tier 8: release and submission

| # | Status | Owner | Task | Useful resources | Hints |
|---|---|---|---|---|---|
| 41 | ⬜ | | Release package `YanAnd-Platformer-Gold.zip` | — | Game.exe (Release), config.xml, Assets/ (licence files next to the assets), **only the DLLs actually needed**, LICENSE, README.md; extra files or a non-Release build = not accepted |
| 42 | ⬜ | | README + release notes | GitHub Release page | Game description, how to play, debug keys, features in this release, **the optimizations and what each one bought**, what was fixed from earlier releases |
| 43 | ⬜ | | One-page division of work + URL text file | The issue history on this page, the commit history | Upload to “Assignment 3” on Atenea. The repository must be **private** and shared with `pomedas` |
| 44 | ⬜ | | Test the zip on a computer without Visual Studio | Unzip and run directly | Walk through the teacher's checklist: the full screen loop, CONTINUE, settings, HUD, save in level 2 and relaunch, boss, Tracy, frame rate |

## Extras: for a 9–10 (at least one, fully finished)

| # | Status | Owner | Task | Useful resources | Hints |
|---|---|---|---|---|---|
| 45 | ⬜ | | Boss phases 2 and 3 | The #18 state machine, `shockwave.tsx`, the A2 flying enemy | ② 66–33% HP: faster charge, a bone every 2 s, summons 2 flying skulls; ③ 33–0%: armour turns red, fastest charge, and each charge ends with ground shockwaves to both sides (jump to dodge). Flash white on phase change. “A boss with phases” is itself an extra listed in the brief |
| 46 | ⬜ | | Hidden area, or a third level | The map already has 4 `SecretArea` objects and a `Secrets` layer | Hidden rooms are covered by wall-like bricks and revealed when the player walks in; level 1's key chest (id 153) is inside the `vault` (id 158). A hidden area must be “worth finding”: put rewards inside |
| 47 | ⬜ | | Polish | Transitions, feedback, game feel | List what you did in the release notes |
| 48 | ⬜ | | Fix what didn't work in Assignments 1 / 2 | Unfinished items on the earlier assignment pages | State in the release notes what was fixed |

---

# Art tasks {#art}

Click **＋** to create an Assignment 3 art task (it gets the `art` and `A3` labels automatically). Claiming and finishing work the same way as before.

<div id="art-tasks" data-lang="en" data-repo="{{ site.github.repository_nwo }}" data-code-prefix="A3 编程" data-art-label="A3" data-art-template="art-task-a3.yml">
  <p class="art-toolbar">
    <a id="art-add" class="art-add" href="#" title="Add an art task">＋ Add art task</a>
    <a id="art-all" href="#">View all on GitHub</a>
  </p>
  <div id="art-list"><p>Loading…</p></div>
</div>

<script src="{{ '/assets/tasks.js' | relative_url }}"></script>

---

## Dependencies {#deps}

```
#22 screen FSM ──> #23 fades ──┬─> #24 Intro ──> #27 Title ──> #28 Pause
                               ├─> #29 Die / #30 End
                               └─> #13 level change ──> #14 key / door / goal ──> #15 cross-level save
#25 GuiButton ──┬─> #27 Title / #28 Pause
                ├─> #26 settings panel
                └─> #31 F8
#1 EntityType ──> #7 read items ──> #8 coin / #9 heal / #10 skill ──> #11 item save ──> #15
#3 lives and coins ──> #33 HUD ──> #34 HUD animation
                   └─> #29 Die screen
#12 level 2 map ──> #13
#12 ──> #17 boss stats ──> #18 Boss class ──> #19 arena ──> #20 health bar and death ──> #21 boss save
#5 Tracy ──> #39 zones ──> #36 / #37 / #38 optimizations ──> #40 measurements ──> #42 release notes
```

## Suggested order

1. Hook up Tracy (#5) first and take a “before” measurement ahead of #36–#38, so there is something to compare against.
2. #22, #23, #25: the screen skeleton and buttons; every later screen depends on them.
3. Items (#7–#11) and level 2 (#12–#15) can be done in parallel.
4. Boss (#17–#21), HUD (#33, #34).
5. Optimization and zones (#36–#40), then the Tier 8 release.
6. Once every required feature works (7–8), pick one extra and finish it properly.

## Suggested split

- **A:** screens, GUI, HUD, audio (#2, #4, #6, #22–#35)
- **B:** items, level 2, boss, saving, Tracy and optimization (#1, #3, #5, #7–#21, #36–#40)

There are two interfaces between the two: the **screen state machine** (#22: B's level changes and death must notify A's screens) and the **save format** (note 3). Agree on both before starting. The division-of-work document (#43) can follow this split.
