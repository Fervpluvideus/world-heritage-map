# 「各国遗产名录」图层全量名称核查

快照时间为 2026-11-26 12:15:19 UTC。按地图的开放许可规则核查 **3,728,807 行、260 个来源、191 个上游地区代码**，共有 522 个地区与来源组合。覆盖代码含跨区和特殊代码，记录中也可能包含同一实体的多种几何或多个来源。每个地区、每份名录都进入统计。日本 P32 本地导入、独立 OSM、Wikidata、UNESCO 和 Pleiades 图层属于独立来源，未计入。

- [逐地区核查表](inventory-audit-2026-11-29-by-country.csv)
- [逐名录核查表](inventory-audit-2026-11-29-by-source.csv)
- [上游字段映射](https://terria-catalog.prod.heritagewatch.ai/exports/sources/sources-all-fields.json)
- [上游快照和原始发布机构](https://terria-catalog.prod.heritagewatch.ai/tools/docs/snapshots-report.html)

## 核查范围

1. 全量比对地图实际使用的名称列，统计空值、编号形态、与原编号相同、与来源名称相同和带维基标记的标签。上游名为空 **1,707,045 行**，仅含数字和分隔符 **9,510 行**，以维基链接语法开头 **18,510 行**。这些字段信号用于定位问题。数字、类别或地点也可能是名录采用的正式登记标题，要结合来源再判断。
2. 对所有地区与来源组合的空名和非空名分别抽样，按行编号的确定性哈希选取，合计 **6,277 行**。逐份核对上游取名字段，从原始属性辨认名称、保护类别、地址、项目名、说明和独立记录编号。另抽查布鲁塞尔、汉堡、冰岛、瑞士等实际 z13 瓦片，并测试来源、瓦片行编号和原记录编号三者同时匹配才补回原名。
3. 全量运行字段解析，分别统计完整原始属性能读出的名称候选，以及用瓦片常见字段和项目补充索引模拟可显示的原名。统计不包含中文维基、机器翻译、动态缩放及数量限制。数字反映字段解析和逐来源检查，实体级真伪仍需以原始登记或详情核验。

## 全量统计结果

| 指标 | 记录数 |
| --- | ---: |
| 原表按已知字段规则可读到名称候选 | 1,835,589 |
| 地图模拟中有来源名称候选 | 1,826,433 |
| 地图从上游空名称恢复来源名称 | 72,590 |
| 地图改读上游非空名称 | 40,360 |
| 地图排除上游非空名称且尚无来源替代项 | 267,919 |
| 原表有名称候选但地图模拟缺失 | 17,494 |
| 原表可读到简介候选 | 233,868 |

这些数值反映当前工作分支的全部既有与本轮规则。名称替换包括语言优先顺序与维基格式清理，排除项也包括占位符、类别、地址和缺匹配字段，不能当作错名总数。比如开普敦的 70,922 条是该来源中被规则排除且无替代项的全部记录，不能直接解释为已经逐条证实的错误地址。

## 本轮修改

| 数据源 | 核查后的取名规则 |
| --- | --- |
| 比利时布鲁塞尔 | 读 `NOM_FR` 和 `NOM_NL`，分别保留法语和荷兰语。索引含 10,634 条记录，部分原来已有荷兰文。 [布鲁塞尔建筑遗产名录](https://monument.heritage.brussels/) |
| 冰岛 | 用 `serheiti` 恢复 10,982 条可校验名称。农场名与遗址类型不替代遗址名。 [冰岛文化遗产局登记说明](https://www.minjastofnun.is/is/fornleifar/skraning-fornleifa) |
| 德国汉堡 | 从 `bezeichnung` 获取对象名。补充索引有 7,396 条，地址、年代及组团文字所在的 `info` 退出名称候选。 [汉堡地理登记说明](https://suche.transparenz.hamburg.de/dataset/denkmalkartierung-baudenkmale-hamburg4) |
| 瑞士卢塞恩、格拉鲁斯、伯尔尼 | 卢塞恩读 `OBJEKTNAME`，格拉鲁斯读 `bezeichnung`，共 6,252 条进入补充索引。伯尔尼停止把街道名 `strname` 用作对象名，暂待核对其登记详情。 [卢塞恩字段表](https://daten.geo.lu.ch/produkt/bilukdvx_col_v3) |
| 南非开普敦 | 已将可确认的纯门牌街道标题从图标名称中排除。仍保留 Oak Cottage 等直接具名记录。 |
| 阿富汗、伊朗、埃及、利比亚的相关 EAMENA 数据 | 撤下由 `Designation` 进入名称列的保护资格或名单名称。锡斯坦原始 `Resource Name` 的候选须有 `Name Type` 地名标记。相应瓦片的原编号是空值或字符串 `None` 时，不用行号单独挂接。 [EAMENA 字段模型](https://eamena.org/advanced-use) |

点位聚合使用来源和行编号参与生成标识。本地编号和经纬度相同的不同名录记录可以各自持有名称。

## 仍待查证

| 数据源 | 本轮留下的缺口 |
| --- | --- |
| 波兰 NID | 708,412 条点位仍无法用数字编号对应官方登记号。重试门户、基础接口和实际点位详情接口，均返回 503。 [官方数据资源](https://nid.pl/zasoby/) |
| 爱尔兰 SMR | 140,429 条的合并名称为空，原始 `MONUMENT_CLASS` 是类型。原表 `WEB_NOTES` 说明可读取，但当前瓦片和补充索引未提供这些说明。 [爱尔兰官方登记说明](https://www.archaeology.ie/advice-and-support/protection-and-designation-of-monuments/) |
| 纽约 LPC | 原表 38,105 条中有 4,110 条 `build_nme` 非空且非占位。合并快照中这份名录全部缺少可用于当前安全挂接的独立记录编号。 `hist_dist` 是所属历史区名称。 [纽约数据字典入口](https://data.cityofnewyork.us/Housing-Development/Individual-Landmark-and-Historic-District-Building/gpmc-yuvp) |
| 南澳、加拿大艾伯塔、北爱尔兰部分名录 | 已核对样本字段。南澳含建筑类型和部分独立说明。艾伯塔空间图层含地籍和保护等级。北爱尔兰部分图层有类别和登记号。专名仍需具体名录或详情支持。 |
| 荷兰 RCE、韩国 KHS | 本轮复核了现有索引的字段和匹配顺序。荷兰仍有大量登记项缺独立名称，韩国仍缺少逐条原文简介。 |

## 复核

按实际快照输入下面所示字段，保留项目补充索引。独立的计数表记录上游的取名列、来源分类和字段检查结果。

```sh
duckdb -c "
SET threads=3;
SET preserve_insertion_order=false;
COPY (
  SELECT iso3, source, id, rid, name, url, wikidata, kind, licence_class, props
  FROM read_parquet('sources-all.parquet')
  WHERE licence_class='open'
    AND lower(coalesce(id,'')) <> 'epsg:4326'
    AND lon BETWEEN -180 AND 180 AND lat BETWEEN -90 AND 90
) TO 'records.ndjson.gz' (FORMAT JSON, ARRAY false, COMPRESSION gzip);"
gzip -dc records.ndjson.gz | node scripts/audit-inventory.cjs \
  --snapshot 2026-11-26T12:15:19.761Z --samples 0 \
  --map-index-dir data/inventory-text > inventory-audit.json
node --test scripts/heritage-text.test.cjs
```
