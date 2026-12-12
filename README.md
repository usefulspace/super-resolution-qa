# THEOS SR Management Portal 5.1.0

GISTDA / RELIs • 12 ธันวาคม 2026

โปรแกรมเตรียมภาพ ตรวจสอบพื้นที่ก่อนทำ Super-Resolution (SR) ค้นหาผลิตภัณฑ์ และประเมินคุณภาพในเบราว์เซอร์ เปิดปุ่ม **?** เพื่ออ่านคู่มือไทยหรืออังกฤษและพิมพ์เป็น PDF การประมวลผล SR ยังทำในระบบของผู้ให้บริการแยกต่างหาก

## ชุดอัปเดตสำหรับ repository ที่ใช้รุ่น 5.0.2, 5.0.1, 5.0.0 หรือ 4.1.1

ZIP นี้ใช้กับ GitHub Actions เดิมชื่อ Deploy static portal ที่เผยแพร่จาก main ให้แตก ZIP เปิดโฟลเดอร์ที่มี index.html และเลือก **ทุกไฟล์กับทุกโฟลเดอร์ข้างใน** รวม assets, data และ tests อัปโหลดที่ root ของ repository เดิมแล้ว Commit ลง main พร้อมกันในครั้งเดียว คง workflow เดิมและ .nojekyll ไว้ ตรวจผลใน Actions เมื่อเสร็จให้เปิดเว็บเดิม กด Ctrl + Shift + R แล้วเปิดคู่มือเพื่อตรวจว่าเป็น 5.1.0

ไฟล์ HTML ในชุดนี้ใช้โฟลเดอร์ข้างเคียงร่วมด้วย สามารถทดสอบในเครื่องได้หลังแตก ZIP โดยเปิด index.html ใน Chrome หรือ Edge เปิดผ่าน HTTPS ที่ตั้งค่า OAuth เดิมเมื่อต้องการลงชื่อเข้า Drive ก่อนอัปเดตให้บันทึกข้อมูลที่ยังทำค้างอยู่ในแท็บและสำรอง repository เก่า

## รุ่น 5.1.0

- เปิด Prepare หรือ Coverage → Image footprints เพื่อสร้าง GeoJSON จากภาพเต็มโดยไม่ต้องตัด TIFF ก่อน เลือก Valid data · full scan และ After · SR output สำหรับภาพผลลัพธ์ กด Choose GeoTIFFs → Generate → GeoJSON รองรับหลายไฟล์โดยประมวลผลในเครื่องตามลำดับ ไฟล์ที่ผ่านจะรวมเป็น FeatureCollection ได้ ส่วน Fast bounds ใช้วางแผนเท่านั้น
- THEOS ตัดพิกเซลที่ DN = 0 ทุกแบนด์ข้อมูลรวมถึง NIR พร้อมกันโดยค่าเริ่มต้น ตัด Alpha ที่โปร่งใสและค่าที่ไม่เป็นจำนวนจำกัด ค่า NoData ที่กำหนดไว้เป็นค่าอื่นมีผลก่อน โดยตัดเมื่อพบในแบนด์ข้อมูลใดแบนด์หนึ่ง File tags only เก็บค่า 0 ที่ไม่ได้กำกับไว้
- ระบบสร้างขอบเขต WGS84 ตามขอบพิกเซล เก็บช่องว่างและเกาะแยกส่วน ใช้ได้กับ WGS84, UTM WGS84 และ Web Mercator ที่มีข้อมูลตำแหน่งถูกต้อง หากเกิน 160,000 ช่วงพิกเซลรวมแนวตั้งหรือ 600,000 จุดยอด หรือซับซ้อนเกินกำลัง ให้แบ่งพื้นที่ย่อย ระบบแสดงผลนับที่สแกนเสร็จได้แม้สร้างขอบเขตไม่ได้
- การอ่าน TIFF และ BigTIFF ทำทีละส่วน ความสามารถจริงขึ้นกับชนิดบล็อก การบีบอัด ความซับซ้อนและเครื่องที่ใช้ การสร้าง GeoJSON ไม่อยู่ใต้เพดาน 512 MiB ของการเขียน TIFF ในหน่วยความจำ หากส่งออกภาพตัดใหญ่กว่าเกณฑ์นั้น ให้บันทึกลงดิสก์โดยตรงใน Chrome หรือ Edge บนคอมพิวเตอร์ผ่าน HTTPS ขนาดใกล้ 4 GiB เปลี่ยนเป็น BigTIFF อัตโนมัติ ตรวจการรองรับกับ NaraSpace ก่อนส่ง
- ก่อนส่งงานใหม่ ใช้ Coverage ตรวจงานเดิม ตรวจไฟล์สุดท้ายและโควตาใน NaraSpace ด้วยตนเอง เมื่อได้ผลแล้วใช้ Compare, Quality และ Details อัปเดตสถานะด้วย Job ID เดิม ดูคู่มือสองภาษาได้ที่ปุ่ม ? → Open full user manual / Print
- ห้ามใช้จำนวนพื้นที่ใน Portal เป็นยอดตัดโควตาแทน NaraSpace ค่าจากกริดที่มีหน่วยเมตรคำนวณจากจำนวนพิกเซลที่ใช้ได้ ค่าบนแผนที่เป็นประมาณการ ผลรวมหลายภาพอาจซ้ำกัน

