---
title: Assignment 3 — UI、第二关与优化
description: Platformer Gold · 道具与收集品、第二关与 Boss、全套界面与 HUD、Tracy 性能优化
---

<link rel="stylesheet" href="{{ '/assets/tasks.css' | relative_url }}">

[← 返回主页]({{ '/zh/' | relative_url }}){: .back-home} · [English]({{ '/assignment3/' | relative_url }}){: .lang-switch}

# Assignment 3 — 任务清单

[编程任务](#coding) · [美术任务](#art) · [依赖关系](#deps)

# 编程任务 {#coding}

对照作业要求（*GameDevelopment_Assignment3.pdf*）和现在的代码整理的**编程任务**，按模块分档。占总评 25%，是最后一次交付，在 Assignment 2 的版本上继续做。

**已经有的：** `dungeon.tmx` 的 `Objects` 层已经放好了 20 个 `Coin`、2 个 `Heart`、1 个 `LifeCrystal`、`LevelGoal`（id 74）、`BossTrigger`（id 106）和 `Guardian`（id 107）；两个 `Chest`（id 103 掉 5 个金币，id 153 掉钥匙）、终点前一扇上锁的门 `Door`（id 73，`kind=locked`）、Boss 区两扇闸门（id 104 / 105，`group=boss`）；`Assets/Textures/items/` 有 coin（6 帧）/ heart / life_crystal / key（各 4 帧，都是 24×24）的贴图和 `.tsx`，**但还没有技能道具的图**；`Assets/Textures/enemies/` 有 Boss 用的 `guardian`（240×184，48 帧）、`bone`（骨头）、`shockwave`（冲击波）；`Assets/Textures/ui/` 有按钮和面板的边框图；`Assets/Audio/bgm/` 有 `bgm_menu`、`bgm_dungeon`、`bgm_boss`；`Audio` 已经有 `SetMusicVolume()` / `SetSFXVolume()`；F11 帧率上限 A1 就做好了。

**状态图例：** ⬜ 未开始 · 🟨 进行中（已分配负责人） · ✅ 完成（Issue 已关闭）

**怎么用：** 和前两次一样 —— 点某一行的 **⬜ 认领**，提交打开的 Issue（标题以 `[A3 编程 #N]` 开头），在 Issue 里分配负责人；做完点 **🟨 完成 →**，在 Issue 页面点 *Close issue*。

---

## 开工前必读：三个会影响全局的决定

1. **先定界面状态机。** 六个界面（Intro / Title / Gameplay / Pause / Die / End）几乎所有任务都挂在上面。可以在 `Scene` 里用 `enum class GameScreen { INTRO, TITLE, GAMEPLAY, PAUSE, DIE, END }`，也可以每个界面一个 Module —— 两个人先定好，再各自往里加东西。切换一律经过淡入淡出（#23），不能瞬间跳。
2. **物品和敌人一样：固定 ID + 停用不删。** 金币、血包、技能道具都用 Tiled 对象的 `id`；捡到后只停用（不画、不更新、关掉碰撞体），读档时按存档重新启用。理由和 A2 页首第 2 条一样。
3. **存档要知道在哪一关。** 现在的 `save.xml` 只存了一张地图的状态。A3 要在根节点加关卡号（比如 `<save level="2">`），再加 `<items>`、玩家的生命 / 金币、Boss 状态。读档时**先加载对应的地图，再套用存档**。顺便更新仓库里的 `Save-Load Format Protocol.md`，两个人照同一份格式写。

---

## 第一档：改几行就能完成

| # | 状态 | 负责人 | 任务 | 可能用到的资源 | 提示 |
|---|---|---|---|---|---|
| 1 | ⬜ | | `EntityType` 加上新实体 | `Entity.h` 的 `enum class EntityType`、`EntityManager::CreateEntity()` 的 switch | 金币、回血 / 加命道具、技能道具、Boss；也可以只留一个 `ITEM`，再用子类型区分 |
| 2 | ⬜ | | 新资源路径放进 `config.xml` | `Audio::LoadFx()`、A1 #3 的读取写法 | 第二关地图、每关 BGM + Boss BGM、捡道具 / 死亡 / 换关 / 通关 / 按钮音效、UI 贴图 |
| 3 | ⬜ | | 玩家加上生命（或血量）和金币数 | `Player.h`、A1 的 `Die()` / `Respawn()` | 先只是变量 + LOG 输出，HUD（#33）和死亡界面（#29）之后再接 |
| 4 | ⬜ | | 帮助菜单（H）加上 F8 一行 | `HELP_TEXT` | 作业要求 H 列出全部按键 |
| 5 | ⬜ | | 接入 Tracy | `vcpkg.json` 加 `tracy`、`#include <tracy/Tracy.hpp>`、主循环末尾 `FrameMark` | **Debug 和 Release 都要定义 `TRACY_ENABLE`**（项目属性 → C/C++ → 预处理器）。Tracy 分析器（Profiler 程序）的版本要和 vcpkg 里的库版本一致，否则连不上 |
| 6 | ⬜ | | 音量和全屏的初始值放进 `config.xml` | `Audio::SetMusicVolume()` / `SetSFXVolume()`、`Window::Awake()` | 设置面板（#26）改完后最好也写回 config，下次启动还在 |

## 第二档：道具与收集品

| # | 状态 | 负责人 | 任务 | 可能用到的资源 | 提示 |
|---|---|---|---|---|---|
| 7 | ⬜ | | 从 `Objects` 层读取道具并创建 | `Map.cpp` 里读敌人 / 检查点的 `type ==` 分支、对象 `id` | 现在 `Map.cpp` 里有一段读 `Coins` 图层的模板代码，地图里其实没有这个图层 —— 改成读 `Objects` 层里 `type="Coin"` / `Heart` / `LifeCrystal`。坐标写死属于「实现得不好」 |
| 8 | ⬜ | | 金币：碰到 → 金币 +1、音效、停用 | 传感器碰撞体、`ColliderType` 加 `ITEM` 或 `COIN`、`coin.tsx` 动画 | 见页首第 2 条：停用不删 |
| 9 | ⬜ | | 回血 / 加命道具 | `Heart` + `heart.tsx`（回血）、`LifeCrystal` + `life_crystal.tsx`（加命） | 血量用「心」：红心回 1 颗心，生命水晶让上限 +1 颗心。要有反馈（音效 + HUD 动一下） |
| 10 | ⬜ | | 技能道具：捡到后获得能力 | Tiled 里新放对象，例如 `type="PowerUp"`；贴图要新做（开一个美术任务） | 作业例子：武器、限时能力、改变玩法的东西。**做什么两个人先商量**；限时能力记得和 dt 有关 |
| 11 | ⬜ | | 道具的存档和读档 | 页首第 3 条、`Entity::SaveState()` / `LoadState()` | 每个道具的 ID + 是否被捡；宝箱是否打开、门是否打开、手上有没有钥匙；玩家的心、金币、已获得的技能。测试：捡 → F5 → 再捡 → F6，第二个要回来，金币数也要回到 F5 时的值 |

## 第三档：第二关与关卡切换

| # | 状态 | 负责人 | 任务 | 可能用到的资源 | 提示 |
|---|---|---|---|---|---|
| 12 | ⬜ | | 在 Tiled 里做第二关地图 | 复制 `dungeon.tmx` 的图层结构、同一套 tileset | **Boss 在第二关**：把 `dungeon.tmx` 里 Boss 区（x ≈ 4768–5440 的闸门 104 / 105、`BossTrigger` 106、`Guardian` 107）搬到第二关，第一关在那里改成普通路段。第二关也要有**上锁的终点门**（`Door`，`kind=locked`）+ `LevelGoal`，放在 Boss 区后面。要有 `NavGround` / `NavAir` / `OneWay` / `Colliders` / `Objects` 层，否则 A2 的寻路和单向平台在第二关不能用 |
| 13 | ⬜ | | 关卡切换：卸载当前关、加载下一关 | `Scene::LoadLevel()` / `UnLoadLevel()`、`EntityManager` 清空实体、Box2D 刚体销毁 | 地图文件名放 config，用关卡号选；新关从 `PlayerStart` 出生。**切换要经过淡出淡入**（#23） |
| 14 | ⬜ | | 钥匙、上锁的门、终点 → 下一关 | 宝箱 `Chest`（id 153，`loot=key`）、`key.tsx`、门 `Door`（id 73，`kind=locked`）、`LevelGoal`（id 74） | **两关的终点门都要钥匙**：第一关的钥匙在宝箱 id 153 里（按键打开宝箱 → 掉出钥匙），第二关的钥匙由 Boss 掉落（#20）。有钥匙碰门 → 消耗钥匙、门打开；没钥匙要有提示。第一关终点 → 第二关，第二关终点 → End 界面。「第二关存在但玩不到」属于实现得不好 |
| 15 | ⬜ | | 跨关卡存档 | 页首第 3 条、`<save level="N">` | 老师的测试：**在第二关存档 → 退出游戏 → 重开 → CONTINUE → 回到第二关**。F6 也要能跨关读档 |
| 16 | ⬜ | | 每关不同 BGM，Boss 战换音乐 | `Audio::PlayMusic()`（自带淡入）、`bgm_dungeon` / `bgm_boss`、`BossTrigger`（id 106） | 进入 Boss 区域切到 `bgm_boss`；标题界面用 `bgm_menu` |

## 第四档：Boss

| # | 状态 | 负责人 | 任务 | 可能用到的资源 | 提示 |
|---|---|---|---|---|---|
| 17 | ⬜ | | Boss 数值和招式放进 `config.xml` | `Guardian`（id 107）、`guardian.tsx` / `bone.tsx` | 「地牢守卫」：30 血，接触伤害 2；**蓄力冲撞**（前摇 0.5 秒，冲撞最长 2.2 秒，冷却 2.4 秒，硬直 0.9 秒）+ **每 3 秒扔一根骨头**；头是弱点（踩头伤害 3），不会被击退；发现距离 12 格。这是阶段 1，阶段 2、3 见 #45。要求是从第一关开头一路玩能打到、能打赢 |
| 18 | ⬜ | | `Boss` 类：自己的状态机 | 状态：Dormant（沉睡）→ Intro（登场）→ Walk ⇄ ChargeWindup（蓄力）→ Charge（冲撞）→ Recover（硬直）/ Throw（扔骨头），Death；和敌人状态机同样写法 | 每招**出招前要有预警**（蓄力动画或闪一下）；被逼到墙角时反方向脱离。「血更厚的普通敌人」属于实现得不好 |
| 19 | ⬜ | | Boss 战区域 | `BossTrigger`、闸门 `Door`（`group=boss`）、相机锁定 | 玩家进入后关上两扇闸门、换音乐（#16），打赢再打开 |
| 20 | ⬜ | | Boss 受伤、血条和死亡 | 踩头 / 技能道具的攻击、受伤无敌时间、`key.tsx` | 血条在屏幕上显示；打赢 → 闸门打开、**掉出第二关的钥匙**（#14） |
| 21 | ⬜ | | Boss 状态进存档 | 页首第 3 条 | 血量、是否已死；F6 读回 Boss 战前的存档时 Boss 要满血复活 |

## 第五档：界面与 GUI

| # | 状态 | 负责人 | 任务 | 可能用到的资源 | 提示 |
|---|---|---|---|---|---|
| 22 | ⬜ | | 界面状态机 | 页首第 1 条 | Gameplay 以外的界面不更新实体和物理；ESC 只在 Gameplay 里打开暂停 |
| 23 | ⬜ | | 淡入淡出过渡 | 全屏黑色矩形 + alpha、`SDL_SetRenderDrawBlendMode` | 淡出到全黑 → 那一帧真正切换 → 淡入。所有界面切换和换关都用它；时长和 dt 有关 |
| 24 | ⬜ | | Intro 界面 | 组名 / logo 图片 | 显示几秒（或按任意键）后自动进入 Title |
| 25 | ⬜ | | `GuiControl` / `GuiButton`：四种状态 + 点击事件 | 课上（L16–L19）的 GUI 模板、`frame_button.png`、`Input` 的鼠标位置和按键 | 状态 NORMAL / FOCUSED（悬停）/ PRESSED（按下）/ DISABLED，每种看起来都不一样。点击时**通知场景**（比如 `Scene::OnGuiMouseClickEvent(GuiControl*)`，按按钮 id 处理），不要每个按钮自己做事 |
| 26 | ⬜ | | 设置面板：两个滑条 + 全屏勾选框 | `GuiSlider`、`GuiCheckBox`、`Audio::SetMusicVolume()` / `SetSFXVolume()`、`SDL_SetWindowFullscreen()` | 标题和暂停**用同一个面板**。「滑条能动但音量不变」属于实现得不好 |
| 27 | ⬜ | | Title 界面：PLAY / CONTINUE / SETTINGS / CREDITS / EXIT | `std::filesystem::exists(存档路径)`、#25 的按钮 | CONTINUE **只在有存档时启用**，禁用时颜色要明显不同；CREDITS 弹出写着两人名字的面板；EXIT 退出游戏 |
| 28 | ⬜ | | 暂停菜单（ESC）：RESUME / SETTINGS / BACK TO TITLE / EXIT | #25、#26 | 暂停时游戏完全停住（实体、物理、计时器都不走） |
| 29 | ⬜ | | Die 界面 | #3 的生命数、死亡音效 | 生命用完 → Die 界面 → 可以回标题或重来 |
| 30 | ⬜ | | End 界面 | 通关音效 | 过关 / 通关；显示金币、用时，然后回到标题 |
| 31 | ⬜ | | F8：显示 GUI 边框和按钮状态 | `Render::DrawRectangle()`，每种状态一种颜色 | 和 F9 一样只是调试显示 |
| 32 | ⬜ | | 按钮的悬停和点击音效 | `Audio::PlayFx()` | 作业写「可选但推荐」；悬停音效只在**刚进入**悬停时播一次 |

## 第六档：HUD

| # | 状态 | 负责人 | 任务 | 可能用到的资源 | 提示 |
|---|---|---|---|---|---|
| 33 | ⬜ | | HUD：生命 / 血条、金币、计时器 | `icons.png` / `icons.tsx`、`SDL_RenderDebugText()` 或字体 | 内容：心、金币、钥匙、计时、Boss 血条、提示文字（比如「需要钥匙」）。画在**屏幕坐标**上，不跟相机走。计时器可以是本关已用时间或剩余时间，暂停时不走；金币数要能存读档 |
| 34 | ⬜ | | HUD 会「动」 | 计时器 + 缩放 / 闪烁、音效 | 「HUD 不能是静态的」：捡金币时数字弹一下、掉命时心形闪烁或抖动、配合音效。参考你们喜欢的平台游戏 |
| 35 | ⬜ | | （可选）分数 / 最高分 | 用时 + 金币算分，最高分存文件 | 作业标为可选 |

## 第七档：优化与 Tracy

| # | 状态 | 负责人 | 任务 | 可能用到的资源 | 提示 |
|---|---|---|---|---|---|
| 36 | ⬜ | | 视锥剔除（frustum culling） | `Map::Draw()`、相机位置、窗口大小 | `Map::Draw()` 已经只画相机范围内的格子 —— 发布说明里写上，并用 Tracy 量一下开关前后的差别；还缺的是**实体**（敌人、道具）在屏幕外不画 |
| 37 | ⬜ | | 懒更新（lazy updates） | `EntityManager::Update()`、离相机的距离 | 只更新相机附近的对象，离屏幕很远的敌人 / 道具 / 陷阱不更新。可以用 Tracy 记一下「总数 vs 实际更新数」写进发布说明 |
| 38 | ⬜ | | 限制寻路频率 | A2 的重新寻路代码 | 每个敌人至少隔 0.5 秒才重新寻路，**并且**玩家移动超过 2 格（或没有可用路径）才真的算 |
| 39 | ⬜ | | Tracy 打点 | `ZoneScoped` / `ZoneScopedN("Map::Draw")` | 在各模块的 Update / Draw、`Map::Draw`、寻路、物理步进里加区段。老师会打开 **Release 版**的捕获，找你们自己的区段 —— 「链接了 Tracy 但没打点」属于实现得不好 |
| 40 | ⬜ | | 测量优化前后的数据 | Tracy 截图、每帧 ms | 每项优化记一组「之前 / 之后」，写进发布说明（#42）。「说做了优化但代码里看不到」属于实现得不好 |

## 第八档：发布与提交

| # | 状态 | 负责人 | 任务 | 可能用到的资源 | 提示 |
|---|---|---|---|---|---|
| 41 | ⬜ | | Release 打包 `YanAnd-Platformer-Gold.zip` | 无 | Game.exe（Release）、config.xml、Assets/（授权文件放在素材旁边）、**只放需要的 DLL**、LICENSE、README.md；多余文件或不是 Release 编译 = 不收 |
| 42 | ⬜ | | README + 发布说明 | GitHub Release 页面 | 游戏介绍、玩法、调试键、本次实现的功能、**做了哪些优化、各带来多少提升**、修好了之前的哪些问题 |
| 43 | ⬜ | | 一页分工说明 + URL 文本文件 | 本页的 Issue 记录、提交历史 | 上传到 Atenea 的「Assignment 3」。仓库必须是**私有**的，并给 `pomedas` 访问权限 |
| 44 | ⬜ | | 在没装 VS 的电脑上测试 zip | 解压后直接运行 | 按老师的测试清单走一遍：完整界面循环、CONTINUE、设置、HUD、第二关存档重开、Boss、Tracy、帧率 |

## 额外功能：拿 9–10 分（至少一个，必须做完整）

| # | 状态 | 负责人 | 任务 | 可能用到的资源 | 提示 |
|---|---|---|---|---|---|
| 45 | ⬜ | | Boss 阶段 2、3 | #18 的状态机、`shockwave.tsx`、A2 的飞行敌人 | ② 66–33% 血：冲撞更快、每 2 秒扔骨头、召唤 2 只飞行骷髅；③ 33–0%：盔甲变红、冲撞最快，冲撞结束后向两侧放贴地冲击波（跳起来躲）。转阶段时闪白。「多阶段 Boss」本身就是作业列出的额外功能 |
| 46 | ⬜ | | 隐藏区域，或第三关 | 地图里已有 4 个 `SecretArea` 对象和 `Secrets` 图层 | 隐藏房间被和墙一样的砖块盖住，走进去才显形；第一关的钥匙宝箱 id 153 就在金库 `vault`（id 158）里。隐藏区要「值得找」：里面放奖励 |
| 47 | ⬜ | | 打磨（polish） | 过渡、反馈、手感 | 发布说明里要写清楚做了哪些 |
| 48 | ⬜ | | 修好 Assignment 1 / 2 没做好的地方 | 前两个作业页面的未完成项 | 发布说明里写清楚修了什么 |

---

# 美术任务 {#art}

点 **＋** 新建一个 Assignment 3 的美术任务（会自动带上 `art` 和 `A3` 标签）。认领和完成的方式和前两次一样。

<div id="art-tasks" data-lang="zh" data-repo="{{ site.github.repository_nwo }}" data-code-prefix="A3 编程" data-art-label="A3" data-art-template="art-task-a3.yml">
  <p class="art-toolbar">
    <a id="art-add" class="art-add" href="#" title="添加美术任务">＋ 添加美术任务</a>
    <a id="art-all" href="#">在 GitHub 上查看全部</a>
  </p>
  <div id="art-list"><p>正在加载…</p></div>
</div>

<script src="{{ '/assets/tasks.js' | relative_url }}"></script>

---

## 依赖关系 {#deps}

```
#22 界面状态机 ──> #23 淡入淡出 ──┬─> #24 Intro ──> #27 Title ──> #28 暂停
                                  ├─> #29 Die / #30 End
                                  └─> #13 关卡切换 ──> #14 LevelGoal ──> #15 跨关存档
#25 GuiButton ──┬─> #27 Title / #28 暂停
                ├─> #26 设置面板
                └─> #31 F8
#1 EntityType ──> #7 读道具 ──> #8 金币 / #9 回血 / #10 技能 ──> #11 道具存档 ──> #15
#3 生命和金币 ──> #33 HUD ──> #34 HUD 动画
              └─> #29 Die 界面
#12 第二关地图 ──> #13
#12 ──> #17 Boss 数值 ──> #18 Boss 类 ──> #19 Boss 区域 ──> #20 血条和死亡 ──> #21 Boss 存档
#5 Tracy ──> #39 打点 ──> #36 / #37 / #38 优化 ──> #40 测量 ──> #42 发布说明
```

## 建议顺序

1. #5 Tracy 先接上，顺便在 #36–#38 之前测一组「优化前」的数据，之后才有对比。
2. #22、#23、#25：界面骨架和按钮，后面的界面都靠它。
3. 道具（#7–#11）和第二关（#12–#15）可以同时做。
4. Boss（#17–#21）、HUD（#33、#34）。
5. 优化和打点（#36–#40），最后第八档发布。
6. 必做功能全部能用（7–8 分）之后，再挑一个额外功能做完整。

## 建议分工

- **A：** 界面、GUI、HUD、音频（#2、#4、#6、#22–#35）
- **B：** 道具、第二关、Boss、存档、Tracy 和优化（#1、#3、#5、#7–#21、#36–#40）

两人之间的接口有两个：**界面状态机**（#22，B 的换关和死亡要通知 A 的界面）和**存档格式**（页首第 3 条）—— 开工前一起定好。分工说明（#43）可以直接照这个写。
