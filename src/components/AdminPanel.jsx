import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

function AdminPanel() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionMessage, setActionMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
    if (!error && data) setUsers(data);
    setLoading(false);
  };

  const showMessage = (type, text) => {
    setActionMessage({ type, text });
    setTimeout(() => setActionMessage({ type: '', text: '' }), 4000);
  };

  // ฟังก์ชันอัปเดตสถานะและสิทธิ์ (ของเดิม)
  const handleUpdateUser = async (id, field, value) => {
    const { error } = await supabase.from('profiles').update({ [field]: value }).eq('id', id);
    if (error) {
      showMessage('error', `เกิดข้อผิดพลาด: ${error.message}`);
    } else {
      showMessage('success', 'อัปเดตข้อมูลผู้ใช้สำเร็จ');
      fetchUsers();
    }
  };

  // 🗑️ ฟังก์ชันใหม่: ลบสิทธิ์ผู้ใช้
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

  // 📧 ฟังก์ชันใหม่: ส่งลิงก์รีเซ็ตรหัสผ่าน
  const handleResetPassword = async (email) => {
    if (!window.confirm(`ส่งอีเมล "รีเซ็ตรหัสผ่าน" ไปยัง ${email} ใช่หรือไม่?`)) return;
    
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) {
      showMessage('error', `ส่งอีเมลไม่สำเร็จ: ${error.message}`);
    } else {
      showMessage('success', `ส่งลิงก์ตั้งรหัสผ่านใหม่ไปที่อีเมล ${email} แล้วครับ`);
    }
  };

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-center mb-6 border-b pb-4">
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <span className="text-3xl">⚙️</span> จัดการผู้ใช้งานระบบ
        </h2>
        <div className="flex items-center gap-3 mt-3 md:mt-0">
          <a 
            href="https://supabase.com/dashboard/project/zwoukqjxsdogffxxcasw" 
            target="_blank" 
            rel="noopener noreferrer" 
            className="text-sm bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2 rounded-lg shadow-sm transition flex items-center gap-1.5"
          >
            🗄️ ไปหลังบ้าน (Supabase)
          </a>
          <button onClick={fetchUsers} className="text-sm bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-lg font-medium transition-colors">
            🔄 รีเฟรชข้อมูล
          </button>
        </div>
      </div>

      {actionMessage.text && (
        <div className={`mb-6 p-4 rounded-xl text-sm font-bold shadow-sm ${actionMessage.type === 'error' ? 'bg-red-50 text-red-600 border border-red-200' : 'bg-green-50 text-green-700 border border-green-200'}`}>
          {actionMessage.type === 'error' ? '❌ ' : '✅ '}{actionMessage.text}
        </div>
      )}

      {loading ? (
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
  );
}

export default AdminPanel;