## รุ่น 5.0.2

เมื่อเปิดหรือโหลดหน้าเว็บใหม่ โปรแกรมจะเริ่มเป็นภาษาอังกฤษเสมอ แม้เบราว์เซอร์เคยบันทึกภาษาไทยจากรุ่นเดิม เลือก TH เพื่อใช้ภาษาไทยได้ตลอดการทำงานในหน้านั้น การสลับภาษาไม่กระทบภาษารายงาน ธีม หรือค่าการเชื่อมต่อ Drive

## แก้ไขในรุ่น 5.0.1

- **ก่อนเปิดเว็บใหม่** หากเห็น Linked in this session ให้เก็บ GeoJSON ที่ได้ตอนจับคู่ไฟล์และอัปโหลดเข้า Registry เพื่อใช้การจับคู่เดิมต่อ ระวังอย่าทับทะเบียนรวมของผู้อื่น
- แสดงตัวอย่างทั้งในรายการงานและรายการไฟล์ Archive ใช้ภาพย่อที่จับคู่ได้ หรือสร้างจาก TIFF ที่มีสิทธิ์ดาวน์โหลด เบราว์เซอร์จะขอข้อมูล TIFF อัตโนมัติไม่เกิน 6 MiB ต่อครั้ง ระบบประมวลผลคิวทีละสองรายการ
- ไฟล์ใหญ่ที่ไม่มีภาพย่อในตัวอาจแสดงเฉพาะกลางภาพ หากกดดูเต็มฉากจะอ่านทั้งไฟล์ตามขนาดที่ปุ่มระบุ รองรับการโหลดเต็มไฟล์ไม่เกิน 1 GiB สำหรับการสร้างภาพย่อ ฟังก์ชันดาวน์โหลดต้นฉบับยังแยกต่างหาก
- คลิกภาพเต็มฉากเพื่อบันทึกภาพย่อ ถ้าต้องการใช้ร่วมกับทีม ให้วาง JPG ชื่อเดียวกับ TIFF ขนาดไม่เกิน 5,000,000 ไบต์ใน Archive เช่น `scene_sr.jpg` สำหรับ `scene_sr.tif` แล้วกดอัปเดต ไม่มีการเขียนไฟล์บน Drive โดยอัตโนมัติ
- การแสดงภาพใช้การปรับคอนทราสต์เฉพาะหน้าจอ ค่าพิกเซลต้นฉบับและการตัดสิน QC ไม่เปลี่ยนแปลง

## ลำดับการทำงาน

