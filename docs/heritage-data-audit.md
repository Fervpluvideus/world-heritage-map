# 古迹名称与简介核查

核查从主分支 V0.35 的提交 ed7ac4e 开始，回退点为 [backup/v0.35](https://github.com/Fervpluvideus/world-heritage-map/tree/backup/v0.35)。首批验证了字段和编号规则。2026-11-29 的 [23 个国家和地区核查](country-match-audit-2026-11-29.md) 已补上合并快照统计、真实瓦片样本及已恢复字段。

全量复核见 [各国遗产名录图层全量名称核查](inventory-name-audit-2026-11-29.md)，包含所有有开放点位的地区及来源。

## 首批核查记录

2026 年 11 月 29 日查阅报告时，上游页面显示快照时间为 2026-11-26 12:15 UTC。下表的数量是上游各来源导出行数。它包含各来源自身的记录口径，尚未经过本项目的开放许可筛选或点／面合并。日本 P32 的全国包和波兰 NID 的合并快照已单独复核，详见下文。 [Heritage Watch AI 快照报告](https://terria-catalog.prod.heritagewatch.ai/tools/docs/snapshots-report.html)

| 国家或地区 | 数据集 | 快照报告 | 本轮证据 |
| --- | --- | --- | --- |
| 韩国 | 国家遗产厅 KHS 本地名录 | 成功，15,935 行 | 韩文名与汉字名字段的原始文档，详情接口支持遗产资料。 [KHS API](https://khs.go.kr/html/HtmlPage.do?mn=NS_04_04_03&pg=%2Fpublicinfo%2Fpbinfo3_0202.jsp) |
| 日本 | 都道府县指定文化财 P32 | 导出 434 行，原始全国包 19,336 行 | 导出清单只列了北海道和冲绳的两个文件。 [P32 原始规范](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-P32.html) |
| 美国 | NPS National Register of Historic Places | 成功，97,541 行 | 对照登记对象名称与多物业申报名称。 [GIS 字段](https://services.arcgis.com/Kky1VmxJleu73HxO/ArcGIS/rest/services/NRHP_Properties/FeatureServer/layers) · [NPS 下载](https://home.nps.gov/subjects/nationalregister/data-downloads.htm) |
| 法国 | 文化部 POP Mérimée | 成功，46,783 行 | 区分登记标题与描述。 [文化部平台说明](https://www.culture.gouv.fr/rechercher-une-publication-du-ministere-de-la-culture/bases-de-donnees/la-plate-forme-ouverte-du-patrimoine-pop) · [Mérimée 数据字典](https://github.com/betagouv/pop/blob/master/apps/api/doc/merimee.md) |
| 英国 · 英格兰 | Historic England NHLE 指定建筑 | 部分成功，516,299 行，原服务 781,237 行 | 后续单列导出不足。 [NHLE](https://historicengland.org.uk/listing/the-list/) |
| 波兰 | NID 不动产与考古遗产地图 | 成功，708,412 行 | 合并快照全量扫描确认没有名称，数字点位编号与登记册 INSPIRE 编号无法直接对应。 [原始名录](https://dane.gov.pl/pl/dataset/1130) |

## 日本 P32 实测

- 下载 MLIT 全国 ZIP，逐一核对 44 个 DBF 文件的行数和对应 GML 的实体数。两套文件均为 19,336 条，GML 的文化财名称字段全部有值。Shapefile 以 P32_006 保存名称，GML 以 culturalPropertyName 保存。原始规范的字段表没有独立简介字段。不要将整个 GML 数据集的标题、分类、地址或指定日期当作单条简介。
- Heritage Watch AI 的 2026-11-26 清单仅列出 P32-14_01.shp（北海道，157 条）和 P32-14_47.shp（冲绳，277 条）。合计 434 条与清单一致，原包其余 42 个地区文件不在该次导出图层清单内。清单没有说明程序为何只选这两个文件。
- 官网页面说明东京、奈良和大分未公开在这份 P32 数据中，基准日为 2014-01-31，坐标基于地址匹配等方式取得。P32 专属许可允许标明来源及加工者的非商用使用，排除复制件再分发。从 v0.37 起，日本 P32 为内置图层。地图进入日本范围后，浏览器按页读取河川财团公开服务的登记名和参考坐标，点位可作普通名称搜索。 [河川财团服务目录](https://www.arcgis.com/home/item.html?id=d22ff8a568f34d388bbd4857de8de23a) [MLIT 数据说明](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-P32.html) · [国土交通省许可](https://nlftp.mlit.go.jp/ksj/other/agreement_02.html) · [原始全国 ZIP](https://nlftp.mlit.go.jp/ksj/gml/data/P32/P32-14/P32-14_00_GML.zip) · [上游清单](https://terria-catalog.prod.heritagewatch.ai/exports/sources/snapshots.json)

~~~
python scripts/audit-japan-p32.py P32-14_00_GML.zip --snapshot snapshots.json
~~~

## 波兰 NID 实测

| 数据 | 记录数 | 读取结果 |
| --- | ---: | --- |
| Heritage Watch AI 合并快照中的 NID 地图标记 | 708,412 | 全部使用互不重复的数字点位编号。name 为空，记录链接指向数字编号的地图接口。 |
| NID 不动产登记册 A，2026-09-30 版 | 81,279 | 每条都有波兰语登记名称，INSPIRE_ID 无重复。 |
| NID 考古登记册 C，2026-09-30 版 | 7,843 | 每条都有波兰语登记名称，INSPIRE_ID 无重复。 |

CSV 的 NAZWA 是发布者给出的登记名称。两份 CSV 还有年代、对象功能、地点与正式详情链接，未提供独立叙述性简介。点位数字编号与登记号属于不同命名空间。试查三个快照内的数字点位详情接口均返回 HTTP 503，尚未获得可证实的对应表。登记名称数不能用作已修复地图点数。

如需在图上增加这些登记名称，先从官方 NID 地图下载带坐标的分省矢量名录，按相同 INSPIRE_ID 回连 A、C 两册，分别核对成功率，并对多几何或编号重复的记录查证范围。维护原地图标记时，只有拿到数字 ID 和 INSPIRE_ID 的可核实对应关系才可合并。详情可显示原文结构化字段和条目链接。波兰语叙述和中文百科简介仍要来自可复用的同一实体资料。 [NID 登记册说明](https://nid.pl/zasoby/rejestr-zabytkow-zasoby/) · [官方矢量下载说明](https://nid.pl/zasoby/) · [A 册 CSV](https://api.dane.gov.pl/media/resources/20261002/V_OTWARTE_DANE_ZESTWIENIE_ZRN.csv) · [C 册 CSV](https://api.dane.gov.pl/media/resources/20261002/V_OTWARTE_DANE_ZESTWIENIE_ZRA.csv)

~~~
python scripts/audit-poland-nid.py register-a.csv register-c.csv --parquet sources-all.parquet
~~~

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
