# 货币战争「入画奇航」Phase 1 调查

## 调查结论

| 项目 | 固定上游的核对结果                                                                         |
| ---- | ------------------------------------------------------------------------------------------ |
| 版本 | HSR 4.7.0，`SeasonID = 2`                                                                  |
| 员工 | 63 条 RoleID、61 个 AvatarID，全部 IsInPool / IsInBook，无已标记的专家顾问                 |
| 羁绊 | 12 种阵营、11 种流派、6 种独立、5 种 Spotlight。共 34 种、103 个层级                       |
| 星徽 | 21 种常规星徽，其中 17 种可合成，18 条配方使用 11 种材料                                   |
| 链路 | 67 项正式任务，覆盖 23 种羁绊，其中 23 项限标准博弈及投资大师以上职级。奖励合计 1,340 星琼 |

**Confirmed**。三条阿哈配置共用一个 AvatarID，帕姆王有独立 AvatarID、活动角色表和开拓商店的条件解锁。**Inferred**。将 61 个身份中的帕姆王另列，可解释附件所转述的官方 60 位员工口径。官方 29 种与本季 12 阵营、11 流派、6 独立吻合；五种 Spotlight 均由主角光环配置引用。员工统计口径与真实候选集合分别审阅。[^official]

**Confirmed**。少女乐队的激活条件是恰好 1 或 4 人，正式链路只考 4 人档。千星商会另有 3 项任务计三星成员，普通人数不足以判定完成。双龙吟的手动流派和召唤员工、帕姆王、阿哈满星、银狼专属改件以及部分对局光环／投资条件也会影响候选、羁绊人数、层级或容量。

## 来源与方法

| 仓库                                                       | 分支与 Commit                                                                                            | 用途                         |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ---------------------------- |
| TurnBasedGameData，本地 origin 为 Oereor 镜像[^sourcedata] | main `25cf028e97b54a640c674bd8ce0c8a4d65805c8d`，提交主题 `OSPRODWin4.7.0_D17300783_A17211182_L17175930` | 原始赛季配置与 CHS 文本      |
| StarRailRes，本地 origin 为 Oereor 镜像                    | master `03907e798b46f9eb109a1f882055cdf49ce3d374`，4.7 更新                                              | 头像与图标文件树             |
| HSR-Database                                               | develop `be373974db21e9475a07fb02186df79753d0303f`                                                       | 来源工作区保护基线           |
| HSR-Game-Tools                                             | develop `d9d7bd067f07feba30a636ec379977c021caafa0`                                                       | 当前实现、已有正式数据与资源 |

| 集合             | 固定 Git 对象中的来源路径                                                                                                                                                                                                                                                                                                                                                                              |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 员工及赛季身份   | `ExcelOutput/GridFightRoleBasicInfo.json`、`GridFightRoleConfig_Index_SeasonID.json`、`GridFightRoleSwitchConfig.json`、`GridFightShopPrice.json`、`GridFightExpertRestrict.json`、`AvatarConfig.json`、`AvatarConfigLD.json`、`ActivityAvatarConfig.json`                                                                                                                                             |
| 羁绊、层级及说明 | `ExcelOutput/GridFightTraitBasicInfo.json`、`GridFightTraitBaseConfig_Index_SeasonID.json`、`GridFightSeasonTrait_Index_SeasonID.json`、`GridFightTraitLayer.json`、`GridFightTraitMazebuff.json`、`GridFightTraitRemark.json`、`GridFightTraitEffect.json`、`GridFightTraitEffectLayerPa.json`、`GridFightTraitAstropolis.json`、`GridFightSubTraitBasicInfo.json`、`GridFightTraitConstValueS2.json` |
| 星徽与配方       | `ExcelOutput/GridFightSeasonItem.json`、`GridFightEquipment.json`、`GridFightItems.json`、`GridFightCraftConfig.json`、`GridFightSeasonCraft.json`                                                                                                                                                                                                                                                     |
| 正式任务         | `ExcelOutput/GridFightSeasonTraitShow.json`、`QuestData.json`、`FinishWay.json`、`RewardData.json`、`GridFightDivisionInfo.json`、`GridFightDivisionLevelShow.json`                                                                                                                                                                                                                                    |
| 特殊条件         | `ExcelOutput/GridFightConstCommon.json`、`GridFightLevelV2.json`、`GridFightPlayerLevel.json`、`GridFightTrailblazeGoods.json`、`GridFightAhaMaxStar.json`、`GridFightSpotLight.json`、`GridFightPetPal.json`、`GridFightPetPalEff.json`、`GridFightSeasonAugment.json`、`GridFightAugment.json`、`GridFightSeasonPortal.json`、`GridFightPortalBuff.json`，其余见机制证据表                           |
| 文本             | `TextMap/TextMapCHS.json`，按 Hash 十进制字符串匹配                                                                                                                                                                                                                                                                                                                                                    |

