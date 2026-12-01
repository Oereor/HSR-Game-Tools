# 货币战争 S2 羁绊优化器

优化器覆盖《崩坏：星穹铁道》4.7.0 货币战争第二赛季。它给出一套阵容与星徽分配，优先最大化所选链路任务的可达数量。游戏内仍需满足养成、对局条件及胜利结算要求。

## 网页使用

打开 `/currency-wars`。目标任务初始均未选中。可以搜索羁绊、QuestID 或人数，使用全选和清空操作整份目录。设置页默认 13 槽、39 星徽、少人。槽位范围为 1–13，星徽预算为 12–39，两者都是使用上限。

开始后由浏览器 Worker 在 60 秒预算内求解，超时可返回已经独立复核的可行阵容，并标记尚未证明最优。取消会终止 Worker。已有结果在重求解或取消时保留，修改配置会将对应的结果标为过期。

- 推荐阵容展示员工、实际佩戴星徽和饮月的所选流派。详情显示最终羁绊、站位与阿哈授予来源。站位和费用用于展示。
- 羁绊详情展示实际人数、激活档位、贡献者和任务可达状态。千星商会显示需要将至少四名持有者升到三星。
- 星徽需求按阵容内实际佩戴计量。配方按星徽列出，可替代配方用「或」分隔，未配置配方时显示 —。

