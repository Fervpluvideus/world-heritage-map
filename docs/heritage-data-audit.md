# 古迹名称与简介核查

核查从主分支 V0.35 的提交 ed7ac4e 开始，回退点为 [backup/v0.35](https://github.com/Fervpluvideus/world-heritage-map/tree/backup/v0.35)。本轮先验证数据读取规则和身份匹配，逐国全量扫描仍待取得合并快照后执行。

## 首批核查记录

2026 年 11 月 29 日查阅报告时，上游页面显示快照时间为 2026-11-26 12:15 UTC。下表的数量是上游各来源导出行数。它包含各来源自身的记录口径，尚未经过本项目的开放许可筛选或点／面合并。日本 P32 报告的实写行数与调查记录数相差较大，差异原因留待比对完整原始文件与项目瓦片。 [Heritage Watch AI 快照报告](https://terria-catalog.prod.heritagewatch.ai/tools/docs/snapshots-report.html)

| 国家或地区 | 数据集 | 快照报告 | 本轮证据 |
| --- | --- | --- | --- |
| 韩国 | 国家遗产厅 KHS 本地名录 | 成功，15,935 行 | 韩文名与汉字名字段的原始文档，详情接口支持遗产资料。 [KHS API](https://khs.go.kr/html/HtmlPage.do?mn=NS_04_04_03&pg=%2Fpublicinfo%2Fpbinfo3_0202.jsp) |
| 日本 | 都道府县指定文化财 P32 | 成功，434 行，调查栏 19,336 行 | P32_006 是文化财名称，P32_004 和 P32_005 是分类代码。 [P32 原始规范](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-P32.html) |
| 美国 | NPS National Register of Historic Places | 成功，97,541 行 | 对照登记对象名称与多物业申报名称。 [GIS 字段](https://services.arcgis.com/Kky1VmxJleu73HxO/ArcGIS/rest/services/NRHP_Properties/FeatureServer/layers) · [NPS 下载](https://home.nps.gov/subjects/nationalregister/data-downloads.htm) |
| 法国 | 文化部 POP Mérimée | 成功，46,783 行 | 区分登记标题与描述。 [文化部平台说明](https://www.culture.gouv.fr/rechercher-une-publication-du-ministere-de-la-culture/bases-de-donnees/la-plate-forme-ouverte-du-patrimoine-pop) · [Mérimée 数据字典](https://github.com/betagouv/pop/blob/master/apps/api/doc/merimee.md) |
| 英国 · 英格兰 | Historic England NHLE 指定建筑 | 部分成功，516,299 行，原服务 781,237 行 | 后续单列导出不足。 [NHLE](https://historicengland.org.uk/listing/the-list/) |
| 波兰 | NID 不动产与考古遗产地图 | 成功，708,412 行 | 上游报告注明当前端点只提供地图标记，缺少名称。需用同一记录编号对照名录详情以恢复名称。 [原始名录](https://dane.gov.pl/pl/dataset/1130) |

## 执行扫描

1. 从 [上游快照说明](https://terria-catalog.prod.heritagewatch.ai/tools/docs/features/source-snapshots/) 取得同一版本的 snapshots.json、sources-all-fields.json 和 sources-all.parquet。记录下载时间及文件版本或校验和。先用清单区分完全写出、部分写出、无访问接口、指向其他数据集和下载失败。
2. 对合并快照导出所需列，逐行使用与浏览器相同的名录字段读取逻辑核查。以下命令使用 DuckDB 和 Node.js。输出的报告只统计输入快照及其中满足当前开放记录规则的行。

~~~
duckdb -c "COPY (SELECT source, iso3, id, name, url, licence_class, props FROM 'sources-all.parquet') TO 'records.ndjson' (FORMAT JSON, ARRAY false);"
node scripts/audit-inventory.cjs records.ndjson --snapshot 2026-11-26T12:15Z > country-audit.json
node --test scripts/heritage-text.test.cjs
~~~

3. 按国家和数据集检查缺失、被拒绝、名称已变更和简介缺失记录。对常出现的标题、跨来源编号、相近坐标及具体地点范围，以原始记录复核。报告样本用于查错，样本条数与全量计数分别记录。上游缺失的字段要回查名录编号或原始记录链接。
4. 用网站实际读取的点位和轮廓复核字段是否被保留，补查 UNESCO 分项、OSM、Wikidata 和 Pleiades。将需要补齐的公开名录和记录列为待核，并保留原因。

当前代码仅对已有明确编号证据的名录关联自动查找 Wikidata，包括 P380、P649 和 P14061。匹配到多个 QID 时保留原始名称。OSM 对象使用对应类型的反向编号验证。Wikipedia 资料还需要通过页面 QID 验证。 [Wikidata 外部识别码](https://www.wikidata.org/wiki/Property:P380) · [NRHP 编号](https://www.wikidata.org/wiki/Property:P649) · [KHS 编号](https://www.wikidata.org/wiki/Property:P14061) · [OSM 编号](https://wiki.openstreetmap.org/wiki/Wikidata#Linking_from_Wikidata_to_OSM)