通过 Git 对象读取锁定的源文件，Python JSON 整数保持精度，随后使用十进制字符串查 TextMap。用明确的 SeasonID 或赛季关联表选择记录，以层级、装备或配方外键关联共享表。报告中的 **Confirmed** 表示明确字段或文本支持，**Inferred** 表示证据支持的推断，**Unresolved** 表示缺少执行证据。角色目录的候选资格与任务是否真正结算以相应证据为准。

官方新赛季页面与 BWIKI 为外部参考。指定代理 `127.0.0.1:7890` 在交付阶段连接失败，官方文案和社区图鉴未完成逐项复核。上游客户端效果 JSON 部分未随 Commit 提供。报告保留其引用路径，并将可公开核对的数据与需实测的执行细节分别标注。[^official][^wiki]

## 报告索引

| 报告                                | 内容                                     |
| ----------------------------------- | ---------------------------------------- |
| [员工目录](roles.md)                | 带费用、站位、羁绊、候选资格的 63 条配置 |
| [羁绊目录](traits.md)               | 羁绊、层级、持有者及可解引用的公开文本   |
| [特殊机制](special-mechanics.md)    | 独立羁绊、光环、奇遇、投资条件和槽位     |
| [星徽与配方](emblems-and-crafts.md) | 星徽、配方、材料、函数和佩戴条件         |
| [正式链路任务](tasks.md)            | 67 项任务的原始标题、完成条件和奖励      |
| [展示资源](assets.md)               | 头像、羁绊、星徽和材料的来源与缺图       |
| [实现迁移审计](migration-audit.md)  | 保留、数据更新、适配、移除与待调查模块   |
| [人工验证](open-questions.md)       | 取证步骤、所需结果和阻塞级别             |

## 验收与 Phase 2 条件

调查范围覆盖角色、羁绊、星徽与配方、任务和资源。ID 唯一性、层级对应、装备映射、材料引用、任务完成条件和奖励均做静态核对。当前报告提供足够证据讨论新快照、来源隔离和可复用模块。要为完整规则下的链路给出最优性结论，优先确认双龙吟、链路结算口径与帕姆王。阿哈满星、银狼改件及光环／奇遇需按纳入范围逐项取证。见[人工验证](open-questions.md)。

工作区增量为本目录新增九份 Markdown。调查按当前正式快照、Source Lock、任务、模型、UI、测试和资产基线核对。

### 参考文献

[^official]: 崩坏：星穹铁道. 「货币战争•入画奇航」全新赛季说明. 米游社. [官方页面](https://www.miyoushe.com/wd/article/79258376)

[^wiki]: 崩坏：星穹铁道 BWIKI. 货币战争•入画奇航. [赛季索引](https://wiki.biligame.com/sr/%E8%B4%A7%E5%B8%81%E6%88%98%E4%BA%89%E2%80%A2%E5%85%A5%E7%94%BB%E5%A5%87%E8%88%AA)

[^sourcedata]: Oereor. TurnBasedGameData. [调查使用的 Git 提交](https://github.com/Oereor/TurnBasedGameData/tree/25cf028e97b54a640c674bd8ce0c8a4d65805c8d)
