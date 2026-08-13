import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

function AdminPanel() {
  const [activeTab, setActiveTab] = useState('users'); // 'users' | 'database'
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [actionMessage, setActionMessage] = useState({ type: '', text: '' });

  // Database Explorer States
  const [selectedTable, setSelectedTable] = useState('home_visits');
  const [tableData, setTableData] = useState([]);
  const [loadingData, setLoadingData] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRowDetail, setSelectedRowDetail] = useState(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    if (activeTab === 'database') {
      fetchTableData(selectedTable);
    }
  }, [activeTab, selectedTable]);

  const fetchUsers = async () => {
    setLoadingUsers(true);
    const { data, error } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
    if (!error && data) setUsers(data);
    setLoadingUsers(false);
  };

  const fetchTableData = async (tableName) => {
    setLoadingData(true);
    setTableData([]);
    setSelectedRowDetail(null);
    try {
      const { data, error } = await supabase.from(tableName).select('*').limit(200);
      if (error) throw error;
      setTableData(data || []);
    } catch (err) {
      showMessage('error', `เกิดข้อผิดพลาดในการโหลดตาราง ${tableName}: ${err.message}`);
    } finally {
      setLoadingData(false);
    }
  };

  const showMessage = (type, text) => {
    setActionMessage({ type, text });
    setTimeout(() => setActionMessage({ type: '', text: '' }), 4000);
  };

  const handleUpdateUser = async (id, field, value) => {
    const { error } = await supabase.from('profiles').update({ [field]: value }).eq('id', id);
    if (error) {
      showMessage('error', `เกิดข้อผิดพลาด: ${error.message}`);
    } else {
      showMessage('success', 'อัปเดตข้อมูลผู้ใช้สำเร็จ');
      fetchUsers();
    }
  };

  const handleDeleteUser = async (id, email) => {
    if (!window.confirm(`🚨 คำเตือน: คุณต้องการลบสิทธิ์การเข้าใช้งานของ\nอีเมล: ${email} ใช่หรือไม่?\n(ข้อมูลการเยี่ยมบ้านที่ผู้ใช้นี้เคยบันทึกไว้จะไม่ถูกลบ)`)) return;
    
    const { error } = await supabase.from('profiles').delete().eq('id', id);
    if (error) {
      showMessage('error', `ลบผู้ใช้ไม่สำเร็จ: ${error.message}`);
    } else {
      showMessage('success', `ลบผู้ใช้ ${email} ออกจากระบบแล้ว`);
      fetchUsers();
    }
  };

  const handleResetPassword = async (email) => {
    if (!window.confirm(`ส่งอีเมล "รีเซ็ตรหัสผ่าน" ไปยัง ${email} ใช่หรือไม่?`)) return;
    
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) {
      showMessage('error', `ส่งอีเมลไม่สำเร็จ: ${error.message}`);
    } else {
      showMessage('success', `ส่งลิงก์ตั้งรหัสผ่านใหม่ไปที่อีเมล ${email} แล้วครับ`);
    }
  };

  const handleDeleteRow = async (id) => {
    if (!window.confirm(`🚨 คำเตือน: คุณต้องการลบแถวข้อมูลนี้ (ID: ${id}) ออกจากตาราง ${selectedTable} โดยตรงใช่หรือไม่?`)) return;
    try {
      const { error } = await supabase.from(selectedTable).delete().eq('id', id);
      if (error) throw error;
      showMessage('success', `ลบแถวข้อมูล ID: ${id} ออกจากตาราง ${selectedTable} สำเร็จ`);
      fetchTableData(selectedTable);
    } catch (err) {
      showMessage('error', `ลบข้อมูลไม่สำเร็จ: ${err.message}`);
    }
  };

  // กรองตารางสำหรับ Database Explorer
  const filteredTableData = tableData.filter(row => {
    if (!searchQuery.trim()) return true;
    const str = JSON.stringify(row).toLowerCase();
    return str.includes(searchQuery.toLowerCase());
  });

  const getColumns = () => {
    if (tableData.length === 0) return [];
    return Object.keys(tableData[0]);
  };

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 animate-fade-in max-w-7xl mx-auto">
      
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 border-b pb-4 gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <span className="text-3xl">⚙️</span> การจัดการสำหรับผู้ดูแลระบบ (Admin Panel)
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            สิทธิ์การจัดการบัญชีผู้ใช้งาน และการเปิดเข้าดู/จัดการฐานข้อมูลโดยตรงโดยไม่ต้องล็อกอินเว็บ Supabase
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a 
            href="https://supabase.com/dashboard/project/zwoukqjxsdogffxxcasw" 
            target="_blank" 
            rel="noopener noreferrer" 
            className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3.5 py-2 rounded-xl shadow-sm transition flex items-center gap-1.5"
            title="เปิด Supabase Official Cloud Dashboard ในแท็บใหม่"
          >
            🔗 ลิงก์ Supabase Official
          </a>
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="flex gap-2 mb-6 bg-slate-100 p-1.5 rounded-2xl max-w-md">
        <button
          onClick={() => setActiveTab('users')}
          className={`flex-1 py-2.5 px-4 rounded-xl text-xs md:text-sm font-bold transition-all ${
            activeTab === 'users' ? 'bg-white text-blue-700 shadow-md' : 'text-slate-600 hover:bg-slate-200/60'
          }`}
        >
          👥 จัดการสิทธิ์ผู้ใช้ ({users.length})
        </button>

        <button
          onClick={() => setActiveTab('database')}
          className={`flex-1 py-2.5 px-4 rounded-xl text-xs md:text-sm font-bold transition-all ${
            activeTab === 'database' ? 'bg-emerald-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-200/60'
          }`}
        >
          🗄️ ตารางฐานข้อมูลโดยตรง (Direct Explorer)
        </button>
      </div>

      {actionMessage.text && (
        <div className={`mb-6 p-4 rounded-xl text-sm font-bold shadow-sm ${actionMessage.type === 'error' ? 'bg-red-50 text-red-600 border border-red-200' : 'bg-green-50 text-green-700 border border-green-200'}`}>
          {actionMessage.type === 'error' ? '❌ ' : '✅ '}{actionMessage.text}
        </div>
      )}

      {/* ================= TAB 1: USER MANAGEMENT ================= */}
      {activeTab === 'users' && (
        <div>
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-slate-800 text-sm">รายชื่อบัญชีผู้ใช้งานและสถานะอนุมัติ</h3>
            <button onClick={fetchUsers} className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-lg font-bold transition-colors">
              🔄 รีเฟรชรายชื่อ
            </button>
          </div>

          {loadingUsers ? (
            <div className="text-center py-10 text-gray-400 font-medium animate-pulse">กำลังโหลดข้อมูลผู้ใช้...</div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-gray-200">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-gray-50 border-b border-gray-200 text-gray-600">
                  <tr>
                    <th className="p-4 font-bold">อีเมลผู้ใช้งาน</th>
                    <th className="p-4 font-bold text-center">สถานะอนุมัติ</th>
                    <th className="p-4 font-bold text-center">ระดับสิทธิ์ (Role)</th>
                    <th className="p-4 font-bold text-center">จัดการบัญชี / รหัสผ่าน</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {users.map(user => (
                    <tr key={user.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="p-4 font-medium text-gray-700">{user.email}</td>
                      
                      <td className="p-4 text-center">
                        <button
                          onClick={() => handleUpdateUser(user.id, 'is_approved', !user.is_approved)}
                          className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all shadow-sm ${user.is_approved ? 'bg-green-100 text-green-700 hover:bg-green-200' : 'bg-orange-100 text-orange-700 hover:bg-orange-200'}`}
                        >
                          {user.is_approved ? '✅ อนุมัติแล้ว' : '⏳ รออนุมัติ'}
                        </button>
                      </td>
                      
                      <td className="p-4 text-center">
                        <select
                          value={user.role}
                          onChange={(e) => handleUpdateUser(user.id, 'role', e.target.value)}
                          className="border border-gray-300 rounded-lg p-1.5 text-xs font-bold bg-white focus:ring-2 focus:ring-blue-500 cursor-pointer"
                        >
                          <option value="teacher">👨‍🏫 Teacher</option>
                          <option value="admin">👑 Admin</option>
                        </select>
                      </td>

                      <td className="p-4 text-center">
                        <div className="flex justify-center items-center gap-2">
                          <button 
                            onClick={() => handleResetPassword(user.email)}
                            title="ส่งลิงก์ให้ผู้ใช้ตั้งรหัสผ่านใหม่ทางอีเมล"
                            className="bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white border border-blue-200 px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
                          >
                            🔑 รีเซ็ตรหัสผ่าน
                          </button>
                          <button 
                            onClick={() => handleDeleteUser(user.id, user.email)}
                            title="ลบสิทธิ์การเข้าถึงระบบ"
                            className="bg-red-50 text-red-600 hover:bg-red-600 hover:text-white border border-red-200 px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
                          >
                            🗑️ ลบผู้ใช้
                          </button>
                        </div>
                      </td>

                    </tr>
                  ))}
                  {users.length === 0 && (
                    <tr>
                      <td colSpan="4" className="text-center p-8 text-gray-500 font-medium">ไม่พบข้อมูลผู้ใช้งาน</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ================= TAB 2: DIRECT DATABASE EXPLORER ================= */}
      {activeTab === 'database' && (
        <div className="space-y-4">
          
          <div className="bg-emerald-50/80 p-4 rounded-xl border border-emerald-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h3 className="font-bold text-emerald-900 text-sm flex items-center gap-2">
                <span>⚡</span> เข้าถึงฐานข้อมูล Supabase โดยตรงภายในแอป (ไม่ต้องล็อกอิน Supabase เว็บเพิ่ม)
              </h3>
              <p className="text-xs text-emerald-700 mt-0.5">
                เลือกตารางด้านล่างเพื่อเปิดดู ค้นหา ตรวจสอบ หรือลบข้อมูลในฐานข้อมูล PostgreSQL ได้ทันที
              </p>
            </div>

            <div className="flex items-center gap-3">
              <select
                value={selectedTable}
                onChange={(e) => setSelectedTable(e.target.value)}
                className="bg-white border border-emerald-300 text-emerald-900 font-bold px-3 py-2 rounded-xl text-xs shadow-sm cursor-pointer focus:ring-2 focus:ring-emerald-500"
              >
                <option value="home_visits">🏠 ตาราง home_visits (ข้อมูลเยี่ยมบ้าน)</option>
                <option value="profiles">👤 ตาราง profiles (สิทธิ์ผู้ใช้งาน)</option>
                <option value="students">🎓 ตาราง students (ข้อมูลนักเรียน)</option>
                <option value="household_members">👨‍👩‍👧‍👦 ตาราง household_members (สมาชิกในบ้าน)</option>
              </select>

              <button
                onClick={() => fetchTableData(selectedTable)}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3.5 py-2 rounded-xl text-xs transition shadow-sm"
              >
                🔄 ดึงข้อมูลตาราง
              </button>
            </div>
          </div>

          {/* Search Bar */}
          <div className="flex justify-between items-center gap-4">
            <input
              type="text"
              placeholder={`🔍 ค้นหาในตาราง ${selectedTable}...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="border p-2.5 rounded-xl text-xs w-full max-w-md bg-white border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <span className="text-xs font-bold text-slate-500">
              พบ {filteredTableData.length} จาก {tableData.length} แถว
            </span>
          </div>

          {/* Table Data View */}
          {loadingData ? (
            <div className="text-center py-12 text-emerald-600 font-bold animate-pulse">กำลังโหลดตาราง {selectedTable}...</div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm max-h-[500px] overflow-y-auto">
              {filteredTableData.length > 0 ? (
                <table className="w-full text-left text-xs whitespace-nowrap">
                  <thead className="bg-slate-100 sticky top-0 z-10 border-b text-slate-700 font-bold">
                    <tr>
                      <th className="p-3 text-center border-r">จัดการ</th>
                      {getColumns().map(col => (
                        <th key={col} className="p-3 border-r font-mono text-slate-800">{col}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredTableData.map((row, idx) => (
                      <tr key={row.id || idx} className="hover:bg-emerald-50/40 transition-colors">
                        <td className="p-2 text-center border-r">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => setSelectedRowDetail(row)}
                              className="bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-600 hover:text-white px-2 py-1 rounded text-[11px] font-bold transition"
                            >
                              👁️ ดู JSON
                            </button>
                            {row.id && (
                              <button
                                onClick={() => handleDeleteRow(row.id)}
                                className="bg-red-50 text-red-600 border border-red-200 hover:bg-red-600 hover:text-white px-2 py-1 rounded text-[11px] font-bold transition"
                              >
                                🗑️ ลบ
                              </button>
                            )}
                          </div>
                        </td>
                        {getColumns().map(col => {
                          const val = row[col];
                          const displayVal = typeof val === 'object' ? JSON.stringify(val) : String(val ?? '-');
                          return (
                            <td key={col} className="p-3 border-r max-w-xs truncate font-mono text-slate-600" title={displayVal}>
                              {displayVal}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="text-center py-10 text-slate-400 font-medium">ไม่พบข้อมูลในตาราง {selectedTable}</div>
              )}
            </div>
          )}

          {/* JSON Detail Viewer Modal */}
          {selectedRowDetail && (
            <div className="fixed inset-0 bg-slate-900/70 z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl p-6 max-w-3xl w-full max-h-[85vh] overflow-y-auto shadow-2xl border">
                <div className="flex justify-between items-center border-b pb-3 mb-4">
                  <h4 className="font-bold text-slate-800 text-sm">
                    📄 ข้อมูลดิบรายแถว (Raw JSON Data) - {selectedTable}
                  </h4>
                  <button
                    onClick={() => setSelectedRowDetail(null)}
                    className="text-slate-400 hover:text-slate-700 font-bold px-2 py-1 text-sm rounded-lg hover:bg-slate-100"
                  >
                    ✖️ ปิด
                  </button>
                </div>
                <pre className="bg-slate-900 text-emerald-400 p-4 rounded-xl text-xs font-mono overflow-x-auto leading-relaxed">
                  {JSON.stringify(selectedRowDetail, null, 2)}
                </pre>
              </div>
            </div>
          )}

        </div>
      )}

    </div>
  );
}

export default AdminPanel;