'use strict';

const simpleNames=['name:zh-Hans','name:zh-hans','name:zh-CN','name:zh-cn','name:zh-SG','name_zh_hans','name_zh-Hans','name_zh_cn','name:zh_cn','name:zh-hans-cn','label_zh_hans','label_zh_cn','label:zh-Hans','label:zh-cn','label:zh-hans'];
const traditionalNames=['name:zh-Hant','name:zh-hant','name:zh-TW','name:zh-HK','name:zh-MO','name_zh_hant','name_zh-Hant','name_zh_tw','name_zh_hk','label_zh_hant','label_zh_tw','label_zh_hk','label:zh-Hant','label:zh-hant'];
const genericChinese=['name:zh','name_zh','label_zh','label:zh'];
const englishNames=['name:en','name_en','name:en-US','name:en-GB','label_en','label:en'];
const originalNames=['label','name','label_local','name_local','int_name','official_name','loc_name','alt_name'];
const names=[...simpleNames,...genericChinese,...traditionalNames];
function clean(v){return typeof v==='string'&&v.trim()?v.trim():''}
function firstName(p,keys){for(const k of keys){const v=clean(p[k]);if(v)return v}return ''}

// Heritage name validation, independent of protection rank. Never infer a name from a class, location or ID.
const NAME_PLACEHOLDERS=new Set([
 'unnamed','unknown','no name','untitled','not specified','not known','n/a','na','null','undefined','none','not available','无名','無名','未命名','未知','名称不详','名稱不詳','暂无名称','暫無名稱','无名称','無名稱','未设置名称','未設定名稱','名称不明','名称未設定','不明','名前なし','명칭 미상','이름 없음','미상','알 수 없음','무명','без названия','неизвестно','название неизвестно','sans nom','inconnu','non renseigné','unbenannt','unbekannt','ohne namen','sin nombre','desconocido','sin determinar','sem nome','desconhecido','não identificado','senza nome','sconosciuto','non identificato','بدون اسم','غير معروف','مجهول','isimsiz','adsız','bilinmiyor','bez nazwy','nieznany','без назви','невідомо','naamloos','onbekend','không tên','không rõ tên','chưa rõ','tanpa nama','tidak diketahui','ไม่มีชื่อ','ไม่ทราบชื่อ','अज्ञात','बेनाम','ללא שם','לא ידוע','χωρίς όνομα','άγνωστο'
].map(normalizeHeritageName));
const NAME_DESIGNATIONS=new Set([
 '世界遗产','世界文化遗产','世界遺產','世界文化遺產','全国重点文物保护单位','全國重點文物保護單位','省级文物保护单位','省級文物保護單位','市级文物保护单位','市級文物保護單位','县级文物保护单位','縣級文物保護單位','不可移动文物','不可移動文物','文物保护单位','文物保護單位','world heritage site','world heritage property','unesco world heritage site','listed building','grade i','grade ii','grade ii*','scheduled monument','national monument','국가등록문화유산','국가등록문화재','국가등록유산','국보','보물','사적','명승','천연기념물','국가민속문화유산','문화유산자료','문화재자료','시도등록유산','시도유형문화유산','시도기념물','시도민속문화유산','국가무형유산','国宝','重要文化財','登録有形文化財','史跡','特別史跡','天然記念物','特別天然記念物','объект культурного наследия','памятник федерального значения','monument historique','monument classé','monument inscrit','kulturdenkmal','baudenkmal','bodendenkmal','bien de interés cultural','monumento histórico','monumento nacional','imóvel de interesse público','bene culturale','zabytek','pomnik historii','пам’ятка культурної спадщини','di tích quốc gia','di tích quốc gia đặc biệt','cagar budaya','cagar budaya nasional','kültür varlığı','sit alanı','تراث عالمي','国指定文化財','都道府県指定文化財','市町村指定文化財','国宝・重要文化財','国宝・重要文化財（建造物）','登録有形文化財（建造物）','登録記念物','重要文化的景観','重要伝統的建造物群保存地区','特別名勝','国家登録文化財','national register of historic places','national historic landmark','national historic site','national heritage list','commonwealth heritage list','historic place category 1','historic place category 2','국가지정문화유산','国定古蹟','國定古蹟','直轄市定古蹟','縣市定古蹟','法定古蹟','declared monument','graded historic building','bem tombado','patrimônio cultural','património cultural','bene di interesse culturale','bien de interés cultural'
].map(normalizeHeritageName));
const GENERIC_HERITAGE_NAMES=new Set([
 '古迹','古蹟','古遗址','古遺址','遗址','遺址','历史建筑','歷史建築','古墓','城堡','城墙','城牆','纪念碑','紀念碑','废墟','廢墟','教堂','寺庙','寺廟','historic building','historical building','archaeological site','heritage site','castle','ruins','memorial','monument','church','fort','city wall','tomb','museum','遺跡','城跡','古墳','記念碑','유적','고분','기념비','성곽','памятник','руины','крепость','château','ruines','église','burg','ruine','kirche','castillo','ruinas','iglesia','castelo','ruínas','igreja','castello','rovine','chiesa','قلعة','أطلال','مسجد','موقع أثري','kale','harabe','cami'
].map(normalizeHeritageName));
function normalizeHeritageName(v){return clean(v).normalize('NFKC').toLowerCase().replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g,'').replace(/[’‘]/g,"'").replace(/[\s_]+/g,' ').trim()}
function isNameToken(v,normalized){const n=normalized??normalizeHeritageName(v);return !!n&&n.length<=1000&&/[\p{L}\p{N}]/u.test(n)&&!NAME_PLACEHOLDERS.has(n)&&!NAME_DESIGNATIONS.has(n)&&!/^(?:q\d+|(?:node|way|relation)\/\d+|(?:epsg|urn):.+|https?:\/\/.+|\d+(?:[ .:/-]\d+)*|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.test(n)}
const heritageNameMetaCache=new WeakMap();
function nameMetadata(p){
 let out=heritageNameMetaCache.get(p);if(out)return out;
 out=new Set();for(const key of ['source','sourceLabel','source_id','source_name','dataset','dataset_name','dataset_title','project','project_name','program','program_name','Name_of_Multiple_Property_Listi','Name_of_Multiple_Property_Listing','MPDF','MPS_NAME','designation','des','historic','cls','kind','category','type','id','rid','qid','wikidata','ccmaName','ccma_name','CCMA_NAME','heritage:operator','licence_class','ResType','res_type','CLASS','class','status','文化財種類','種別','指定区分','資產類別','資產種類','assetType','assetClass','lamningstyp','antikvarisk_bedomning','categoria','categoria_de_protecao','categoria_de_proteção','tipologia','tipo','denkmalkategorie','objektart','rodzaj','typ']){
  const n=normalizeHeritageName(p[key]);if(n)out.add(n);
 }
 heritageNameMetaCache.set(p,out);return out;
}
function validHeritageName(v,p={},trusted=false){
 const raw=clean(v);if(!raw)return '';const n=normalizeHeritageName(raw);if(!isNameToken(raw,n)||nameMetadata(p).has(n))return '';
 // A bare type word is not a useful inferred name. Explicit source titles can retain it
 // when it is not identical to the record's own category or designation.
 if(!trusted&&GENERIC_HERITAGE_NAMES.has(n))return '';
 return clean(v);
}
function firstValidName(p,keys,source=p,trusted=false){for(const k of keys){const v=validHeritageName(source[k],p,trusted);if(v)return v}return ''}
function nameObject(v){
 if(v&&typeof v==='object'&&!Array.isArray(v))return v;
 if(typeof v==='string'&&v.length<=200000&&v.trim().startsWith('{'))try{const o=JSON.parse(v);if(o&&typeof o==='object'&&!Array.isArray(o))return o}catch{}
 return null;
}
function rawInventoryProps(p){
 const objects=[p.props,p.properties,p.attributes,p.tags].map(nameObject).filter(Boolean);
 return objects.length<2?objects[0]||null:Object.assign({},...objects);
}
function inventoryIndexedFields(record,index){
 if(record.rid==null||record.id==null)return null;
 const entry=index?.[record.source]?.[String(record.rid)];
 return entry?.[0]===String(record.id)?entry[1]:null;
}

function applyInventoryFields(record,fields){
 return fields?{...record,props:{...fields,...rawInventoryProps(record)}}:record;
}

const HERITAGE_CONTENT_LOCALE = 'zh-Hans';
const EMPTY_HERITAGE_TEXT = Object.freeze({});
const inventoryTextCache = new WeakMap();
const CATALOG_ID_FORMATS = {
 P359:/^\d{1,8}$/,P380:/^(?:PA|IA|EA|AC|ACR)\d{5,14}$/i,P649:/^(?:[A-Z]{2})?\d{5,10}$/i,
 P1216:/^\d{7}$/,P3728:/^\d{1,8}$/,P14061:/^\d{2},\d{8},\d{2}$/
};
const inventoryFieldKey = key => key.normalize('NFC').toLowerCase().replace(/[\s_-]/g, '');

function canonicalContentLanguage(value) {
 const language = clean(value).replace(/_/g, '-');
 if (!language || /^(?:ref|alt|old|loc|int|src|url|id|type|lang|iso|key|tag|und)(?:-|$)/i.test(language)) return '';
 try { return Intl.getCanonicalLocales(language)[0] || ''; } catch { return ''; }
}

function contentLanguageOrder(locale) {
 if (/^zh-(?:Hans|CN|SG)$/i.test(locale)) return ['zh-Hans','zh-CN','zh-SG','zh','zh-Hant','zh-TW','zh-HK','zh-MO'];
 if (/^zh-(?:Hant|TW|HK|MO)$/i.test(locale)) return [locale,'zh-Hant','zh-TW','zh-HK','zh-MO','zh','zh-Hans','zh-CN','zh-SG'];
 if (locale === 'zh') return contentLanguageOrder(HERITAGE_CONTENT_LOCALE);
 return [...new Set([locale, locale.split('-')[0]])];
}

function pickLocalizedText(values, locale) {
 if (!values) return null;
 for (const language of contentLanguageOrder(locale)) if (values[language]) return values[language];
 const prefix = locale.split('-')[0] + '-';
 return Object.values(values).find(entry => entry.language.startsWith(prefix)) || null;
}

// Explicit field meanings come from the individual provider. National prefixes
// alone do not establish the meaning of generic fields or the record's language.
const INVENTORY_DATASETS = [
 {match:/^(?:jpn|jp)-.*(?:mlit|ksj|p32|kokudo)/i,names:[['P32_006','ja'],['culturalPropertyName','ja']],local:['ja']},
 {match:/^(?:kor|kr)-.*(?:korea-heritage-service|(?:^|[-_])khs(?:[-_]|$))/i,names:[['ccbaMnm1','ko'],['ccbaMnm2','ko-Hani']],descriptions:[['content','ko']],local:['ko'],identifier:'P14061'},
 {match:/^(?:usa|us)-.*(?:national-park-service.*national-regist|(?:^|[-_])nrhp(?:[-_]|$))/i,names:[['RESNAME','en']],local:['en'],identifier:'P649',idFields:['NRIS_Refnum','NRIS_REF','NRHP_Reference_Number'],normalized:true},
 {match:/^fra-.*(?:pop.*merimee|merimee.*pop)/i,names:[['TICO','fr'],['titre_editorial_de_la_notice','fr']],descriptions:[['DESC','fr'],['description_de_l_edifice','fr']],local:['fr'],identifier:'P380',idFields:['REF','Reference','id'],normalized:true},
 {match:/^gbr-historic-england-nhle-scheduled-monuments$/i,names:[['Name','en']],local:['en'],identifier:'P1216',idFields:['ListEntry','id'],normalized:true},
 {match:/^gbr-historic-england-national-heritage-list-for-england/i,names:[['ListEntryName','en']],local:['en'],identifier:'P1216',idFields:['ListEntry','ListEntryNumber']},
 {match:/^gbr-historic-environment-scotland-hes-canmore-/i,names:[['NMRSNAME','en']],local:['en'],normalized:true},
 {match:/^gbr-historic-environment-scotland-hes-designations-/i,names:[['ENT_TITLE','en']],local:['en'],normalized:true},
 {match:/^gbr-cadw-datamapwales-cadw-listed-buildings$/i,names:[['Name','']],local:['']},
 {match:/^nld-rijksdienst-voor-het-cultureel-erfgoed-rce-rijksmonumenten-/i,names:[['objectnaam','nl'],['monumentnaam','nl']],local:['nl'],identifier:'P359',idFields:['rijksmonument_nummer','id']},
 {match:/^nzl-heritage-new-zealand-pouhere-taonga-hnzpt-new-zealand-herita$/i,names:[['name','']],local:[''],identifier:'P3728',idFields:['listNumber','id']},
 {match:/^nzl-land-information-new-zealand-linz-topo50-nz-pa-points-/i,names:[['name','']],local:['']},
 {match:/^can-ministere-de-la-culture-et-des-communications-du-quebec-/i,names:[['nom_bien','fr']],local:['fr'],normalized:true},
 {match:/^can-government-of-yukon-geoyukon-gy-cultureheritage-designated-/i,names:[['SITE_NAME','en']],local:['en'],normalized:true},
 {match:/^can-nova-scotia-communities-culture-tourism-and-heritage-data-/i,names:[['property_name','en']],local:['en'],normalized:true},
 {match:/^can-city-of-toronto-heritage-planning-toronto-heritage-register-/i,names:[['PROPERTY_NAME','en'],['BUILDING_NAME','en']],local:['en'],discardNormalized:true},
 {match:/^can-parks-canada-agency-apca-open-data-parks-canada-administered$/i,names:[['NAME_EN','en'],['NAME_FR','fr']],local:['en','fr'],discardNormalized:true},
 {match:/^aus-heritage-victoria-|^aus-tasmanian-heritage-council-/i,names:[['SITE_NAME','en'],['THR_NAME','en']],local:['en'],normalized:true},
 {match:/^aus-heritage-nsw-nsw-dept-of-climate-change-|^aus-queensland-heritage-council-/i,names:[['ITEMNAME','en'],['placename','en']],local:['en'],normalized:true},
 {match:/^aus-heritage-nsw-nsw-planning-hms-heritage-service-local-environ$/i,names:[['ITEMNAME','en'],['HERITAGE_NAME','en']],local:['en'],discardNormalized:true},
 {match:/^aus-victorian-department-of-transport-and-planning-vicmap-planni$/i,names:[],local:[],discardNormalized:true},
 {match:/^aus-dcceew-heritage-branch-|^aus-act-heritage-council-|^aus-department-of-climate-change-energy-/i,names:[['NAME','en']],local:['en']},
 {match:/^deu-niedersachsisches-landesamt-|^deu-landesamt-fur-denkmalpflege-hessen-|^deu-lvr-adr-lwl-dlbw-|^deu-landkreis-ludwigslust-/i,names:[['siteName','de']],local:['de'],normalized:true},
 {match:/^deu-generaldirektion-kulturelles-erbe-rlp-|^deu-landkreis-rostock-/i,names:[['denkmalbezeichnung','de'],['objektbezeichnung','de'],['bezeichnung','de']],local:['de'],normalized:true},
 {match:/^deu-denkmalschutzamt-hamburg-bkm-lgv-wfs-denkmalkartierung-baude$/i,names:[['bezeichnung','de']],local:['de'],discardNormalized:true},
 {match:/^bel-urban-brussels-inventaire-du-patrimoine-architectural-irismo$/i,names:[['NOM_FR','fr'],['NOM_NL','nl']],local:['fr','nl'],normalizedLanguage:'nl'},
 {match:/^che-kanton-luzern-denkmalpflege-und-archaologie-rawi-geoinformat$/i,names:[['OBJEKTNAME','de']],local:['de'],discardNormalized:true},
 {match:/^che-kanton-glarus-denkmalpflege-fachstelle-geoinformation-ortsbi$/i,names:[['bezeichnung','de']],local:['de'],discardNormalized:true},
 {match:/^che-kanton-bern-denkmalpflege-amt-fur-geoinformation-bauinventar$/i,names:[],local:[],discardNormalized:true},
 {match:/^isl-minjastofnun-islands-served-by-landm-lingar-islands-geoserve$/i,names:[['serheiti','is']],local:['is']},
 {match:/^are-department-of-culture-and-tourism-abu-dhabi-adher-bayanat-ab$/i,names:[['NAME_ARA','ar'],['COMMON_NAME_ENG','en']],local:['ar'],normalized:true},
 {match:/^usa-nyc-landmarks-preservation-commission-lpc-via-nyc-opendata-i$/i,names:[['build_nme','en']],local:['en']},
 {match:/^zaf-city-of-cape-town-environmental-heritage-management-open-dat$/i,names:[],local:[],rejectStreetAddress:true},
 {match:/^irl-national-monuments-service-department-of-housing-local-gover$/i,names:[],descriptions:[['WEB_NOTES','en']],local:[]},
 {match:/^(?:afg-eamena-univ-oxford-zenodo-sistan-part-1-heritage-places-iran|irn-eamena-zenodo-10375902-sistan-part-1-heritage-places-eamena-)$/i,names:[['Resource Name','']],requireToponym:true,descriptions:[['General Description','']],local:[''],discardNormalized:true},
 {match:/^(?:afg-eamena-univ-oxford-iconem-zenodo-heritage-dataset-around-tap|egy-eamena-(?:zenodo-15554610-|arce-endangered-hermitages-)|irn-eamena-zenodo-15698209-|lby-eamena-zenodo-(?:12801265-|17121834-))/i,names:[],descriptions:[['General Description','']],local:[],discardNormalized:true},
 {match:/^deu-landesamt-fur-denkmalpflege-und-archaologie-sachsen-anhalt-/i,names:[['BEZEICHNUNG','de']],local:['de'],discardNormalized:true},
 {match:/^esp-gobierno-de-aragon-|^esp-principado-de-asturias-|^esp-gobierno-de-canarias-/i,names:[['denominaci','es'],['nombre','es'],['deno_bic','es']],local:['es'],normalized:true},
 {match:/^esp-generalitat-valenciana-conselleria-de-cultura-institut-carto$/i,names:[['denominacion','']],local:[''],normalized:true},
 {match:/^ita-provincia-autonoma-di-bolzano-soprintendenza-beni-culturali-/i,names:[['DESCR_IT','it'],['DESCR_DE','de']],local:['it','de']},
 {match:/^can-city-of-vancouver-heritage-register-vancouver-heritage-regis$/i,names:[['buildingnamespecifics','en']],local:['en']},
 {match:/^ita-regione-lombardia-sirbec-bella-lombardia-/i,names:[['denominazione','it']],local:['it'],normalized:true},
 {match:/^swe-riksantikvarieambetet-raa-bebyggelseregistret-/i,names:[['namn','sv']],local:['sv'],normalized:true},
 {match:/^swe-riksantikvarieambetet-raa-kulturmiljoregistret-/i,names:[['namn','sv']],local:['sv']},
 {match:/^dnk-slots-og-kulturstyrelsen-fund-og-fortidsminder-/i,names:[['lokalitetsnavn','da'],['navn','da']],local:['da'],discardNormalized:true},
 {match:/^dnk-slots-og-kulturstyrelsen-fredede-og-bevaringsv-rdige-bygning$/i,names:[['bygningsnavn','da'],['navn','da']],local:['da'],discardNormalized:true},
 {match:/^fin-museovirasto-finnish-heritage-agency-/i,names:[['kohdenimi','fi'],['nimi','fi']],local:['fi']},
 {match:/^pol-narodowy-instytut-dziedzictwa-nid-pomniki-historii-/i,names:[['SITENAME','pl']],local:['pl'],normalized:true},
 {match:/^bra-iphan-/i,names:[['identificacao_bem','pt']],local:['pt'],normalized:true},
 {match:/^prt-patrimonio-cultural-i-p-ex-dgpc-portal-do-arqueologo-/i,names:[['SiteName','pt']],local:['pt']},
 {match:/^nor-riksantikvaren-askeladden-via-geonorge-/i,names:[['lokalitetsnavn','no'],['navn','no']],local:['no']},
 {match:/^ind-zenodo-academic-spatial-dataset-of-mature-harappan-sites-/i,names:[['site_name','']],local:['']},
 {match:/^twn-ministry-of-culture-cloud-culture-tw-e-map-/i,names:[['name','zh-Hant']],local:['zh-Hant']},
 {match:/^(?:twn|tw)-.*(?:boch|bureau-of-cultural-heritage)/i,names:[['caseName','zh-Hant'],['個案名稱','zh-Hant']],local:['zh-Hant'],normalized:true},
 {match:/^(?:hkg|hk)-.*(?:antiquities|declared-monuments)/i,names:[['NAME_TC','zh-Hant'],['NAME_SC','zh-Hans'],['NAME_EN','en'],['NAME','']],local:['zh-Hant','']}
];

const inventoryDatasetsBySource = new Map();
function inventoryDataset(source){
 if(inventoryDatasetsBySource.has(source))return inventoryDatasetsBySource.get(source);
 const dataset=INVENTORY_DATASETS.find(entry=>entry.match.test(source));
 inventoryDatasetsBySource.set(source,dataset);
 return dataset;
}

const INVENTORY_TITLE_FIELDS = [
 'P32_006','ccbaMnm1','RESNAME','ListEntryName','TICO','caseName','個案名稱',
 '文化遺産名称','文化財名称','文化財名','文化財の名称','名称','NAME_TC','NAME_SC',
 'denominazione','Nome do bem','nome_bem','namn','Designacao','Designação',
 'nazwa_zabytku','nazwa','denominación','denominacion','denominació','nombre_bien',
 'denkmalname','objektname','bezeichnung','objectnaam','monumentnaam','naam',
 'lokalitetsnavn','navn','kohdenimi','nimi','Name of Monument','Name of Monuments / Sites','NOM',
 'heritage_name','monument_name','site_name','property_name','asset_name','resource_name',
 'official_name','historic_name','place_name','name','label'
];

function collectLocalizedFields(obj, prefix, type, validate) {
 const result = [];
 if (!obj) return result;
 const keys = type === 'name' ? ['name','label'] : ['description','intro','summary'];
 for (const [field, value] of Object.entries(obj)) {
  const match = /^([a-z]+)[:_]([a-z]{2,3}(?:[-_][a-z0-9]{2,8})*)$/i.exec(field);
  if (!match || !keys.includes(match[1].toLowerCase())) continue;
  const language = canonicalContentLanguage(match[2]), valueText = validate(value);
  if (language && valueText) result.push({text:valueText, field:prefix+field, language});
 }
 for (const key of type === 'name' ? ['names','labels'] : ['descriptions','intros','summaries']) {
  const values = nameObject(obj[key]);
  for (const [tag, item] of Object.entries(values || EMPTY_HERITAGE_TEXT)) {
   const language = canonicalContentLanguage(tag), valueText = validate(typeof item === 'string' ? item : item?.value);
   if (language && valueText) result.push({text:valueText, field:prefix+key+'.'+tag, language});
  }
 }
 return result;
}

function plainSourceText(value) {
 return clean(value).replace(/<[^>]*>/g,' ').replace(/&nbsp;|&#160;/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim().slice(0,1800);
}

function validSourceIntro(value) {
 const intro = plainSourceText(value);
 return /[\p{L}]/u.test(intro) && !NAME_PLACEHOLDERS.has(normalizeHeritageName(intro)) ? intro : '';
}

function inventoryHeritageText(p) {
 if (inventoryTextCache.has(p)) return inventoryTextCache.get(p);
 const source = clean(p.source).toLowerCase();
 const dataset = inventoryDataset(source);
 const raw = rawInventoryProps(p);
 const metadata = {...raw,...p};
 if(dataset?.requireToponym&&!/(?:^|,)\s*Toponym\s*(?:,|$)/i.test(clean(raw?.['Name Type'])))metadata.program_name=raw?.['Resource Name'];
 const fallbackMetadata=dataset?.discardNormalized?{...metadata,source_name:p.name}:metadata;
 const fields = new Map();
 for (const [obj,prefix] of [[raw,'props.'],[p,'']]) {
  for (const [field,value] of Object.entries(obj || EMPTY_HERITAGE_TEXT)) {
   const key = inventoryFieldKey(field);
   if (!fields.has(key)) fields.set(key,[]);
   fields.get(key).push({field:prefix+field,value});
  }
 }
 function readField(field, validate, language = '') {
  for (const candidate of fields.get(inventoryFieldKey(field)) || []) {
   const text = validate(candidate.value);
   if (text) return {text,field:candidate.field,language};
  }
  return null;
 }
 const names = Object.create(null), descriptions = Object.create(null);
 const looksLikeAddress = dataset?.rejectStreetAddress && /^\d{1,5}[a-z]?(?:[–-]\d+[a-z]?)?\s+.+?\s(?:street|road|avenue|lane|drive|way|close|crescent|place|terrace|boulevard)(?:\s*,|\s*$)/i;
 const validateName = value => !looksLikeAddress || !looksLikeAddress.test(clean(value)) ? validHeritageName(clean(value).replace(/\[\[([^\[\]|]+)(?:\|([^\[\]|]+))?\]\]/g,(_,target,title)=>title||target)
  .replace(/\{\{[^{}]*\}\}/g,''),fallbackMetadata) : '';
 for (const [field,language] of dataset?.names || []) {
  const name = readField(field,value => validHeritageName(value,metadata,true),language);
  if (name && !names[language]) names[language] = name;
 }
 for (const [field,language] of dataset?.descriptions || []) {
  const intro = readField(field,validSourceIntro,language);
  if (intro && !descriptions[language]) descriptions[language] = intro;
 }
 for (const [obj,prefix] of [[raw,'props.'],[p,'']]) {
  for (const name of collectLocalizedFields(obj,prefix,'name',validateName)) names[name.language] ??= name;
  for (const intro of collectLocalizedFields(obj,prefix,'description',validSourceIntro)) descriptions[intro.language] ??= intro;
 }
 if(dataset?.normalized||dataset?.normalizedLanguage){
  const language=dataset.normalizedLanguage??dataset.local[0],text=validateName(p.name);
  if(text&&!names[language])names[language]={text,language,field:'name'};
 }
 const declared = canonicalContentLanguage(firstName(metadata,['name:language','name_lang','label_lang','name_language']));
 const localName = (dataset?.local || []).map(language => names[language]).find(Boolean)
  || readField('name_local',validateName,declared) || readField('label_local',validateName,declared)
  || (declared && names[declared]) || null;
 let fallbackName = null;
 if (!localName) {
  for (const field of INVENTORY_TITLE_FIELDS) {
   fallbackName = readField(field,validateName);
   if (fallbackName) break;
  }
  fallbackName ||= Object.values(names).find(entry => entry.language !== 'ko-Hani') || null;
 }
 if (localName?.language) names[localName.language] ??= localName;
 const fallbackIntro = readField('description_local',validSourceIntro,localName?.language || '')
  || readField('description',validSourceIntro,'') || readField('summary',validSourceIntro,'');
 const identifierField = (field,pattern) => readField(field,value=>{
  const text = typeof value === 'number'&&Number.isSafeInteger(value)?String(value):clean(value);
  return pattern.test(text)?text:'';
 })?.text;
 const property=dataset?.identifier;
 let catalogId;
 if(property==='P14061'){
  const category=identifierField('ccbaKdcd',/^\d{2}$/);
  const number=identifierField('ccbaAsno',/^\d{8}(?:00000)?$/)?.slice(0,8);
  const region=identifierField('ccbaCtcd',/^\d{2}$/);
  if(category&&number&&region)catalogId=[category,number,region].join(',');
 }else{
  for(const field of dataset?.idFields||[]){
   catalogId=identifierField(field,CATALOG_ID_FORMATS[property]);
   if(catalogId)break;
  }
 }
 const identifier=catalogId?{property:dataset.identifier,value:catalogId}:null;
 const result = {localName,names,descriptions,fallbackName,fallbackIntro,identifier};
 inventoryTextCache.set(p,result);
 return result;
}

function localizedNameEntry(p) {
 return collectLocalizedFields(p,'','name',v => validHeritageName(v,p))[0] || null;
}
function otherLanguageName(p) { return localizedNameEntry(p)?.text || ''; }

if (typeof module !== 'undefined') {
 module.exports = {inventoryHeritageText, normalizeHeritageName, validHeritageName, rawInventoryProps,
  pickLocalizedText, canonicalContentLanguage, inventoryIndexedFields, applyInventoryFields};
}
