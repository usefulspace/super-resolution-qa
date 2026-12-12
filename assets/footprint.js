import {read} from './raster.js';
import {coverage} from './coverage.js';
import {shapeContains} from './shapes.js';
import {projectAOIPoint,supportedAOICRS} from './aoi.js';
// Validity: all data bands finite and not explicit NoData, alpha > 0.
// Zero without metadata remains valid. Count pixels once, independent of bands.
export function validRule(r){
 const extras=Array.from(r.fd?.ExtraSamples||[]),alpha=extras.findIndex(x=>x===1||x===2),ai=alpha<0?-1:r.n-extras.length+alpha;
 const nd=r.im?.getGDALNoData?.();
 if(r.fd?.GDAL_NODATA!==undefined&&(nd===undefined||Number.isNaN(nd)&&!/nan/i.test(String(r.fd.GDAL_NODATA))))throw Error('Unrecognized NoData');
 return (a,i)=>{for(let j=0;j<r.n;j++){const v=a[i*r.n+j];if(!Number.isFinite(v)|| (j===ai?v<=0:nd!==null&&nd!==undefined&&v===nd))return false}return true};
}
export async function scanValid(r,box=[0,0,r.w,r.h],shape=null,collect=false,progress=()=>{},windows=[]){
 const [x,y,w,h]=box;if(![x,y,w,h].every(Number.isInteger)||x<0||y<0||w<1||h<1||x+w>r.w||y+h>r.h)throw Error('Invalid pixel window');
 if(r.hasInternalMask)throw Error('Internal TIFF mask not supported; export an explicit NoData or alpha mask first');
 const c=coverage(r),ok=validRule(r),bands=Array.from({length:r.n},(_,i)=>i),step=Math.max(1,Math.min(64,Math.floor(2e6/(w*r.n))));
 let pixels=0,evaluated=0,rects=[],active=new Map(),overflow=false;
 for(let row=0;row<h;row+=step){
 const hh=Math.min(step,h-row),a=r.bitmap?await bitmapValidity(r,x,y+row,w,hh):await read(r,x,y+row,w,hh,bands);
 for(let j=0;j<hh;j++){
 const yy=y+row+j,next=new Map();let start=-1;
 for(let k=0;k<=w;k++){
 const xx=x+k,v=k<w&&(!shape||shapeContains(shape,xx+.5,yy+.5))&&(r.bitmap?a[j*w+k]>0:ok(a,j*w+k));
 if(v){pixels++;if(windows.length&&windows.some(s=>xx>=s.x&&xx<s.x+s.w&&yy>=s.y&&yy<s.y+s.h))evaluated++;if(start<0)start=xx}
 else if(start>=0){if(collect&&!overflow){let key=start+','+xx,rec=active.get(key)||[start,yy,xx,yy];rec[3]=yy+1;next.set(key,rec);if(!active.has(key))rects.push(rec);if(rects.length>20000){overflow=true;rects=[];next.clear()}}start=-1}
 }active=next;
 }progress((row+hh)/h);if(collect)await new Promise(z=>setTimeout(z,0));
 }
 return {pixels,gridPixels:w*h,noDataPixels:w*h-pixels,areaKm2:c.pixelAreaM2==null?null:pixels*c.pixelAreaM2/1e6,pixelAreaM2:c.pixelAreaM2,crs:c.crs,evaluatedValidPixels:windows.length?evaluated:null,rects,overflow};
}
async function bitmapValidity(r,x,y,w,h){const c=new OffscreenCanvas(w,h),ctx=c.getContext('2d');ctx.drawImage(r.bitmap,x,y,w,h,0,0,w,h);let a=ctx.getImageData(0,0,w,h).data,o=new Uint8Array(w*h);for(let i=0;i<o.length;i++)o[i]=a[i*4+3];return o}
export function pixelToLonLat(r,x,y){let f=r.fd||{},g=r.geo||{},code=g.ProjectedCSTypeGeoKey||g.GeographicTypeGeoKey;if(!supportedAOICRS(code))throw Error('Unsupported / missing CRS: WGS84, UTM WGS84 or Web Mercator required');let shift=g.GTRasterTypeGeoKey===2?.5:0;x-=shift;y-=shift;let t=f.ModelTransformation,s=f.ModelPixelScale,p=f.ModelTiepoint,xy;if(t?.length>=16)xy=[t[0]*x+t[1]*y+t[3],t[4]*x+t[5]*y+t[7]];else if(s?.length>=2&&p?.length>=6)xy=[p[3]+(x-p[0])*s[0],p[4]-(y-p[1])*s[1]];else throw Error('Missing affine georeferencing');return projectAOIPoint(xy,code,4326)}

// Give adjacent strips identical vertices before transforming them. Otherwise a long
// projected edge can curve slightly differently from shorter edges on the next row.
function stripBoundaries(rects) {
 const rows=new Map(),cols=new Map()
 function insert(map,k,x){
  if(!map.has(k))map.set(k,new Set())
  map.get(k).add(x)
 }
 for(const [x,y,X,Y] of rects)for(let h of [y,Y])for(let v of [x,X]){
  insert(rows,h,v);insert(cols,v,h)
 }
 for(const table of [rows,cols])for(const [k,points] of table)table.set(k,[...points].sort((a,b)=>a-b))
 function inside(arr,lo,hi){
  let i=0,r=arr.length
  while(i<r){let j=(i+r)>>>1;if(arr[j]<=lo)i=j+1;else r=j}
  let out=[]
  while(i<arr.length&&arr[i]<hi)out.push(arr[i++])
  return out
 }
 return ([x,y,X,Y])=>[
  [x,y],...inside(cols.get(x),y,Y).map(v=>[x,v]),
  [x,Y],...inside(rows.get(Y),x,X).map(u=>[u,Y]),
  [X,Y],...inside(cols.get(X),y,Y).reverse().map(v=>[X,v]),
  [X,y],...inside(rows.get(y),x,X).reverse().map(u=>[u,y]),[x,y]
 ]
}
export function makeFootprint(r,scan,props){
 if(scan.overflow)throw Error('Footprint exceeds 20,000 rectangles. Choose a smaller area or simplify in GIS. Pixel count is still exact.')
 if(!scan.rects.length)throw Error('No valid pixels')
 const boundary=stripBoundaries(scan.rects)
 const properties={...props,validPixels:scan.pixels,validAreaKm2:scan.areaKm2}
 return {type:'FeatureCollection',features:scan.rects.map(rect=>({
  type:'Feature',properties,geometry:{type:'Polygon',coordinates:[boundary(rect).map(p=>pixelToLonLat(r,...p))]}
 }))}
}
