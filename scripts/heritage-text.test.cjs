'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {gunzipSync} = require('node:zlib');
const {spawnSync} = require('node:child_process');

const root = path.resolve(__dirname,'..');
const read = file => fs.readFileSync(path.join(root,file),'utf8');
const inline = read('index.html').split('<script>\n')[1].split('</script>')[0].split("$('close').onclick=closeInfo")[0];
const fetchRequests = [];
const wikiPages = new Map();
const entities = new Map();
const catalogMatches = new Map();
const context = vm.createContext({
 URL,URLSearchParams,AbortController,AbortSignal,setTimeout,clearTimeout,console,
 localStorage:{getItem:()=>null},
 document:{getElementById:()=>({})},
 fetch:async url=>{
  const address = new URL(url);
  fetchRequests.push(address);
  if(address.pathname==='/sparql'){
   const query=address.searchParams.get('query');
   const ids=catalogMatches.get(query)||[];
   return {ok:true,json:async()=>({results:{bindings:ids.map(id=>({item:{value:'http://www.wikidata.org/entity/'+id}}))}})};
  }
  const id = address.searchParams.get('ids');
  const title = address.searchParams.get('titles');
  return {ok:true,json:async()=>id?{entities:{[id]:entities.get(id)}}:{query:{pages:[wikiPages.get(title)].filter(Boolean)}}};
 }
});
const run = code => vm.runInContext(code,context);
for (const file of ['heritage-text.js','data/catalog-zh.js','sources.js','translate.js','list-search.js']) run(read(file));
run(inline);
run('refreshNameLayers=()=>{}; requestInventoryTextIndex=()=>{}');

const korean = {
 source:'kor-korea-heritage-service-khs-open-api-heritage-list-and-per-it',iso3:'KOR',id:'1',
 licence_class:'open',name:'국가등록문화유산',url:'https://www.heritage.go.kr/',
 props:JSON.stringify({ccbaMnm1:'서울 숭례문',ccbaMnm2:'서울 崇禮門',content:'<p>조선 시대의 성문이다.</p>',ccmaName:'국가등록문화유산'})
};
const japanese = {source:'jpn-mlit-p32',iso3:'JPN',id:'2',licence_class:'open',name:'都道府県指定文化財',
 props:{P32_006:'旧山本家住宅',P32_004:'文化財',names:{en:'Former Yamamoto Residence'}}};
const american = {source:'usa-national-park-service-cultural-resources-gis-national-regist',iso3:'USA',id:'3',
 licence_class:'open',name:'County Historic Properties',
 props:{RESNAME:'Jefferson School',Name_of_Multiple_Property_Listi:'County Historic Properties'}};

function expression(code,values={}) {
 Object.assign(context,values);
 return run(code);
}

test('Korean name, Hanja variant and original introduction have separate provenance',()=>{
 const text=expression('inventoryHeritageText(record)',{record:korean});
 assert.equal(text.localName.text,'서울 숭례문');
 assert.equal(text.localName.language,'ko');
 assert.equal(text.names['ko-Hani'].text,'서울 崇禮門');
 assert.equal(text.descriptions.ko.text,'조선 시대의 성문이다.');
 assert.equal(expression("pickLocalizedText(inventoryHeritageText(record).names,'zh-Hans')"),null);
});

test('Japanese profile chooses the P32 original before the English fallback',()=>{
 const resolved=expression("resolveHeritageText(hwProperties(record,hwDefs.find(x=>x.id==='inventory')), 'local')",{record:japanese});
 assert.equal(resolved.name,'旧山本家住宅');
 assert.equal(resolved.originalLanguage,'ja');
 assert.equal(expression("resolveHeritageText(hwProperties(record,hwDefs.find(x=>x.id==='inventory')),'en').name"),'Former Yamamoto Residence');
});

test('MLIT GML name is Japanese source text and P32 non-commercial rows stay outside the open layer',()=>{
 const record={source:'jpn-ministry-of-land-infrastructure-transport-and-tourism-ksj-p3',
  licence_class:'nc',id:'01-156',props:{culturalPropertyName:'オムサロ台地竪穴群',largeClassificationCode:'4'}};
 const resolved=expression("inventoryHeritageText(record).localName",{record});
 assert.equal(resolved.text,'オムサロ台地竪穴群');
 assert.equal(resolved.language,'ja');
 assert.equal(expression('openInventory(record)'),false);
});

