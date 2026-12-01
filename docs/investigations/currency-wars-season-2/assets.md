# 展示数据与资源

核对 HSR-Game-Tools develop `d9d7bd067f07feba30a636ec379977c021caafa0` 与 StarRailRes master `03907e798b46f9eb109a1f882055cdf49ce3d374` 的 Git 文件树。角色以 AvatarID 联结配置与项目映射。羁绊图使用 Trait.IconPath，星徽沿 TraitID → EquipmentID → GridFightItems.IconPath 联结。存在性核对与目视验收分别记录。

## 角色头像

**Confirmed**。StarRailRes 的 `index_new/cn/characters.json` 以 AvatarID 查得 60 个角色的 icon 路径，均在其文件树中。相同 60 个 AvatarID 已有本地项目头像。阿哈三条配置复用同一头像，费用按 RoleID 标注。开拓者沿用既有经审核的 `8009 → 8008` 星头像。帕姆王源路径为 KingPom.png。两仓均未找到对应同名头像，通用帕姆图片需经过映射确认后才能使用。

| AvatarID | RoleID                       | 名称                 | DefaultAvatarHeadIconPath                 | 项目文件或现有映射                       | StarRailRes 文件          |
| -------- | ---------------------------- | -------------------- | ----------------------------------------- | ---------------------------------------- | ------------------------- |
| `1004`   | `100402`                     | 瓦尔特               | `SpriteOutput/AvatarIcon/Avatar/1004.png` | `public/game-assets/character/1004.webp` | `icon/character/1004.png` |
| `1005`   | `100502`                     | 卡芙卡               | `SpriteOutput/AvatarIcon/Avatar/1005.png` | `public/game-assets/character/1005.webp` | `icon/character/1005.png` |
| `1103`   | `110302`                     | 希露瓦               | `SpriteOutput/AvatarIcon/Avatar/1103.png` | `public/game-assets/character/1103.webp` | `icon/character/1103.png` |
| `1105`   | `110502`                     | 娜塔莎               | `SpriteOutput/AvatarIcon/Avatar/1105.png` | `public/game-assets/character/1105.webp` | `icon/character/1105.png` |
| `1107`   | `110702`                     | 克拉拉               | `SpriteOutput/AvatarIcon/Avatar/1107.png` | `public/game-assets/character/1107.webp` | `icon/character/1107.png` |
| `1112`   | `111202`                     | 托帕&账账            | `SpriteOutput/AvatarIcon/Avatar/1112.png` | `public/game-assets/character/1112.webp` | `icon/character/1112.png` |
| `1203`   | `120302`                     | 罗刹                 | `SpriteOutput/AvatarIcon/Avatar/1203.png` | `public/game-assets/character/1203.webp` | `icon/character/1203.png` |
| `1204`   | `120402`                     | 景元                 | `SpriteOutput/AvatarIcon/Avatar/1204.png` | `public/game-assets/character/1204.webp` | `icon/character/1204.png` |
| `1205`   | `120502`                     | 刃                   | `SpriteOutput/AvatarIcon/Avatar/1205.png` | `public/game-assets/character/1205.webp` | `icon/character/1205.png` |
| `1208`   | `120802`                     | 符玄                 | `SpriteOutput/AvatarIcon/Avatar/1208.png` | `public/game-assets/character/1208.webp` | `icon/character/1208.png` |
| `1210`   | `121002`                     | 桂乃芬               | `SpriteOutput/AvatarIcon/Avatar/1210.png` | `public/game-assets/character/1210.webp` | `icon/character/1210.png` |
| `1211`   | `121102`                     | 白露                 | `SpriteOutput/AvatarIcon/Avatar/1211.png` | `public/game-assets/character/1211.webp` | `icon/character/1211.png` |
| `1212`   | `121202`                     | 镜流                 | `SpriteOutput/AvatarIcon/Avatar/1212.png` | `public/game-assets/character/1212.webp` | `icon/character/1212.png` |
| `1213`   | `121302`                     | 丹恒•饮月            | `SpriteOutput/AvatarIcon/Avatar/1213.png` | `public/game-assets/character/1213.webp` | `icon/character/1213.png` |
| `1214`   | `121402`                     | 雪衣                 | `SpriteOutput/AvatarIcon/Avatar/1214.png` | `public/game-assets/character/1214.webp` | `icon/character/1214.png` |
| `1215`   | `121502`                     | 寒鸦                 | `SpriteOutput/AvatarIcon/Avatar/1215.png` | `public/game-assets/character/1215.webp` | `icon/character/1215.png` |
| `1217`   | `121702`                     | 藿藿                 | `SpriteOutput/AvatarIcon/Avatar/1217.png` | `public/game-assets/character/1217.webp` | `icon/character/1217.png` |
| `1218`   | `121802`                     | 椒丘                 | `SpriteOutput/AvatarIcon/Avatar/1218.png` | `public/game-assets/character/1218.webp` | `icon/character/1218.png` |
| `1220`   | `122002`                     | 飞霄                 | `SpriteOutput/AvatarIcon/Avatar/1220.png` | `public/game-assets/character/1220.webp` | `icon/character/1220.png` |
| `1221`   | `122102`                     | 云璃                 | `SpriteOutput/AvatarIcon/Avatar/1221.png` | `public/game-assets/character/1221.webp` | `icon/character/1221.png` |
| `1222`   | `122202`                     | 灵砂                 | `SpriteOutput/AvatarIcon/Avatar/1222.png` | `public/game-assets/character/1222.webp` | `icon/character/1222.png` |
| `1224`   | `122402`                     | 三月七               | `SpriteOutput/AvatarIcon/Avatar/1224.png` | `public/game-assets/character/1224.webp` | `icon/character/1224.png` |
| `1225`   | `122502`                     | 忘归人               | `SpriteOutput/AvatarIcon/Avatar/1225.png` | `public/game-assets/character/1225.webp` | `icon/character/1225.png` |
| `1304`   | `130402`                     | 砂金                 | `SpriteOutput/AvatarIcon/Avatar/1304.png` | `public/game-assets/character/1304.webp` | `icon/character/1304.png` |
| `1306`   | `130602`                     | 花火                 | `SpriteOutput/AvatarIcon/Avatar/1306.png` | `public/game-assets/character/1306.webp` | `icon/character/1306.png` |
| `1307`   | `130702`                     | 黑天鹅               | `SpriteOutput/AvatarIcon/Avatar/1307.png` | `public/game-assets/character/1307.webp` | `icon/character/1307.png` |
| `1308`   | `130802`                     | 黄泉                 | `SpriteOutput/AvatarIcon/Avatar/1308.png` | `public/game-assets/character/1308.webp` | `icon/character/1308.png` |
| `1309`   | `130902`                     | 知更鸟               | `SpriteOutput/AvatarIcon/Avatar/1309.png` | `public/game-assets/character/1309.webp` | `icon/character/1309.png` |
| `1310`   | `131002`                     | 流萤                 | `SpriteOutput/AvatarIcon/Avatar/1310.png` | `public/game-assets/character/1310.webp` | `icon/character/1310.png` |
| `1313`   | `131302`                     | 星期日               | `SpriteOutput/AvatarIcon/Avatar/1313.png` | `public/game-assets/character/1313.webp` | `icon/character/1313.png` |
| `1314`   | `131402`                     | 翡翠                 | `SpriteOutput/AvatarIcon/Avatar/1314.png` | `public/game-assets/character/1314.webp` | `icon/character/1314.png` |
| `1315`   | `131502`                     | 波提欧               | `SpriteOutput/AvatarIcon/Avatar/1315.png` | `public/game-assets/character/1315.webp` | `icon/character/1315.png` |
| `1317`   | `131702`                     | 乱破                 | `SpriteOutput/AvatarIcon/Avatar/1317.png` | `public/game-assets/character/1317.webp` | `icon/character/1317.png` |
| `1321`   | `132102`                     | 大丽花               | `SpriteOutput/AvatarIcon/Avatar/1321.png` | `public/game-assets/character/1321.webp` | `icon/character/1321.png` |
| `1401`   | `140102`                     | 大黑塔               | `SpriteOutput/AvatarIcon/Avatar/1401.png` | `public/game-assets/character/1401.webp` | `icon/character/1401.png` |
| `1402`   | `140202`                     | 阿格莱雅             | `SpriteOutput/AvatarIcon/Avatar/1402.png` | `public/game-assets/character/1402.webp` | `icon/character/1402.png` |
| `1403`   | `140302`                     | 缇宝                 | `SpriteOutput/AvatarIcon/Avatar/1403.png` | `public/game-assets/character/1403.webp` | `icon/character/1403.png` |
| `1404`   | `140402`                     | 万敌                 | `SpriteOutput/AvatarIcon/Avatar/1404.png` | `public/game-assets/character/1404.webp` | `icon/character/1404.png` |
| `1405`   | `140502`                     | 那刻夏               | `SpriteOutput/AvatarIcon/Avatar/1405.png` | `public/game-assets/character/1405.webp` | `icon/character/1405.png` |
| `1406`   | `140602`                     | 赛飞儿               | `SpriteOutput/AvatarIcon/Avatar/1406.png` | `public/game-assets/character/1406.webp` | `icon/character/1406.png` |
| `1407`   | `140702`                     | 遐蝶                 | `SpriteOutput/AvatarIcon/Avatar/1407.png` | `public/game-assets/character/1407.webp` | `icon/character/1407.png` |
| `1408`   | `140802`                     | 白厄                 | `SpriteOutput/AvatarIcon/Avatar/1408.png` | `public/game-assets/character/1408.webp` | `icon/character/1408.png` |
| `1409`   | `140902`                     | 风堇                 | `SpriteOutput/AvatarIcon/Avatar/1409.png` | `public/game-assets/character/1409.webp` | `icon/character/1409.png` |
| `1410`   | `141002`                     | 海瑟音               | `SpriteOutput/AvatarIcon/Avatar/1410.png` | `public/game-assets/character/1410.webp` | `icon/character/1410.png` |
| `1412`   | `141202`                     | 刻律德菈             | `SpriteOutput/AvatarIcon/Avatar/1412.png` | `public/game-assets/character/1412.webp` | `icon/character/1412.png` |
| `1413`   | `141302`                     | 长夜月               | `SpriteOutput/AvatarIcon/Avatar/1413.png` | `public/game-assets/character/1413.webp` | `icon/character/1413.png` |
| `1414`   | `141402`                     | 丹恒•腾荒            | `SpriteOutput/AvatarIcon/Avatar/1414.png` | `public/game-assets/character/1414.webp` | `icon/character/1414.png` |
| `1415`   | `141502`                     | 昔涟                 | `SpriteOutput/AvatarIcon/Avatar/1415.png` | `public/game-assets/character/1415.webp` | `icon/character/1415.png` |
| `1501`   | `150102`                     | 火花                 | `SpriteOutput/AvatarIcon/Avatar/1501.png` | `public/game-assets/character/1501.webp` | `icon/character/1501.png` |
| `1502`   | `150202`                     | 爻光                 | `SpriteOutput/AvatarIcon/Avatar/1502.png` | `public/game-assets/character/1502.webp` | `icon/character/1502.png` |
| `1503`   | `150302`                     | 真珠                 | `SpriteOutput/AvatarIcon/Avatar/1503.png` | `public/game-assets/character/1503.webp` | `icon/character/1503.png` |
| `1504`   | `150402`                     | 不死途               | `SpriteOutput/AvatarIcon/Avatar/1504.png` | `public/game-assets/character/1504.webp` | `icon/character/1504.png` |
| `1505`   | `150502`                     | 绯英                 | `SpriteOutput/AvatarIcon/Avatar/1505.png` | `public/game-assets/character/1505.webp` | `icon/character/1505.png` |
| `1506`   | `150602`                     | 银狼LV.999           | `SpriteOutput/AvatarIcon/Avatar/1506.png` | `public/game-assets/character/1506.webp` | `icon/character/1506.png` |
| `1507`   | `150702`                     | 千冶•刃              | `SpriteOutput/AvatarIcon/Avatar/1507.png` | `public/game-assets/character/1507.webp` | `icon/character/1507.png` |
| `1510`   | `151002`                     | 姬子•启行            | `SpriteOutput/AvatarIcon/Avatar/1510.png` | `public/game-assets/character/1510.webp` | `icon/character/1510.png` |
| `1511`   | `151112`、`151122`、`151132` | 星神★阿哈            | `SpriteOutput/AvatarIcon/Avatar/1511.png` | `public/game-assets/character/1511.webp` | `icon/character/1511.png` |
| `1512`   | `151202`                     | 知更鸟•晴歌          | `SpriteOutput/AvatarIcon/Avatar/1512.png` | `public/game-assets/character/1512.webp` | `icon/character/1512.png` |
| `1513`   | `151302`                     | 砂金•戏浪            | `SpriteOutput/AvatarIcon/Avatar/1513.png` | `public/game-assets/character/1513.webp` | `icon/character/1513.png` |
| `6042`   | `604202`                     | 帕姆王               | `SpriteOutput/AvatarIcon/NPC/KingPom.png` | 缺图                                     | 未找到                    |
| `8009`   | `800902`                     | 开拓者（{NICKNAME}） | `SpriteOutput/AvatarIcon/Avatar/8009.png` | `public/game-assets/character/8008.webp` | `icon/character/8009.png` |

