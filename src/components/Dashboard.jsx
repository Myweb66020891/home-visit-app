import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

// ================= คอมโพเนนต์ย่อยสำหรับทำ Checkbox ในหน้าปริ้นท์ =================
const PrintCheck = ({ label, checked }) => (
  <span className="inline-flex items-center mr-4 mb-1 text-sm">
    <span className="mr-1 text-lg leading-none">{checked ? '☑' : '☐'}</span> 
    {label}
  </span>
);

function Dashboard({ onEdit }) {
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterClass, setFilterClass] = useState('');

  // State สำหรับ Modal ดูรายละเอียด
  const [selectedVisit, setSelectedVisit] = useState(null);
  const [householdMembers, setHouseholdMembers] = useState([]);
  const [visitImages, setVisitImages] = useState([]);
  const [loadingDetails, setLoadingDetails] = useState(false);

  // State สำหรับโหมด Print PDF
  const [printData, setPrintData] = useState(null);
  const [isPrinting, setIsPrinting] = useState(false);

  useEffect(() => {
    fetchVisits();
    
    // ดักจับอีเวนต์เมื่อหน้าต่างปริ้นท์ปิดลง ให้ล้างค่าคืนหน้าจอปกติ
    const afterPrint = () => setIsPrinting(false);
    window.addEventListener('afterprint', afterPrint);
    return () => window.removeEventListener('afterprint', afterPrint);
  }, []);

  const fetchVisits = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('home_visits')
        .select('id, student_first_name, student_last_name, class_level, student_citizen_id, created_at')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setVisits(data || []);
    } catch (error) {
      alert('ไม่สามารถดึงข้อมูลได้: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (visitId, studentName) => {
    if (window.confirm(`คุณแน่ใจหรือไม่ว่าต้องการลบข้อมูลของ "${studentName}" ? \n(การกระทำนี้ไม่สามารถกู้คืนได้)`)) {
      try {
        const { error } = await supabase.from('home_visits').delete().eq('id', visitId);
        if (error) throw error;
        setVisits(prev => prev.filter(v => v.id !== visitId));
      } catch (error) {
        alert('เกิดข้อผิดพลาดในการลบข้อมูล: ' + error.message);
      }
    }
  };

  const handleDeleteAll = async () => {
    if (window.confirm('⚠️ คำเตือนขั้นสุดยอด!\n\nคุณแน่ใจหรือไม่ว่าต้องการ "ลบข้อมูลทั้งหมด"?')) {
      try {
        setLoading(true);
        const { error } = await supabase.from('home_visits').delete().not('id', 'is', null);
        if (error) throw error;
        setVisits([]);
      } catch (error) {
        alert('Error: ' + error.message);
      } finally {
        setLoading(false);
      }
    }
  };

  const fetchFullDetails = async (visitId) => {
    const { data: visitData, error: visitError } = await supabase.from('home_visits').select('*').eq('id', visitId).single();
    if (visitError) throw visitError;

    const { data: membersData } = await supabase.from('household_members').select('*').eq('visit_id', visitId).order('member_number', { ascending: true });
    
    const { data: files } = await supabase.storage.from('visit_images').list('', { search: visitId });
    let imageUrls = [];
    if (files && files.length > 0) {
      imageUrls = files.map(file => supabase.storage.from('visit_images').getPublicUrl(file.name).data.publicUrl);
    }

    return { visitData, membersData: membersData || [], imageUrls };
  };

  const handleViewDetails = async (visitId) => {
    try {
      setSelectedVisit({ id: visitId });
      setLoadingDetails(true);
      const details = await fetchFullDetails(visitId);
      setSelectedVisit(details.visitData);
      setHouseholdMembers(details.membersData);
      setVisitImages(details.imageUrls);
    } catch (error) {
      alert('Error: ' + error.message);
      setSelectedVisit(null);
    } finally {
      setLoadingDetails(false);
    }
  };

  const handlePrint = async (visitId) => {
    try {
      alert('กำลังเตรียมเอกสาร PDF... กรุณารอสักครู่');
      const details = await fetchFullDetails(visitId);
      
      setPrintData(details);
      setIsPrinting(true);

      setTimeout(() => {
        window.print();
      }, 800);
      
    } catch (error) {
      alert('เกิดข้อผิดพลาดในการสร้างเอกสาร: ' + error.message);
      setIsPrinting(false);
    }
  };

  const checkArr = (arr, val) => arr && Array.isArray(arr) && arr.includes(val);

  const filteredVisits = visits.filter(v => {
    const searchMatch = `${v.student_first_name || ''} ${v.student_last_name || ''}`.toLowerCase().includes(searchTerm.toLowerCase());
    const classMatch = filterClass === '' || v.class_level === filterClass;
    return searchMatch && classMatch;
  });

  return (
    <>
      {/* ================= CSS จัดการหน้าปริ้นท์ (บังคับซ่อนเมนูและแถบต่างๆ) ================= */}
      <style>{`
        @media screen {
          #print-section { display: none !important; }
        }
        @media print {
          /* ซ่อน Header/Footer ของเบราว์เซอร์ เช่น วันที่ และ localhost */
          @page { size: A4; margin: 0; } 
          body { margin: 0; padding: 0; background: white; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          
          /* ซ่อนทุกสิ่งบนหน้าเว็บทั้งหมดอย่างเด็ดขาด */
          body * { visibility: hidden; }
          
          /* แสดงเฉพาะคอนเทนเนอร์ที่ใช้ปริ้นท์ */
          #print-section, #print-section * { 
            visibility: visible; 
          }
          #print-section {
            display: block !important;
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
          .page-break { page-break-before: always; }
        }
      `}</style>

      {/* ================= หน้าจอ DASHBOARD ปกติ ================= */}
      <div className="max-w-7xl mx-auto p-6 bg-white shadow-lg rounded mt-6 mb-10 text-gray-700 relative">
        <div className="flex flex-col md:flex-row justify-between items-center mb-6 border-b pb-4 gap-4">
          <h1 className="text-2xl font-bold text-blue-800">แดชบอร์ดข้อมูลการเยี่ยมบ้าน</h1>
          <div className="flex gap-2 items-center">
            <div className="bg-blue-100 text-blue-800 px-4 py-2 rounded font-bold">จำนวน: {filteredVisits.length} คน</div>
            {visits.length > 0 && <button onClick={handleDeleteAll} className="bg-red-600 text-white px-4 py-2 rounded font-bold hover:bg-red-700">🗑️ ลบทั้งหมด</button>}
          </div>
        </div>

        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <input type="text" placeholder="ค้นหาชื่อ หรือนามสกุล..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="flex-1 border p-2 rounded" />
          <select value={filterClass} onChange={(e) => setFilterClass(e.target.value)} className="border p-2 rounded w-full md:w-48 bg-white">
            <option value="">-- ทุกระดับชั้น --</option>
            {[...new Set(visits.map(v => v.class_level).filter(Boolean))].map(cls => <option key={cls} value={cls}>{cls}</option>)}
          </select>
        </div>

        {loading ? <div className="text-center py-10 font-bold text-gray-500">กำลังโหลดข้อมูล...</div> : (
          <div className="overflow-x-auto border rounded">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-100 border-b">
                <tr>
                  <th className="p-3">ลำดับ</th><th className="p-3">เลข ปชช.</th><th className="p-3">ชื่อ - นามสกุล</th>
                  <th className="p-3">ระดับชั้น</th><th className="p-3">วันที่</th><th className="p-3 text-center">จัดการ</th>
                </tr>
              </thead>
              <tbody>
                {filteredVisits.length > 0 ? (
                  filteredVisits.map((v, i) => (
                    <tr key={v.id} className="border-b hover:bg-gray-50 transition-colors">
                      <td className="p-3 text-gray-500">{i + 1}</td><td className="p-3">{v.student_citizen_id || '-'}</td>
                      <td className="p-3 font-semibold text-blue-700">{v.student_first_name} {v.student_last_name}</td>
                      <td className="p-3"><span className="bg-gray-200 px-2 py-1 rounded text-xs font-bold">{v.class_level || '-'}</span></td>
                      <td className="p-3">{new Date(v.created_at).toLocaleDateString('th-TH')}</td>
                      <td className="p-3 text-center flex justify-center gap-2">
                        <button onClick={() => handleViewDetails(v.id)} className="bg-blue-600 text-white px-3 py-1 rounded text-xs font-bold hover:bg-blue-700">รายละเอียด</button>
                        
                        {/* 🌟 ปุ่มแก้ไขถูกเพิ่มเข้ามาตรงนี้ครับ */}
                        {onEdit && (
                          <button onClick={() => onEdit(v.id)} className="bg-yellow-500 text-white px-3 py-1 rounded text-xs font-bold hover:bg-yellow-600">✏️ แก้ไข</button>
                        )}
                        
                        <button onClick={() => handlePrint(v.id)} className="bg-purple-600 text-white px-3 py-1 rounded text-xs font-bold hover:bg-purple-700">🖨️ พิมพ์ PDF</button>
                        <button onClick={() => handleDelete(v.id, v.student_first_name)} className="bg-red-500 text-white px-3 py-1 rounded text-xs font-bold hover:bg-red-600">ลบ</button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan="6" className="text-center py-8 text-gray-500">ไม่พบข้อมูลนักเรียน</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ================= MODAL แสดงรายละเอียด ================= */}
      {selectedVisit && !isPrinting && (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4">
          <div className="bg-white rounded-xl w-full max-w-4xl max-h-[90vh] flex flex-col">
            <div className="bg-blue-800 text-white p-4 flex justify-between">
              <h2 className="font-bold">หน้าต่างแสดงรายละเอียดเบื้องต้น</h2>
              <button onClick={() => setSelectedVisit(null)} className="font-bold text-red-300">ปิด (X)</button>
            </div>
            <div className="p-6 overflow-y-auto">
              <button onClick={() => handlePrint(selectedVisit.id)} className="w-full bg-purple-600 text-white p-4 rounded font-bold mb-4 shadow hover:bg-purple-700 transition">
                🖨️ กดสร้างรายงาน (PDF) เพื่อดูข้อมูลฉบับเต็มทั้งหมด
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= หน้ากระดาษ A4 สำหรับ PRINT (ซ่อนไว้เสมอจนกว่าจะกดพิมพ์) ================= */}
      {isPrinting && printData && (
        <div id="print-section" className="text-black font-sans bg-white">
          
          {/* ----- หน้าที่ 1 ----- */}
          <div className="p-[15mm] mx-auto w-[210mm] min-h-[297mm] box-border relative bg-white">
            <div className="absolute top-[15mm] right-[15mm] text-sm font-bold">หน้า 1/4</div>
            <h1 className="text-2xl font-bold text-center mb-6">บันทึกการเยี่ยมบ้าน</h1>
            
            <div className="text-sm space-y-4">
              <div className="flex gap-4">
                <div className="flex-1 space-y-2">
                  <p><strong>1. ชื่อนักเรียน:</strong> {printData.visitData.student_first_name} {printData.visitData.student_last_name} 
                  <span className="ml-6"><strong>ชั้น:</strong> {printData.visitData.class_level || '-'}</span></p>
                  <p><strong>เลขที่บัตรประชาชน:</strong> {printData.visitData.student_citizen_id || '-'}</p>
                </div>
                <div className="w-24 h-32 border-2 border-dashed flex items-center justify-center text-gray-400 font-bold bg-gray-50">รูปถ่าย</div>
              </div>

              <div className="border-t pt-4">
                <p className="mb-2"><strong>2. ชื่อผู้ปกครอง:</strong> {printData.visitData.guardian_name} {printData.visitData.guardian_last_name}</p>
                <p className="mb-2"><strong>ความสัมพันธ์:</strong> {printData.visitData.guardian_relation || '-'} <span className="ml-6"><strong>เบอร์โทรศัพท์:</strong> {printData.visitData.guardian_phone || '-'}</span></p>
                <p className="mb-2"><strong>เลขที่บัตรประชาชน:</strong> {printData.visitData.guardian_citizen_id || '-'}</p>
                <p className="mt-2"><PrintCheck label="เคยลงทะเบียนเพื่อสวัสดิการแห่งรัฐ" checked={printData.visitData.is_registered_poor} /></p>
              </div>

              <div className="border-t pt-4">
                <p className="mb-2"><strong>3. จำนวนสมาชิกในครัวเรือน (รวมตัวนักเรียน):</strong> {printData.membersData.length} คน</p>
                <table className="w-full text-xs border mt-2 text-center">
                  <thead>
                    <tr className="bg-gray-100">
                      <th className="border p-2">คนที่</th><th className="border p-2">อายุ</th>
                      <th className="border p-2">ความสัมพันธ์</th><th className="border p-2">ความพิการ</th>
                      <th className="border p-2">ค่าจ้าง</th><th className="border p-2">เกษตร</th>
                      <th className="border p-2">ธุรกิจ</th><th className="border p-2">สวัสดิการ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {printData.membersData.map((m, i) => (
                      <tr key={i}>
                        <td className="border p-1">{m.member_number}</td><td className="border p-1">{m.age || '-'}</td>
                        <td className="border p-1">{m.relation || '-'}</td><td className="border p-1">{m.has_disability || '-'}</td>
                        <td className="border p-1">{m.income_wage || 0}</td><td className="border p-1">{m.income_agri || 0}</td>
                        <td className="border p-1">{m.income_business || 0}</td><td className="border p-1">{m.income_welfare || 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="border-t pt-4">
                <p className="font-bold mb-2">4. สถานะของครัวเรือน</p>
                <p className="pl-4 mb-2"><strong>4.1 ภาระพึ่งพิง:</strong> 
                  <PrintCheck label="มีคนพิการ" checked={checkArr(printData.visitData.dependents, 'มีคนพิการ')} />
                  <PrintCheck label="มีผู้สูงอายุเกิน 60 ปี" checked={checkArr(printData.visitData.dependents, 'มีผู้สูงอายุเกิน 60 ปี')} />
                  <PrintCheck label="เป็นพ่อ/แม่เลี้ยงเดี่ยว" checked={checkArr(printData.visitData.dependents, 'เป็นพ่อ/แม่เลี้ยงเดี่ยว')} />
                </p>
                <p className="pl-4 mb-2"><strong>4.2 ประเภทที่อยู่อาศัย:</strong> {printData.visitData.housing_type || '-'}</p>
                <p className="pl-4 mb-2"><strong>4.3 สภาพที่อยู่อาศัย:</strong> {printData.visitData.housing_condition?.join(', ') || '-'}</p>
                <p className="pl-4"><strong>4.4 ยานพาหนะ:</strong> {printData.visitData.vehicles?.join(', ') || 'ไม่มี'}</p>
              </div>
            </div>
          </div>

          {/* ----- หน้าที่ 2 ----- */}
          <div className="page-break p-[15mm] mx-auto w-[210mm] min-h-[297mm] box-border relative bg-white">
            <div className="absolute top-[15mm] right-[15mm] text-sm font-bold">หน้า 2/4</div>
            <h1 className="text-xl font-bold text-center mb-6">บันทึกการเยี่ยมบ้าน (ต่อ)</h1>
            
            <div className="text-sm space-y-5">
              <p className="font-bold border-b pb-2 text-lg">5. ความสัมพันธ์ในครอบครัว</p>
              <p><strong>5.1 เวลาอยู่ร่วมกัน:</strong> {printData.visitData.family_time_hours || '-'} ชั่วโมง/วัน</p>
              
              <p><strong>5.2 ความสัมพันธ์ระหว่างนักเรียนกับสมาชิก:</strong></p>
              <table className="w-full text-sm border text-center mb-4">
                <thead><tr className="bg-gray-100"><th className="border p-2">สมาชิก</th><th className="border p-2">ระดับความสัมพันธ์</th></tr></thead>
                <tbody>
                  {Object.entries(printData.visitData.family_relationships || {}).map(([person, rel]) => (
                    <tr key={person}><td className="border p-2">{person}</td><td className="border p-2">{rel}</td></tr>
                  ))}
                </tbody>
              </table>

              <p><strong>5.4 รายได้ครัวเรือนเฉลี่ยต่อคน:</strong> {printData.visitData.avg_income_per_person || '-'} บาท/เดือน</p>
              <p><strong>5.5 นักเรียนได้เงินมาโรงเรียนวันละ:</strong> {printData.visitData.student_allowance || '-'} บาท</p>

              <p className="font-bold border-b pb-2 mt-8 text-lg">6. พฤติกรรมและความเสี่ยง (ส่วนที่ 1)</p>
              <p className="bg-gray-50 p-2 rounded"><strong>6.1 สุขภาพ:</strong> {printData.visitData.risk_health?.join(', ') || 'ปกติ'}</p>
              <p className="bg-gray-50 p-2 rounded"><strong>6.2 สวัสดิการ/ความปลอดภัย:</strong> {printData.visitData.risk_welfare?.join(', ') || 'ปกติ'}</p>
            </div>
          </div>

          {/* ----- หน้าที่ 3 ----- */}
          <div className="page-break p-[15mm] mx-auto w-[210mm] min-h-[297mm] box-border relative bg-white">
            <div className="absolute top-[15mm] right-[15mm] text-sm font-bold">หน้า 3/4</div>
            <h1 className="text-xl font-bold text-center mb-6">บันทึกการเยี่ยมบ้าน (ต่อ)</h1>
            
            <div className="text-sm space-y-4">
              <p className="font-bold border-b pb-2 text-lg mb-4">6. พฤติกรรมและความเสี่ยง (ส่วนที่ 2)</p>
              <p className="bg-gray-50 p-2 rounded"><strong>6.4 ภาระงานที่รับผิดชอบ:</strong> {printData.visitData.chores?.join(', ') || '-'}</p>
              <p className="bg-gray-50 p-2 rounded"><strong>6.5 กิจกรรมยามว่าง:</strong> {printData.visitData.hobbies?.join(', ') || '-'}</p>
              <p className="bg-gray-50 p-2 rounded"><strong>6.6 สารเสพติด:</strong> {printData.visitData.risk_drugs?.join(', ') || 'ไม่มี'}</p>
              <p className="bg-gray-50 p-2 rounded"><strong>6.7 ความรุนแรง:</strong> {printData.visitData.risk_violence?.join(', ') || 'ไม่มี'}</p>
              <p className="bg-gray-50 p-2 rounded"><strong>6.8 พฤติกรรมทางเพศ:</strong> {printData.visitData.risk_sexual?.join(', ') || 'ไม่มี'}</p>
              <p className="bg-gray-50 p-2 rounded"><strong>6.9 การติดเกม:</strong> {printData.visitData.risk_gaming?.join(', ') || 'ไม่มี'}</p>
              <p className="bg-gray-50 p-2 rounded"><strong>6.11 การใช้เครื่องมือสื่อสาร:</strong> {printData.visitData.device_usage?.join(', ') || '-'}</p>

              <div className="mt-20 text-center space-y-8">
                <p className="font-bold text-lg">ขอรับรองว่าข้อมูลดังกล่าวเป็นจริง</p>
                <div className="flex justify-around mt-10">
                  <div>
                    <p>ลงชื่อ ..............................................................</p>
                    <p className="mt-3">( {printData.visitData.guardian_name} {printData.visitData.guardian_last_name} )</p>
                    <p className="mt-2 font-bold">ผู้ปกครอง</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ----- หน้าที่ 4 ----- */}
          <div className="page-break p-[15mm] mx-auto w-[210mm] min-h-[297mm] box-border relative bg-white">
            <div className="absolute top-[15mm] right-[15mm] text-sm font-bold">หน้า 4/4</div>
            <h1 className="text-xl font-bold text-center mb-8">ภาพถ่ายประกอบการเยี่ยมบ้าน</h1>
            
            <div className="text-sm">
              <p className="font-bold mb-6 bg-blue-50 p-3 rounded border">บริบทภาพถ่าย: <span className="font-normal">{printData.visitData.photo_context || '-'}</span></p>
              
              <div className="grid grid-cols-1 gap-10 justify-items-center">
                {printData.imageUrls.length > 0 ? (
                  printData.imageUrls.map((url, idx) => (
                    <div key={idx} className="w-[150mm] h-[100mm] border-4 border-gray-200 p-2 shadow-sm">
                      <img src={url} alt="Visit Photo" className="w-full h-full object-contain bg-gray-50" />
                      <p className="text-center mt-3 font-bold text-gray-600">รูปที่ {idx + 1}</p>
                    </div>
                  ))
                ) : (
                  <div className="w-[150mm] h-[100mm] border-2 border-dashed flex items-center justify-center text-gray-400 text-lg">
                    ไม่มีรูปภาพแนบมาในระบบ
                  </div>
                )}
              </div>

              <div className="mt-24 text-center space-y-4">
                <p className="font-bold text-lg">ขอรับรองว่าข้อมูล และภาพถ่ายบ้านของนักเรียนเป็นความจริง</p>
                <div className="mt-14">
                  <p>ลงชื่อ ..............................................................</p>
                  <p className="mt-3">( .............................................................. )</p>
                  <p className="mt-2 font-bold">ตำแหน่ง ครูผู้เยี่ยมบ้าน</p>
                  <p className="mt-3">วันที่ ...... เดือน ..................... พ.ศ. ............</p>
                </div>
              </div>
            </div>
          </div>
          
        </div>
      )}
    </>
  );
}

export default Dashboard;