test('NRHP resource name replaces the enclosing project name and matches the outline',()=>{
 assert.deepEqual([...expression("hwDefs.filter(x=>x.inventory).map(d=>label(hwProperties(record,d)))",{record:american})],['Jefferson School','Jefferson School']);
 const projectOnly={...american,props:{Name_of_Multiple_Property_Listi:american.name}};
 assert.equal(expression("label(hwProperties(record,hwDefs.find(x=>x.id==='inventory')))",{record:projectOnly}),'');
 assert.equal(expression("heritageMapLabel(hwProperties(record,hwDefs.find(x=>x.id==='inventory')),1)"),'');
});

test('an English-only candidate is a display fallback with no claimed original',()=>{
 const record={source:'kor-unmapped-provider',name:'',name_en:'Historic Building One'};
 const result=expression("resolveHeritageText(hwProperties(record,hwDefs.find(x=>x.id==='inventory')))",{record});
 assert.equal(result.name,record.name_en);
 assert.equal(result.original,'');
});

test('explicitly tagged multilingual inventory values outrank machine translation',()=>{
 const record={source:'mixed-regional',props:{name_local:'Nom local',name_lang:'fr',names:{'zh-Hans':'可靠中文名','zh-Hant':'可靠中文名繁體'},descriptions:{fr:'Texte original'}}};
 const result=expression("resolveHeritageText(hwProperties(record,hwDefs.find(x=>x.id==='inventory')))",{record});
 assert.equal(result.name,'可靠中文名');
 assert.equal(result.original,'Nom local');
});

test('UNESCO component keeps parent context separate from the component introduction',()=>{
 const record={id_no:'77',name_zh:'总项目',name_en:'Serial Site',short_description_zh:'总项目简介',
  components_list:[{ref:'01',name:'One Pavilion',longitude:123,latitude:42},{ref:'02',name:'Serial Site',longitude:124,latitude:42}]};
 const [component,parentTitle]=expression('unescoFeatures(record).map(f=>f.properties)',{record});
 assert.equal(component.name,'One Pavilion');
 assert.equal(component.relatedHeritage.descriptions.zh.text,'总项目简介');
 assert.equal(parentTitle.name,'');
 assert.equal(expression('selectDescription(record,null).main',{record:component}),null);
});

test('verified Chinese encyclopedia summary and native source text retain their respective roles',()=>{
 const record={...korean};
 const wiki={lang:'zh',intro:'此处为同一古迹的中文简介。',url:'https://zh.wikipedia.org/wiki/Example'};
 const result=expression("selectDescription(hwProperties(record,hwDefs.find(x=>x.id==='inventory')), wiki)",{record,wiki});
 assert.equal(result.main.wiki,true);
 assert.equal(result.original.language,'ko');
});

test('an existing Wikipedia tag cannot supply a title or summary from a different QID',async()=>{
 const record={sourceId:'wiki',qid:'Q100',label_local:'原名',wikipedia:'zh:名称错配'};
 entities.set('Q100',{id:'Q100',labels:{zh:{value:'来源中文标签'}},sitelinks:{zhwiki:{title:'名称错配'}}});
 wikiPages.set('名称错配',{ns:0,pageprops:{wikibase_item:'Q999'},extract:'别处的简介',title:'名称错配'});
 assert.equal(await expression('getWikiInfo(record)',{record}),null);
 assert.equal(expression('label(record)'),'来源中文标签');
});

