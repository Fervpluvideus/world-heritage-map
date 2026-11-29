'use strict';

const fs = require('node:fs');
const {parseArgs} = require('node:util');
const pathTools = require('node:path');
const zlib = require('node:zlib');
const {inventoryHeritageText,normalizeHeritageName,pickLocalizedText,rawInventoryProps,validHeritageName} = require('../heritage-text.js');

const {values:args,positionals} = parseArgs({
 allowPositionals:true,
 options:{snapshot:{type:'string'},samples:{type:'string',default:'12'},'map-index-dir':{type:'string'}}
});
const sampleLimit = Number(args.samples);
if (positionals.length > 1 || !args.snapshot || !Number.isSafeInteger(sampleLimit) || sampleLimit < 0 || sampleLimit > 100) {
 console.error('Usage: node scripts/audit-inventory.cjs [records.ndjson|-] --snapshot SNAPSHOT_ID [--samples 12] [--map-index-dir data/inventory-text]');
 process.exit(2);
}

function newSummary() {
 return {records:0,excludedByDisplayRules:0,missingRecordId:0,localNames:0,localNamesWithLanguage:0,
  sourceDisplayNames:0,sourceChineseNames:0,descriptions:0,descriptionLanguageUnknown:0,
  rejectedUpstreamNames:0,replacedUpstreamNames:0,unresolvedNames:0,unresolvedNamesWithLink:0,
  mapSourceNames:0,mapChangedUpstreamNames:0,mapRecoveredBlankNames:0,mapWithheldUpstreamNames:0,mapOmittedSourceNames:0,
  countries:Object.create(null),titleFields:Object.create(null),descriptionFields:Object.create(null),samples:[]};
}
const increment = (counts,key) => {counts[key]=(counts[key]||0)+1};
const value = item => typeof item === 'string' ? item.trim() : '';

function loadIndexes(directory) {
 const indexes = new Map();
 if (!directory) return indexes;
 for (const name of fs.readdirSync(directory)) {
  if (!/^[A-Z]{3}\.json\.gz$/.test(name)) continue;
  const content = zlib.gunzipSync(fs.readFileSync(pathTools.join(directory,name)));
  indexes.set(name.slice(0,3),JSON.parse(content));
 }
 return indexes;
}

function mapSourceTitle(row,indexes) {
 const {props,...tile} = row;
 if (row.id != null && row.rid != null) {
  const entry = indexes.get(row.iso3)?.[row.source]?.[String(row.rid)];
  if (entry?.[0] === String(row.id)) tile.props = entry[1];
 }
 const text = inventoryHeritageText(tile);
 return pickLocalizedText(text.names,'zh-Hans') || text.localName || text.fallbackName;
}

async function* recordsByLine(input) {
 let pending = '';
 for await (const chunk of input.setEncoding('utf8')) {
  pending += chunk;
  let start = 0, end;
  // Unicode line separators can occur inside JSON strings.
  while ((end = pending.indexOf('\n',start)) !== -1) {
   yield pending.slice(start,end);
   start = end+1;
  }
  pending = pending.slice(start);
 }
 if (pending) yield pending;
}

async function main() {
 const indexes = loadIndexes(args['map-index-dir']);
 const path = positionals[0];
 const input = !path || path === '-' ? process.stdin : fs.createReadStream(path);
 const report = {snapshot:args.snapshot,scope:'Input records only. Source-level fields; no remote or manual identity checks.',
  mapModel:args['map-index-dir']?'Simulated tile fields and exact source/rid/id corrections; excludes Wikipedia, AI, and visibility limits.':null,
  inputRows:0,displayRows:0,byCountry:Object.create(null),byDataset:Object.create(null)};
 for await (const line of recordsByLine(input)) {
  if (!line.trim()) continue;
  report.inputRows++;
  let row;
  try {row=JSON.parse(line)} catch {throw Error('Invalid JSON on row '+report.inputRows)}
  if (!row || typeof row !== 'object' || Array.isArray(row)) throw Error('Expected an object on row '+report.inputRows);
  const country = value(row.iso3).toUpperCase() || 'UNKNOWN';
  const source = value(row.source) || 'UNKNOWN';
  const region = report.byCountry[country] ??= newSummary();
  const dataset = report.byDataset[source] ??= newSummary();
  const summaries = [region,dataset];
  increment(dataset.countries,country);
  if (value(row.licence_class).toLowerCase() !== 'open' || String(row.id||'').toLowerCase() === 'epsg:4326') {
   for (const summary of summaries) summary.excludedByDisplayRules++;
   continue;
  }
  report.displayRows++;
  const recovered = inventoryHeritageText(row);
  const local = recovered.localName;
  const chinese = pickLocalizedText(recovered.names,'zh-Hans');
  const selected = chinese || local || recovered.fallbackName;
  const descriptions = Object.values(recovered.descriptions);
  if (recovered.fallbackIntro) descriptions.push(recovered.fallbackIntro);
  const upstream = value(row.name);
  const mapTitle = args['map-index-dir'] ? mapSourceTitle(row,indexes) : null;
  const metadata = {...rawInventoryProps(row),...row};
  const rejected = !!upstream && !validHeritageName(upstream,metadata);
  const replaced = !!upstream && !!selected && normalizeHeritageName(upstream) !== normalizeHeritageName(selected.text);
  const id = String(row.rid||row.id||'');
  for (const summary of summaries) {
   summary.records++;
   if (!id) summary.missingRecordId++;
   if (local) summary.localNames++;
   if (local?.language) summary.localNamesWithLanguage++;
   if (selected) summary.sourceDisplayNames++;
   if (chinese) summary.sourceChineseNames++;
   if (descriptions.length) summary.descriptions++;
   if (descriptions.length && descriptions.every(entry=>!entry.language)) summary.descriptionLanguageUnknown++;
   if (rejected) summary.rejectedUpstreamNames++;
   if (replaced) summary.replacedUpstreamNames++;
   if (!selected) summary.unresolvedNames++;
   if (!selected && row.url) summary.unresolvedNamesWithLink++;
   if (mapTitle) {
    summary.mapSourceNames++;
    if (!upstream) summary.mapRecoveredBlankNames++;
    else if (normalizeHeritageName(upstream) !== normalizeHeritageName(mapTitle.text)) summary.mapChangedUpstreamNames++;
   } else if (args['map-index-dir'] && upstream) summary.mapWithheldUpstreamNames++;
   if (args['map-index-dir'] && selected && !mapTitle) summary.mapOmittedSourceNames++;
   if (selected) increment(summary.titleFields,selected.field);
   for (const entry of descriptions) increment(summary.descriptionFields,entry.field);
  }
  if ((!selected || rejected || replaced) && dataset.samples.length < sampleLimit) {
   dataset.samples.push({country,id,upstream,proposed:selected?.text||null,field:selected?.field||null,
    language:selected?.language||null,url:value(row.url)||null});
  }
 }
 for (const summary of Object.values(report.byCountry)) {
  delete summary.samples;
  delete summary.countries;
 }
 process.stdout.write(JSON.stringify(report,null,2)+'\n');
}
main().catch(error=>{console.error(error.message);process.exitCode=1});