## 羁绊与星徽图标

**Confirmed**。StarRailRes 未提供下表 34 个羁绊及 21 个星徽的原始 SpriteOutput 路径。既有工具图按旧 TraitID 登记。末列只展示两季上游完全同路径的候选，文件存在后仍需比对旧 WebP 的实际内容。新图缺失时可使用现有占位与名称。

| 羁绊                | 羁绊 IconPath                                      | EquipmentID | 星徽 IconPath                                    | 项目羁绊 | 项目星徽 | 同路径旧图候选 |
| ------------------- | -------------------------------------------------- | ----------- | ------------------------------------------------ | -------- | -------- | -------------- |
| 仙舟舰队 `100102`   | `SpriteOutput/GridFight/TraitIcon/Icon/100102.png` | `355100102` | `SpriteOutput/GridFight/Equipment/355100102.png` | 缺图     | 缺图     | —              |
| 奇兽花园 `100202`   | `SpriteOutput/GridFight/TraitIcon/Icon/100202.png` | `355100202` | `SpriteOutput/GridFight/Equipment/355100202.png` | 缺图     | 缺图     | —              |
| 幻月游戏 `100302`   | `SpriteOutput/GridFight/TraitIcon/Icon/100302.png` | `355100302` | `SpriteOutput/GridFight/Equipment/355100302.png` | 缺图     | 缺图     | —              |
| 星间旅人 `100402`   | `SpriteOutput/GridFight/TraitIcon/Icon/100402.png` | `355100402` | `SpriteOutput/GridFight/Equipment/355100402.png` | 缺图     | 缺图     | —              |
| 开拓银轨 `100502`   | `SpriteOutput/GridFight/TraitIcon/Icon/100502.png` | `355100502` | `SpriteOutput/GridFight/Equipment/355100502.png` | 缺图     | 缺图     | —              |
| 千星商会 `100602`   | `SpriteOutput/GridFight/TraitIcon/Icon/100602.png` | `355100602` | `SpriteOutput/GridFight/Equipment/355100602.png` | 缺图     | 缺图     | —              |
| 云上五骁 `100702`   | `SpriteOutput/GridFight/TraitIcon/Icon/100702.png` | —           | —                                                | 缺图     | 无星徽   | —              |
| 星核猎手 `100802`   | `SpriteOutput/GridFight/TraitIcon/Icon/100802.png` | `355100802` | `SpriteOutput/GridFight/Equipment/355100802.png` | 缺图     | 缺图     | —              |
| 小小巨人 `100902`   | `SpriteOutput/GridFight/TraitIcon/Icon/100902.png` | `355100902` | `SpriteOutput/GridFight/Equipment/355100902.png` | 缺图     | 缺图     | —              |
| 梦境交织 `101002`   | `SpriteOutput/GridFight/TraitIcon/Icon/101002.png` | `355101002` | `SpriteOutput/GridFight/Equipment/355101002.png` | 缺图     | 缺图     | —              |
| 少女乐队 `101102`   | `SpriteOutput/GridFight/TraitIcon/Icon/101102.png` | —           | —                                                | 缺图     | 无星徽   | —              |
| 黄金大饭店 `101202` | `SpriteOutput/GridFight/TraitIcon/Icon/101202.png` | `355101202` | `SpriteOutput/GridFight/Equipment/355101202.png` | 缺图     | 缺图     | —              |
| 追击 `200102`       | `SpriteOutput/GridFight/TraitIcon/Icon/200102.png` | `355200102` | `SpriteOutput/GridFight/Equipment/355200102.png` | 缺图     | 缺图     | —              |
| 持续伤害 `200202`   | `SpriteOutput/GridFight/TraitIcon/Icon/200202.png` | `355200202` | `SpriteOutput/GridFight/Equipment/355200202.png` | 缺图     | 缺图     | —              |
| 群攻 `200302`       | `SpriteOutput/GridFight/TraitIcon/Icon/200302.png` | `355200302` | `SpriteOutput/GridFight/Equipment/355200302.png` | 缺图     | 缺图     | —              |
| 连击 `200402`       | `SpriteOutput/GridFight/TraitIcon/Icon/200402.png` | `355200402` | `SpriteOutput/GridFight/Equipment/355200402.png` | 缺图     | 缺图     | —              |
| 击破 `200502`       | `SpriteOutput/GridFight/TraitIcon/Icon/200502.png` | `355200502` | `SpriteOutput/GridFight/Equipment/355200502.png` | 缺图     | 缺图     | —              |
| 召唤 `200602`       | `SpriteOutput/GridFight/TraitIcon/Icon/200602.png` | `355200602` | `SpriteOutput/GridFight/Equipment/355200602.png` | 缺图     | 缺图     | —              |
| 欢愉 `200702`       | `SpriteOutput/GridFight/TraitIcon/Icon/200702.png` | `355200702` | `SpriteOutput/GridFight/Equipment/355200702.png` | 缺图     | 缺图     | —              |
| 反击 `200802`       | `SpriteOutput/GridFight/TraitIcon/Icon/200802.png` | `355200802` | `SpriteOutput/GridFight/Equipment/355200802.png` | 缺图     | 缺图     | —              |
| 能量 `200902`       | `SpriteOutput/GridFight/TraitIcon/Icon/200902.png` | `355200902` | `SpriteOutput/GridFight/Equipment/355200902.png` | 缺图     | 缺图     | —              |
| 治疗 `201002`       | `SpriteOutput/GridFight/TraitIcon/Icon/201002.png` | `355201002` | `SpriteOutput/GridFight/Equipment/355201002.png` | 缺图     | 缺图     | —              |
| 守护 `201102`       | `SpriteOutput/GridFight/TraitIcon/Icon/201102.png` | `355201102` | `SpriteOutput/GridFight/Equipment/355201102.png` | 缺图     | 缺图     | —              |
| 双龙吟 `300102`     | `SpriteOutput/GridFight/TraitIcon/Icon/300102.png` | —           | —                                                | 缺图     | 无星徽   | —              |
| 盗火行者 `300202`   | `SpriteOutput/GridFight/TraitIcon/Icon/300202.png` | —           | —                                                | 缺图     | 无星徽   | —              |
| 巡海游侠 `300302`   | `SpriteOutput/GridFight/TraitIcon/Icon/300302.png` | —           | —                                                | 缺图     | 无星徽   | —              |
| 黑市主理人 `300402` | `SpriteOutput/GridFight/TraitIcon/Icon/300402.png` | —           | —                                                | 缺图     | 无星徽   | —              |
| 机心巧匠 `300502`   | `SpriteOutput/GridFight/TraitIcon/Icon/300502.png` | —           | —                                                | 缺图     | 无星徽   | —              |
| 幻乐之主 `300602`   | `SpriteOutput/GridFight/TraitIcon/Icon/300602.png` | —           | —                                                | 缺图     | 无星徽   | —              |
| 连携追击 `400102`   | `SpriteOutput/GridFight/TraitIcon/Icon/400102.png` | —           | —                                                | 缺图     | 无星徽   | —              |
| 四维狂潮 `400202`   | `SpriteOutput/GridFight/TraitIcon/Icon/400101.png` | —           | —                                                | 缺图     | 无星徽   | —              |
| 星狩誓言 `400302`   | `SpriteOutput/GridFight/TraitIcon/Icon/400302.png` | —           | —                                                | 缺图     | 无星徽   | —              |
| 救世主 `400402`     | `SpriteOutput/GridFight/TraitIcon/Icon/3005.png`   | —           | —                                                | 缺图     | 无星徽   | 旧羁绊 3005    |
| 从师 `400502`       | `SpriteOutput/GridFight/TraitIcon/Icon/400103.png` | —           | —                                                | 缺图     | 无星徽   | —              |