test('an exact OSM ID and matching Wikipedia QID allow the verified Chinese article',async()=>{
 const record={sourceId:'osm',osm_type:'way',osm_id:'123',wikidata:'Q101',name:'Source Building'};
 entities.set('Q101',{id:'Q101',claims:{P10689:[{rank:'normal',mainsnak:{datavalue:{value:'123'}}}]},
  labels:{zh:{value:'维基数据标签'}},sitelinks:{zhwiki:{title:'已核实名称'}}});
 wikiPages.set('已核实名称',{ns:0,pageprops:{wikibase_item:'Q101'},extract:'正确的简介',title:'已核实名称'});
 assert.equal((await expression('getWikiInfo(record)',{record})).intro,'正确的简介');
 assert.equal(expression('label(record)'),'已核实名称');
 const nearby={...record,osm_id:'124',name:'Different Building'};
 const result=await expression('getWikiInfo(record)',{record:nearby});
 assert.equal(result,null);
 assert.equal(expression('label(record)'),'Different Building');
});

test('an existing OSM article link without a matching reverse identifier remains a candidate',async()=>{
 const record={sourceId:'osm',osm_type:'node',osm_id:'45',wikipedia:'fr:Nom similaire',name:'Église Saint-Tropez'};
 entities.set('Q102',{id:'Q102',sitelinks:{frwiki:{title:'Nom similaire'}}});
 wikiPages.set('Nom similaire',{ns:0,pageprops:{wikibase_item:'Q102'},extract:'Un autre site'});
 assert.equal(await expression('getWikiInfo(record)',{record}),null);
 assert.equal(expression('label(record)'),'Église Saint-Tropez');
 assert.ok(fetchRequests.some(r=>r.searchParams.get('titles')==='Nom similaire'));
});

test('catalogue number can resolve a Chinese article, but ambiguous catalogue matches are withheld',async()=>{
 const source='fra-ministere-de-la-culture-pop-merimee-full-csv-export-coordina';
 const record={source,props:{TICO:'Église Sainte-Marie',REF:'PA00001000',DESC:'Le texte de la notice.'}};
 catalogMatches.set('SELECT DISTINCT ?item WHERE { ?item wdt:P380 "PA00001000" . } LIMIT 2',['Q103']);
 entities.set('Q103',{id:'Q103',claims:{P380:[{rank:'normal',mainsnak:{datavalue:{value:'PA00001000'}}}]},
  sitelinks:{zhwiki:{title:'圣玛丽教堂'}}});
 wikiPages.set('圣玛丽教堂',{ns:0,pageprops:{wikibase_item:'Q103'},extract:'对应法国名录的教堂简介',title:'圣玛丽教堂'});
 const p=expression("hwProperties(record,hwDefs.find(x=>x.id==='inventory'))",{record});
 assert.equal((await expression('getWikiInfo(p)',{p})).intro,'对应法国名录的教堂简介');
 assert.equal(expression('label(p)'),'圣玛丽教堂');
 const ambiguous={...record,props:{...record.props,REF:'PA00001001'}};
 catalogMatches.set('SELECT DISTINCT ?item WHERE { ?item wdt:P380 "PA00001001" . } LIMIT 2',['Q103','Q104']);
 const other=expression("hwProperties(record,hwDefs.find(x=>x.id==='inventoryShapes'))",{record:ambiguous});
 assert.equal(await expression('getWikiInfo(p)',{p:other}),null);
 assert.equal(expression('label(p)'),'Église Sainte-Marie');
});