1. **Prepare** เปิด GeoTIFF เลือกพื้นที่ด้วยกรอบ วงกลม รูปหลายเหลี่ยม หรือไฟล์ขอบเขต ดูพิกเซลที่มีข้อมูลจริงโดยส่งออก GeoJSON หรือเปิดหน้าตรวจพื้นที่ กริดเริ่มต้นอาจยังรวม NoData
2. **Coverage** เชื่อมต่อ Drive หรือนำเข้าทะเบียน GeoJSON ตรวจรหัสฉากต้นฉบับ ดาวเทียม และเวลาถ่าย UTC ให้ตรงกัน การเปิด AOI สำหรับวางแผนแยกจากการนำเข้าทะเบียนงาน สามารถวาดกรอบบนแผนที่ได้
3. **Catalog** ดูทุกงานหรือเปิดแท็บ Archive files เพื่อค้นหาไฟล์โดยตรง ถ้าชื่อซ้ำให้ตรวจไฟล์แล้วใช้ Link file จากนั้นส่งออก GeoJSON และอัปเดต Registry ด้วยตนเอง การจับคู่ที่ยังไม่อัปเดตมีผลเพียงในเซสชันปัจจุบัน
4. **Compare** ตรวจแนวภาพก่อนและหลัง SR ด้วยเส้นเลื่อน การซูมอ่านพิกเซลต้นฉบับในส่วนที่มองเห็น โปรแกรมยืดคอนทราสต์แยกกันและไม่มีการจัดแนวอัตโนมัติ ส่งออกภาพแสดงผลเป็น JPG หรือ PNG
5. **Quality assessment** เลือกผลิตภัณฑ์หลังทำ SR ตรวจผลและออกรายงานพร้อมภาพตัวอย่าง กำหนดเกณฑ์ก่อนตรวจ ค่าเริ่มต้น NIQE ≤ 5.5, BRISQUE ≤ 45, PIQE ≤ 40 ยอมรับเมื่อผ่านอย่างน้อย 2 ใน 3 ตัว เลือก Strict 3/3 ได้ หากคำนวณไม่ครบระบบแสดง ERROR

## การอ่านแผนที่

| สัญลักษณ์ | ความหมาย |
| --- | --- |
| ขอบฟ้าอมเขียว | ขอบเขตที่กำลังตรวจ |
| ลายเส้นม่วง | ทำ SR แล้ว รวมงานที่รอ QC หรือตรวจไม่ผ่าน ตรวจคุณภาพและรุ่นของโมเดลก่อนนำกลับมาใช้ |
| จุดสีเหลืองอำพัน | งานจองหรือกำลังประมวลผล เฉพาะส่วนที่ยังไม่รวมในสีม่วง |
| พื้นที่คงเหลือ | พื้นที่ที่เลือก หักผลรวมเชิงพื้นที่ของสองกลุ่มข้างต้น โดยนับส่วนที่ซ้อนกันเพียงครั้งเดียว |

โปรแกรมเปรียบเทียบเฉพาะงานของฉาก ดาวเทียม และเวลาถ่ายเดียวกัน การกรองรายการแสดงผลไม่เปลี่ยนผลตรวจซ้ำ ค่าจากรูปหลายเหลี่ยมเป็นการประมาณบนทรงกลม เทียบกับพื้นที่กริดจริงเมื่อมีข้อมูล ค่าที่แสดงใช้วางแผน การคิดโควตาเป็นไปตามระบบผู้ให้บริการ

หากมีแค่ขอบเขต ให้ส่งออก AOI ที่เหลือเพื่อวางแผน หากเปิดภาพต้นทางอยู่ ให้ลองส่งส่วนที่เหลือกลับหน้า Prepare ตรวจ Shape Mask และค่า NoData ก่อนส่ง TIFF การใช้ Bounding Rectangle อาจรวมส่วนที่ทำแล้วกลับเข้ามาอีก ตรวจว่าผู้ให้บริการรองรับ mask และหัก NoData ก่อนใช้จริง

## ทะเบียนและสิทธิ์

