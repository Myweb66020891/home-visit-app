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
  const [currentUser, setCurrentUser] = useState(null);
  const [teachersList, setTeachersList] = useState([]);

  // ================= 🌟 State สำหรับ Filter & Sort =================
  const [searchTerm, setSearchTerm] = useState('');
  const [filterClass, setFilterClass] = useState('');
  const [filterRisk, setFilterRisk] = useState(''); // ตัวกรองความเสี่ยง
  const [filterTeacher, setFilterTeacher] = useState(''); // ตัวกรองเฉพาะครู (สำหรับ Admin)
  const [sortBy, setSortBy] = useState('date_desc'); // การจัดเรียง

  // State สำหรับ Modal ดูรายละเอียด และ Print PDF (ของเดิม)
  const [selectedVisit, setSelectedVisit] = useState(null);
  const [printData, setPrintData] = useState(null);
  const [isPrinting, setIsPrinting] = useState(false);

  // 🌟 ฟังก์ชันเช็คสิทธิ์แอดมินและดึงข้อมูล
  const checkUserRoleAndFetchData = async () => {
    try {
      // 1. หาว่าใครล็อกอินอยู่
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      // 2. เช็ค Role จากตาราง profiles
      const { data: profile } = await supabase.from('profiles').select('role, email').eq('id', session.user.id).single();
      const userRole = profile?.role || 'teacher';
      setCurrentUser({ id: session.user.id, role: userRole, email: profile?.email });

      // 3. ดึงข้อมูลการเยี่ยมบ้านทั้งหมด (และ Join ตาราง profiles เพื่อเอาชื่อครูมาด้วย)
      const { data: visitsData, error: visitErr } = await supabase
        .from('home_visits')
        .select(`
          *,
          profiles:teacher_id ( email )
        `)
        .order('created_at', { ascending: false });
      
      if (visitErr) throw visitErr;
      
      // ถ้าเป็น Admin ดึงรายชื่อครูทั้งหมดมาใส่ Dropdown ด้วย
      if (userRole === 'admin') {
        const { data: teachers } = await supabase.from('profiles').select('id, email').eq('role', 'teacher');
        setTeachersList(teachers || []);
      }

      setVisits(visitsData || []);
    } catch (error) {
      alert('ไม่สามารถดึงข้อมูลได้: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      void checkUserRoleAndFetchData();
    }, 0);
    
    const afterPrint = () => setIsPrinting(false);
    window.addEventListener('afterprint', afterPrint);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('afterprint', afterPrint);
    };
  }, []);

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
      const details = await fetchFullDetails(visitId);
      setSelectedVisit(details.visitData);
    } catch (error) {
      alert('Error: ' + error.message);
      setSelectedVisit(null);
    }
  };

  const handlePrint = async (visitId) => {
    try {
      alert('กำลังเตรียมเอกสาร PDF... กรุณารอสักครู่');
      const details = await fetchFullDetails(visitId);
      setPrintData(details);
      setIsPrinting(true);
      setTimeout(() => window.print(), 800);
    } catch (error) {
      alert('เกิดข้อผิดพลาดในการสร้างเอกสาร: ' + error.message);
      setIsPrinting(false);
    }
  };

  // ================= 🌟 ระบบคัดกรองข้อมูล (Filter & Sort Logic) =================
  const checkRisk = (v) => {
    const hasRisk = 
      (v.risk_health?.length > 0) || (v.risk_welfare?.length > 0) || 
      (v.risk_drugs?.length > 0) || (v.risk_violence?.length > 0) || 
      (v.risk_sexual?.length > 0) || (v.risk_gaming?.length > 0);
    return hasRisk;
  };

  // 1. คัดกรอง (Filter)
  let processedVisits = visits.filter(v => {
    const searchMatch = `${v.student_first_name || ''} ${v.student_last_name || ''}`.toLowerCase().includes(searchTerm.toLowerCase());
    const classMatch = filterClass === '' || v.class_level === filterClass;
    
    const riskMatch = filterRisk === '' || 
                      (filterRisk === 'risk' ? checkRisk(v) : !checkRisk(v));
    
    const viewPermissionMatch = currentUser?.role === 'admin' 
      ? (filterTeacher === '' || v.teacher_id === filterTeacher)
      : (v.teacher_id === currentUser?.id || !v.teacher_id);

    return searchMatch && classMatch && riskMatch && viewPermissionMatch;
  });

  // 2. จัดเรียง (Sort)
  processedVisits = processedVisits.sort((a, b) => {
    if (sortBy === 'date_desc') return new Date(b.created_at) - new Date(a.created_at);
    if (sortBy === 'date_asc') return new Date(a.created_at) - new Date(b.created_at);
    if (sortBy === 'name_asc') return (a.student_first_name || '').localeCompare(b.student_first_name || '');
    return 0;
  });

  // 3. คำนวณสถิติ
  const stats = {
    total: processedVisits.length,
    withRisk: processedVisits.filter(v => checkRisk(v)).length,
    today: processedVisits.filter(v => new Date(v.created_at).toDateString() === new Date().toDateString()).length
  };

  // ================= 🌟 ฟังก์ชัน Export เป็นไฟล์ Excel (CSV) =================
  const exportToCSV = () => {
    if (processedVisits.length === 0) {
      alert('ไม่มีข้อมูลสำหรับส่งออกครับ');
      return;
    }

    const headers = ['ลำดับ', 'เลขประจำตัวประชาชน', 'ชื่อ', 'นามสกุล', 'ระดับชั้น', 'ความเสี่ยง', 'วันที่บันทึก', 'ครูผู้บันทึก (อีเมล)'];
    const csvRows = [headers];
    
    processedVisits.forEach((v, index) => {
      const row = [
        index + 1,
        `="${v.student_citizen_id || ''}"`, 
        v.student_first_name || '',
        v.student_last_name || '',
        v.class_level || '',
        checkRisk(v) ? 'มีความเสี่ยง' : 'ปกติ',
        new Date(v.created_at).toLocaleDateString('th-TH'),
        v.profiles?.email || '-'
      ];
      
      const formattedRow = row.map(text => `"${String(text).replace(/"/g, '""')}"`);
      csvRows.push(formattedRow.join(','));
    });

    const csvString = '\uFEFF' + csvRows.join('\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `ข้อมูลเยี่ยมบ้าน_${new Date().toLocaleDateString('th-TH').replace(/\//g, '-')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  
  const formatList = (value) => (Array.isArray(value) && value.length > 0 ? value.join(', ') : '-');
  const formatRelationships = (relationships = {}) => {
    const entries = Object.entries(relationships).filter(([, level]) => level);
    if (entries.length === 0) return '-';
    return entries.map(([person, level]) => `${person}: ${level}`).join(' | ');
  };

  return (
    <>
      <style>{`
        @media screen { #print-section { display: none !important; } }
        @media print {
          @page { size: A4; margin: 12mm; } 
          body { margin: 0; padding: 0; background: white; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          body * { visibility: hidden; }
          #print-section, #print-section * { visibility: visible; }
          #print-section { display: block !important; position: absolute; left: 0; top: 0; width: 100%; }
          .print-page { break-after: page; page-break-after: always; break-inside: avoid; }
          .print-page:last-child { break-after: auto; page-break-after: auto; }
        }
      `}</style>

      {/* ================= หน้าจอ DASHBOARD ปกติ ================= */}
      <div className="max-w-7xl mx-auto p-6 bg-white shadow-lg rounded mt-6 mb-10 text-gray-700 relative">
        <div className="flex flex-col md:flex-row justify-between items-center mb-6 border-b pb-4 gap-4">
          <h1 className="text-2xl font-bold text-blue-800">
            📊 แดชบอร์ดข้อมูลการเยี่ยมบ้าน 
            {currentUser?.role === 'admin' && <span className="ml-2 text-xs bg-red-100 text-red-600 px-2 py-1 rounded-full uppercase">Admin View</span>}
          </h1>
          
          <div className="flex gap-2 items-center flex-wrap">
            {/* 🌟 ปุ่ม Export Excel */}
            <button 
              onClick={exportToCSV} 
              className="bg-green-600 text-white px-4 py-2 rounded font-bold hover:bg-green-700 shadow-sm flex items-center gap-2 transition"
            >
              📥 Export to Excel
            </button>

            {visits.length > 0 && currentUser?.role === 'admin' && (
              <button onClick={handleDeleteAll} className="bg-red-50 text-red-600 border border-red-200 px-4 py-2 rounded font-bold hover:bg-red-600 hover:text-white transition">
                🗑️ ลบข้อมูลทั้งหมด
              </button>
            )}
          </div>
        </div>

        {/* 🌟 การ์ดสรุปสถิติ (Stats Summary) */}
        {!loading && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl flex items-center justify-between">
              <div><p className="text-sm text-blue-600 font-bold mb-1">เยี่ยมบ้านแล้วทั้งหมด</p><h3 className="text-3xl font-black text-blue-800">{stats.total} <span className="text-sm font-normal">คน</span></h3></div>
              <div className="text-4xl">👨‍🎓</div>
            </div>
            <div className="bg-orange-50 border border-orange-100 p-4 rounded-xl flex items-center justify-between">
              <div><p className="text-sm text-orange-600 font-bold mb-1">กลุ่มเฝ้าระวัง/มีความเสี่ยง</p><h3 className="text-3xl font-black text-orange-800">{stats.withRisk} <span className="text-sm font-normal">คน</span></h3></div>
              <div className="text-4xl">⚠️</div>
            </div>
            <div className="bg-green-50 border border-green-100 p-4 rounded-xl flex items-center justify-between">
              <div><p className="text-sm text-green-600 font-bold mb-1">ข้อมูลใหม่วันนี้</p><h3 className="text-3xl font-black text-green-800">{stats.today} <span className="text-sm font-normal">คน</span></h3></div>
              <div className="text-4xl">✅</div>
            </div>
          </div>
        )}

        {/* 🌟 กล่องเครื่องมือ Filter และ Sort */}
        <div className="bg-gray-50 p-4 rounded-xl mb-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 border border-gray-100">
          <input type="text" placeholder="🔍 ค้นหาชื่อ หรือนามสกุล..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full border p-2 rounded bg-white" />
          
          <select value={filterClass} onChange={(e) => setFilterClass(e.target.value)} className="w-full border p-2 rounded bg-white">
            <option value="">-- ทุกระดับชั้น --</option>
            {[...new Set(visits.map(v => v.class_level).filter(Boolean))].map(cls => <option key={cls} value={cls}>{cls}</option>)}
          </select>

          <select value={filterRisk} onChange={(e) => setFilterRisk(e.target.value)} className="w-full border p-2 rounded bg-white">
            <option value="">-- ทุกกลุ่มความเสี่ยง --</option>
            <option value="risk">⚠️ เฉพาะกลุ่มเฝ้าระวัง/มีปัญหา</option>
            <option value="normal">✅ กลุ่มปกติ (ไม่มีปัญหา)</option>
          </select>

          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="w-full border p-2 rounded bg-white">
            <option value="date_desc">🕒 ล่าสุด -&gt; เก่าสุด</option>
            <option value="date_asc">🕒 เก่าสุด -&gt; ล่าสุด</option>
            <option value="name_asc">🔤 ก - ฮ (เรียงตามชื่อ)</option>
          </select>

          {currentUser?.role === 'admin' && (
            <div className="lg:col-span-4 mt-2 pt-3 border-t">
              <label className="text-xs font-bold text-gray-500 mr-3">👑 Admin Filter:</label>
              <select value={filterTeacher} onChange={(e) => setFilterTeacher(e.target.value)} className="border p-2 rounded bg-white text-sm w-full md:w-auto">
                <option value="">-- ดูข้อมูลของทุกคุณครู --</option>
                {teachersList.map(t => <option key={t.id} value={t.id}>เพิ่มโดย: {t.email}</option>)}
              </select>
            </div>
          )}
        </div>

        {loading ? <div className="text-center py-10 font-bold text-gray-500 animate-pulse">กำลังโหลดข้อมูลและสถิติ...</div> : (
          <div className="overflow-x-auto border rounded-xl shadow-sm">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-gray-100 border-b text-gray-600">
                <tr>
                  <th className="p-4">นักเรียน</th>
                  <th className="p-4">ระดับชั้น</th>
                  <th className="p-4 text-center">ความเสี่ยง</th>
                  {currentUser?.role === 'admin' && <th className="p-4 text-gray-400 font-normal">เพิ่มโดย (Admin View)</th>}
                  <th className="p-4">วันที่บันทึก</th>
                  <th className="p-4 text-center">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {processedVisits.length > 0 ? (
                  processedVisits.map((v) => (
                    <tr key={v.id} className="hover:bg-gray-50/70 transition-colors">
                      <td className="p-4">
                        <div className="font-bold text-blue-700">{v.student_first_name} {v.student_last_name}</div>
                        <div className="text-xs text-gray-400">เลข ปชช: {v.student_citizen_id || '-'}</div>
                      </td>
                      <td className="p-4"><span className="bg-gray-200 px-2 py-1 rounded text-xs font-bold text-gray-700">{v.class_level || '-'}</span></td>
                      
                      <td className="p-4 text-center">
                        {checkRisk(v) ? (
                           <span className="bg-orange-100 text-orange-700 border border-orange-200 px-2 py-1 rounded-full text-xs font-bold">⚠️ มีความเสี่ยง</span>
                        ) : (
                           <span className="bg-green-100 text-green-700 border border-green-200 px-2 py-1 rounded-full text-xs font-bold">✅ ปกติ</span>
                        )}
                      </td>

                      {currentUser?.role === 'admin' && (
                        <td className="p-4 text-xs text-gray-500">{v.profiles?.email || 'ไม่มีข้อมูลครู'}</td>
                      )}

                      <td className="p-4 text-gray-500">{new Date(v.created_at).toLocaleDateString('th-TH')}</td>
                      
                      <td className="p-4 text-center flex justify-center gap-2">
                        <button onClick={() => handleViewDetails(v.id)} className="bg-blue-50 text-blue-600 border border-blue-200 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-blue-600 hover:text-white transition">รายละเอียด</button>
                        {onEdit && <button onClick={() => onEdit(v.id)} className="bg-yellow-50 text-yellow-600 border border-yellow-200 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-yellow-500 hover:text-white transition">✏️ แก้ไข</button>}
                        <button onClick={() => handlePrint(v.id)} className="bg-purple-50 text-purple-600 border border-purple-200 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-purple-600 hover:text-white transition">🖨️ PDF</button>
                        <button onClick={() => handleDelete(v.id, v.student_first_name)} className="bg-red-50 text-red-600 border border-red-200 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-red-600 hover:text-white transition">ลบ</button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan="6" className="text-center py-10 text-gray-400 font-medium bg-gray-50">ไม่พบข้อมูลที่ตรงกับเงื่อนไขการค้นหา</td></tr>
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
            <div className="bg-blue-800 text-white p-4 flex justify-between rounded-t-xl">
              <h2 className="font-bold">หน้าต่างแสดงรายละเอียดเบื้องต้น</h2>
              <button onClick={() => setSelectedVisit(null)} className="font-bold text-red-300 hover:text-red-100">ปิด (X)</button>
            </div>
            <div className="p-6 overflow-y-auto">
              {selectedVisit.latitude && selectedVisit.longitude && (
                <div className="mb-4 bg-blue-50 p-3 rounded-lg border border-blue-100 flex items-center justify-between">
                  <span className="font-bold text-blue-800">📍 มีข้อมูลพิกัดบ้านนักเรียน</span>
                  <a href={`https://www.google.com/maps/search/?api=1&query=${selectedVisit.latitude},${selectedVisit.longitude}`} target="_blank" rel="noreferrer" className="text-sm bg-blue-600 text-white px-3 py-1 rounded font-bold hover:bg-blue-700">เปิด Google Maps</a>
                </div>
              )}
              
              <button onClick={() => handlePrint(selectedVisit.id)} className="w-full bg-purple-600 text-white p-4 rounded-xl font-bold mb-4 shadow hover:bg-purple-700 transition">
                🖨️ กดสร้างรายงาน (PDF) เพื่อดูข้อมูลฉบับเต็มทั้งหมด
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= หน้ากระดาษ A4 สำหรับ PRINT ================= */}
      {isPrinting && printData && (
        <div id="print-section" className="text-black font-sans bg-white">
          <div className="print-page mx-auto w-[210mm] min-h-[277mm] box-border bg-white p-0">
            <h1 className="text-2xl font-bold text-center mb-4">บันทึกการเยี่ยมบ้าน</h1>
            <div className="text-sm grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <p><strong>1. ชื่อนักเรียน:</strong> {printData.visitData.student_first_name} {printData.visitData.student_last_name}</p>
                <p><strong>ชั้น:</strong> {printData.visitData.class_level || '-'}</p>
                <p><strong>เลขที่บัตรประชาชน:</strong> {printData.visitData.student_citizen_id || '-'}</p>
                <p><strong>เลขที่บัตรผู้ปกครอง:</strong> {printData.visitData.guardian_citizen_id || '-'}</p>
                {(printData.visitData.latitude && printData.visitData.longitude) && (
                  <p className="text-gray-600 font-bold">📍 พิกัด GPS: {printData.visitData.latitude}, {printData.visitData.longitude}</p>
                )}
              </div>
              <div className="space-y-2">
                <p><strong>2. ชื่อผู้ปกครอง:</strong> {printData.visitData.guardian_name} {printData.visitData.guardian_last_name}</p>
                <p><strong>ความสัมพันธ์:</strong> {printData.visitData.guardian_relation || '-'}</p>
                <p><strong>เบอร์โทรศัพท์:</strong> {printData.visitData.guardian_phone || '-'}</p>
                <p><strong>อาชีพผู้ปกครอง:</strong> {printData.visitData.guardian_occupation || '-'}</p>
                <p><strong>การศึกษา:</strong> {printData.visitData.guardian_education || '-'}</p>
                <p><PrintCheck label="เคยลงทะเบียนเพื่อสวัสดิการแห่งรัฐ" checked={printData.visitData.is_registered_poor} /></p>
              </div>
            </div>
            <div className="mt-4 border-t pt-4">
              <p><strong>ผู้ให้ข้อมูล:</strong> {printData.visitData.informant || '-'}</p>
              <p className="mt-1"><strong>บริบทของภาพ:</strong> {printData.visitData.photo_context || '-'}</p>
            </div>
          </div>

          <div className="print-page mx-auto w-[210mm] min-h-[277mm] box-border bg-white p-0">
            <h2 className="text-xl font-bold mb-3">3. จำนวนสมาชิกในครัวเรือน</h2>
            <p className="mb-3 text-sm"><strong>รวมตัวนักเรียน:</strong> {printData.membersData.length} คน</p>
            <table className="w-full text-xs border-collapse border border-black text-center">
              <thead>
                <tr className="bg-gray-100">
                  <th className="border border-black p-2">คนที่</th>
                  <th className="border border-black p-2">อายุ</th>
                  <th className="border border-black p-2">ความสัมพันธ์</th>
                  <th className="border border-black p-2">ความพิการ</th>
                  <th className="border border-black p-2">ค่าจ้าง</th>
                  <th className="border border-black p-2">เกษตร</th>
                  <th className="border border-black p-2">ธุรกิจ</th>
                  <th className="border border-black p-2">สวัสดิการ</th>
                </tr>
              </thead>
              <tbody>
                {printData.membersData.map((m, i) => (
                  <tr key={i}>
                    <td className="border border-black p-1">{m.member_number}</td>
                    <td className="border border-black p-1">{m.age || '-'}</td>
                    <td className="border border-black p-1">{m.relation || '-'}</td>
                    <td className="border border-black p-1">{m.has_disability || '-'}</td>
                    <td className="border border-black p-1">{m.income_wage || 0}</td>
                    <td className="border border-black p-1">{m.income_agri || 0}</td>
                    <td className="border border-black p-1">{m.income_business || 0}</td>
                    <td className="border border-black p-1">{m.income_welfare || 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-sm"><strong>รายได้เฉลี่ยต่อคน:</strong> {printData.visitData.avg_income_per_person ?? '-'}</p>
            <p className="mt-1 text-sm"><strong>รายได้รวมสมาชิก:</strong> {printData.membersData.reduce((sum, m) => sum + Number(m.income_wage || 0) + Number(m.income_agri || 0) + Number(m.income_business || 0) + Number(m.income_welfare || 0) + Number(m.income_other || 0), 0)}</p>
          </div>

          <div className="print-page mx-auto w-[210mm] min-h-[277mm] box-border bg-white p-0">
            <h2 className="text-xl font-bold mb-3">4. ข้อมูลครอบครัวและสภาพความเป็นอยู่</h2>
            <div className="text-sm space-y-2">
              <p><strong>อยู่กับ:</strong> {printData.visitData.left_with || '-'}</p>
              <p><strong>สมาชิกที่เกี่ยวข้อง:</strong> {formatRelationships(printData.visitData.family_relationships)}</p>
              <p><strong>เวลาที่ใช้ร่วมกันในครอบครัว:</strong> {printData.visitData.family_time_hours ?? '-'} ชั่วโมง</p>
              <p><strong>สมาชิกที่พึ่งพิง:</strong> {formatList(printData.visitData.dependents)}</p>
              <p><strong>ประเภทที่อยู่อาศัย:</strong> {printData.visitData.housing_type || '-'}</p>
              <p><strong>สภาพที่อยู่อาศัย:</strong> {formatList(printData.visitData.housing_condition)}</p>
              <p><strong>ยานพาหนะของครอบครัว:</strong> {formatList(printData.visitData.vehicles)}</p>
              <p><strong>ที่ดินทางการเกษตร:</strong> {printData.visitData.agricultural_land || '-'}</p>
              <p><strong>อาชีพนักเรียน:</strong> {printData.visitData.student_job || '-'}</p>
              <p><strong>รายได้จากงานของนักเรียน:</strong> {printData.visitData.student_job_income ?? '-'}</p>
              <p><strong>เงินค่าขนม:</strong> {printData.visitData.student_allowance ?? '-'}</p>
              <p><strong>ความต้องการของผู้ปกครองต่อโรงเรียน:</strong> {formatList(printData.visitData.parent_needs_school)}</p>
              <p><strong>ความช่วยเหลือที่เคยได้รับ:</strong> {formatList(printData.visitData.past_help_received)}</p>
              <p><strong>ข้อกังวลของผู้ปกครอง:</strong> {printData.visitData.parent_concerns || '-'}</p>
            </div>
          </div>

          <div className="print-page mx-auto w-[210mm] min-h-[277mm] box-border bg-white p-0">
            <h2 className="text-xl font-bold mb-3">5. พฤติกรรม ความเสี่ยง และการเดินทาง</h2>
            <div className="text-sm space-y-2">
              <p><strong>ระยะทางไปโรงเรียน:</strong> {printData.visitData.travel_distance_km ?? '-'} กม.</p>
              <p><strong>เวลาเดินทาง:</strong> {printData.visitData.travel_time_hours ?? '-'} ชม. {printData.visitData.travel_time_mins ?? '-'} นาที</p>
              <p><strong>วิธีเดินทาง:</strong> {printData.visitData.travel_method || '-'}</p>
              <p><strong>งานบ้าน:</strong> {formatList(printData.visitData.chores)}</p>
              <p><strong>งานอดิเรก:</strong> {formatList(printData.visitData.hobbies)}</p>
              <p><strong>การเข้าถึงอินเทอร์เน็ต:</strong> {printData.visitData.internet_access || '-'}</p>
              <p><strong>การใช้เครื่องมือสื่อสาร:</strong> {formatList(printData.visitData.device_usage)}</p>
              <p><strong>ความเสี่ยงด้านสุขภาพ:</strong> {formatList(printData.visitData.risk_health)}</p>
              <p><strong>ความเสี่ยงด้านสวัสดิการ:</strong> {formatList(printData.visitData.risk_welfare)}</p>
              <p><strong>ความเสี่ยงด้านสารเสพติด:</strong> {formatList(printData.visitData.risk_drugs)}</p>
              <p><strong>ความเสี่ยงด้านความรุนแรง:</strong> {formatList(printData.visitData.risk_violence)}</p>
              <p><strong>ความเสี่ยงด้านเพศ:</strong> {formatList(printData.visitData.risk_sexual)}</p>
              <p><strong>ความเสี่ยงด้านเกม:</strong> {formatList(printData.visitData.risk_gaming)}</p>
            </div>
          </div>

          <div className="print-page mx-auto w-[210mm] min-h-[277mm] box-border bg-white p-0">
            <h2 className="text-xl font-bold mb-3">6. รูปภาพประกอบ</h2>
            {printData.imageUrls && printData.imageUrls.length > 0 ? (
              <div className="grid grid-cols-2 gap-3">
                {printData.imageUrls.map((url, index) => (
                  <div key={url} className="border border-gray-300 p-2">
                    <div className="text-xs font-bold mb-1">รูปที่ {index + 1}</div>
                    <img src={url} alt={`visit-${index + 1}`} className="w-full h-[80mm] object-contain bg-gray-50" />
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-600">ไม่มีรูปภาพแนบ</p>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default Dashboard;
