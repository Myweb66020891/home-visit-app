import { useState } from 'react';

function UserManual({ isAdmin }) {
  const [selectedTab, setSelectedTab] = useState('import_export');
  // หากไม่ใช่ Admin แต่แท็บที่เลือกเป็นแท็บของ Admin ให้แสดงหน้าแรก (Derived State)
  const activeTab = (!isAdmin && (selectedTab === 'admin' || selectedTab === 'schema')) ? 'import_export' : selectedTab;
  const setActiveTab = setSelectedTab;

  return (
    <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-gray-100 animate-fade-in max-w-6xl mx-auto">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8 border-b pb-6">
        <div>
          <div className="flex items-center gap-3">
            <span className="text-3xl">📖</span>
            <h1 className="text-2xl md:text-3xl font-black text-slate-800">คู่มือการใช้งานระบบ (Student Home Visit System)</h1>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            คู่มือการใช้งานฟังก์ชัน การนำเข้า-ส่งออกไฟล์ อธิบายแบบฟอร์มรายงาน{isAdmin ? ' และคู่มือพิเศษสำหรับผู้ดูแลระบบ (Admin)' : ''}
          </p>
        </div>
        <div className="flex items-center gap-2 bg-blue-50 text-blue-800 px-4 py-2 rounded-2xl text-xs font-bold border border-blue-100">
          <span>🏫 วิทยาลัยเทคนิคเพชรบูรณ์</span>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 mb-8 bg-slate-100 p-1.5 rounded-2xl">
        <button
          onClick={() => setActiveTab('import_export')}
          className={`flex-1 min-w-[150px] py-3 px-4 rounded-xl text-xs md:text-sm font-bold transition-all ${
            activeTab === 'import_export'
              ? 'bg-white text-blue-700 shadow-md transform scale-[1.02]'
              : 'text-slate-600 hover:bg-slate-200/60'
          }`}
        >
          📊 นำเข้า / ส่งออก (Import & Export)
        </button>

        <button
          onClick={() => setActiveTab('form')}
          className={`flex-1 min-w-[150px] py-3 px-4 rounded-xl text-xs md:text-sm font-bold transition-all ${
            activeTab === 'form'
              ? 'bg-white text-blue-700 shadow-md transform scale-[1.02]'
              : 'text-slate-600 hover:bg-slate-200/60'
          }`}
        >
          📝 แบบฟอร์มการเยี่ยมบ้าน
        </button>

        <button
          onClick={() => setActiveTab('dashboard_pdf')}
          className={`flex-1 min-w-[150px] py-3 px-4 rounded-xl text-xs md:text-sm font-bold transition-all ${
            activeTab === 'dashboard_pdf'
              ? 'bg-white text-blue-700 shadow-md transform scale-[1.02]'
              : 'text-slate-600 hover:bg-slate-200/60'
          }`}
        >
          📈 แดชบอร์ด & พิมพ์ PDF
        </button>

        {isAdmin && (
          <>
            <button
              onClick={() => setActiveTab('admin')}
              className={`flex-1 min-w-[150px] py-3 px-4 rounded-xl text-xs md:text-sm font-bold transition-all relative ${
                activeTab === 'admin'
                  ? 'bg-red-600 text-white shadow-md transform scale-[1.02]'
                  : 'text-red-700 hover:bg-red-50'
              }`}
            >
              👑 คู่มือพิเศษสำหรับ Admin
            </button>

            <button
              onClick={() => setActiveTab('schema')}
              className={`flex-1 min-w-[150px] py-3 px-4 rounded-xl text-xs md:text-sm font-bold transition-all ${
                activeTab === 'schema'
                  ? 'bg-white text-blue-700 shadow-md transform scale-[1.02]'
                  : 'text-slate-600 hover:bg-slate-200/60'
              }`}
            >
              📑 โครงสร้างระบบ & ฐานข้อมูล
            </button>
          </>
        )}
      </div>

      {/* Tab Content */}
      <div className="space-y-8 text-slate-700 text-sm leading-relaxed">
        
        {/* ================= TAB 1: IMPORT & EXPORT ================= */}
        {activeTab === 'import_export' && (
          <div className="space-y-6 animate-fade-in">
            
            {/* 1.1 Import Excel */}
            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200">
              <div className="flex items-center gap-3 mb-3">
                <span className="bg-emerald-600 text-white p-2 rounded-xl text-lg font-bold">📊</span>
                <h2 className="text-xl font-bold text-slate-800">1. การนำเข้าข้อมูลด้วยไฟล์ Excel / CSV (Import Excel)</h2>
              </div>
              <p className="mb-4 text-slate-600">
                ฟังก์ชันนำเข้าข้อมูลช่วยให้คุณครูสามารถอัปโหลดไฟล์รายชื่อนักเรียนจากระบบทะเบียนเข้าสู่ฐานข้อมูลการเยี่ยมบ้านได้พร้อมกันคราวละหลายรายการ โดยไม่ต้องกรอกทีละคน
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div className="bg-white p-4 rounded-xl border border-slate-200">
                  <h3 className="font-bold text-slate-800 text-sm mb-2 text-emerald-700">📁 นามสกุลไฟล์ที่รองรับ:</h3>
                  <ul className="list-disc list-inside text-xs space-y-1 text-slate-600">
                    <li><code className="bg-slate-100 px-1.5 py-0.5 rounded font-mono text-emerald-800 font-bold">.xlsx</code> (Microsoft Excel Workbook)</li>
                    <li><code className="bg-slate-100 px-1.5 py-0.5 rounded font-mono text-emerald-800 font-bold">.xls</code> (Excel 97-2003)</li>
                    <li><code className="bg-slate-100 px-1.5 py-0.5 rounded font-mono text-emerald-800 font-bold">.csv</code> (Comma Separated Values - UTF-8)</li>
                  </ul>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200">
                  <h3 className="font-bold text-slate-800 text-sm mb-2 text-blue-700">🧠 ระบบตรวจจับอัจฉริยะ (Smart Auto-detection):</h3>
                  <ul className="list-disc list-inside text-xs space-y-1 text-slate-600">
                    <li>ตรวจจับคอลัมน์ชื่อ-นามสกุล แม้อยู่ในตำแหน่งที่สลับกัน</li>
                    <li>ตรวจจับระดับชั้นเรียนจาก Regex อัตโนมัติ (เช่น ปวช.1/2, ปวส.2/1)</li>
                    <li>แยกแยะคำนำหน้า (นาย, นางสาว) ไม่ให้หลุดสลับช่อง</li>
                    <li>บันทึกรายชื่อเป็นสถานะ <span className="bg-orange-100 text-orange-700 px-2 py-0.5 rounded font-bold">🟠 รอแก้ไข</span> เพื่อให้ครูกดแก้ไขบันทึกผลการเยี่ยมบ้านต่อได้ทันที</li>
                  </ul>
                </div>
              </div>

              <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-200">
                <h3 className="font-bold text-emerald-900 mb-2">📋 โครงสร้างคอลัมน์ในไฟล์ Excel / CSV ที่ระบบอ่านข้อมูลได้แม่นยำที่สุด:</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left bg-white rounded-lg border border-emerald-100">
                    <thead className="bg-emerald-100 text-emerald-900 font-bold">
                      <tr>
                        <th className="p-2 border-b">ชื่อคอลัมน์ใน Excel</th>
                        <th className="p-2 border-b">คำค้นหาที่ระบบรองรับ (Keywords)</th>
                        <th className="p-2 border-b">ตัวอย่างข้อมูล</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-emerald-50 text-slate-700">
                      <tr>
                        <td className="p-2 font-bold text-slate-900">รหัสนักเรียน</td>
                        <td className="p-2"><code className="bg-slate-100 px-1 rounded">รหัสประจำตัว</code>, <code className="bg-slate-100 px-1 rounded">เลขประจำตัว</code></td>
                        <td className="p-2 font-mono">68219090018</td>
                      </tr>
                      <tr>
                        <td className="p-2 font-bold text-slate-900">ชื่อนักเรียน</td>
                        <td className="p-2"><code className="bg-slate-100 px-1 rounded">ชื่อ</code>, <code className="bg-slate-100 px-1 rounded">ชื่อ (ไทย)</code></td>
                        <td className="p-2">สุวรรณภูมิ</td>
                      </tr>
                      <tr>
                        <td className="p-2 font-bold text-slate-900">นามสกุลนักเรียน</td>
                        <td className="p-2"><code className="bg-slate-100 px-1 rounded">นามสกุล</code>, <code className="bg-slate-100 px-1 rounded">นามสกุล (ไทย)</code></td>
                        <td className="p-2">มาพุฒ</td>
                      </tr>
                      <tr>
                        <td className="p-2 font-bold text-slate-900">ระดับชั้น</td>
                        <td className="p-2"><code className="bg-slate-100 px-1 rounded">ระดับชั้น</code>, <code className="bg-slate-100 px-1 rounded">กลุ่มเรียน</code>, <code className="bg-slate-100 px-1 rounded">ชั้น</code></td>
                        <td className="p-2">ปวช.1/2</td>
                      </tr>
                      <tr>
                        <td className="p-2 font-bold text-slate-900">เบอร์โทรศัพท์นักเรียน</td>
                        <td className="p-2"><code className="bg-slate-100 px-1 rounded">โทรศัพท์</code>, <code className="bg-slate-100 px-1 rounded">เบอร์โทร</code></td>
                        <td className="p-2">0812345678</td>
                      </tr>
                      <tr>
                        <td className="p-2 font-bold text-slate-900">อีเมลนักเรียน</td>
                        <td className="p-2"><code className="bg-slate-100 px-1 rounded">อีเมล์</code>, <code className="bg-slate-100 px-1 rounded">อีเมล</code></td>
                        <td className="p-2">student@email.com</td>
                      </tr>
                      <tr>
                        <td className="p-2 font-bold text-slate-900">ข้อมูลผู้ปกครอง</td>
                        <td className="p-2"><code className="bg-slate-100 px-1 rounded">ชื่อผู้ปกครอง</code>, <code className="bg-slate-100 px-1 rounded">นามสกุลผู้ปกครอง</code>, <code className="bg-slate-100 px-1 rounded">เบอร์โทรผู้ปกครอง</code></td>
                        <td className="p-2">สมศักดิ์ มาพุฒ (0898765432)</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* 1.2 Export Excel */}
            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200">
              <div className="flex items-center gap-3 mb-3">
                <span className="bg-green-600 text-white p-2 rounded-xl text-lg font-bold">📥</span>
                <h2 className="text-xl font-bold text-slate-800">2. การส่งออกรายงานไฟล์ Excel ฉบับเต็ม (Export to Excel)</h2>
              </div>
              <p className="mb-4 text-slate-600">
                เมื่อกดปุ่ม <span className="bg-green-600 text-white px-2.5 py-1 rounded font-bold text-xs">📥 Export to Excel</span> ระบบจะทำการสร้างไฟล์ Microsoft Excel (<code className="bg-slate-200 px-1 rounded">.xlsx</code>) แท้ภาษาไทย 100% โดยสรุปข้อมูลแบบฟอร์มการเยี่ยมบ้านของนักเรียนทุกคนออกมารวม 50 คอลัมน์
              </p>

              <div className="bg-white p-5 rounded-xl border border-slate-200">
                <h3 className="font-bold text-slate-800 text-sm mb-3">📦 รายละเอียด 50 คอลัมน์ที่ถูก Export ออกมาในไฟล์ Excel:</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-xs">
                  <div className="bg-slate-50 p-2.5 rounded border border-slate-100">
                    <span className="font-bold text-blue-700 block mb-1">👤 ข้อมูลนักเรียน & ผู้ปกครอง:</span>
                    ลำดับ, สถานะการเยี่ยมบ้าน, เลขประจำตัวนักเรียน, ชื่อ, นามสกุล, ระดับชั้น, เบอร์โทร, อีเมล, ชื่อผู้ปกครอง, เบอร์โทรผู้ปกครอง, ความสัมพันธ์, อาชีพ, การศึกษา, เลขบัตรผู้ปกครอง
                  </div>
                  <div className="bg-slate-50 p-2.5 rounded border border-slate-100">
                    <span className="font-bold text-indigo-700 block mb-1">🏠 ครัวเรือน & สภาพบ้าน:</span>
                    สวัสดิการแห่งรัฐ, จำนวนสมาชิกในบ้าน, รายได้รวมสมาชิก (บาท), รายได้เฉลี่ยต่อคนต่อเดือน, อาศัยอยู่กับใคร, ความสัมพันธ์ในครอบครัว, เวลาที่ใช้ร่วมกัน, ประเภทบ้าน, สภาพบ้าน, ยานพาหนะ, ที่ดินเกษตร
                  </div>
                  <div className="bg-slate-50 p-2.5 rounded border border-slate-100">
                    <span className="font-bold text-rose-700 block mb-1">⚠️ ประเมินเสี่ยง & พิกัด GPS:</span>
                    งานพิเศษ, รายได้งานพิเศษ, เงินค่าขนม, ความต้องการต่อโรงเรียน, ความช่วยเหลือที่เคยได้รับ, ข้อกังวลผู้ปกครอง, ระยะทางไปโรงเรียน (กม.), เวลาเดินทาง, วิธีเดินทาง, งานบ้าน, งานอดิเรก, อินเทอร์เน็ต, อุปกรณ์สื่อสาร, ความเสี่ยง 6 ด้าน (สุขภาพ, สวัสดิการ, สารเสพติด, ความรุนแรง, เพศ, เกม), สถานะความเสี่ยงรวม, พิกัด GPS, ผู้ให้ข้อมูล, ครูผู้บันทึก
                  </div>
                </div>
                <p className="text-xs text-slate-400 mt-3 font-semibold">* หมายเหตุ: ไฟล์ภาพถ่ายประกอบการเยี่ยมบ้านจะไม่ถูกนำมาใส่ใน Excel เพื่อป้องกันไม่ให้ขนาดไฟล์ใหญ่เกินไป</p>
              </div>
            </div>

          </div>
        )}

        {/* ================= TAB 2: VISIT FORM GUIDE ================= */}
        {activeTab === 'form' && (
          <div className="space-y-6 animate-fade-in">
            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200">
              <h2 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
                <span>📝</span> คู่มือขั้นตอนการกรอกแบบบันทึกการเยี่ยมบ้าน (4 หน้าหลัก)
              </h2>
              <p className="text-slate-600 mb-6">
                แบบฟอร์มการเยี่ยมบ้านถูกออกแบบให้แบ่งเป็น 4 ขั้นตอนอย่างเป็นลำดับขั้นตอน เพื่อให้ครูผู้สอนบันทึกข้อมูลได้อย่างสะดวกรวดเร็วบนสมาร์ตโฟน แท็บเล็ต หรือคอมพิวเตอร์
              </p>

              <div className="space-y-4">
                {/* Step 1 */}
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                  <div className="flex items-center gap-2 text-blue-700 font-bold mb-2">
                    <span className="bg-blue-600 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs">1</span>
                    <h3>หน้า 1: ข้อมูลนักเรียน ผู้ปกครอง และสมาชิกในครัวเรือน</h3>
                  </div>
                  <ul className="list-disc list-inside text-xs text-slate-600 space-y-1.5 pl-2">
                    <li><strong className="text-slate-800">รูปถ่ายนักเรียน:</strong> แนบไฟล์รูปถ่ายติดบัตร/รูปประจำตัวนักเรียน เพื่อให้นำไปแสดงผลที่มุมขวาบนของรายงาน PDF หน้าแรก</li>
                    <li><strong className="text-slate-800">ข้อมูลพื้นฐาน:</strong> กรอกชื่อ นามสกุล ชั้นเรียน เลขประจำตัวนักเรียน เบอร์โทรศัพท์ และอีเมล</li>
                    <li><strong className="text-slate-800">ตารางสมาชิกในครัวเรือน (สูงสุด 10 คน):</strong> บันทึกอายุ ความสัมพันธ์ ความพิการ และรายได้จำแนก 5 ประเภท (ค่าจ้าง, เกษตร, ธุรกิจ, สวัสดิการ, อื่นๆ)</li>
                    <li><strong className="text-slate-800">ภาระพึ่งพิง:</strong> เช็กเลือกรายการภาระพึ่งพิง เช่น มีคนพิการ, ผู้สูงอายุเกิน 60 ปี, พ่อแม่เลี้ยงเดี่ยว, หรือมีคนว่างงาน</li>
                  </ul>
                </div>

                {/* Step 2 */}
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                  <div className="flex items-center gap-2 text-indigo-700 font-bold mb-2">
                    <span className="bg-indigo-600 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs">2</span>
                    <h3>หน้า 2: ความสัมพันธ์ ครอบครัว และสภาพที่อยู่อาศัย</h3>
                  </div>
                  <ul className="list-disc list-inside text-xs text-slate-600 space-y-1.5 pl-2">
                    <li><strong className="text-slate-800">ความสัมพันธ์ในครอบครัว:</strong> ประเมินระดับความสัมพันธ์ระหว่างนักเรียนกับบุคคลในบ้าน (เช่น อบอุ่น, ขัดแย้ง, เฉยชา)</li>
                    <li><strong className="text-slate-800">สภาพที่อยู่อาศัย:</strong> เลือกประเภทบ้าน (บ้านตนเอง, บ้านเช่า, หอพัก, วัด), สภาพบ้าน, ยานพาหนะ และที่ดินเกษตร</li>
                    <li><strong className="text-slate-800">งานพิเศษ & เบี้ยเลี้ยง:</strong> ระบุอาชีพงานพิเศษของนักเรียน รายได้จากงานพิเศษ และค่าขนมต่อวัน/เดือน</li>
                    <li><strong className="text-slate-800">ความต้องการของผู้ปกครอง:</strong> บันทึกความต้องการต่อโรงเรียน ความช่วยเหลือที่เคยได้รับ และข้อกังวลของผู้ปกครอง</li>
                  </ul>
                </div>

                {/* Step 3 */}
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                  <div className="flex items-center gap-2 text-amber-700 font-bold mb-2">
                    <span className="bg-amber-600 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs">3</span>
                    <h3>หน้า 3: การเดินทาง พฤติกรรมเสี่ยง และการประเมินคัดกรอง</h3>
                  </div>
                  <ul className="list-disc list-inside text-xs text-slate-600 space-y-1.5 pl-2">
                    <li><strong className="text-slate-800">การเดินทาง:</strong> บันทึกระยะทางไปโรงเรียน (กม.), เวลาเดินทาง (ชม./นาที) และวิธีเดินทาง (รถส่วนตัว, รถประจำทาง, เดิน)</li>
                    <li><strong className="text-slate-800">พฤติกรรม & การสื่อสาร:</strong> บันทึกงานบ้านที่รับผิดชอบ งานอดิเรก การเข้าถึงอินเทอร์เน็ต และอุปกรณ์สื่อสารที่ใช้</li>
                    <li><strong className="text-slate-800">แบบคัดกรองความเสี่ยง 6 ด้าน:</strong> ประเมินว่านักเรียนมีความเสี่ยงด้านใดบ้าง (สุขภาพ, สวัสดิการ, สารเสพติด, ความรุนแรง, เพศ, ติดเกม) เพื่อให้ระบบสรุปเป็นกลุ่มเฝ้าระวังบนแดชบอร์ด</li>
                  </ul>
                </div>

                {/* Step 4 */}
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                  <div className="flex items-center gap-2 text-emerald-700 font-bold mb-2">
                    <span className="bg-emerald-600 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs">4</span>
                    <h3>หน้า 4: ภาพถ่ายการเยี่ยมบ้าน และพิกัดตำแหน่ง GPS</h3>
                  </div>
                  <ul className="list-disc list-inside text-xs text-slate-600 space-y-1.5 pl-2">
                    <li><strong className="text-slate-800">📍 ปุ่มดึงพิกัดปัจจุบันอัตโนมัติ:</strong> กดปุ่มเพื่อดึงค่าละติจูด (Latitude) และลองจิจูด (Longitude) จาก GPS อุปกรณ์ขณะลงพื้นที่จริง</li>
                    <li><strong className="text-slate-800">🗺️ ดูตำแหน่งบน Google Maps:</strong> กดปุ่มเปิดดูตำแหน่งที่ตั้งบ้านบน Google Maps เพื่อตรวจสอบความถูกต้อง</li>
                    <li><strong className="text-slate-800">📷 รูปถ่ายบรรยากาศการเยี่ยมบ้าน:</strong> แนบรูปถ่ายตัวบ้านและบรรยากาศการเยี่ยมบ้านร่วมกับผู้ปกครองเพื่อบันทึกลงฐานข้อมูล</li>
                    <li><strong className="text-slate-800">💾 ปุ่มบันทึกข้อมูล:</strong> ยืนยันการบันทึกข้อมูลเข้าสู่ระบบ Supabase</li>
                  </ul>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* ================= TAB 3: DASHBOARD & PDF ================= */}
        {activeTab === 'dashboard_pdf' && (
          <div className="space-y-6 animate-fade-in">
            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200">
              <h2 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
                <span>📈</span> การใช้งานแดชบอร์ดและการพิมพ์รายงาน PDF
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Dashboard Guide */}
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                  <h3 className="font-bold text-slate-800 text-sm mb-3 text-blue-700 flex items-center gap-2">
                    <span>📊</span> ฟังก์ชันการค้นหาและคัดกรองบนแดชบอร์ด
                  </h3>
                  <ul className="list-disc list-inside text-xs text-slate-600 space-y-2">
                    <li><strong>การ์ดสรุปสถิติ 3 ช่อง:</strong> แสดงจำนวนนักเรียนที่เยี่ยมบ้านแล้วทั้งหมด, จำนวนนักเรียนกลุ่มเฝ้าระวัง/มีความเสี่ยง, และรายการข้อมูลใหม่ในวันนี้</li>
                    <li><strong>ช่องค้นหา (Search):</strong> ค้นหารายชื่อนักเรียน นามสกุล หรือรหัสนักเรียนได้แบบเรียลไทม์</li>
                    <li><strong>ตัวกรองระดับชั้น (Class Filter):</strong> เลือกกรองดูเฉพาะชั้นเรียนที่ต้องการ (เช่น ปวช.1/2, ปวส.2/1)</li>
                    <li><strong>ตัวกรองความเสี่ยง (Risk Filter):</strong> เลือกคัดกรองเฉพาะกลุ่มที่มีความเสี่ยงเพื่อวางแผนช่วยเหลือได้อย่างทันท่วงที</li>
                  </ul>
                </div>

                {/* PDF Guide */}
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                  <h3 className="font-bold text-slate-800 text-sm mb-3 text-purple-700 flex items-center gap-2">
                    <span>🖨️</span> การออกรายงานและพิมพ์เอกสาร PDF
                  </h3>
                  <ul className="list-disc list-inside text-xs text-slate-600 space-y-2">
                    <li><strong>ปุ่ม 🖨️ PDF:</strong> กดเพื่อเปิดหน้าต่างพรีวิวเอกสารรายงาน A4 จัดรูปเล่มมาตรฐาน 4-5 หน้า</li>
                    <li><strong>รูปถ่ายนักเรียนมุมขวาบน:</strong> รายงานหน้า 1 จะแสดงรูปถ่ายประจำตัวนักเรียนที่มุมขวาบนอย่างสวยงามเป็นระเบียบ</li>
                    <li><strong>การออกเอกสาร:</strong> ในหน้าต่างพรีวิว กดปุ่ม <span className="bg-blue-600 text-white px-2 py-0.5 rounded text-[11px] font-bold">🖨️ พิมพ์ / บันทึกเป็น PDF</span> เพื่อส่งพิมพ์ออกเครื่องพิมพ์ หรือเลือกจุดหมายปลายทางเป็น "Save as PDF" บนเบราว์เซอร์</li>
                    <li><strong>รายละเอียดเพิ่มเติม:</strong> กดปุ่ม <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[11px] font-bold">รายละเอียด</span> เพื่อเปิดดูข้อมูลฉบับเต็มบนหน้าจอพร้อมลิงก์ Google Maps</li>
                  </ul>
                </div>

              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 4: ADMIN GUIDE (SPECIAL) ================= */}
        {activeTab === 'admin' && isAdmin && (
          <div className="space-y-6 animate-fade-in">
            <div className="bg-rose-50/70 p-6 rounded-2xl border border-rose-200">
              
              <div className="flex items-center justify-between mb-4 border-b border-rose-200 pb-3">
                <div className="flex items-center gap-3">
                  <span className="bg-rose-600 text-white p-2 rounded-xl text-xl font-bold">👑</span>
                  <div>
                    <h2 className="text-xl font-bold text-rose-900">คู่มือพิเศษสำหรับผู้ดูแลระบบ (Admin Manual)</h2>
                    <p className="text-xs text-rose-700">อ้างอิงจากโครงงานวิจัย Student Home Visit Record System วิทยาลัยเทคนิคเพชรบูรณ์</p>
                  </div>
                </div>
                <span className="bg-rose-600 text-white text-xs px-3 py-1 rounded-full font-bold shadow-sm">ADMIN ONLY</span>
              </div>

              <p className="text-slate-700 text-xs mb-6 leading-relaxed">
                ผู้ดูแลระบบ (Admin) มีสิทธิ์สูงสุดในการควบคุม จัดการบัญชีผู้ใช้งานคุณครู ตรวจสอบความถูกต้องของข้อมูล อนุมัติสิทธิ์การเข้าใช้งาน และเข้าถึงเครื่องมือพิเศษสำหรับผู้บริหารสถานศึกษา ตามกรอบโครงงานวิจัยบทที่ 3 (วิธีดำเนินการ) และบทที่ 5 (การอภิปรายผล)
              </p>

              {/* Admin Tools Overview */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                
                <div className="bg-white p-5 rounded-xl border border-rose-200 shadow-sm">
                  <h3 className="font-bold text-rose-800 text-sm mb-3 flex items-center gap-2">
                    <span>⚙️</span> 1. หน้าจัดการผู้ใช้งานระบบ (Admin Panel)
                  </h3>
                  <ul className="space-y-2 text-xs text-slate-600">
                    <li className="flex items-start gap-2">
                      <span className="font-bold text-orange-600 min-w-[90px]">⏳ การอนุมัติสิทธิ์:</span>
                      <span>เมื่อคุณครูลงทะเบียนใหม่ บัญชีจะอยู่ในสถานะ <code className="bg-orange-50 text-orange-700 px-1 rounded border border-orange-200">is_approved = false</code> (รออนุมัติ) Admin ต้องมากดปุ่ม <span className="text-green-700 font-bold">✅ อนุมัติแล้ว</span> เพื่ออนุญาตให้เข้าใช้งานระบบ</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="font-bold text-indigo-600 min-w-[90px]">👑 กำหนด Role:</span>
                      <span>สลับสิทธิ์ระหว่าง <code className="bg-blue-50 text-blue-700 px-1 rounded">Teacher</code> (ครูผู้สอน) และ <code className="bg-red-50 text-red-700 px-1 rounded">Admin</code> (ผู้ดูแลระบบ)</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="font-bold text-blue-600 min-w-[90px]">🔑 รีเซ็ตรหัสผ่าน:</span>
                      <span>กดปุ่ม <span className="bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded font-bold border border-blue-200">🔑 รีเซ็ตรหัสผ่าน</span> เพื่อส่งอีเมลลิงก์ตั้งรหัสใหม่ให้คุณครูที่ลืมรหัสผ่าน</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="font-bold text-red-600 min-w-[90px]">🗑️ ลบบัญชีผู้ใช้:</span>
                      <span>ดำเนินการลบผ่านแผงควบคุมหลักของ Supabase ในหมวด Authentication → Users (ดูวิธีปฏิบัติในหัวข้อ 4)</span>
                    </li>
                  </ul>
                </div>

                <div className="bg-white p-5 rounded-xl border border-rose-200 shadow-sm">
                  <h3 className="font-bold text-rose-800 text-sm mb-3 flex items-center gap-2">
                    <span>👑</span> 2. เครื่องมือพิเศษ Admin บนหน้าแดชบอร์ด
                  </h3>
                  <ul className="space-y-2 text-xs text-slate-600">
                    <li className="flex items-start gap-2">
                      <span className="font-bold text-purple-600 min-w-[100px]">👑 Admin Filter:</span>
                      <span>ตัวเลือกพิเศษในแถบคัดกรอง สำหรับเลือกดูข้อมูลการเยี่ยมบ้านเฉพาะรายชื่อครูผู้บันทึกท่านใดท่านหนึ่ง เพื่อตรวจสอบผลการทำงานของครูที่ปรึกษา</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="font-bold text-emerald-600 min-w-[100px]">🏷️ ครูผู้บันทึก:</span>
                      <span>ตารางข้อมูลบนแดชบอร์ดแสดงอีเมลของคุณครูผู้บันทึกข้อมูลนักเรียนรายนั้นๆ</span>
                    </li>
                  </ul>
                </div>

              </div>

              {/* Direct Database Explorer Guide Section */}
              <div className="bg-white p-5 rounded-xl border border-rose-200 mb-6 shadow-sm">
                <h3 className="font-bold text-emerald-800 text-sm mb-3 flex items-center gap-2">
                  <span>🗄️</span> 3. เครื่องมือเข้าถึงฐานข้อมูลโดยตรง (Direct Database Explorer)
                </h3>
                <p className="text-xs text-slate-600 mb-3">
                  ช่วยให้ผู้ดูแลระบบ (Admin) สามารถตรวจสอบ ค้นหา และบริหารจัดการข้อมูลระดับตารางในฐานข้อมูล PostgreSQL ได้อย่างรวดเร็ว สะดวกสบาย:
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="bg-blue-50/70 p-3 rounded-lg border border-blue-100 md:col-span-2">
                    <span className="font-bold text-blue-900 block mb-1">⚡ ตารางฐานข้อมูลโดยตรง (ในแท็บ Admin Panel):</span>
                    แท็บพิเศษในหน้า Admin Panel สำหรับสลับดูตาราง <code className="bg-white px-1 rounded">home_visits</code>, <code className="bg-white px-1 rounded">profiles</code>, <code className="bg-white px-1 rounded">students</code>, <code className="bg-white px-1 rounded">household_members</code> ค้นหาแถวข้อมูล ดูโครงสร้าง JSON ดิบ และกดลบข้อมูลได้ทันทีโดยไม่ต้องล็อกอินเว็บ Supabase เพิ่มเติม
                  </div>
                </div>
              </div>

              {/* Delete User via Supabase Authentication Users Guide */}
              <div className="bg-white p-5 rounded-xl border border-rose-200 mb-6 shadow-sm">
                <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 mb-3 border-b border-rose-100 pb-2">
                  <h3 className="font-bold text-red-800 text-sm flex items-center gap-2">
                    <span>🗑️</span> 4. วิธีลบผู้ใช้งานระบบ (ผ่าน Supabase Authentication Users)
                  </h3>
                  <a
                    href="https://supabase.com/dashboard/project/zwoukqjxsdogffxxcasw/auth/users"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs bg-red-600 hover:bg-red-700 text-white font-bold px-3.5 py-1.5 rounded-lg shadow-sm transition w-fit"
                  >
                    🚀 ไปที่ Supabase Authentication Users ↗
                  </a>
                </div>
                <p className="text-xs text-slate-600 mb-4 leading-relaxed">
                  เพื่อความปลอดภัยขั้นสูงและป้องกันข้อผิดพลาด บัญชีผู้ใช้งานระบบทั้งหมดจะถูกควบคุมด้วยระบบ <span className="font-bold text-slate-800">Supabase Auth</span> หากต้องการลบบัญชีผู้ใช้งานออกจากระบบอย่างถาวร ให้ผู้ดูแลระบบ (Admin) ดำเนินการตาม 4 ขั้นตอนดังนี้:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <div className="bg-rose-50/60 p-3.5 rounded-xl border border-rose-100 flex flex-col justify-between">
                    <div>
                      <span className="w-6 h-6 rounded-full bg-rose-600 text-white font-bold text-xs inline-flex items-center justify-center mb-2">1</span>
                      <h4 className="font-bold text-rose-900 mb-1">เข้า Supabase Dashboard</h4>
                      <p className="text-slate-600 text-[11px] leading-relaxed">เข้าสู่ระบบ Supabase ไปที่โครงการของระบบเยี่ยมบ้าน</p>
                    </div>
                  </div>
                  <div className="bg-rose-50/60 p-3.5 rounded-xl border border-rose-100 flex flex-col justify-between">
                    <div>
                      <span className="w-6 h-6 rounded-full bg-rose-600 text-white font-bold text-xs inline-flex items-center justify-center mb-2">2</span>
                      <h4 className="font-bold text-rose-900 mb-1">หมวด Authentication → Users</h4>
                      <p className="text-slate-600 text-[11px] leading-relaxed">ที่แถบเมนูด้านซ้าย เลือกหมวด <span className="font-bold text-slate-800">Authentication</span> แล้วคลิกเมนูย่อย <span className="font-bold text-rose-800">Users</span></p>
                    </div>
                  </div>
                  <div className="bg-rose-50/60 p-3.5 rounded-xl border border-rose-100 flex flex-col justify-between">
                    <div>
                      <span className="w-6 h-6 rounded-full bg-rose-600 text-white font-bold text-xs inline-flex items-center justify-center mb-2">3</span>
                      <h4 className="font-bold text-rose-900 mb-1">เลือกคนที่จะลบ</h4>
                      <p className="text-slate-600 text-[11px] leading-relaxed">ค้นหาด้วย Email/UID แล้วติ๊กเลือกหน้าชื่อผู้ใช้ หรือคลิกที่แถวของบัญชีนั้น</p>
                    </div>
                  </div>
                  <div className="bg-rose-50/60 p-3.5 rounded-xl border border-rose-100 flex flex-col justify-between">
                    <div>
                      <span className="w-6 h-6 rounded-full bg-rose-600 text-white font-bold text-xs inline-flex items-center justify-center mb-2">4</span>
                      <h4 className="font-bold text-rose-900 mb-1">กด Delete User</h4>
                      <p className="text-slate-600 text-[11px] leading-relaxed">คลิกปุ่ม <span className="font-bold text-red-600">Delete user</span> (หรือกดจุด 3 จุดด้านขวา) แล้วยืนยันการลบ บัญชีจะถูกยกเลิกถาวรทันที</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Research PDF Context */}
              <div className="bg-white p-5 rounded-xl border border-rose-200">
                <h3 className="font-bold text-slate-800 text-sm mb-2 text-rose-900">📑 ข้อมูลอ้างอิงจากเล่มรายงานโครงงานวิจัย (PDF Reference):</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-600">
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <span className="font-bold text-slate-800 block mb-1">👨‍💻 คณะผู้จัดทำโครงการ:</span>
                    1. นายธนวินท์ เพชรนิตย์ (รหัส 68319090038)<br />
                    2. นายปัณณปัถย์ กลัดแดง (รหัส 68319090032)<br />
                    สาขาวิชาเทคโนโลยีคอมพิวเตอร์ วิทยาลัยเทคนิคเพชรบูรณ์
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <span className="font-bold text-slate-800 block mb-1">👨‍🏫 ครูที่ปรึกษาโครงการ:</span>
                    1. นายคมสัน ถมคำ<br />
                    2. นายปรัชญา หมายด่านกลาง<br />
                    แผนกวิชาเทคโนโลยีคอมพิวเตอร์
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <span className="font-bold text-slate-800 block mb-1">🎯 วัตถุประสงค์ระบบ:</span>
                    เพื่อเปลี่ยนกระบวนการบันทึกการเยี่ยมบ้านจากเอกสารกระดาษ (Paper-based) เป็นดิจิทัลแอปพลิเคชัน รวดเร็ว แม่นยำ ป้องกันข้อมูลสูญหาย และลดความซ้ำซ้อน
                  </div>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* ================= TAB 5: SYSTEM SCHEMA ================= */}
        {activeTab === 'schema' && isAdmin && (
          <div className="space-y-6 animate-fade-in">
            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200">
              <h2 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
                <span>📑</span> โครงสร้างระบบและสถาปัตยกรรมฐานข้อมูล (Database Schema)
              </h2>

              <p className="text-slate-600 mb-6 text-xs leading-relaxed">
                ระบบพัฒนาในรูปแบบ Web Application (React + Vite + Tailwind CSS) เชื่อมต่อคลาวด์ฐานข้อมูล PostgreSQL บน Supabase พร้อมการยืนยันตัวตน (Authentication) และการจัดเก็บไฟล์รูปภาพ (Supabase Storage) ตามโครงสร้าง 6 ตารางหลัก ดังนี้:
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                  <h3 className="font-bold text-blue-700 text-sm mb-2">1. ตาราง <code className="bg-blue-50 text-blue-900 px-1.5 py-0.5 rounded font-mono">students</code></h3>
                  <p className="text-slate-600">จัดเก็บข้อมูลพื้นฐานนักเรียน ได้แก่ รหัสนักเรียน (citizen_id), ชื่อ (first_name), นามสกุล (last_name), และระดับชั้น (class_level)</p>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                  <h3 className="font-bold text-purple-700 text-sm mb-2">2. ตาราง <code className="bg-purple-50 text-purple-900 px-1.5 py-0.5 rounded font-mono">profiles</code></h3>
                  <p className="text-slate-600">จัดเก็บสิทธิ์ผู้ใช้ เชื่อมโยงกับ Supabase Auth โดยเก็บอีเมล (email), ระดับสิทธิ์ (<code className="bg-slate-100 px-1">teacher</code> / <code className="bg-slate-100 px-1">admin</code>) และสถานะอนุมัติ (<code className="bg-slate-100 px-1">is_approved</code>)</p>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                  <h3 className="font-bold text-indigo-700 text-sm mb-2">3. ตาราง <code className="bg-indigo-50 text-indigo-900 px-1.5 py-0.5 rounded font-mono">home_visits</code></h3>
                  <p className="text-slate-600">ตารางหลักจัดเก็บข้อมูลการเยี่ยมบ้าน 50 รายการ ได้แก่ ข้อมูลผู้ปกครอง สภาพบ้าน การเดินทาง ความเสี่ยง 6 ด้าน พิกัด GPS (latitude, longitude) รูปถ่ายนักเรียน และ ID ครูผู้บันทึก</p>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                  <h3 className="font-bold text-emerald-700 text-sm mb-2">4. ตาราง <code className="bg-emerald-50 text-emerald-900 px-1.5 py-0.5 rounded font-mono">household_members</code></h3>
                  <p className="text-slate-600">จัดเก็บสมาชิกในบ้านของนักเรียนแต่ละคน (1:M) โดยบันทึกอายุ ความสัมพันธ์ ความพิการ และรายได้ 5 ประเภท (ค่าจ้าง, เกษตร, ธุรกิจ, สวัสดิการ, อื่นๆ)</p>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                  <h3 className="font-bold text-amber-700 text-sm mb-2">5. Bucket <code className="bg-amber-50 text-amber-900 px-1.5 py-0.5 rounded font-mono">visit_images</code> (Storage)</h3>
                  <p className="text-slate-600">ที่จัดเก็บไฟล์รูปภาพการเยี่ยมบ้านและรูปถ่ายประจำตัวนักเรียนบนคลาวด์ พร้อมสร้าง URL อ้างอิงสำหรับการแสดงผลบนหน้าเว็บและ PDF</p>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                  <h3 className="font-bold text-rose-700 text-sm mb-2">6. ตาราง <code className="bg-rose-50 text-rose-900 px-1.5 py-0.5 rounded font-mono">family_relationships</code></h3>
                  <p className="text-slate-600">จัดเก็บระดับความสัมพันธ์ของสมาชิกแต่ละคนในครอบครัวเพื่อประเมินความอบอุ่นในบ้าน</p>
                </div>

              </div>
            </div>
          </div>
        )}

      </div>

    </div>
  );
}

export default UserManual;
