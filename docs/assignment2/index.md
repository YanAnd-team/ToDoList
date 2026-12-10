---
title: Assignment 2 — Enemies, pathfinding and saving
description: Platformer Beta · two enemy types, A* pathfinding, F5/F6 save and load, checkpoints
---

<link rel="stylesheet" href="{{ '/assets/tasks.css' | relative_url }}">

[← Home]({{ '/' | relative_url }}){: .back-home} · [中文]({{ '/zh/assignment2/' | relative_url }}){: .lang-switch}

# Assignment 2 — Task list

[Coding tasks](#coding) · [Art tasks](#art) · [Dependencies](#deps)

# Coding tasks {#coding}

The **coding tasks**, taken from the assignment brief (*GameDevelopment-Assignment2.pdf*) and the current code, ordered from easiest to hardest. Worth 20% of the final grade; it builds on the Assignment 1 platformer.

**Already in place:** the `Objects` layer of `dungeon.tmx` already holds 6 `Skeleton` (walking enemies), 7 `FlyingSkull` (flying enemies) and 3 `Checkpoint` objects, some with a `patrolRange` property. Read the spawn points from there instead of placing them again.

**Status legend:** ⬜ not started · 🟨 in progress (owner assigned) · ✅ done (issue closed)

**How to use:** same as Assignment 1. Click **⬜ Claim** on a row, submit the issue that opens (its title starts with `[A2 Code #N]`) and assign an owner in it. When done, click **🟨 Done →** and *Close issue* on the issue page.

---

## Read first: three decisions that affect everything

1. **Every enemy needs a fixed ID.** The save file has to record which enemies are dead, so each enemy needs a number that is the same on every load. The simplest choice is the Tiled object's own `id` (`<object id="53" ...>`).
2. **Don't actually delete dead enemies.** The test is: kill one enemy → F5 → kill another → F6. After loading, the second enemy must be **alive again**. If it was removed with `DestroyEntity()`, it has to be recreated, which is a lot of work. It is simpler to only *deactivate* it on death (no update, no draw, collider off) and reactivate it on load.
3. **Save to a separate file.** For example `save_game.xml` next to the exe. **Never write back into `Assets/Maps/dungeon.tmx`**: the teacher compares the Assets folder before and after playing, and a changed map counts as “poorly implemented”.

---

## Tier 1: a few lines each

| # | Status | Owner | Task | Useful resources | Hints |
|---|---|---|---|---|---|
| 1 | ⬜ | | Add the two enemy types and the checkpoint to `EntityType` | `enum class EntityType` in `Entity.h`, the switch in `EntityManager::CreateEntity()` | Right now it only has `PLAYER` and `ITEM` |
| 2 | ⬜ | | Put the new sound paths in `config.xml` | `Audio::LoadFx()`, how Assignment 1 #3 reads them | Needed: jump, enemy kill, checkpoint; check that the background music already plays |
| 3 | ⬜ | | Jump sound | `Audio::PlayFx()`, where the player state machine enters JUMP / DOUBLE_JUMP | Play it in the “once on entering the state” function, not every frame |
| 4 | ⬜ | | Add F5 / F6 to the help menu (H) | `HELP_TEXT` | The brief requires H to list every key |
| 5 | ⬜ | | Add a navigation layer in Tiled | New tile layer in Tiled with a layer property such as `Navigation = true`; one tile marks “walkable” | Don't draw this layer (skip it when drawing). Walking and flying enemies can reach different places, so use two tiles or two layers |
| 6 | ⬜ | | `WorldToMap(x, y)`: pixel position → tile position | The reverse of `Map::MapToWorld()` | Integer division by `tileWidth` / `tileHeight`; enemy and player positions must be converted to tiles before pathfinding |

## Tier 2: the enemies themselves

| # | Status | Owner | Task | Useful resources | Hints |
|---|---|---|---|---|---|
| 7 | ⬜ | | Read the navigation layer and provide `IsWalkable(i, j)` | The layer loop in `Map::Load()`, `MapLayer::Get(i, j)`, `Properties::GetProperty()` | Out-of-bounds tiles return false. **Don't write a grid in code**; it must come from the map |
| 8 | ⬜ | | Enemy class structure: `WalkingEnemy`, `FlyingEnemy` | `Entity.h`, how `Player.h` is written | **Must be two classes.** A shared `Enemy : Entity` base can hold the common parts (perception, path, ID); each subclass implements its own movement |
| 9 | ⬜ | | Read enemy spawns from the `Objects` layer and create them | The existing object-layer parsing, `type="Skeleton"` / `type="FlyingSkull"`, object `id`, the `patrolRange` property | Hard-coded positions count as “poorly implemented”; store the object `id` in the enemy (see note 1) |
| 10 | ⬜ | | Enemy collider, texture and animation parameters in `config.xml` | `Physics::CreateCircle/Rectangle`, add `ENEMY` to `ColliderType`, `.tsx` animations | Flying enemies have gravity 0 (`b2Body_SetGravityScale`) |
| 11 | ⬜ | | Enemy touches player → player dies | `Player::OnCollision()`, `ColliderType::ENEMY`, the existing `Die()` | Not in F10 god mode |
| 12 | ⬜ | | Kill enemies by stomping | Player foot sensor, player y velocity > 0 (**+y points down**), bounce the player up after the kill | Tell “landed on the head” apart from “bumped into the side”: is the player falling, and are the feet above the enemy? |
| 13 | ⬜ | | Enemy death: animation or effect + sound, then deactivate | `Animation::SetLoop(false)`, `HasFinishedOnce()`, kill sound | See note 2: deactivate, don't delete; turn the collider off after death, or the corpse can still kill |

## Tier 3: pathfinding and perception

| # | Status | Owner | Task | Useful resources | Hints |
|---|---|---|---|---|---|
| 14 | ⬜ | | A* pathfinding | A new `Pathfinding` class, `std::priority_queue`, a `cameFrom` table, Manhattan distance as the heuristic | Test with a **fixed start and goal** first and check that the path goes around walls; make the neighbour rule swappable (#17 and #18 need two rule sets) |
| 15 | ⬜ | | F9 draws each enemy's current path | `Render::DrawRectangle()` / `DrawLine()`, `MapToWorld()` | “Computed but not drawn” counts as poorly implemented; the teacher watches the path change as the player moves |
| 16 | ⬜ | | Recompute the path when the player moves | Remember the last goal tile | Only recompute when the player changes tile, or every short interval; don't run it for every enemy every frame |
| 17 | ⬜ | | Flying enemy: follow the path | Centre of the next path tile, `SetLinearVelocity(direction × speed)` | Switch to the next point once close enough; neighbours are only “walkable in the air” tiles |
| 18 | ⬜ | | Walking enemy: pathfinding rules | The neighbour function from #14 | Can walk left/right onto tiles with ground underneath, can fall down, **can't go up** (unless you build the “jumping enemy” extra) |
| 19 | ⬜ | | Walking enemy: follow the path | Only set x velocity, leave y to gravity | When the next point is below, just walk off the platform edge and fall |
| 20 | ⬜ | | Perception radius + patrol / chase state machine | `enum class EnemyState { PATROL, CHASE, DEAD }`, written like the player state machine | Enter the radius → chase; **leaving it must return to patrol** (“never goes back to patrol” counts as poorly implemented). Radius in the config |
| 21 | ⬜ | | Patrol behaviour | The `patrolRange` property, remember the spawn point | Walking enemies pace left and right around their spawn; flying enemies drift back and forth; after losing the player, pathfind back to the patrol area |

## Tier 4: saving, checkpoints and testing

| # | Status | Owner | Task | Useful resources | Hints |
|---|---|---|---|---|---|
| 22 | ⬜ | | Save file location and format | `pugi::xml_document`, `save_file()`, save path set in `config.xml` | `save_game.xml` next to the exe (see note 3) |
| 23 | ⬜ | | F5 save | Player position; each enemy's ID, position and dead flag | Add `SaveState(node)` / `LoadState(node)` virtual functions to `Entity` so each entity saves and loads itself |
| 24 | ⬜ | | F6 load | `b2Body_SetTransform()`, zero the velocity, find enemies by ID | Dead in the save → deactivate; alive in the save but dead now → **revive**; no save file → do nothing |
| 25 | ⬜ | | Checkpoint entity: autosave + set respawn point when passed | Sensor collider, `Checkpoint` objects, checkpoint sound | Needs visual or audio feedback (e.g. a torch lights up + sound); each checkpoint triggers only once |
| 26 | ⬜ | | After death, return to the last checkpoint | `Respawn()` from Assignment 1 | Without a checkpoint, go back to the start; decide whether enemies reset too |
| 27 | ⬜ | | F9 shows enemy logic | The existing F9 overlay, `SDL_RenderDebugText()` | Enemy state (patrol / chase), the perception circle, enemy ID |
| 28 | ⬜ | | Frame-rate independence test (16 / 32 / 64), including enemies | `targetFrameRate` in `config.xml` | Enemy speed, path recompute interval and death animation timers all depend on dt |
| 29 | ⬜ | | Test that the map is not modified | Compare the `Assets` folder before and after playing (e.g. `git status`) | Play a round, save and load a few times; Assets must not change at all |

## Tier 5: release and submission

| # | Status | Owner | Task | Useful resources | Hints |
|---|---|---|---|---|---|
| 30 | ⬜ | | Release package `YanAnd-Platformer-Beta.zip` | — | Game.exe (Release), config.xml, Assets/, the required DLLs, LICENSE, README.md; no extra files |
| 31 | ⬜ | | README + release notes | GitHub Release page | Game description, how to play, debug keys, features in this release, extras. **Write them yourselves this time, not the auto-generated PR list** |
| 32 | ⬜ | | One-page division of work + URL text file | The issue history on this page, the commit history | Upload to “Assignment 2” on Atenea; these were missed in Assignment 1, so don't forget them |
| 33 | ⬜ | | Test the zip on a computer without Visual Studio | Unzip and run directly | Walk through the teacher's test procedure: pathfinding, F9 paths, F5/F6, checkpoints, perception, frame rate |

## Extras: for a 9–10 (at least one, fully finished)

| # | Status | Owner | Task | Useful resources | Hints |
|---|---|---|---|---|---|
| 34 | ⬜ | | Walking enemy that jumps between platforms | Add “jump up” to the #18 neighbour rule, impulses | The pathfinder needs to know how high and how far a jump reaches |
| 35 | ⬜ | | Line-of-sight perception (can't see through walls) | Box2D ray cast `b2World_CastRay`, or a line check on the tile grid | Chase only when the player is in range **and** visible |
| 36 | ⬜ | | Limit pathfinding work per frame | A path request queue, at most N per frame | The release notes must include measurements (e.g. number of enemies, ms per frame) |
| 37 | ⬜ | | Fix what didn't work in Assignment 1 | Unfinished items on the Assignment 1 page | e.g. one-way platforms; state clearly in the release notes what was fixed |

---

# Art tasks {#art}

Click **＋** to create an Assignment 2 art task (it gets the `art` and `A2` labels automatically). Claiming and finishing work the same way as in Assignment 1.

<div id="art-tasks" data-lang="en" data-repo="{{ site.github.repository_nwo }}" data-code-prefix="A2 编程" data-art-label="A2" data-art-template="art-task-a2.yml">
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
#5 nav layer ──> #7 IsWalkable ──> #14 A* ─┬─> #15 F9 path drawing
#6 WorldToMap ─────────────────────────────┤
                                           ├─> #17 flying enemy follows path
                                           └─> #18 walking rules ──> #19 walking enemy follows path
#1 EntityType ──> #8 enemy classes ──> #9 spawn from map ──> #20 perception FSM ──> #21 patrol
                       └──> #12 stomp ──> #13 death / deactivate ──┐
#22 save file ──> #23 F5 ──> #24 F6 <──────────────────────────────┘
                   └──> #25 checkpoint ──> #26 respawn at checkpoint
```

## Suggested order

1. #5–#7, #14, #15: first get one fixed path drawn with F9 and check that it goes around walls.
2. The flying enemy (#17) is simpler than the walking one (#18, #19); do it first.
3. #20, #21 perception and patrol, then #12, #13 killing.
4. #22–#26 saving and checkpoints, then #28, #29 testing and the Tier 5 release.
5. Once every required feature works (7–8), pick one extra and finish it properly.

## Suggested split

- **A:** pathfinding and the two enemies (#5–#7, #14–#21)
- **B:** save/load, checkpoints, audio, debug keys (#2–#4, #22–#29)

The only interface between the two is “which data each enemy saves” (ID, position, dead flag). Agree on the `SaveState` / `LoadState` signatures from #23 first. The division-of-work document (#32) can follow this split.
