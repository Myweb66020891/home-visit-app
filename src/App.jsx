import { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import VisitForm from './components/VisitForm';
import Dashboard from './components/Dashboard';
import Login from './components/Login';
import AdminPanel from './components/AdminPanel';
import UserManual from './components/UserManual';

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

  if (loading) return <div className="min-h-screen flex items-center justify-center font-bold text-gray-400 bg-slate-50 text-xl animate-pulse">กำลังตรวจสอบสิทธิ์...</div>;
  if (!session) return <Login />;
  
  if (profile && profile.is_approved === false) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4 text-center">
        <div className="bg-white p-12 rounded-3xl shadow-xl max-w-md border border-gray-100">
          <div className="text-7xl mb-6 drop-shadow-md">⏳</div>
          <h2 className="text-2xl font-bold text-orange-600 mb-4">บัญชีรอการอนุมัติ</h2>
          <p className="text-gray-500 mb-8 leading-relaxed">กรุณารอผู้ดูแลระบบ (Admin) ตรวจสอบและอนุมัติสิทธิ์ เพื่อเข้าใช้งานระบบบันทึกการเยี่ยมบ้าน</p>
          <button onClick={handleLogout} className="text-gray-400 font-bold hover:text-red-500 transition-colors">← ออกจากระบบ</button>
        </div>
      </div>
    );
  }

  const isAdmin = profile?.role === 'admin';

  return (
    <div className="min-h-screen bg-slate-50 font-sans selection:bg-blue-200">
      
      {/* 🌟 Navbar แบบพรีเมียม */}
      <nav className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-lg border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row justify-between items-center h-auto lg:h-20 py-3 lg:py-0 gap-3 lg:gap-4">
            
            {/* โลโก้ และ เมนู */}
            <div className="flex flex-col sm:flex-row items-center gap-3 lg:gap-6 w-full lg:w-auto justify-between lg:justify-start">
              <div className="text-xl lg:text-2xl font-black text-slate-800 flex items-center gap-2.5 shrink-0 cursor-pointer" onClick={() => navigateTo('dashboard')}>
                <img src="/logo.png" alt="Logo" className="w-9 h-9 lg:w-10 lg:h-10 object-contain shrink-0" /> 
                <span className="bg-gradient-to-r from-blue-800 to-indigo-700 bg-clip-text text-transparent font-bold tracking-tight">Student Home Visit</span>
              </div>
              
              <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto max-w-full pb-1 sm:pb-0">
                <button onClick={() => navigateTo('dashboard')} className={`px-3.5 py-2 text-xs lg:text-sm font-bold rounded-xl transition-all duration-300 whitespace-nowrap ${currentPage === 'dashboard' ? 'bg-blue-600 text-white shadow-md shadow-blue-200 transform scale-105' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`}>
                  📊 แดชบอร์ด
                </button>
                
                <button onClick={() => navigateTo('form')} className={`px-3.5 py-2 text-xs lg:text-sm font-bold rounded-xl transition-all duration-300 whitespace-nowrap ${currentPage === 'form' ? 'bg-blue-600 text-white shadow-md shadow-blue-200 transform scale-105' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`}>
                  📝 {editVisitId ? 'แก้ไขข้อมูลนักเรียน' : 'เพิ่มข้อมูลใหม่'}
                </button>
                
                {isAdmin && (
                  <>
                    <button onClick={() => navigateTo('admin')} className={`px-3.5 py-2 text-xs lg:text-sm font-bold rounded-xl transition-all duration-300 border-2 whitespace-nowrap ${currentPage === 'admin' ? 'bg-red-50 text-red-700 border-red-200 shadow-sm' : 'border-transparent text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`}>
                      ⚙️ จัดการระบบ
                    </button>
                    <a 
                      href="https://supabase.com/dashboard/project/zwoukqjxsdogffxxcasw" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="px-3.5 py-2 text-xs lg:text-sm font-bold rounded-xl transition-all duration-300 border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-600 hover:text-white shadow-sm whitespace-nowrap flex items-center gap-1"
                      title="เข้าถึงระบบฐานข้อมูล Supabase โดยตรง (เฉพาะผู้ดูแลระบบ)"
                    >
                      🗄️ ไปหลังบ้าน
                    </a>
                  </>
                )}

                <button onClick={() => navigateTo('manual')} className={`px-3.5 py-2 text-xs lg:text-sm font-bold rounded-xl transition-all duration-300 whitespace-nowrap ${currentPage === 'manual' ? 'bg-blue-600 text-white shadow-md shadow-blue-200 transform scale-105' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`}>
                  📖 คู่มือการใช้งาน
                </button>
              </div>
            </div>

            {/* โปรไฟล์ผู้ใช้ */}
            <div className="flex items-center gap-3 bg-white px-4 py-1.5 rounded-2xl border border-gray-100 shadow-sm shrink-0">
              <div className="text-xs lg:text-sm flex items-center gap-2 text-left">
                <span className="font-semibold text-gray-700 truncate max-w-[150px] lg:max-w-[180px]">{session.user.email}</span>
                <span className={`px-2 py-0.5 rounded-lg text-[10px] lg:text-[11px] font-black text-white shadow-sm tracking-wider inline-block text-center ${isAdmin ? 'bg-gradient-to-r from-rose-500 to-red-600' : 'bg-gradient-to-r from-indigo-500 to-blue-600'}`}>
                  {isAdmin ? 'ADMIN' : 'TEACHER'}
                </span>
              </div>
              <div className="h-6 w-[1px] bg-gray-200"></div>
              <button onClick={handleLogout} className="text-gray-400 hover:text-red-600 font-bold p-1 rounded-lg hover:bg-red-50 transition-all">
                <svg className="w-4 h-4 lg:w-5 lg:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path></svg>
              </button>
            </div>
            
          </div>
        </div>
      </nav>

      {/* 🌟 พื้นที่เนื้อหา */}
      <main className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        {currentPage === 'admin' && isAdmin ? <AdminPanel /> : 
         currentPage === 'manual' ? <UserManual isAdmin={isAdmin} /> :
         currentPage === 'dashboard' ? <Dashboard onEdit={handleEdit} /> : 
         <VisitForm editId={editVisitId} onComplete={() => navigateTo('dashboard')} />}
      </main>

    </div>
  );
}

export default App;