import { useState } from 'react';
import { supabase } from '../supabaseClient';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [registeredSuccessEmail, setRegisteredSuccessEmail] = useState(null);
  
  // สร้าง State เพื่อสลับระหว่างหน้า "ล็อกอิน" กับ "สมัครสมาชิก"
  const [isLoginView, setIsLoginView] = useState(true);

  // ตรวจสอบเงื่อนไขรหัสผ่าน: มีตัวอักษร, ตัวเลข, ความยาว >= 8
  const hasLetter = /[a-zA-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const isMinLength = password.length >= 8;
  const isPasswordValid = hasLetter && hasNumber && isMinLength;

  // ตรวจสอบรูปแบบอีเมล (RFC-compliant deliverable format)
  const isValidEmail = (val) => {
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return emailRegex.test(val.trim());
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setErrorMsg('');
      const cleanEmail = email.trim().toLowerCase();

      // ตรวจสอบความถูกต้องของอีเมล
      if (!isValidEmail(cleanEmail)) {
        setErrorMsg('กรุณากรอกอีเมลที่ถูกต้องและสามารถรับ-ส่งอีเมลได้จริง (เช่น name@example.com)');
        setLoading(false);
        return;
      }
      
      if (isLoginView) {
        // ================= โหมดเข้าสู่ระบบ =================
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) throw error;
        
      } else {
        // ================= โหมดสมัครสมาชิกใหม่ =================
        // ตรวจสอบเงื่อนไขรหัสผ่าน: มีตัวอักษรและตัวเลขรวมกันไม่น้อยกว่า 8 ตัว
        if (!isPasswordValid) {
          setErrorMsg('รหัสผ่านต้องมีความยาวอย่างน้อย 8 ตัวอักษร และต้องประกอบด้วยตัวอักษร (A-Z, a-z) และตัวเลข (0-9) รวมกัน');
          setLoading(false);
          return;
        }

        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo: window.location.origin
          }
        });
        
        if (error) throw error;

        // กรณีอีเมลนี้มีอยู่ในระบบแล้ว (Supabase identities check)
        if (data?.user && data.user.identities && data.user.identities.length === 0) {
          setErrorMsg('อีเมลนี้ถูกลงทะเบียนไว้แล้ว กรุณาเข้าสู่ระบบ');
          setLoading(false);
          return;
        }

        // แสดงหน้าจอแจ้งเตือนให้ผู้ใช้ไปกดยืนยันอีเมล (Confirm Email) จาก Supabase
        setRegisteredSuccessEmail(cleanEmail);
      }

    } catch (error) {
      // แปลงข้อความ Error ภาษาอังกฤษ ให้เป็นภาษาไทยที่เข้าใจง่าย
      if (error.message.includes('Invalid login credentials')) {
        setErrorMsg('อีเมลหรือรหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง');
      } else if (error.message.includes('User already registered')) {
        setErrorMsg('อีเมลนี้ถูกใช้งานแล้ว กรุณาเข้าสู่ระบบ');
      } else if (error.message.includes('Email not confirmed')) {
        setErrorMsg('อีเมลนี้ยังไม่ได้กดยืนยัน กรุณาตรวจสอบกล่องข้อความในอีเมลของคุณแล้วกดปุ่มยืนยัน (Confirm Email) จาก Supabase ก่อนเข้าสู่ระบบ');
      } else if (error.message.includes('Password should be at least')) {
        setErrorMsg('รหัสผ่านต้องมีความยาวอย่างน้อย 8 ตัวอักษร');
      } else {
        setErrorMsg(error.message);
      }
    } finally {
      setLoading(false);
    }
  };

  // หน้าจอแสดงผลเมื่อสมัครสมาชิกสำเร็จ (แจ้งให้ไปยืนยันอีเมลจาก Supabase)
  if (registeredSuccessEmail) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4 relative overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-blue-300 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-emerald-300 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>

        <div className="bg-white p-8 md:p-10 rounded-3xl shadow-xl w-full max-w-md relative z-10 text-center animate-fade-in border border-slate-100">
          <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full mx-auto mb-6 flex items-center justify-center text-4xl shadow-inner">
            📬
          </div>
          <h2 className="text-2xl font-black text-slate-800 mb-2">สมัครสมาชิกสำเร็จ!</h2>
          <div className="inline-block bg-blue-50 text-blue-800 px-3 py-1 rounded-full text-xs font-bold mb-4 border border-blue-100">
            {registeredSuccessEmail}
          </div>
          <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl text-left text-xs space-y-2 mb-6">
            <p className="font-bold text-amber-900 flex items-center gap-1.5 text-sm">
              <span>⚠️</span> ขั้นตอนต่อไป: กดยืนยันอีเมล (Confirm Email)
            </p>
            <p className="text-amber-800 leading-relaxed">
              1. ระบบได้ส่งลิงก์ยืนยันตัวตนไปยังอีเมลของคุณเรียบร้อยแล้ว<br />
              2. กรุณาเปิดกล่องจดหมาย และคลิกลิงก์ <strong>Confirm your mail</strong> จาก Supabase เพื่อเปิดใช้งานบัญชี<br />
              3. หลังจากยืนยันอีเมลและแอดมินอนุมัติสิทธิ์แล้ว คุณจะสามารถเข้าใช้งานระบบได้ทันที
            </p>
            <p className="text-[11px] text-amber-600 italic">
              * หากไม่พบในกล่องข้อความหลัก กรุณาตรวจสอบในโฟลเดอร์ <strong>Junk / Spam</strong>
            </p>
          </div>

          <button
            onClick={() => {
              setRegisteredSuccessEmail(null);
              setIsLoginView(true);
              setEmail(registeredSuccessEmail);
              setPassword('');
              setErrorMsg('');
            }}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-xl shadow-md hover:shadow-lg transition-all"
          >
            ← ไปยังหน้าเข้าสู่ระบบ (Login)
          </button>
        </div>
      </div>
    );
  }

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
              className="w-full border border-gray-300 p-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50 text-sm"
              placeholder="teacher@school.com"
            />
            {!isLoginView && (
              <p className="text-[11px] text-slate-400 mt-1">
                * ต้องเป็นอีเมลที่ใช้งานได้จริงเพื่อรับลิงก์ยืนยันตัวตนจาก Supabase
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">รหัสผ่าน</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full border border-gray-300 p-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50 text-sm"
              placeholder={isLoginView ? '••••••••' : '•••••••• (ตัวอักษรและตัวเลขอย่างน้อย 8 ตัว)'}
            />

            {/* Checklist ตรวจสอบเงื่อนไขรหัสผ่านเฉพาะหน้าสมัครสมาชิก */}
            {!isLoginView && (
              <div className="mt-2.5 p-2.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1 text-xs">
                <div className="font-bold text-slate-700 text-[11px] mb-1">ข้อกำหนดรหัสผ่าน:</div>
                <div className={`flex items-center gap-1.5 ${isMinLength ? 'text-green-600 font-bold' : 'text-slate-500'}`}>
                  <span>{isMinLength ? '✓' : '○'}</span>
                  <span>ความยาวไม่น้อยกว่า 8 ตัวอักษร ({password.length}/8)</span>
                </div>
                <div className={`flex items-center gap-1.5 ${hasLetter ? 'text-green-600 font-bold' : 'text-slate-500'}`}>
                  <span>{hasLetter ? '✓' : '○'}</span>
                  <span>มีตัวอักษรภาษาอังกฤษ (A-Z หรือ a-z)</span>
                </div>
                <div className={`flex items-center gap-1.5 ${hasNumber ? 'text-green-600 font-bold' : 'text-slate-500'}`}>
                  <span>{hasNumber ? '✓' : '○'}</span>
                  <span>มีตัวเลข (0-9)</span>
                </div>
              </div>
            )}
          </div>

          {errorMsg && (
            <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm border border-red-200 font-semibold text-center leading-relaxed">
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