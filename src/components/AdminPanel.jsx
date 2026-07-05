import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

function AdminPanel() {
  // State สำหรับจัดการ User
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  
  // State สำหรับสถิติ (Analytics) และการส่งออกข้อมูล
  const [visitData, setVisitData] = useState([]);
  const [loadingStats, setLoadingStats] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    fetchUsers();
    fetchAnalytics();
  }, []);

  // ================= ดึงข้อมูลผู้ใช้งาน =================
  const fetchUsers = async () => {
    setLoadingUsers(true);
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) alert('ดึงข้อมูลบัญชีผู้ใช้ผิดพลาด: ' + error.message);
    else setUsers(data || []);
    setLoadingUsers(false);
  };

  // ================= ดึงข้อมูลสถิติเยี่ยมบ้าน =================
  const fetchAnalytics = async () => {
    setLoadingStats(true);
    const { data, error } = await supabase
      .from('home_visits')
      .select('*');
    
    if (error) alert('ดึงข้อมูลสถิติผิดพลาด: ' + error.message);
    else setVisitData(data || []);
    setLoadingStats(false);
  };

  // ================= ฟังก์ชันจัดการ User =================
  const toggleApproval = async (userId, currentStatus) => {
    const { error } = await supabase.from('profiles').update({ is_approved: !currentStatus }).eq('id', userId);
    if (error) alert('Error: ' + error.message);
    else fetchUsers();
  };

  const changeRole = async (userId, newRole) => {
    if(window.confirm(`แน่ใจหรือไม่ที่จะเปลี่ยนสิทธิ์เป็น ${newRole}?`)) {
      const { error } = await supabase.from('profiles').update({ role: newRole }).eq('id', userId);
      if (error) alert('Error: ' + error.message);
      else fetchUsers();
    }
  };

  // ================= คำนวณสถิติภาพรวม (Analytics) =================
  const totalVisits = visitData.length;
  const poorStudents = visitData.filter(v => v.is_registered_poor === true).length;
  
  // ตรวจสอบว่าเด็กคนไหนมี "ความเสี่ยง" อย่างน้อย 1 ด้าน
  const atRiskStudents = visitData.filter(v => {
    return (v.risk_health?.length > 0) || 
           (v.risk_welfare?.length > 0) || 
           (v.risk_drugs?.length > 0) || 
           (v.risk_violence?.length > 0) || 
           (v.risk_sexual?.length > 0) || 
           (v.risk_gaming?.length > 0);
  }).length;

  // ================= ฟังก์ชันดาวน์โหลด Excel (CSV) =================
  const handleExportCSV = async () => {
    if (visitData.length === 0) {
      alert('ไม่พบข้อมูลการเยี่ยมบ้านในระบบ');
      return;
    }
    
    try {
      setExporting(true);
      
      const headers = [
        'ลำดับ', 'รหัสนักเรียน/บัตรประชาชน', 'ชื่อนักเรียน', 'นามสกุล', 'ระดับชั้น', 
        'ชื่อผู้ปกครอง', 'ความสัมพันธ์', 'เบอร์โทรศัพท์ผู้ปกครอง', 'ลักษณะที่อยู่อาศัย', 
        'รายได้เฉลี่ยต่อคน(บาท)', 'ความเสี่ยงด้านสุขภาพ', 'ความเสี่ยงด้านสวัสดิภาพ', 
        'ความเสี่ยงด้านยาเสพติด', 'ความเสี่ยงด้านความรุนแรง', 'ความเสี่ยงทางเพศ',
        'การติดเกม', 'วันที่บันทึกข้อมูล'
      ];

      // เรียงข้อมูลตามระดับชั้นก่อน Export
      const sortedData = [...visitData].sort((a, b) => (a.class_level || '').localeCompare(b.class_level || ''));

      const rows = sortedData.map((v, index) => [
        index + 1, v.student_citizen_id || '-', v.student_first_name || '-', v.student_last_name || '-',
        v.class_level || '-', v.guardian_name || '-', v.guardian_relation || '-', v.guardian_phone || '-',
        v.housing_type || '-', v.avg_income_per_person || '0',
        (v.risk_health || []).join(' | '),
        (v.risk_welfare || []).join(' | '),
        (v.risk_drugs || []).join(' | '),
        (v.risk_violence || []).join(' | '),
        (v.risk_sexual || []).join(' | '),
        (v.risk_gaming || []).join(' | '),
        new Date(v.created_at).toLocaleDateString('th-TH')
      ]);

      const csvContent = [
        headers.join(','),
        ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      ].join('\n');

      const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const dateString = new Date().toISOString().split('T')[0];
      link.setAttribute('download', `รายงานการเยี่ยมบ้านรวม_${dateString}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      alert('เกิดข้อผิดพลาดในการสร้างไฟล์ Excel: ' + error.message);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-6 bg-white shadow-lg rounded mt-6 text-gray-700">
      
      {/* ส่วนหัวกระดาษของ Admin */}
      <div className="flex flex-col md:flex-row justify-between items-center mb-6 border-b pb-4 gap-4">
        <h1 className="text-2xl font-bold text-red-700">⚙️ ระบบจัดการหลังบ้าน (Admin Panel)</h1>
        
        <div className="flex gap-2">
          <button 
            onClick={handleExportCSV} 
            disabled={exporting || loadingStats}
            className={`px-4 py-2 rounded font-bold shadow-sm transition-colors ${exporting || loadingStats ? 'bg-green-400 text-white cursor-wait' : 'bg-green-600 text-white hover:bg-green-700'}`}
          >
            {exporting ? '⏳ กำลังเตรียมไฟล์...' : '📊 ดาวน์โหลดข้อมูล (Excel)'}
          </button>
          
          <button onClick={() => { fetchUsers(); fetchAnalytics(); }} className="bg-gray-200 px-4 py-2 rounded font-bold hover:bg-gray-300">
            🔄 รีเฟรช
          </button>
        </div>
      </div>

      {/* ================= 1. กระดานสถิติ (Analytics Dashboard) ================= */}
      <h2 className="text-lg font-bold mb-4">📈 ภาพรวมสถิติการเยี่ยมบ้าน</h2>
      
      {loadingStats ? (
        <div className="text-center py-6 text-gray-500 font-bold animate-pulse">กำลังคำนวณข้อมูลสถิติ...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          
          {/* การ์ดที่ 1: จำนวนที่เยี่ยมแล้วทั้งหมด */}
          <div className="bg-gradient-to-br from-blue-500 to-blue-700 p-6 rounded-xl shadow-md text-white relative overflow-hidden">
            <div className="relative z-10">
              <p className="text-blue-100 font-semibold mb-1">นักเรียนที่ได้รับการเยี่ยมบ้าน</p>
              <h3 className="text-4xl font-bold">{totalVisits} <span className="text-lg font-normal">คน</span></h3>
            </div>
            <div className="absolute -right-4 -bottom-4 text-8xl opacity-20">🏠</div>
          </div>

          {/* การ์ดที่ 2: นักเรียนยากจน */}
          <div className="bg-gradient-to-br from-orange-500 to-orange-700 p-6 rounded-xl shadow-md text-white relative overflow-hidden">
            <div className="relative z-10">
              <p className="text-orange-100 font-semibold mb-1">กลุ่มยากจน/สวัสดิการแห่งรัฐ</p>
              <h3 className="text-4xl font-bold">{poorStudents} <span className="text-lg font-normal">คน</span></h3>
            </div>
            <div className="absolute -right-4 -bottom-4 text-8xl opacity-20">💳</div>
          </div>

          {/* การ์ดที่ 3: นักเรียนกลุ่มเสี่ยง */}
          <div className="bg-gradient-to-br from-red-500 to-red-700 p-6 rounded-xl shadow-md text-white relative overflow-hidden">
            <div className="relative z-10">
              <p className="text-red-100 font-semibold mb-1">พบความเสี่ยงอย่างน้อย 1 ด้าน</p>
              <h3 className="text-4xl font-bold">{atRiskStudents} <span className="text-lg font-normal">คน</span></h3>
            </div>
            <div className="absolute -right-4 -bottom-4 text-8xl opacity-20">⚠️</div>
          </div>

        </div>
      )}

      {/* ================= 2. จัดการบัญชีผู้ใช้งาน ================= */}
      <h2 className="text-lg font-bold mb-4 border-t pt-6">👥 การจัดการบัญชีผู้ใช้งาน (User Management)</h2>
      
      {loadingUsers ? <div className="text-center py-10 font-bold text-gray-500">กำลังโหลดข้อมูลบัญชีผู้ใช้...</div> : (
        <div className="overflow-x-auto border rounded">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-100 border-b">
              <tr>
                <th className="p-3">อีเมล</th>
                <th className="p-3">วันที่สมัคร</th>
                <th className="p-3">สถานะ (สิทธิ์)</th>
                <th className="p-3 text-center">การอนุมัติ</th>
                <th className="p-3 text-center">เปลี่ยนระดับ</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id} className="border-b hover:bg-gray-50">
                  <td className="p-3 font-semibold text-blue-700">{u.email}</td>
                  <td className="p-3">{new Date(u.created_at).toLocaleDateString('th-TH')}</td>
                  <td className="p-3">
                    <span className={`px-2 py-1 rounded text-xs font-bold text-white shadow-sm ${u.role === 'admin' ? 'bg-red-500' : 'bg-blue-500'}`}>
                      {u.role.toUpperCase()}
                    </span>
                  </td>
                  <td className="p-3 text-center">
                    <button 
                      onClick={() => toggleApproval(u.id, u.is_approved)}
                      className={`px-3 py-1 rounded text-xs font-bold text-white shadow-sm transition-colors ${u.is_approved ? 'bg-green-600 hover:bg-green-700' : 'bg-orange-500 hover:bg-orange-600'}`}
                    >
                      {u.is_approved ? '✅ อนุมัติแล้ว (ระงับ)' : '⏳ รออนุมัติ (คลิก)'}
                    </button>
                  </td>
                  <td className="p-3 text-center">
                    {u.role === 'teacher' ? (
                      <button onClick={() => changeRole(u.id, 'admin')} className="bg-gray-600 text-white px-3 py-1 rounded text-xs font-bold hover:bg-gray-700">เลื่อนเป็น Admin</button>
                    ) : (
                      <button onClick={() => changeRole(u.id, 'teacher')} className="bg-gray-400 text-white px-3 py-1 rounded text-xs font-bold hover:bg-gray-500">ปลดเป็น Teacher</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default AdminPanel;