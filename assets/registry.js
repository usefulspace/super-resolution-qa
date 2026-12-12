// Browser-only registry. Credentials are session-only; settings are non-secret.
(()=>{
const R=$, colors={'Reserved':'#9daec1','Processing':'#f4bd4d','Pending QC':'#fb923c','QC Passed':'#41d790','QC Failed':'#f26980'}, local=new Map(),remote=new Map();
let archive=[],candidate=null,scan=null,quality=null,token=null,updated=null,connected=false,overlap=null,view=null,tiles=false,dragging=null,lastMatches=[],busy=false,authPending=false,authEpoch=0,expiresAt=0,activeSettings=null,sdkPromise=null,cropCache=null;
const msg=s=>R('registryStatus').textContent=s, num=n=>Number.isFinite(n)?n.toLocaleString('en-US',{maximumFractionDigits:6}):'—', safeId=s=>/^[A-Za-z0-9_-]{10,}$/.test(s||''), idFrom=s=>{s=s.trim();return s.match(/\/folders\/([\w-]+)/)?.[1]||s.match(/\/d\/([\w-]+)/)?.[1]||s}, now=()=>new Date().toISOString(), go=id=>document.querySelector('.tab[data-tab="'+id+'"]').click(), jsonDownload=(o,name)=>download(new Blob([JSON.stringify(o)],{type:'application/geo+json'}),name+'.geojson');
const settings=()=>({client:R('driveClient').value.trim(),reg:folderId(R('driveRegistry').value),arc:folderId(R('driveArchive').value)});
const driveState=(state,detail)=>{const el=R('driveState');el.dataset.state=state;el.textContent=detail;msg(detail)};
const problem=(detail)=>driveState('error','⚠ '+detail);
function fillDriveSettings(s){R('driveClient').value=s.client;R('driveRegistry').value=s.reg;R('driveArchive').value=s.arc}
let savedDriveStorage;try{savedDriveStorage=localStorage}catch{}
fillDriveSettings(initialDriveSettings(savedDriveStorage));
function validatedSettings(){
 let s=settings();if(!validClientId(s.client))throw Error(tr('Enter the full OAuth web client ID ending in .apps.googleusercontent.com (not a client secret).','กรอก OAuth web client ID ให้ครบ ลงท้าย .apps.googleusercontent.com (ไม่ใช่ Client secret)'));
 if(!s.reg||!s.arc)throw Error(tr('Enter valid Google Drive folder URLs / IDs for both Registry and Archive.','กรอก URL หรือ ID โฟลเดอร์ Google Drive ที่ถูกต้องทั้ง Registry และ Archive'));
 if(s.reg===s.arc)throw Error(tr('Choose two separate folders.','เลือกสองโฟลเดอร์แยกกัน'));
 return s;
}
function saveSettings(s){try{localStorage.setItem('theos-drive-v4',JSON.stringify(s))}catch{driveState('busy',tr('Browser storage unavailable; settings will last for this session only.','เบราว์เซอร์ไม่อนุญาตบันทึกค่า ใช้เฉพาะเซสชันนี้'))}}
function lockDrive(on){for(let k of ['driveClient','driveRegistry','driveArchive','driveSave','driveReset','driveConnect','driveRefresh','catRefresh','driveDisconnect'])R(k).disabled=on}
function clearOnline(){token=null;expiresAt=0;connected=false;updated=null;remote.clear();archive=[];overlap=null;lastMatches=[];renderRegistry()}
function folderOpen(k){let id=settings()[k];if(!safeId(id))return problem(tr('Enter a valid folder URL / ID first.','กรอก URL หรือ ID โฟลเดอร์ที่ถูกต้องก่อน'));window.open('https://drive.google.com/drive/folders/'+id,'_blank','noopener')}
R('openRegistry').onclick=()=>folderOpen('reg');R('openArchive').onclick=R('catArchive').onclick=()=>folderOpen('arc');
function loadScript(url,check){return new Promise((resolve,reject)=>{if(check())return resolve();let s=document.createElement('script');let timer=setTimeout(()=>{s.remove();reject(Error('Script loading timed out: '+url))},20000);s.src=url;s.async=true;s.onload=()=>{clearTimeout(timer);check()?resolve():reject(Error('Library unavailable'))};s.onerror=()=>{clearTimeout(timer);s.remove();reject(Error('Cannot load '+url))};document.head.append(s)})}
function preloadSDK(){if(location.protocol==='file:')return Promise.resolve();if(window.google?.accounts?.oauth2)return Promise.resolve();return sdkPromise||(sdkPromise=loadScript('https://accounts.google.com/gsi/client',()=>window.google?.accounts?.oauth2).catch(e=>{sdkPromise=null;throw e}))}
function authMessage(code){const label=String(code||'unknown');const help={
 popup_failed_to_open:tr('Google sign-in popup was blocked. Allow popups for this site, then click Connect again. In Brave, check Shields for this site.','หน้าต่าง Google ถูกบล็อก อนุญาตป๊อปอัปของเว็บไซต์นี้แล้วกดเชื่อมต่ออีกครั้ง หากใช้ Brave ให้ตรวจ Shields'),
 popup_closed:tr('Sign-in window was closed before access was granted. Reconnect and approve access.','ปิดหน้าต่างก่อนอนุญาตสิทธิ์ กรุณาเชื่อมต่อและอนุญาตใหม่'),
 access_denied:tr('Access denied. If the OAuth app is in Testing, add your Google account in Audience > Test users and check organization restrictions.','ไม่ได้รับอนุญาต หาก OAuth อยู่ใน Testing ให้เพิ่มบัญชีที่ Audience > Test users และตรวจนโยบายองค์กร'),
 origin_mismatch:tr('Authorized JavaScript origins must include exactly this origin: ','Authorized JavaScript origins ต้องมีค่านี้ตรงกัน: ')+location.origin,
 invalid_client:tr('Check the full Web application client ID and OAuth configuration.','ตรวจ Client ID แบบ Web application และการตั้งค่า OAuth'),
 timeout:tr('No Google response yet. Check the sign-in window, test-user access and popup settings, then try again.','ยังไม่ได้รับคำตอบจาก Google ตรวจหน้าต่างเข้าสู่ระบบ สิทธิ์ผู้ทดสอบ และป๊อปอัป แล้วลองใหม่')
 };return label+' — '+(help[label]||tr('Check OAuth consent, authorized JavaScript origin and test-user access.','ตรวจ OAuth consent, JavaScript origin และสิทธิ์ผู้ทดสอบ'))}
async function connectDrive(){
 if(busy||authPending)return;R('driveSetup').open=true;
 let s;
 try{s=validatedSettings();if(activeSettings&&JSON.stringify(activeSettings)!==JSON.stringify(s))clearOnline();activeSettings=s;saveSettings(s);
 if(location.protocol==='file:'||!(location.protocol==='https:'||location.protocol==='http:'&&['localhost','127.0.0.1'].includes(location.hostname)))throw Error(tr('Settings saved. Google OAuth needs the published HTTPS GitHub Pages site (or authorized localhost). Open the website, not index.html from your computer.','บันทึกค่าแล้ว Google OAuth ต้องใช้เว็บไซต์ GitHub Pages แบบ HTTPS (หรือ localhost ที่อนุญาต) ไม่ใช่เปิด index.html จากเครื่อง'));
 if(token&&Date.now()<expiresAt){await refresh();return}
 token=null;connected=false;updated=null;
 if(!window.google?.accounts?.oauth2){lockDrive(true);authPending=true;driveState('busy',tr('Settings saved. Loading Google sign-in…','บันทึกค่าแล้ว กำลังโหลด Google Sign-in…'));try{await preloadSDK()}catch(e){throw Error(tr('Google sign-in could not load. Check internet, popup/Brave Shields or organization restrictions.','โหลด Google Sign-in ไม่ได้ ตรวจอินเทอร์เน็ต ป๊อปอัป / Brave Shields หรือนโยบายองค์กร')+' '+e.message)}finally{authPending=false;lockDrive(false)}}
 const epoch=++authEpoch;authPending=true;lockDrive(true);
 driveState('busy',tr('Settings saved. Waiting for Google sign-in and consent…','บันทึกค่าแล้ว รอเข้าสู่ระบบ Google และอนุญาตสิทธิ์…'));
 let timer;const finish=()=>{if(epoch!==authEpoch)return false;clearTimeout(timer);authEpoch++;authPending=false;lockDrive(false);return true};
 const fail=code=>{if(finish()){connected=false;token=null;updated=null;problem(authMessage(code));renderRegistry()}};
 try{
 let client=google.accounts.oauth2.initTokenClient({client_id:s.client,scope:'https://www.googleapis.com/auth/drive.readonly',callback:async resp=>{if(resp.error||!resp.access_token){fail(resp.error||'access_denied');return}if(!finish())return;token=resp.access_token;expiresAt=Date.now()+Math.max(0,(Number(resp.expires_in)||3600)-30)*1000;connected=true;await refresh()},error_callback:e=>fail(e?.type)});
 timer=setTimeout(()=>fail('timeout'),90000);client.requestAccessToken({prompt:''});
 }catch(e){fail(e?.message||'invalid_client')}
 }catch(e){problem(e.message);renderRegistry()}
}
R('driveSave').onclick=R('driveConnect').onclick=connectDrive;
R('driveReset').onclick=()=>{if(busy||authPending)return;clearOnline();activeSettings=null;fillDriveSettings(DEFAULT_DRIVE_SETTINGS);try{localStorage.removeItem('theos-drive-v4')}catch{}driveState('idle',tr('Default folders and client ID restored. Click Save & connect using your own Google account.','คืนค่าโฟลเดอร์และ Client ID เริ่มต้นแล้ว กดบันทึกและเชื่อมต่อด้วยบัญชี Google ของคุณ'))};
R('driveDisconnect').onclick=()=>{if(busy||authPending)return;if(token)try{google.accounts.oauth2.revoke(token,()=>{})}catch{}clearOnline();driveState('idle',tr('Disconnected. Reconnect to update online coverage.','ตัดการเชื่อมต่อแล้ว เชื่อมต่อใหม่เพื่ออัปเดตข้อมูลออนไลน์'))};
for(let k of ['driveClient','driveRegistry','driveArchive'])R(k).addEventListener('input',()=>{if(activeSettings&&JSON.stringify(activeSettings)!==JSON.stringify(settings())){clearOnline();activeSettings=null}driveState('idle',tr('Settings edited. Click Save & connect to apply.','แก้ไขค่าแล้ว กดบันทึกและเชื่อมต่อเพื่อใช้งาน'));if(location.protocol!=='file:'&&validClientId(settings().client))preloadSDK().catch(()=>{})});
async function driveGet(path,params={}){if(!token)throw Error('Connect Google Drive first');let u='https://www.googleapis.com/drive/v3/'+path+'?'+new URLSearchParams(params);let res;try{res=await fetch(u,{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(30000)})}catch(e){throw Error(tr('Drive request failed or timed out. Check network access.','เชื่อม Drive ไม่ได้หรือหมดเวลา ตรวจการเชื่อมต่ออินเทอร์เน็ต'))}
 if(!res.ok){let b;try{b=await res.json()}catch{}let reason=b?.error?.errors?.[0]?.reason||b?.error?.status||'';
 if(res.status===401){token=null;connected=false;expiresAt=0;throw Error(tr('Google session expired (401). Click Connect or Update Coverage again.','เซสชัน Google หมดอายุ (401) กดเชื่อมต่อหรืออัปเดตใหม่'))}
 throw Error('Drive HTTP '+res.status+(reason?' ('+reason+')':'')+' — '+(res.status===404?tr('folder/file not found or not shared with this account.','ไม่พบโฟลเดอร์/ไฟล์หรือยังไม่ได้แชร์ให้บัญชีนี้'):res.status===403?tr('check Drive API, folder access, organization policy and consent.','ตรวจ Drive API สิทธิ์โฟลเดอร์ นโยบายองค์กร และการอนุญาต'):tr('check permissions or retry.','ตรวจสิทธิ์หรือลองใหม่')))}return res}
async function listFolder(id){if(!safeId(id))throw Error('Invalid folder ID');let result=[],page;do{let body=await (await driveGet('files',{q:"'"+id+"' in parents and trashed=false",fields:'nextPageToken,files(id,name,mimeType,size,modifiedTime,webViewLink,webContentLink,capabilities(canDownload))',pageSize:'1000',supportsAllDrives:'true',includeItemsFromAllDrives:'true',...(page?{pageToken:page}:{})})).json();result.push(...(body.files||[]));page=body.nextPageToken}while(page);return result}
async function verifyFolder(id,label){try{let f=await(await driveGet('files/'+id,{fields:'id,name,mimeType,trashed',supportsAllDrives:'true'})).json();if(f.mimeType!=='application/vnd.google-apps.folder'||f.trashed)throw Error(tr('Not an accessible active folder.','ไม่ใช่โฟลเดอร์ที่เข้าถึงได้'));return f.name}catch(e){throw Error(label+': '+e.message)}}
function parseRecords(obj,name){let features=obj.type==='FeatureCollection'?obj.features:obj.type==='Feature'?[obj]:[{type:'Feature',properties:{},geometry:obj}];if(!Array.isArray(features)||features.length>20000)throw Error('Unsupported feature count');let grouped=new Map();for(let f of features){let p=f.properties||{},geometry=f.geometry;if(!geometry||!['Polygon','MultiPolygon'].includes(geometry.type))continue;let polys=geometry.type==='Polygon'?[geometry.coordinates]:geometry.coordinates;for(let poly of polys)for(let ring of poly){if(ring.length<4||ring.some(v=>!Array.isArray(v)||!Number.isFinite(v[0])||!Number.isFinite(v[1])||Math.abs(v[0])>180||Math.abs(v[1])>90)||ring[0][0]!==ring.at(-1)[0]||ring[0][1]!==ring.at(-1)[1])throw Error('Invalid WGS84 ring')}
let job=String(p.jobId||p.productId||name),rec=grouped.get(job)||{job,props:p,features:[],name};rec.features.push({type:'Feature',properties:{},geometry});grouped.set(job,rec)}if(!grouped.size)throw Error('No polygon features');return [...grouped.values()]}
function mergeInto(map,rec){let old=map.get(rec.job);if(!old||String(rec.props.updatedAt||'')>=String(old.props.updatedAt||''))map.set(rec.job,rec)}
function all(){let m=new Map(local);for(let rec of remote.values())mergeInto(m,rec);return [...m.values()]}
async function refresh(){
 if(busy||authPending)return;if(!token||Date.now()>=expiresAt){token=null;connected=false;updated=null;return connectDrive()}
 busy=true;lockDrive(true);try{
 let s=validatedSettings();driveState('busy',tr('Connected to Google. Checking registry and archive folders…','เชื่อมต่อ Google แล้ว กำลังตรวจสิทธิ์ทั้งสองโฟลเดอร์…'));
 let [regName,arcName]=await Promise.all([verifyFolder(s.reg,'Registry'),verifyFolder(s.arc,'Archive')]);
 driveState('busy',tr('Folders verified. Reading registry and archive…','ตรวจโฟลเดอร์แล้ว กำลังอ่านข้อมูล…'));
 let [files,assets]=await Promise.all([listFolder(s.reg),listFolder(s.arc)]),fresh=new Map(),errs=[],geoFiles=files.filter(x=>/\.(geojson|json)$/i.test(x.name));
 for(let [i,f] of geoFiles.entries()){try{driveState('busy',tr('Reading GeoJSON ','กำลังอ่าน GeoJSON ')+(i+1)+' / '+geoFiles.length);if(+f.size>50*1024**2)throw Error('GeoJSON > 50 MiB');let obj=await(await driveGet('files/'+f.id,{alt:'media',supportsAllDrives:'true'})).json();for(let rec of parseRecords(obj,f.name))mergeInto(fresh,rec)}catch(e){errs.push(f.name+': '+e.message)}}
 if(errs.length)throw Error('Incomplete refresh; prior registry retained: '+errs.join('; '));
 remote.clear();for(let [k,v] of fresh)remote.set(k,v);archive=assets;updated=now();connected=true;overlap=null;lastMatches=[];view=null;renderRegistry();
 let tiff=assets.filter(x=>/\.tiff?$/i.test(x.name)).length;
 driveState('ok','● '+tr('Connected · Update successful','เชื่อมต่อแล้ว · อัปเดตสำเร็จ')+' · '+new Date(updated).toLocaleString()+'\nRegistry: '+regName+' · '+geoFiles.length+' GeoJSON · '+remote.size+' '+tr('online jobs','งานออนไลน์')+'\nArchive: '+arcName+' · '+tiff+' GeoTIFF'+(!geoFiles.length?'\n'+tr('Registry is accessible but contains no GeoJSON files. Upload exported records directly into that folder, then click Update Coverage.','เข้าถึง Registry ได้ แต่ยังไม่มี GeoJSON ให้นำไฟล์ที่ส่งออกไปวางในโฟลเดอร์โดยตรง แล้วกดอัปเดตพื้นที่'):''));
 }catch(e){updated=null;problem(e.message+' · '+tr('Coverage is not confirmed current. Earlier records, if any, are stale.','ข้อมูลพื้นที่ยังไม่ยืนยันว่าล่าสุด รายการเดิมอาจไม่เป็นปัจจุบัน'));renderRegistry()}finally{busy=false;lockDrive(false)}
}
R('driveRefresh').onclick=R('catRefresh').onclick=refresh;
R('regFiles').onchange=async()=>{let errors=[];for(let f of R('regFiles').files){try{for(let rec of parseRecords(JSON.parse(await f.text()),f.name))mergeInto(local,rec)}catch(e){errors.push(f.name+': '+e.message)}}R('regFiles').value='';view=null;overlap=null;renderRegistry();msg('Local records: '+local.size+(errors.length?' · '+errors.join('; '):' · '+tr('Not an online refresh.','ไม่ใช่การอัปเดตออนไลน์')))};
function props(validate=true){let job=R('regJob').value.trim(),scene=R('regScene').value.trim(),d=R('regDate').value;if(!job||!scene||!d)throw Error('Job ID, original scene ID and acquisition UTC required');let date=new Date(d+'Z');if(!Number.isFinite(+date))throw Error('Invalid UTC date');let status=R('regStatus').value;if(validate&&status==='QC Passed'&&!(quality?.status==='PASS'))throw Error('QC Passed requires assessed output with PASS');return {jobId:job,productId:job,sceneId:scene,acquisitionTime:date.toISOString(),satellite:R('regSatellite').value,srModel:R('regModel').value.trim(),status,archiveAsset:R('regAsset').value.trim(),metadataVerified:true,updatedAt:now(),...(quality?{qc:quality}: {})}}
function newJob(){R('regQuicklook').disabled=true;R('regJob').value='SR-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36));R('regScene').value='';R('regDate').value='';R('regAsset').value='';R('regStatus').value='Reserved';R('regSatellite').value='Other';R('regModel').value='';quality=null;overlap=null;lastMatches=[]}
function applyMetadata(p){R('regJob').value=p.jobId;R('regScene').value=p.sceneId;R('regDate').value=p.acquisitionTime?.slice(0,19)||'';R('regSatellite').value=p.satellite;R('regStatus').value='Reserved'}
function inferName(name){applyMetadata(cropMetadata(name,R('regJob').value,now()))}
async function loadCandidate(src,box,mask,q=null){candidate=null;scan=null;newJob();inferName(src.file.name);renderRegistry();scan=await scanValid(src,box,mask,true,v=>msg(tr('Scanning valid pixels: ','ตรวจพิกเซลที่มีข้อมูล: ')+Math.round(v*100)+'%'));candidate=makeFootprint(src,scan,{sourceFilename:src.file.name});quality=q;if(q){R('regStatus').value=q.status==='PASS'?'QC Passed':q.status==='FAIL'?'QC Failed':'Pending QC';R('regAsset').value=src.file.name}view=null;renderRegistry();msg(tr('Valid footprint ready. Verify original Scene ID and UTC before export.','สร้างขอบเขตแล้ว ตรวจสอบรหัสฉากและ UTC ก่อนส่งออก'))}
async function cropAction(toMap){
 if(exporting||!r||!baseCanvas||!r.im)return;
 if(R('cropGeo').disabled)return;
 const src=r,box=coords(),kind=R('cropShape').value,mask=kind!=='rect'&&R('maskMode').value==='mask'?JSON.parse(JSON.stringify(shape)):null,key=JSON.stringify([box,mask]);
 const say=s=>R('cropMsg').textContent=s;
 try{
 exporting=true;R('cropGeo').disabled=R('cropMap').disabled=R('exportCrop').disabled=R('cropFile').disabled=true;R('cropProgress').hidden=false;R('cropProgress').value=0;
 let cached=cropCache;
 if(!cached||cached.src!==src||cached.key!==key){
  say(tr('Scanning valid pixels (excluding explicit NoData)…','กำลังนับพิกเซลที่มีข้อมูล (ไม่รวม NoData)…'));
  const job='SR-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2));
  const metadata={...cropMetadata(src.file.name,job,now()),cropMode:mask?'mask':'bounds',cropPixelWindow:box};
  const stats=await scanValid(src,box,mask,true,v=>{R('cropProgress').value=v;say(tr('Scanning valid pixels: ','ตรวจพิกเซลที่มีข้อมูล: ')+Math.round(v*100)+'%')});
  cached=cropCache={src,key,metadata,stats,footprint:makeFootprint(src,stats,metadata)};
 }
 const info=num(cached.stats.pixels)+' px · '+num(cached.stats.areaKm2)+' km²';
 if(toMap){newJob();applyMetadata(cached.metadata);scan=cached.stats;candidate=cached.footprint;view=null;go('registry');renderRegistry();msg(tr('Crop ready. Verify scene ID and acquisition UTC before registration.','ขอบเขตพร้อมแล้ว ตรวจรหัสฉากและเวลาถ่าย UTC ก่อนลงทะเบียน'))}
 else {const stem=src.file.name.replace(/\.[^.]+$/,'');jsonDownload(cached.footprint,stem+'_valid_'+cached.metadata.jobId.slice(-12));say(tr('GeoJSON downloaded · ','ดาวน์โหลด GeoJSON แล้ว · ')+info+'\n'+tr('Metadata inferred from filename; verify before shared registration. NoData excluded.','Metadata อ้างอิงจากชื่อไฟล์ ตรวจสอบก่อนลงทะเบียนส่วนกลาง ไม่รวม NoData'))}
 }catch(e){say('⚠ '+e.message)}finally{exporting=false;R('cropFile').disabled=false;R('cropProgress').hidden=true;draw()}
}
R('cropMap').onclick=()=>cropAction(true);R('cropGeo').onclick=()=>cropAction(false);
R('qcPublish').onclick=async()=>{try{let row=rows[current],file=row&&reportFiles.get(row);if(!file)throw Error('Select assessed image row first');go('registry');let src=await openRaster(file);try{let q={status:row.status,passed:row.passed,values:row.values,thresholds:row.settings.thresholds,required:row.settings.required,method:row.method,processedAt:now()};await loadCandidate(src,[0,0,src.w,src.h],null,q);try{let image=await createQuicklook(file,row);R('regQuicklook').onclick=async()=>download(await (await fetch(image)).blob(),R('regJob').value.replace(/[^\w.-]/g,'_')+'.jpg');R('regQuicklook').disabled=false}catch{}}finally{src.bitmap?.close()}}catch(e){msg(e.message)}};
function registryExport(register){try{if(!candidate||!scan)throw Error('Select crop or assessed output first');let p=props(),obj={type:'FeatureCollection',features:candidate.features.map(f=>({...f,properties:{...f.properties,...p}}))};jsonDownload(obj,p.jobId.replace(/[^\w.-]/g,'_'));if(register){for(let rec of parseRecords(obj,p.jobId))mergeInto(local,rec);renderRegistry()}msg(tr('GeoJSON exported. Place it in the shared registry Drive; refresh after upload.','ส่งออก GeoJSON แล้ว นำไปวางใน Drive ส่วนกลางแล้วกดอัปเดต'))}catch(e){msg(e.message)}}
R('regExport').onclick=()=>registryExport(false);R('regLocal').onclick=()=>registryExport(true);
function selectRec(rec){R('regQuicklook').disabled=true;R('regJob').value=rec.job;let p=rec.props;R('regScene').value=p.sceneId||'';R('regDate').value=p.acquisitionTime?.slice(0,19)||'';R('regSatellite').value=p.satellite||'Other';R('regModel').value=p.srModel||'';R('regStatus').value=colors[p.status]?p.status:'Reserved';R('regAsset').value=p.archiveAsset||'';quality=p.qc||null;candidate={type:'FeatureCollection',features:rec.features.map(f=>({...f,properties:p}))};scan={pixels:p.validPixels,areaKm2:p.validAreaKm2};overlap=null;lastMatches=[];renderRegistry()}
function filterRecs(prefix){let search=R(prefix+'Search').value.toLowerCase(),from=R(prefix+'From').value,to=R(prefix+'To').value;return all().filter(rec=>{let p=rec.props,date=String(p.acquisitionTime||'').slice(0,10);return (!search||[rec.job,p.sceneId,p.satellite].join(' ').toLowerCase().includes(search))&&(!from||date>=from)&&(!to||date&&date<=to)&&(prefix!=='reg'||!R('regFilter').value||p.status===R('regFilter').value)})}
function geoArea(rec){return Number.isFinite(rec.props.validAreaKm2)?rec.props.validAreaKm2:null}
function renderRegistry(){let records=all(),processed=records.filter(x=>['QC Passed','QC Failed','Pending QC'].includes(x.props.status)),passed=records.filter(x=>x.props.status==='QC Passed');const sum=a=>a.length&&!a.some(x=>geoArea(x)!==null)?'—':a.length?num(a.filter(x=>geoArea(x)!==null).reduce((s,x)=>s+geoArea(x),0))+' km² ('+a.filter(x=>geoArea(x)!==null).length+'/'+a.length+')':'0 km²';R('registryStats').innerHTML=stat(tr('Registered jobs','งานลงทะเบียน'),records.length)+stat(tr('Processed area sum','ผลรวมพื้นที่ SR'),sum(processed))+stat(tr('QC passed area sum','ผลรวมพื้นที่ผ่าน QC'),sum(passed),'pass')+stat(tr('Processing','กำลังประมวลผล'),records.filter(x=>x.props.status==='Processing').length);R('registryLegend').innerHTML=Object.entries(colors).map(([k,c])=>'<div><i style="background:'+c+'"></i>'+esc(k)+'</div>').join('')+'<div><i style="background:#43aaff"></i>Selected AOI</div><div><i style="background:#bd7bff"></i>Overlap</div>';
R('regRemaining').disabled=!overlap?.remaining;R('regSelected').textContent=(candidate?'Valid pixels: '+num(scan?.pixels)+'\nValid area: '+num(scan?.areaKm2)+' km²':'Choose crop or QC output / เลือกภาพ')+(overlap?'\n'+overlap.text:'')+(updated?'':'\n⚠ No confirmed current online refresh');let a=filterRecs('reg');R('regRows').innerHTML=a.map((rec,i)=>'<tr data-index="'+i+'" tabindex="0"><td>'+esc(rec.job)+'</td><td>'+esc(rec.props.sceneId||'—')+'</td><td>'+esc(rec.props.acquisitionTime||'—')+'</td><td>'+num(geoArea(rec))+'</td><td>'+esc(rec.props.status||'Unknown')+'</td></tr>').join('');R('regRows').querySelectorAll('tr').forEach(el=>{el.onclick=()=>selectRec(a[+el.dataset.index]);el.onkeydown=e=>{if(e.key==='Enter')el.click()}});drawMap(a);renderCatalog()}
for(let k of ['regJob','regScene','regDate','regSatellite','regModel'])R(k).addEventListener('input',()=>{overlap=null;lastMatches=[];renderRegistry()});
for(let k of ['regSearch','regFrom','regTo','regFilter','catSearch','catFrom','catTo','catQC'])R(k).oninput=()=>renderRegistry();
R('regOverlap').onclick=async()=>{try{if(!candidate)throw Error('Select an AOI first');let p=props(false),matches=all().filter(x=>x.job!==p.jobId&&x.props.sceneId&&x.props.sceneId===p.sceneId&&x.props.acquisitionTime&&Date.parse(x.props.acquisitionTime)===Date.parse(p.acquisitionTime)&&x.props.satellite===p.satellite);lastMatches=[];overlap=null;let processed=matches.filter(x=>['QC Passed','QC Failed','Pending QC'].includes(x.props.status)),pending=matches.filter(x=>['Reserved','Processing'].includes(x.props.status));if(!matches.length){overlap={text:'No matching scene/time in loaded records. Not proof of no prior SR.'};renderRegistry();return}msg('Calculating spatial intersection…');await loadScript('https://cdn.jsdelivr.net/npm/@turf/turf@7.2.0/turf.min.js',()=>window.turf?.union);let union=fs=>fs.length===1?fs[0]:fs.length?turf.union(turf.featureCollection(fs)):null, selected=union(candidate.features);if(!selected)throw Error('Invalid selected geometry');let base=turf.area(selected),hits=[],pendingHits=[];for(let rec of matches){let u=union(rec.features),inter=u&&turf.intersect(turf.featureCollection([selected,u]));if(inter){lastMatches.push(rec.job);if(processed.includes(rec))hits.push(inter);else if(pending.includes(rec))pendingHits.push(inter)}}let u=union(hits),pu=union(pendingHits),remaining=u?turf.difference(turf.featureCollection([selected,u])):selected,ratio=u?turf.area(u)/base:0,pr=pu?turf.area(pu)/base:0,area=Number.isFinite(scan.areaKm2)?scan.areaKm2*ratio:null;overlap={feature:u,remaining,text:'Previously processed: '+num(area)+' km² ('+(ratio*100).toFixed(2)+'%)\nRemaining: '+num(Number.isFinite(area)?scan.areaKm2-area:null)+' km²\nReserved/processing overlap: '+(pr*100).toFixed(2)+'%\nGeodesic polygon ratio applied to valid grid area; review model/version.'};renderRegistry();msg(tr('Overlap calculated for loaded same-scene records.','ตรวจซ้ำจากข้อมูลฉากเดียวกันที่โหลดแล้ว'))}catch(e){msg(e.message)}};
R('regRemaining').onclick=()=>{if(overlap?.remaining){jsonDownload({...overlap.remaining,properties:{sceneId:R('regScene').value,acquisitionTime:R('regDate').value+'Z',note:'Remaining AOI after processed footprints; review before cropping. Not a product registration.'}},'remaining_aoi')}};
R('regExisting').onclick=()=>{R('catQC').value='all';R('catSearch').value=R('regScene').value;go('catalog');renderCatalog()};
function assetFor(rec){let s=rec.props.archiveAsset;if(!s)return null;let id=idFrom(String(s)),byId=archive.find(x=>x.id===id&&/\.tiff?$/i.test(x.name)),byName=archive.filter(x=>x.name===s&&/\.tiff?$/i.test(x.name));return byId||(byName.length===1?byName[0]:null)}
function renderCatalog(){let a=filterRecs('cat').filter(rec=>R('catQC').value==='all'||rec.props.status==='QC Passed'&&rec.props.qc?.passed===3&&rec.props.qc?.status==='PASS');R('catStatus').textContent=a.length+' '+tr('records · Download requires archive access; unique exact filename or Drive file ID.','รายการ · ดาวน์โหลดตามสิทธิ์ ต้องใช้ชื่อไฟล์ไม่ซ้ำหรือ Drive file ID');let el=R('catalogGrid');el.replaceChildren();for(let rec of a){let p=rec.props,asset=assetFor(rec),card=document.createElement('article');card.className='catalog-card';let title=document.createElement('h3');title.textContent=rec.job;card.append(title);let thumb=archive.find(x=>x.name===rec.job+'.jpg'||x.name===rec.job+'.png');if(thumb&&token){let preview=document.createElement('button');preview.className='secondary';preview.textContent=tr('Load quicklook','โหลดภาพย่อ');preview.onclick=async()=>{try{let response=await driveGet('files/'+thumb.id,{alt:'media',supportsAllDrives:'true'}),blob=await response.blob();if(!/^image\/(jpeg|png)$/.test(blob.type))throw Error('Invalid quicklook image');let im=document.createElement('img'),url=URL.createObjectURL(blob);im.onload=im.onerror=()=>URL.revokeObjectURL(url);im.src=url;im.alt='Product quicklook';preview.replaceWith(im)}catch(e){preview.textContent=e.message}};card.append(preview)}let detail=document.createElement('p');detail.textContent=[p.satellite,p.acquisitionTime,p.sceneId,'Valid area: '+num(p.validAreaKm2)+' km²','QC: '+(p.qc?.status||p.status||'—')+' ('+(p.qc?.passed??'—')+'/3)',p.qc?.values?'NIQE / BRISQUE / PIQE: '+p.qc.values.map(fmt).join(' / '):'',asset?asset.name:'Archive file not linked'].filter(Boolean).join('\n');detail.style.whiteSpace='pre-wrap';card.append(detail);let actions=document.createElement('div');actions.className='actions';function btn(t,fn){let b=document.createElement('button');b.className='secondary';b.textContent=t;b.onclick=fn;actions.append(b)}btn(tr('Show on map','ดูบนแผนที่'),()=>{go('registry');selectRec(rec);view=null;renderRegistry()});btn('GeoJSON',()=>jsonDownload({type:'FeatureCollection',features:rec.features.map(f=>({...f,properties:p}))},rec.job.replace(/[^\w.-]/g,'_')));if(asset&&asset.capabilities?.canDownload!==false){btn(tr('Download SR','ดาวน์โหลด SR'),()=>window.open('https://drive.google.com/uc?export=download&id='+encodeURIComponent(asset.id),'_blank','noopener'));btn(tr('Preview in Drive','ดูภาพใน Drive'),()=>window.open('https://drive.google.com/file/d/'+encodeURIComponent(asset.id)+'/view','_blank','noopener'))}card.append(actions);el.append(card)}}
// Offline Natural Earth country boundaries + locator. Optional OSM tiles only on explicit opt-in.
const M=R('registryMap'),ns='http://www.w3.org/2000/svg',svgEl=(tag,atts)=>{let el=document.createElementNS(ns,tag);for(let [k,v] of Object.entries(atts))el.setAttribute(k,v);return el},world=p=>[(p[0]+180)/360,(1-Math.asinh(Math.tan(Math.max(-85.05112878,Math.min(85.05112878,p[1]))*Math.PI/180))/Math.PI)/2];
const mapH=()=>Math.max(250,1000*(M.clientHeight||620)/(M.clientWidth||805)),ratio=()=>mapH()/1000,lonLat=([x,y])=>[x*360-180,180/Math.PI*Math.atan(Math.sinh(Math.PI*(1-2*y)))];
function rings(f){return f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates}
function bounds(features){let x=Infinity,y=Infinity,X=-Infinity,Y=-Infinity;for(let f of features)for(let poly of rings(f))for(let ring of poly)for(let p of ring){let [u,v]=world(p);x=Math.min(x,u);y=Math.min(y,v);X=Math.max(X,u);Y=Math.max(Y,v)}return Number.isFinite(x)?[x,y,X,Y]:null}
function fitBounds(b,min=.025){if(!b)return worldView();let [x,y,X,Y]=b,hRatio=ratio(),w=Math.max(min,(X-x)*1.25,(Y-y)*1.25/hRatio),h=w*hRatio;return {x:(x+X-w)/2,y:(y+Y-h)/2,w,h}}
function worldView(){let w=Math.max(1.04,1.04/ratio()),h=w*ratio();return {x:(1-w)/2,y:(1-h)/2,w,h}}
function fit(a){return fitBounds(bounds([...a.flatMap(z=>z.features),...(candidate?.features||[])]))}
function drawMap(records=filterRecs('reg')){
 if(!view)view=fit(records);
 const H=mapH(),h2=view.w*H/1000;if(Math.abs(h2-view.h)>1e-10){view={...view,y:view.y+(view.h-h2)/2,h:h2}}
 const {x,y,w,h}=view,svg=svgEl('svg',{viewBox:'0 0 1000 '+H,preserveAspectRatio:'xMidYMid meet',role:'img','aria-label':tr('SR coverage world map','แผนที่โลกแสดงพื้นที่ SR')});
 const P=(u,v)=>[(u-x)/w*1000,(v-y)/h*H],project=p=>P(...world(p)),visible=(u,v,pad=0)=>u>=x-pad&&u<=x+w+pad&&v>=y-pad&&v<=y+h+pad;
 M.replaceChildren(svg);svg.append(svgEl('rect',{width:1000,height:H,fill:'#112d40'}));
 const land=svgEl('g',{transform:'translate('+(-x/w*1000)+' '+(-y/h*H)+') scale('+(1000/(w*100000))+' '+(H/(h*100000))+')'});
 for(let [name,b,d] of WORLD_BASEMAP)if(b[2]>=x&&b[0]<=x+w&&b[3]>=y&&b[1]<=y+h)land.append(svgEl('path',{d,fill:'#294b53',stroke:'#6e929d','stroke-width':'.8','vector-effect':'non-scaling-stroke','fill-rule':'evenodd'}));
 svg.append(land);
 // Geographic grid: real latitude/longitude intervals, not a decorative grid.
 const step=[.0001,.001,.01,.1,.5,1,2,5,10,20,30,60].find(s=>s>=w*360/7)||60;
 let [lon0,lat1]=lonLat([x,y]),[lon1,lat0]=lonLat([x+w,y+h]);
 const grid=svgEl('g',{stroke:'#597d8d','stroke-opacity':.26,'stroke-width':.7});
 for(let l=Math.max(-180,Math.ceil(lon0/step)*step);l<=Math.min(lon1,180)+1e-8;l+=step){let [px]=project([l,0]);grid.append(svgEl('path',{d:'M '+px+' 0 V'+H}))}
 for(let l=Math.max(-85,Math.ceil(lat0/step)*step);l<=Math.min(lat1,85)+1e-8;l+=step){let [,py]=project([0,l]);grid.append(svgEl('path',{d:'M0 '+py+' H1000'}))}
 svg.append(grid);
 if(tiles){let z=Math.max(0,Math.min(19,Math.ceil(Math.log2(1000/(256*w))))),n=2**z;for(let i=Math.max(0,Math.floor(x*n));i<=Math.min(n-1,Math.floor((x+w)*n));i++)for(let j=Math.max(0,Math.floor(y*n));j<=Math.min(n-1,Math.floor((y+h)*n));j++){let im=svgEl('image',{x:(i/n-x)/w*1000,y:(j/n-y)/h*H,width:1000/(n*w)+.15,height:H/(n*h)+.15,href:'https://tile.openstreetmap.org/'+z+'/'+i+'/'+j+'.png'});svg.append(im)}}
 else{
  let used=[];
  function label(name,u,v,city=false){if(!visible(u,v))return;let [px,py]=P(u,v),len=name.length*(city?6:7);if(used.some(([a,b,c])=>Math.abs(a-px)<(c+len)/2+8&&Math.abs(b-py)<19)||px<30||px>970||py<16||py>H-30)return;used.push([px,py,len]);if(city)svg.append(svgEl('circle',{cx:px,cy:py,r:2.1,fill:'#c5d5db'}));let t=svgEl('text',{x:px,y:py+(city?-6:0),fill:city?'#d1dfe5':'#e5eeeb','font-size':city?12:14,'text-anchor':'middle','paint-order':'stroke',stroke:'#152e3c','stroke-width':3,'stroke-linejoin':'round','pointer-events':'none'});t.textContent=name;svg.append(t)}
  for(let [name,b,d,pos,rank] of [...WORLD_BASEMAP].sort((a,b)=>a[4]-b[4]))if(w<.4||rank<=2)label(name,...pos);
  if(w<.22)for(let [name,u,v,rank,pop] of WORLD_PLACES)if(w<.08||rank<=3||pop>=1000000)label(name,u,v,true);
 }
 function add(features,color,click,selected=false){
  if(!features.length)return;let b=bounds(features);if(!b||b[2]<x||b[0]>x+w||b[3]<y||b[1]>y+h)return;
  let d=features.map(f=>rings(f).map(poly=>poly.map(ring=>ring.map((p,i)=>(i?'L':'M')+project(p).map(a=>a.toFixed(3)).join(' ')).join(' ')+' Z').join(' ')).join(' ')).join(' ');
  let path=svgEl('path',{d,fill:color,'fill-opacity':selected?.20:.28,stroke:color,'stroke-width':selected?2.5:1,'fill-rule':'evenodd'});
  function attach(el){if(click){el.style.cursor='pointer';el.addEventListener('click',e=>{e.stopPropagation();if(!dragging?.moved)click()})}else el.style.pointerEvents='none'}
  attach(path);svg.append(path);
  if(Math.max((b[2]-b[0])/w*1000,(b[3]-b[1])/h*H)<14){
   let [cx,cy]=P((b[0]+b[2])/2,(b[1]+b[3])/2);
   let marker=svgEl('g',{});marker.append(svgEl('circle',{cx,cy,r:selected?8:5,fill:color,stroke:'#0b2030','stroke-width':2}));if(selected)marker.append(svgEl('circle',{cx,cy,r:14,fill:'none',stroke:color,'stroke-width':1.5,'stroke-dasharray':'3 3'}));let title=svgEl('title',{});title.textContent=tr('Location marker (not area scale)','หมุดตำแหน่ง (ไม่ใช่ขนาดพื้นที่)');marker.append(title);attach(marker);svg.append(marker);
  }
 }
 for(let rec of records)add(rec.features,colors[rec.props.status]||'#92a1b2',()=>selectRec(rec));add(candidate?.features||[],'#43aaff',null,true);if(overlap?.feature)add([overlap.feature],'#bd7bff',null,true);
 // World locator remains meaningful at native-pixel zoom.
 if(w<.75){
  let iw=156,ih=156,ix=1000-iw-12,iy=12,g=svgEl('g',{'pointer-events':'none'});
  g.append(svgEl('rect',{x:ix,y:iy,width:iw,height:ih,rx:5,fill:'#0d2636',stroke:'#86a4ae','stroke-width':'1'}));
  let clip=svgEl('clipPath',{id:'locatorClip'});clip.append(svgEl('rect',{x:ix,y:iy,width:iw,height:ih,rx:5}));svg.append(clip);
  let countries=svgEl('g',{transform:'translate('+ix+' '+iy+') scale('+(iw/100000)+')'});
  for(let [,b,d] of WORLD_BASEMAP)countries.append(svgEl('path',{d,fill:'#41656a',stroke:'#65898f','stroke-width':'.35','vector-effect':'non-scaling-stroke','fill-rule':'evenodd'}));g.append(countries);
  let b=bounds(candidate?.features||[])||[x,y,x+w,y+h],cx=ix+iw*Math.max(0,Math.min(1,(b[0]+b[2])/2)),cy=iy+ih*Math.max(0,Math.min(1,(b[1]+b[3])/2));
  g.append(svgEl('circle',{cx,cy,r:5,fill:'#43aaff',stroke:'white','stroke-width':1.4}));
  g.setAttribute('clip-path','url(#locatorClip)');svg.append(g);
 }
 let [lon,lat]=lonLat([x+w/2,y+h/2]),caption=svgEl('text',{x:12,y:H-12,fill:'#e4eff5','font-size':13,'paint-order':'stroke',stroke:'#0b2030','stroke-width':4,'pointer-events':'none'});
 caption.textContent=(tiles?'© OpenStreetMap contributors':'Natural Earth · 1:110m · WGS84')+' | '+Math.abs(lat).toFixed(4)+'°'+(lat<0?'S':'N')+' '+Math.abs(lon).toFixed(4)+'°'+(lon<0?'W':'E');svg.append(caption);
 if(tiles){let a=document.createElement('a');a.href='https://www.openstreetmap.org/copyright';a.target='_blank';a.rel='noopener';a.textContent='© OpenStreetMap contributors';a.style.cssText='position:absolute;bottom:4px;right:5px;background:#fff;color:#123;padding:3px;font-size:11px';M.append(a)}
 R('mapAOI').disabled=!candidate;
}
function zoom(f){if(!view)return;let w=Math.min(Math.max(1.04,1.04/ratio()),Math.max(1e-7,view.w*f)),h=w*ratio();view={x:view.x+(view.w-w)/2,y:view.y+(view.h-h)/2,w,h};drawMap()}
R('mapPlus').onclick=()=>zoom(.7);R('mapMinus').onclick=()=>zoom(1.4);R('fitRegistry').onclick=()=>{view=null;drawMap()};R('mapWorld').onclick=()=>{view=worldView();drawMap()};R('mapAOI').onclick=()=>{if(candidate){view=fitBounds(bounds(candidate.features),1e-7);drawMap()}};
R('mapFull').onclick=()=>{let p=M.parentElement;if(document.fullscreenElement)document.exitFullscreen();else p.requestFullscreen?.()};
R('mapTiles').onclick=()=>{tiles=!tiles;R('mapTiles').dataset.en=tiles?'Disable online street map':'Enable online street map';R('mapTiles').dataset.th=tiles?'ปิดแผนที่ถนนออนไลน์':'เปิดแผนที่ถนนออนไลน์';R('mapTiles').textContent=tr(R('mapTiles').dataset.en,R('mapTiles').dataset.th);drawMap()};
M.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY>0?1.15:.87)},{passive:false});
let frame=0;
M.onpointerdown=e=>{if(e.button!==0)return;dragging={x:e.clientX,y:e.clientY,view:{...view},moved:false}};
M.onpointermove=e=>{if(!dragging||!e.buttons)return;let dx=e.clientX-dragging.x,dy=e.clientY-dragging.y;if(Math.abs(dx)+Math.abs(dy)<5&&!dragging.moved)return;dragging.moved=true;view={...dragging.view,x:dragging.view.x-dx/M.clientWidth*dragging.view.w,y:dragging.view.y-dy/M.clientHeight*dragging.view.h};if(!frame)frame=requestAnimationFrame(()=>{frame=0;drawMap()})};
M.onpointerup=()=>setTimeout(()=>dragging=null,0);M.onpointerleave=()=>dragging=null;
if(window.ResizeObserver)new ResizeObserver(()=>{if(M.clientWidth&&M.clientHeight)drawMap()}).observe(M);
R('lang').addEventListener('change',renderRegistry);
document.querySelector('.tab[data-tab=registry]').addEventListener('click',()=>{if(!candidate&&!all().length)view=null;renderRegistry();if(location.protocol!=='file:'&&validClientId(settings().client))preloadSDK().catch(()=>{})});
document.querySelector('.tab[data-tab=catalog]').addEventListener('click',renderCatalog);
newJob();renderRegistry();
R('driveSetup').open=true;
driveState('idle',tr('Not connected. Shared folders and client ID are prefilled for new users. Click Save & connect with your own authorized Google account, or import GeoJSON locally.','ยังไม่เชื่อมต่อ ผู้ใช้ใหม่มีค่าที่ตั้งไว้แล้ว กดบันทึกและเชื่อมต่อด้วยบัญชี Google ของตนเองที่ได้รับสิทธิ์ หรือนำเข้า GeoJSON ในเครื่อง'));
})();
