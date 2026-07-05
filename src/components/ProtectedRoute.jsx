import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { Navigate } from 'react-router-dom';

function ProtectedRoute({ children, allowedRole }) {
  const [userRole, setUserRole] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function checkRole() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      // ดึง role จากตาราง profiles ตาม Database Schema ของเรา
      const { data } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();
        
      if (data) setUserRole(data.role);
      setLoading(false);
    }
    checkRole();
  }, []);

  if (loading) return <div>กำลังตรวจสอบสิทธิ์...</div>;
  if (!userRole) return <Navigate to="/login" />;
  if (allowedRole && userRole !== allowedRole) return <div>คุณไม่มีสิทธิ์เข้าถึงหน้านี้</div>;

  return children;
}

export default ProtectedRoute;