- คงค่าเริ่มต้น OAuth Web Client ID และโฟลเดอร์ Registry / Archive ของโครงการไว้ เบราว์เซอร์ที่เคยบันทึกค่าของตนเองจะใช้ค่าเดิม ตรวจในเมนู Drive ได้ ผู้ใช้แต่ละคนต้องได้รับสิทธิ์ OAuth และสิทธิ์เข้าถึงโฟลเดอร์ หากแอปยังอยู่ในโหมด Testing ให้ตรวจรายชื่อ Test users
- เว็บขอ scope `drive.readonly` ซึ่งอนุญาตให้อ่านไฟล์ที่บัญชีเข้าถึงได้กว้างกว่าสองโฟลเดอร์นี้ โปรแกรมอ่านทะเบียนและคลังตามการตั้งค่า เก็บ access token ในหน่วยความจำชั่วคราว ห้ามใส่ OAuth client secret, token, ภาพจริง หรือทะเบียนภายในลงใน repository สาธารณะ
- วาง GeoJSON ไว้ใน Registry และ GeoTIFF ใน Archive ชั้นแรก เก็บ job ID เดิมเมื่ออัปเดต ใช้ Drive file ID หรือชื่อไฟล์ที่ตรงกันและไม่ซ้ำ ตรวจ `updatedAt` และรักษาข้อมูลของงานอื่นเมื่อแก้ไฟล์หลายรายการ
- โปรแกรมไม่เขียนขึ้น Drive อัตโนมัติ อัปโหลดผลและทะเบียนด้วยตนเอง แล้วให้ผู้ใช้อัปเดตข้อมูลก่อนตัดสินใจ โดยเฉพาะเมื่อข้อมูลเกิน 15 นาที มีข้อผิดพลาด หรือใช้ทะเบียนจากเครื่อง การโหลดทะเบียนซ้ำจะอ่านเนื้อหาเฉพาะไฟล์ที่เปลี่ยนในเซสชัน การจองยังไม่มีระบบล็อกป้องกันการจองพร้อมกัน
- การดาวน์โหลดเป็นไปตามสิทธิ์บัญชี Google ถ้าเปิดดูได้แต่ดาวน์โหลดไม่ได้ ให้ตรวจบัญชีและข้อจำกัดกับเจ้าของไฟล์ คงการแชร์แบบจำกัดสิทธิ์ไว้
- แผนที่ Natural Earth เหมาะกับการดูภาพรวม ชั้นถนนออนไลน์เปิดตามสั่งและส่งตำแหน่งแผ่นแผนที่ให้ OpenStreetMap ควรปิดไว้เมื่อทำงานกับพื้นที่อ่อนไหว

## Developer build

Use Python 3.11 and modern Node.js (22 in CI) from the extracted project root. The two build steps use Python's standard library. No network fetch is required to package the included parameters.

```sh
python build_static.py
python build_single.py
node --check assets/app.js
node --test tests/*.test.js
```

The standalone build is written to `dist/index.html`. Edit source modules before rebuilding. The app and worker bundles are generated files. Keep the two bundled model files together. The v4.1.1 workflow calls `python fetch_data.py` to verify the supplied model and recreate the JSON copy from the bundled JS. Use `python fetch_data.py --refresh` only for an intentional developer refresh with NumPy and network access. Update the digest pin after reviewing any new model. Check provenance and rerun tests before distributing changed models. See `TEST_RESULTS_V5.md` for this release's test scope.

## Data and acknowledgements

- [NIQE pristine parameters](https://github.com/xinntao/EDVR/tree/master/basicsr/metrics) and [OpenCV BRISQUE LIVE model and ranges](https://github.com/opencv/opencv_contrib/tree/4.x/modules/quality/samples). The source URLs and SHA-256 values are recorded in `data/trained.json`. Browser implementations of these metrics and PIQE should be validated against the team's reference scenes before operational acceptance.
- [Natural Earth](https://github.com/nvkelso/natural-earth-vector/tree/v5.1.1/geojson) overview geography and populated places, public domain. Optional street tiles © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
- Polygon clipping uses polygon-clipping 0.15.7. See `assets/vendor/polygon-clipping-license.md`. Inter and Noto Sans Thai license files are in `assets/fonts/`.
- Includes the portal's local TIFF reader, map data, offline metrics and Thai/English manual. Browser memory and the source TIFF's compression, tiling and coordinate system affect compatibility. Unsupported data should be converted in desktop GIS first.