test('real Korean tile is restored by source, row ID and original ID together',()=>{
 const source=korean.source;
 const index=JSON.parse(gunzipSync(fs.readFileSync(path.join(root,'data/inventory-text/KOR.json.gz'))));
 const raw={source,rid:3984612,iso3:'KOR',id:'15372',name:'문화유산자료',licence_class:'open'};
 const record=expression("inventoryTextIndexes.set('KOR', realIndex); hwProperties(raw,hwDefs.find(x=>x.id==='inventory'))",{raw,realIndex:index});
 assert.ok(record.recordUrl.startsWith('https://www.heritage.go.kr/'));
 assert.ok(record.inventoryText.localName.text);
 assert.notEqual(record.name,raw.name);
 assert.equal(expression('inventoryIndexedFields({...raw,id:"a-different-record"},realIndex)'),null);
});
test('wrong upstream address or overlay title stays out of map titles',()=>{
 const records=[
  {source:'can-city-of-toronto-heritage-planning-toronto-heritage-register-',name:'418 BRUNSWICK AVE'},
  {source:'aus-victorian-department-of-transport-and-planning-vicmap-planni',name:'HO - Heritage Overlay'},
  {source:'dnk-slots-og-kulturstyrelsen-fund-og-fortidsminder-fredede-forti',name:'Rundhøj'}
 ];
 for(const raw of records)assert.equal(expression("label(hwProperties(raw,hwDefs.find(x=>x.id==='inventory')))",{raw}),'');
});
test('offline Chinese title requires the exact official register ID',()=>{
 const raw={source:'nld-rijksdienst-voor-het-cultureel-erfgoed-rce-rijksmonumenten-n',id:'11901'};
 assert.equal(expression("label(hwProperties(raw,hwDefs.find(x=>x.id==='inventory')))",{raw}),'台夫特市政廳');
 assert.equal(expression("label(hwProperties({...raw,id:'99999999'},hwDefs.find(x=>x.id==='inventory')))",{raw}),'');
});
test('offline audit groups open records by dataset and country and reports replacements',()=>{
 const rows=[korean,japanese,{...american,props:{...american.props,description_en:'Built in 1880.\u2028Restored in 1990.'}},
  {...american,id:'4',licence_class:'restricted'}];
 const result=spawnSync(process.execPath,[path.join(root,'scripts/audit-inventory.cjs'),'--snapshot','fixture'],{
  input:rows.map(r=>JSON.stringify(r)).join('\n'),encoding:'utf8'
 });
 assert.equal(result.status,0,result.stderr);
 const report=JSON.parse(result.stdout);
 assert.equal(report.inputRows,4);
 assert.equal(report.displayRows,3);
 assert.equal(report.byCountry.USA.excludedByDisplayRules,1);
 assert.equal(report.byDataset[korean.source].samples[0].field,'props.ccbaMnm1');
 assert.equal(report.byDataset[american.source].rejectedUpstreamNames,1);
 assert.equal(report.byDataset[american.source].descriptions,1);
});

test('actual Brussels and Iceland tiles recover originals through matching source records',()=>{
 const cases=[
  [{iso3:'BEL',source:'bel-urban-brussels-inventaire-du-patrimoine-architectural-irismo',rid:462097,id:'78',name:'Smal-Wagner-Neubergerwijk'},
   'Quartier Smal-Wagner-Neuberger','fr'],
  [{iso3:'ISL',source:'isl-minjastofnun-islands-served-by-landm-lingar-islands-geoserve',rid:3492347,id:'32682'},
   'Grund','is'],
  [{iso3:'DEU',source:'deu-denkmalschutzamt-hamburg-bkm-lgv-wfs-denkmalkartierung-baude',rid:1420118,id:'DE.HH.UP_GEBAEUDE_2852',name:'St.-Lukas-Kirche'},
   'St.-Lukas-Kirche','de']
 ];
 for(const [raw,title,lang] of cases){
  const index=JSON.parse(gunzipSync(fs.readFileSync(path.join(root,'data/inventory-text',raw.iso3+'.json.gz'))));
  const record=expression("inventoryTextIndexes.set(raw.iso3,realIndex); hwProperties(raw,hwDefs.find(x=>x.id==='inventory'))",{raw,realIndex:index});
  assert.equal(record.inventoryText.localName.text,title);
  assert.equal(record.inventoryText.localName.language,lang);
 }
});

test('only titles from the record may replace affected address, class, and designation fallbacks',()=>{
 const cases=[
  [{source:'che-kanton-luzern-denkmalpflege-und-archaologie-rawi-geoinformat',name:'Wohn- und Geschäftshaus ([c] Wohnbauten)'},''],
  [{source:'che-kanton-bern-denkmalpflege-amt-fur-geoinformation-bauinventar',name:'Dornhaldestrasse'},''],
  [{source:'zaf-city-of-cape-town-environmental-heritage-management-open-dat',name:'44 Loop Street, Maitland'},''],
  [{source:'zaf-city-of-cape-town-environmental-heritage-management-open-dat',name:'Oak Cottage'},'Oak Cottage'],
  [{source:'irn-eamena-zenodo-10375902-sistan-part-1-heritage-places-eamena-',name:'UNESCO World Heritage List',props:{'Resource Name':'CVNS-IR','Name Type':'Alternative Reference'}},'']
 ];
 for(const [raw,title] of cases)assert.equal(expression("label(hwProperties(raw,hwDefs.find(x=>x.id==='inventory')))",{raw}),title);
});