## 材料、费用与容量

**Confirmed**。配方涉及的 11 个材料 ID 均有 `public/game-assets/currency-war-equipments/` 下的现有 WebP，可沿用已登记的 ID 映射。名称和原始图标见 [材料表](emblems-and-crafts.md#材料)。费用来源为 ShopPrice，阿哈升格应按实际形态另标。站位字段缺省见 [员工目录](roles.md#站位与专家)。

**Confirmed**。UI 可选 1–13 槽与 12–39 枚星徽，默认 13／18。CLI 默认预算为 12。现有模型上界为所给预算与 3×槽位中的较小者。GridFightLevelV2 最大 Lv.10／容量 10，GridFightPlayerLevel 共用表最大 Lv.11／容量 11，GridFight_GameFormation_Slot_Num 为 10。幻月游戏「经验」的 10 人层明确可升至 11 级。财富宝钻提供 +1 槽，「扩张的代价」提供 +2 槽。**Inferred**。13 可用作一个场景预算。实际赛季、模式、额外容量叠加规则与封顶决定真实范围。最低 12 枚预算也是产品限制，低星徽与无星徽对局可以作为后续产品范围讨论。参见 [容量与显式输入](special-mechanics.md#容量与显式输入)。

结果应显示特殊授予来源、实际人数和激活档位、千星商会星级前提及条件单位标记。命定主角等机制可能令计数大于贡献头像数，宜展示额外计数来源。
