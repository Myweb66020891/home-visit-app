import { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import VisitForm from './components/VisitForm';
import Dashboard from './components/Dashboard';
import Login from './components/Login';
import AdminPanel from './components/AdminPanel';

function App() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [loading, setLoading] = useState(true);
  const [editVisitId, setEditVisitId] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      setSession(session);
      if (session) await fetchProfile(session.user.id);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setSession(session);
      if (session) await fetchProfile(session.user.id);
      else setProfile(null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchProfile = async (userId) => {
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).single();
    if (data) setProfile(data);
  };

  const handleLogout = async () => {
    if (window.confirm('คุณต้องการออกจากระบบใช่หรือไม่?')) await supabase.auth.signOut();
  };

  const navigateTo = (page) => {
    setCurrentPage(page);
    setEditVisitId(null);
  };

  const handleEdit = (id) => {
    setEditVisitId(id);
    setCurrentPage('form');
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center font-bold text-gray-500 bg-slate-50">กำลังตรวจสอบสิทธิ์...</div>;
  if (!session) return <Login />;
  
  if (profile && profile.is_approved === false) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4 text-center">
        <div className="bg-white p-10 rounded-2xl shadow-xl max-w-md border border-gray-100">
          <div className="text-6xl mb-6">⏳</div>
          <h2 className="text-2xl font-bold text-orange-600 mb-3">บัญชีของคุณรอการอนุมัติ</h2>
          <p className="text-gray-600 mb-8 leading-relaxed">กรุณารอผู้ดูแลระบบ (Admin) ตรวจสอบและอนุมัติสิทธิ์การเข้าใช้งานของคุณ เพื่อเข้าสู่ระบบบันทึกข้อมูล</p>
          <button onClick={handleLogout} className="text-gray-500 font-semibold hover:text-red-600 transition-colors">← ออกจากระบบ</button>
        </div>
      </div>
    );
  }

  const isAdmin = profile?.role === 'admin';

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      
      {/* 🌟 Navbar แบบ Glassmorphism (โปร่งแสงและเบลอพื้นหลัง) */}
      <nav className="sticky top-0 z-40 w-full bg-white/80 backdrop-blur-md border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center h-auto md:h-16 py-3 md:py-0 gap-4">
            
            {/* โลโก้ และ เมนูหลัก */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="text-xl font-extrabold text-blue-700 mr-4 tracking-tight flex items-center gap-2">
                <span className="text-2xl">🏫</span> 
                <span className="hidden sm:inline">ระบบเยี่ยมบ้าน</span>
              </div>
              
              <button onClick={() => navigateTo('dashboard')} className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all duration-200 ${currentPage === 'dashboard' ? 'bg-blue-600 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`}>
                📊 แดชบอร์ด
              </button>
              
              <button onClick={() => navigateTo('form')} className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all duration-200 ${currentPage === 'form' ? 'bg-blue-600 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`}>
                📝 {editVisitId ? 'แก้ไขข้อมูล' : 'เพิ่มข้อมูล'}
              </button>
              
              {isAdmin && (
                <button onClick={() => navigateTo('admin')} className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all duration-200 border-2 ${currentPage === 'admin' ? 'bg-red-50 text-red-700 border-red-200' : 'border-transparent text-gray-500 hover:bg-gray-100 hover:text-gray-900'}`}>
                  ⚙️ จัดการระบบ
                </button>
              )}
            </div>

            {/* โปรไฟล์ผู้ใช้ และ ปุ่มออกจากระบบ */}
            <div className="flex items-center gap-4 bg-gray-50/50 px-4 py-1.5 rounded-full border border-gray-200 shadow-inner">
              <div className="text-xs sm:text-sm flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${isAdmin ? 'bg-red-500' : 'bg-green-500'}`}></div>
                <span className="font-medium text-gray-700 truncate max-w-[150px]">{session.user.email}</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold text-white shadow-sm ${isAdmin ? 'bg-gradient-to-r from-red-500 to-red-600' : 'bg-gradient-to-r from-blue-500 to-blue-600'}`}>
                  {isAdmin ? 'ADMIN' : 'TEACHER'}
                </span>
              </div>
              <div className="h-4 w-px bg-gray-300"></div>
              <button onClick={handleLogout} className="text-red-500 font-semibold text-sm hover:text-red-700 transition-colors p-1">
                ออกจากระบบ
              </button>
            </div>
            
          </div>
        </div>
      </nav>

      {/* 🌟 พื้นที่แสดงเนื้อหา (Content Area) */}
      <main className="py-6 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        {currentPage === 'admin' && isAdmin ? <AdminPanel /> : 
         currentPage === 'dashboard' ? <Dashboard onEdit={handleEdit} /> : 
         <VisitForm editId={editVisitId} onComplete={() => navigateTo('dashboard')} />}
      </main>

    </div>
  );
}

export default App;