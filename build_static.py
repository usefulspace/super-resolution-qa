"""Generate classic scripts for direct file:// opening; no npm or bundler required."""
from pathlib import Path
import re,json
p=Path('assets')
def join(names):
    output=[]
    for name in names:
        s=(p/name).read_text(encoding='utf-8')
        s=re.sub(r'^import\s+[^;]+;\s*$', '', s,flags=re.M)
        s=re.sub(r'\bexport\s+(?=(?:async\s+)?function\b|const\b)', '', s)
        output.append(s)
    return '\n'.join(output)
(p/'app.js').write_text("'use strict';\n"+join(['tiff.js','shapes.js','raster.js','viewer.js','models.js','coverage.js','quicklook.js','report.js','aoi.js','hints.js','settings.js','compare.js','footprint.js','main.js','registry-support.js','geometry.js','archive.js','icons.js','world-basemap.js','registry.js']),encoding='utf-8')
(p/'worker-bundle.js').write_text('window.QC_WORKER_SOURCE='+json.dumps("'use strict';\n"+join(['tiff.js','shapes.js','raster.js','metrics.js','coverage.js','aoi.js','footprint.js','qc.js','worker.js']))+';\n',encoding='utf-8')
poly=(p/'vendor/poly.js').read_text(encoding='utf-8')
area=poly+'\n'+join(['geometry.js'])+"\nself.onmessage=e=>{try{self.postMessage({value:planCoverage(e.data,self.polygonClipping)})}catch(err){self.postMessage({error:String(err.message||err)})}}"
(p/'area-worker.js').write_text('window.AREA_SOURCE='+json.dumps(area)+';\n',encoding='utf-8')
# The catalog worker receives only authorized image bytes.
preview=join(['tiff.js','viewer.js','catalog-preview.js','catalog-worker.js'])
with (p/'worker-bundle.js').open('a',encoding='utf-8') as f:
    f.write("window.CATALOG_WORKER_SOURCE="+json.dumps("'use strict';\n"+preview)+";\n")