test('records with matching geometry and local IDs in different inventories retain separate point keys',()=>{
 const a={geometry:{coordinates:[4,50]},properties:{sourceLabel:'各国遗产名录',source:'catalog-a',rid:10,id:'1',inventoryText:{}}};
 const b={...a,properties:{...a.properties,source:'catalog-b',rid:20}};
 assert.notEqual(expression('pointKey(a)',{a}),expression('pointKey(b)',{b}));
});

test('another country’s index keeps cached marker properties and the matching index refreshes them',()=>{
 const raw={source:korean.source,iso3:'KOR',rid:3984612,id:'15372',name:'문화유산자료'};
 const feature={properties:raw};
 const index=JSON.parse(gunzipSync(fs.readFileSync(path.join(root,'data/inventory-text/KOR.json.gz'))));
 expression("inventoryTextIndexes.delete('KOR')",{feature,index});
 const before=expression("pointProperties(feature,hwDefs.find(x=>x.id==='inventory'),127,37)");
 expression("inventoryTextIndexes.set('FIN',{})");
 assert.equal(expression("pointProperties(feature,hwDefs.find(x=>x.id==='inventory'),127,37)"),before);
 expression("inventoryTextIndexes.set('KOR',index)");
 const after=expression("pointProperties(feature,hwDefs.find(x=>x.id==='inventory'),127,37)");
 assert.notEqual(after,before);
 assert.ok(after.inventoryText.localName.text);
});

test('automatic map translation sends country context and caches the returned names',async()=>{
 const sent=[];
 const records=[
  {name:'Fort Thüngen',sourceId:'inventory',id:'1',iso3:'LUX',lat:49.618,lon:6.14,catKey:'fort'},
  {name:'Fort de l’Écluse',sourceId:'osm',id:'2','addr:country':'fr',catKey:'fort'},
  {name:'Fortezza Vecchia',sourceId:'osm',id:'3',catKey:'castle'}
 ];
 await expression(`(async()=>{
  const previous={map,ready,dsKey,dsModel,dsModels,scalePaused,autoTranslation,dsRequest,updateAutoTranslationUI,mapTranslationNotice,updateTranslationStop,scheduleAutoTranslation,mapTranslationCache,autoTranslationUsed,autoTranslationDone,autoTranslationLast};
  try{
   ready=true;map={getZoom:()=>12,isMoving:()=>false};scalePaused=false;
   dsKey='test-key';dsModel='test-model';dsModels=[dsModel];autoTranslation=true;mapTranslationCache=new Map();
   updateAutoTranslationUI=mapTranslationNotice=updateTranslationStop=scheduleAutoTranslation=()=>{};
   dsRequest=async(path,key,body)=>{
    captured.push({path,entries:JSON.parse(body.messages[1].content)});
    return {choices:[{finish_reason:'stop',message:{content:translatedReply}}]};
   };
   await translateViewport({targets:mapTranslationTargets(testRecords.map(properties=>({properties})))});
   captured.push(testRecords.map(p=>translatedMapName(p)));
  }finally{
   ({map,ready,dsKey,dsModel,dsModels,scalePaused,autoTranslation,dsRequest,updateAutoTranslationUI,mapTranslationNotice,updateTranslationStop,scheduleAutoTranslation,mapTranslationCache,autoTranslationUsed,autoTranslationDone,autoTranslationLast}=previous);
  }
 })()`,{captured:sent,testRecords:records,translatedReply:['1：通根堡','2：莱克吕斯堡','3：利沃诺老堡'].join('\n')});
 assert.equal(sent.length,2);
 assert.equal(sent[0].path,'/chat/completions');
 assert.deepEqual(Array.from(sent[0].entries,e=>e.country),['LUX','FR','']);
 assert.deepEqual(Array.from(sent[1]),['通根堡','莱克吕斯堡','利沃诺老堡']);
});
