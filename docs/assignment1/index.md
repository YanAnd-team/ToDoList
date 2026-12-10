---
title: Assignment 1 — Movement and platforms
description: Platformer Alpha · player abilities, map collisions, debug keys and the release build
---

<link rel="stylesheet" href="{{ '/assets/tasks.css' | relative_url }}">

[← Home]({{ '/' | relative_url }}){: .back-home} · [中文]({{ '/zh/assignment1/' | relative_url }}){: .lang-switch}

# Assignment 1 — Task list

[Coding tasks](#coding) · [Art tasks](#art) · [Dependencies](#deps)

# Coding tasks {#coding}

The **coding tasks**, taken from the assignment brief (*GameDevelopment_Assignment1.pdf*) and the teacher's engine template, ordered from easiest to hardest. Art tasks are in the [Art tasks](#art) section below; level design and the README text are not on this page.

Player abilities: **double jump**, **dash**, **wall slide + wall jump** (the player must jump to the opposite wall before sliding or wall-jumping again; landing resets this).

**Status legend:** ⬜ not started · 🟨 in progress (owner assigned) · ✅ done (issue closed)

**How to use:** click **⬜ Claim** on a row. It opens a GitHub issue with the title already filled in; submit it, then assign an owner in the issue. When the task is finished, click **🟨 Done →** on the row and click *Close issue* on the issue page. Refresh this page to see the new status.

---

## Read first: who controls horizontal speed

`Player::GetPhysicsValues()` **resets the horizontal speed to zero at the start of every frame** (`velocity = { 0, velocity.y }`), then `Move()` sets it again. As a result:

- the horizontal push of a wall jump is wiped out on the next frame;
- the dash speed is overwritten by `Move()`.

So before building the three abilities, decide when player input controls horizontal speed and when an ability takes over. See **#22**.

---

## Tier 1: a few lines each

| # | Status | Owner | Task | Useful resources | Hints |
|---|---|---|---|---|---|
| 1 | ⬜ | | F9 shows colliders (replaces the current F1), off by default | `Physics::PostUpdate()`, member `debug`, `SDL_SCANCODE_F9` | The constructor sets `debug = true`; change it |
| 2 | ⬜ | | Remove the arrow-key camera movement in Scene | `Scene::Update()` | Left over from the template |
| 3 | ⬜ | | Move music, sound and map paths into `config.xml` | `Scene::Start()`, `Player::Start()`, pugixml `.child().attribute().as_string()` | Follow how `Player::Start()` reads the texture |
| 4 | ⬜ | | Remove the test coin, or read it from the map | `Vector2D(200, 672)` in `Scene::Awake()` | Hard-coded positions count as “poorly implemented” |
| 5 | ⬜ | | Put every new ability parameter in `config.xml` | How `Player::Start()` reads values | `maxJumps`, `dashSpeed`, `dashDuration`, `dashCooldown`, `wallSlideSpeed`, `wallJumpForceX/Y`… The teacher changes the config when testing |
| 6 | ⬜ | | Title bar: FPS / average FPS / last frame ms / Vsync on-off | `Engine::FinishUpdate()`, `window->SetTitle()` | `Render::vsync` is private; add a getter |

## Tier 2: needs a little design

| # | Status | Owner | Task | Useful resources | Hints |
|---|---|---|---|---|---|
| 7 | ⬜ | | Flip the character to face its direction | `Render::DrawTexture()`, the flip argument of `SDL_RenderTextureRotated()` (hard-coded to `SDL_FLIP_NONE` at `Render.cpp:172`), `SDL_FLIP_HORIZONTAL` | Add a parameter with a default value so other callers don't change; on a wall, face away from the wall |
| 8 | ⬜ | | F11 toggles a 30 FPS cap | `Engine::maxFrameDuration`, `targetFrameRate` read in `Engine::Awake()` | Keep the original value so you can switch back |
| 9 | ⬜ | | H shows a help menu | `SDL_RenderDebugText()` (built into SDL3), `DrawRectangle(..., useCamera=false)` | The template has no text rendering; the fallback is a prepared PNG |
| 10 | ⬜ | | Collider types DAMAGE and PIT | `enum class ColliderType` in `Physics.h`, `Player::OnCollision()` | Only add the types for now |
| 11 | ⬜ | | Build different collider types from map layer properties | `Map::Load()` (from `Map.cpp:170`), `Properties::GetProperty()`, `AsString()` | e.g. layer property `Collision = platform / damage / pit` |
| 12 | ⬜ | | Animations: idle, move, jump, fall, die, dash, wallslide | Edit the `.tsx` in Tiled, aliases in `LoadFromTSX()`, `Animation::SetLoop(false)`, `HasFinishedOnce()` | New sprites change the frame size; the collider size follows the config |
| 13 | ⬜ | | Set the player collider's friction to 0 | Shape definition in `Physics::CreateCapsule()`, Box2D `material.friction` | Otherwise friction sticks the player to walls and breaks the wall slide |

## Tier 3: core gameplay logic

| # | Status | Owner | Task | Useful resources | Hints |
|---|---|---|---|---|---|
| 14 | ⬜ | | Parse the object layer and read the spawn point | `Map::Load()`, pugixml `children("objectgroup")`, `x` `y` `name` of `<object>` | The template only parses `<layer>`; for tile objects y is the bottom-left corner |
| 15 | ⬜ | | Player state machine: Idle / Run / Jump / Fall / Dash / WallSlide / Dead | A custom `enum class PlayerState` | Each state decides which input it accepts, which animation plays and who controls the speed |
| 16 | ⬜ | | Ground sensor (under the feet) | `physics->AddSensorShape()` (already written) | The hard part: `BeginContact()` only passes a `PhysBody*`, so you can't tell whether the body or the sensor touched |
| 17 | ⬜ | | Left and right wall sensors | Same as #16 | Use a **counter** (enter +1, leave −1) instead of a bool, so touching several tiles at once still works |
| 18 | ⬜ | | Merge map colliders | The collider loop in `Map::Load()` | Right now each tile is its own rectangle, so the wall slide catches on seams (ghost collisions); merge neighbouring tiles into long rectangles |
| 19 | ⬜ | | `Die()` and `Respawn()` | `b2Body_SetTransform()` (wrap it in Physics), `SetLinearVelocity(0,0)` | Only set a flag in the collision callback and teleport in `Update()`; lock input during the death animation; on respawn reset jump count, dash cooldown, last wall, state and camera |
| 20 | ⬜ | | Clamp the camera to the map + vertical follow | `Player::UpdateCamera()`, `Scene::SetCameraX/Y()`, `map->GetMapSizeInPixels()`, `std::clamp` | `camera.x` is negative; watch the sign |
| 21 | ⬜ | | F10 god mode | `b2Body_SetGravityScale()`, W/S to move up and down, skip death in `OnCollision` | Cancel dash and wall slide on entry; restore gravity on exit |
| 22 | ⬜ | | Refactor who controls horizontal speed | `GetPhysicsValues()`, `Move()`, `ApplyPhysics()` | See the note at the top |
| 23 | ⬜ | | Frame-rate independence test (16 / 32 / 64) | `targetFrameRate` in `config.xml`, `FIXED_TIMESTEP` and `MAX_STEPS` in `Physics.cpp` | Every timer (dash duration, cooldowns…) accumulates dt; test again at the end |

## Tier 4: the three abilities and architecture

| # | Status | Owner | Task | Useful resources | Hints |
|---|---|---|---|---|---|
| 24 | ⬜ | | Double jump | `jumpCount`, `maxJumps`, `SetYVelocity(0)` then `ApplyLinearImpulseToCenter()` | Depends on #16; reset on landing; decide whether touching a wall resets it too |
| 25 | ⬜ | | Dash | `dashTimer`, `dashCooldown`, `SetGravityScale(0)`, `SetLinearVelocity` | Depends on #15 and #22; set the rules: how many in the air, when it recovers, whether it can go up |
| 26 | ⬜ | | Wall slide | Wall sensors (#17), `GetYVelocity()`, `SetYVelocity()` | Condition: in the air + touching a wall + falling; cap the fall speed at `wallSlideSpeed`. **+y points down** |
| 27 | ⬜ | | Wall jump | Impulse (up + away from the wall), a short input lock | Without the lock, holding the key towards the wall pulls the player straight back |
| 28 | ⬜ | | Alternating-wall rule | `lastWallSide = LEFT / RIGHT / NONE` | Wall jump only when the current wall ≠ `lastWallSide`; reset to NONE on landing; decide whether the same wall “can't be grabbed” or “can be grabbed but not jumped from” |
| 29 | ⬜ | | F9 shows “logic” | `Physics::PostUpdate()`, `SDL_RenderDebugText()` | State name, sensor counters, jump count, dash cooldown, spawn point |
| 30 | ⬜ | | Level unload / load (groundwork for Assignment 2) | Write `Map::Unload()`, keep the `PhysBody*` and call `physics->DeletePhysBody()`; `entityManager->DestroyEntity()`; `Scene::LoadLevel(n)` | Right now neither `Map::CleanUp()` nor `Player::CleanUp()` destroys colliders |
| 31 | ⬜ | | Release build | `TargetName = Game` in the `.vcxproj`, xcopy in PostBuild, Release DLLs | Release uses `box2d.dll`, not `box2dd.dll`; test on a computer without Visual Studio |

---

# Art tasks {#art}

Click **＋** to create an art task on GitHub (it gets the `art` label automatically); refresh this page to see it. Tasks without an owner show **⬜ Claim**: click it to open the issue and click *assign yourself* under Assignees. When it's finished, click **🟨 Done →** and then *Close issue* on the issue page; the status turns ✅.

<div id="art-tasks" data-lang="en" data-repo="{{ site.github.repository_nwo }}" data-code-prefix="编程" data-art-exclude="A2,A3" data-art-template="art-task.yml">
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
#15 state machine ─┬─> #22 speed control ─┬─> #25 dash
                   │                      └─> #27 wall jump ──> #28 alternating rule
#16 ground sensor ──> #24 double jump
#17 wall sensors ──> #26 wall slide ──> #27
#18 merged colliders ──> #26
#10 → #11 → #19 die / respawn <── #14 spawn point
```

## Suggested order

1. Tiers 1 and 2 + #14 and #19: this finishes the **required features**, which secures a 7–8.
2. Then the extras in the order **double jump → dash → wall abilities**.
3. From the brief: “a half-finished extra does not count”. Finish each ability properly, with good feel, before putting it in the release notes.

## Already done by the template

- Player inherits from `Entity` and is managed by `EntityManager`
- Separate `Move()` / `Jump()` functions, Box2D fixed timestep
- Player parameters (speed, jump force, texture, frame size) read from `config.xml`
- Animations read from `.tsx`
- Colliders generated from map layers at load time (only once)
- Frame-rate cap (60 FPS when vsync is off)