界面提示提供简体中文与英文，游戏专名沿用中文快照。布局、主题和弹窗行为见 [UI 设计规范](design-notes.md#货币战争优化器)。

## 控制台使用

使用 Node 24（最低 24.12）和项目锁文件安装依赖。从仓库根目录执行以下命令。

```bash
npm run currency-wars
npm run currency-wars -- --non-interactive --select 7300360,7300366
npm run currency-wars -- --non-interactive --objective min-emblems --slots 13 --emblems 39 --time-limit 30 --select all
npm run currency-wars -- --non-interactive --tasks tests/fixtures/currency-wars/demo-tasks.json --select 1,demo-dot-4
```

CLI 默认少人、13 槽、39 星徽和 30 秒。槽位接受 1–13，星徽预算接受至少 12 的安全整数，实际使用上限为预算与三倍槽位中的较小值。时限接受正的有限秒数，覆盖建模、初始化、求解与验证，原生求解停止和调度可能有少量开销。交互模式提示未显式提供的参数，非交互模式默认选择全部任务。选择项先匹配字符串 QuestID，再匹配从 1 开始的序号，重复项只计一次。

自定义 `--tasks` 接收 JSON 数组。每条含唯一字符串 `id`、目录中的数字 `traitId` 和正整数 `requiredCount`。精确羁绊任务需要引用实际激活档。千星商会可增加 `"requiredMemberStars": 3`，输出会提示三星前提。退出码 `0` 表示最优、可行或空任务，`1` 表示无结果或不可行，`2` 表示输入、数据、模型或验证错误。

## 候选与模型规则

- 上游的 63 条员工配置对应 61 个 AvatarID。正式目录有 59 个候选身份，以 AvatarID 保持互斥。帕姆王不进入目录，星神★阿哈仅保留满级七费形态 `151132`。原始 Rarity 为 5，展示费用按上游升格任务与用户确认采用 7。
- 丹恒·饮月按普通员工占一个槽位。上场时由求解器在召唤、治疗、连击、反击中恰选一种，与固有羁绊取并集。饮月不能佩戴所选流派的星徽。
- 丹恒·腾荒的固有羁绊不贡献人数，游戏内槽位不足时可不召唤腾荒。优化器据此将腾荒排除在候选集合之外，其召唤、星徽分配、羁绊贡献和额外槽位均在模型范围之外。
- 满级阿哈上场时，全部已选员工，包括阿哈自身，同时获得幻月游戏和欢愉。与固有羁绊重叠时每人只贡献一次。两类星徽在阿哈上场时全队禁用，在阿哈缺席时按普通规则分配。
- 常规激活取不超过实际人数的最高档。少女乐队恰好 1 或 4 人才激活，正式任务要求恰好 4 人。千星商会以至少四名固有或佩戴星徽的成员表达三星任务的阵容前提。
- 每名员工最多佩戴三枚星徽。同一种星徽可分别佩戴在多名员工身上，同一个人只能戴一枚，且佩戴前已持有该羁绊时不能佩戴。
- Spotlight、白厄火种吸收、不死途任命、翡翠黑市、克拉拉强化、银狼 LV.999 改件、仙舟舰队装备等级、幻月游戏对局子规则、召唤及特殊占槽、主角光环、奇遇伙伴、投资策略和环境均在模型范围之外。保留对应普通员工的固有羁绊。养成、战斗、商店与经济过程同样在模型范围之外。

HiGHS 使用整数权重严格实现两级目标。第一目标最大化任务数，第二目标按设置最少用人或最少用星徽。每多完成一项任务的权重大于次目标的全部取值范围。最优性仅适用于本节定义的阵容模型。解码后独立评估器从阵容重建羁绊、检查装备、人数、激活与任务，并与模型输出校对。网页和 CLI 共用求解与验证入口。

## 数据与资源维护

来源锁固定在 `TurnBasedGameData` 提交 `25cf028e97b54a640c674bd8ce0c8a4d65805c8d`，SeasonID 为 2。显式提取读取本地 Git 对象，保持 TextMap Hash 的精确整数文本。员工、羁绊和链路使用赛季字段与索引交叉验证。星徽从赛季物品关联装备，配方从赛季 CraftID 关联产物及两份材料。快照含 12 种阵营、11 种流派、6 种独立羁绊，以及 21 种星徽，其中 17 种可合成。18 条配方使用 11 种材料。

链路按 `GridFightSeasonTraitShow → QuestData → FinishWay / RewardData` 提取。原始列表含 44 项普通、23 项职级限定任务。排除职级限定任务，同羁绊保留要求人数最高的普通任务，以原始 QuestID 确定顺序与稳定标识。正式目录共 23 项。千星商会从完成方式提取三星元数据，少女乐队从羁绊激活方式读取精确人数语义。清单记录来源锁、输入文件哈希、快照哈希与结算证据。

```bash
npm run extract:currency-wars -- --root ../TurnBasedGameData
npm run extract:currency-wars-visuals -- --root ../TurnBasedGameData
npm run extract:currency-wars-crafts -- --root ../TurnBasedGameData
npm run extract:currency-wars-tasks -- --root ../TurnBasedGameData
npm run validate:currency-wars
npm run validate:currency-wars-visuals
npm run validate:currency-wars-crafts
npm run validate:currency-wars-tasks
```

先提取主快照，其余三个产物引用其 SHA-256。校验命令从本地生成产物读取数据，由 CI 执行。日常开发、构建和运行无需上游仓库或生成步骤。

| 资源     | 目录                                          | 映射                                   |
| -------- | --------------------------------------------- | -------------------------------------- |
| 角色头像 | `public/game-assets/character/`               | AvatarID。S2 开拓者 8009 使用头像 8010 |
| 羁绊     | `public/game-assets/currency-war-traits-s2/`  | TraitID                                |
| 星徽     | `public/game-assets/emblem-s2/`               | EquipmentID                            |
| 合成材料 | `public/game-assets/currency-war-equipments/` | 物品 ID                                |

羁绊为单色图，浅色主题局部转深。头像、星徽和材料保持原色。资源 URL 使用 Vite `BASE_URL`，运行时图片失败显示中性占位并保留名称。旧目录 `currency-war-traits/` 和 `emblem/` 已 deprecated，文件留存供历史使用。S2 展示目录仅引用当前资源。

Astral UI 来源、补丁与版本由仓库中的 vendor 元数据管理。使用 `npm run validate:astral-ui` 校验其来源与完整性。

## 验收与性能

```bash
npm run build
npm run verify:currency-wars-browser
npm run build -- --base /hsr/ --outDir .cache/currency-wars-subpath
npm run verify:currency-wars-browser -- --dist .cache/currency-wars-subpath --base /hsr/
npm run test:e2e:currency-wars
npm run bench:currency-wars
```

Worker 探针在隔离的 Node VM 线程执行构建产物及真实 WASM，并验证路径、响应和独立复核。真实浏览器验收使用已构建的两份预览，覆盖桌面与窄屏、两种语言、求解和取消、任务清单、结果资源、弹窗及离页清理。可通过 `CURRENCY_WARS_BROWSER_CHANNEL=msedge` 选择已安装的 Edge。Benchmark 输出写入 `.cache/currency-wars-s2-benchmark.json`，耗时随运行环境变化。
