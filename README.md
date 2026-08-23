# แต้มไทย • My Thailand Map

WebApp สำหรับเลือกจังหวัดในประเทศไทยที่เคยไป แล้วแสดงผลเป็นแผนที่ลงสี พร้อมบันทึกเป็นภาพสำหรับ Facebook และ Instagram

## จุดเด่น

- จังหวัดครบ 77 จังหวัด แบ่งเป็น 6 ภูมิภาค
- ค้นหา เลือกทั้งภาค เลือกทั้งหมด และล้างรายการได้
- แผนที่ประเทศไทยลงสีรายจังหวัด พร้อม Tooltip
- เลือกโทนสีแผนที่ได้ 4 แบบ
- สรุปจำนวน เปอร์เซ็นต์ และความคืบหน้าแยกตามภาค
- บันทึกภาพ PNG ได้ทั้งสัดส่วน 4:5 และ 1:1
- แชร์ภาพผ่านเมนู Share ของโทรศัพท์ที่รองรับ
- บันทึกรายการจังหวัดไว้ใน Browser อัตโนมัติ
- Responsive สำหรับมือถือ แท็บเล็ต และคอมพิวเตอร์
- ไม่มี Backend และไม่เก็บข้อมูลบน Server

## วิธีนำขึ้น GitHub Pages

1. สร้าง Repository ใหม่ใน GitHub เช่น `taem-thai`
2. อัปโหลดไฟล์ทั้งหมดในโฟลเดอร์นี้ไว้ที่ระดับบนสุดของ Repository
3. ไปที่ `Settings` → `Pages`
4. ในหัวข้อ `Build and deployment` เลือก `Deploy from a branch`
5. เลือก Branch `main` และ Folder `/(root)` แล้วกด `Save`
6. รอประมาณ 1–3 นาที แล้วเปิดลิงก์ที่ GitHub แสดงให้

> สำคัญ: ไฟล์ `index.html` ต้องอยู่ที่ระดับบนสุดของ Repository ไม่ควรซ้อนอยู่ในโฟลเดอร์อีกชั้น

## โครงสร้างไฟล์

| ไฟล์ | หน้าที่ |
|---|---|
| `index.html` | โครงสร้างหน้า WebApp และข้อมูลสำหรับ Social Preview |
| `styles.css` | รูปแบบ สี ฟอนต์ และ Responsive Design |
| `app.js` | การเลือกจังหวัด แผนที่ การบันทึกภาพ และ Local Storage |
| `provinces.js` | รายชื่อจังหวัด การแบ่งภูมิภาค และชุดสี |
| `map-data.js` | เส้นขอบเขตแผนที่รายจังหวัด |
| `og.png` | ภาพตัวอย่างเมื่อนำลิงก์ไปแชร์ |
| `favicon.svg` | ไอคอนของเว็บไซต์ |

## การปรับแต่ง

- เปลี่ยนชื่อจังหวัดหรือกลุ่มภูมิภาคได้ใน `provinces.js`
- เปลี่ยนชุดสีได้ที่ `COLOR_PRESETS` ใน `provinces.js`
- เปลี่ยนข้อความหน้าเว็บได้ใน `index.html`
- ข้อมูลที่ผู้ใช้เลือกเก็บเฉพาะใน `localStorage` ของ Browser เครื่องนั้น

## การแบ่งภูมิภาค

โครงการนี้ใช้การแบ่ง 6 ภูมิภาคเพื่อช่วยให้ผู้ใช้ค้นหาจังหวัดได้ง่าย โดยจัดจังหวัดตากอยู่ภาคตะวันตก และจัดกลุ่มจังหวัดภาคเหนือตอนล่างไว้ในภาคกลาง สามารถแก้ไขค่า `region` ของแต่ละจังหวัดใน `provinces.js` ได้ตามมาตรฐานที่ต้องการ

## เครดิตแผนที่

Map geometry based on [MapSVG Thailand Map](https://mapsvg.com/maps/thailand), distributed through [@svg-maps/thailand](https://www.npmjs.com/package/@svg-maps/thailand), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). ดูรายละเอียดใน `THIRD_PARTY_NOTICES.md` และ `MAP_LICENSE.md`

## License

Source code: MIT License  
Map geometry: CC BY 4.0
