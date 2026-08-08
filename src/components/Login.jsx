import { useState } from 'react';
import { supabase } from '../supabaseClient';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  
  // สร้าง State เพื่อสลับระหว่างหน้า "ล็อกอิน" กับ "สมัครสมาชิก"
  const [isLoginView, setIsLoginView] = useState(true);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setErrorMsg('');
      
      if (isLoginView) {
        // ================= โหมดเข้าสู่ระบบ =================
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        
      } else {
        // ================= โหมดสมัครสมาชิกใหม่ =================
        const { error } = await supabase.auth.signUp({
          email,
          password,
        });
        
        if (error) throw error;
        
        // เมื่อสมัครเสร็จ ระบบ Supabase จะล็อกอินให้อัตโนมัติ 
        // และจะถูกเด้งไปหน้า "รอการอนุมัติ" ทันทีเพราะ Trigger ที่เราตั้งไว้
      }

    } catch (error) {
      // แปลงข้อความ Error ภาษาอังกฤษ ให้เป็นภาษาไทยที่เข้าใจง่าย
      if (error.message.includes('Invalid login credentials')) {
        setErrorMsg('อีเมลหรือรหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง');
      } else if (error.message.includes('User already registered')) {
        setErrorMsg('อีเมลนี้ถูกใช้งานแล้ว กรุณาเข้าสู่ระบบ');
      } else if (error.message.includes('Password should be at least')) {
        setErrorMsg('รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร');
      } else {
        setErrorMsg(error.message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4 relative overflow-hidden">
      
      {/* ตกแต่งพื้นหลัง */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-blue-300 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-red-300 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>

      <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md relative z-10">
        <div className="text-center mb-8">
          <div className="w-24 h-24 mx-auto mb-4 flex items-center justify-center">
            <img src="/logo.png" alt="Student Home Visit Logo" className="w-full h-full object-contain filter drop-shadow-md" />
          </div>
          <h1 className="text-2xl font-bold text-gray-800">Student Home Visit</h1>
          <p className="text-gray-500 mt-2">
            {isLoginView ? 'เข้าสู่ระบบเพื่อใช้งาน (สำหรับบุคลากร)' : 'ลงทะเบียนบัญชีใหม่ (สำหรับคุณครู)'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">อีเมลผู้ใช้งาน</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full border border-gray-300 p-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50"
              placeholder="teacher@school.com"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">รหัสผ่าน</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full border border-gray-300 p-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50"
              placeholder="•••••••• (อย่างน้อย 6 ตัวอักษร)"
            />
          </div>

          {errorMsg && (
            <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm border border-red-200 font-semibold text-center">
              ⚠️ {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className={`w-full text-white font-bold py-3 px-4 rounded-xl transition-all transform hover:scale-[1.02] ${
              loading ? 'bg-blue-400 cursor-wait' : 'bg-blue-600 hover:bg-blue-700 shadow-md hover:shadow-lg'
            }`}
          >
            {loading ? 'กำลังประมวลผล...' : (isLoginView ? 'เข้าสู่ระบบ' : 'สมัครสมาชิก')}
          </button>
        </form>

        {/* ================= ปุ่มสลับโหมด ================= */}
        <div className="mt-8 text-center text-sm border-t pt-6">
          <p className="text-gray-600">
            {isLoginView ? 'ยังไม่มีบัญชีใช้งานใช่หรือไม่?' : 'มีบัญชีอยู่แล้วใช่หรือไม่?'}
          </p>
          <button 
            type="button"
            onClick={() => {
              setIsLoginView(!isLoginView);
              setErrorMsg(''); // เคลียร์ข้อความแจ้งเตือนตอนสลับหน้า
              setEmail('');
              setPassword('');
            }}
            className="mt-2 text-blue-600 font-bold hover:text-blue-800 underline decoration-2 underline-offset-4"
          >
            {isLoginView ? 'สร้างบัญชีใหม่ (Sign Up)' : 'กลับไปหน้าเข้าสู่ระบบ (Login)'}
          </button>
        </div>

      </div>
    </div>
  );
}

export default Login;