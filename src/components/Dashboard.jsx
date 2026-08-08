import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from '../supabaseClient';
import * as XLSX from 'xlsx';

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
  const fileInputRef = useRef(null);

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
  const [pdfLoadingId, setPdfLoadingId] = useState(null);

  // 🌟 ฟังก์ชันตรวจสอบว่าเยี่ยม/แก้ไขแล้วหรือยัง (สำหรับช่องสีแดง 2)
  const isVisitEdited = (v) => {
    if (v.import_status === 'edited') return true;
    return !!(
      v.informant ||
      v.housing_type ||
      v.latitude ||
      v.photo_context ||
      v.is_registered_poor ||
      (Array.isArray(v.chores) && v.chores.length > 0) ||
      (Array.isArray(v.risk_health) && v.risk_health.length > 0) ||
      (Array.isArray(v.risk_welfare) && v.risk_welfare.length > 0) ||
      (v.avg_income_per_person !== null && v.avg_income_per_person !== undefined && v.avg_income_per_person !== '')
    );
  };

  // 🌟 ฟังก์ชันจัดการการ Import ไฟล์ Excel (ช่องสีแดง 1)
  const handleImportExcelClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setLoading(true);
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { type: 'array' });
      const firstSheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[firstSheetName];

      const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
      if (!rows || rows.length === 0) {
        alert('ไม่พบข้อมูลในไฟล์ครับ');
        return;
      }

      // ค้นหาแถวที่เป็น Header (ปกติคือ แถวที่ 6)
      let headerRowIdx = -1;
      for (let i = 0; i < Math.min(20, rows.length); i++) {
        const rowStr = rows[i].map(c => String(c).trim()).join(' ');
        if (['รหัสประจำตัว', 'ชื่อ', 'ลำดับ', 'คำนำหน้า'].some(k => rowStr.includes(k))) {
          headerRowIdx = i;
          break;
        }
      }

      const headerRow = headerRowIdx !== -1 ? rows[headerRowIdx].map(c => String(c).trim()) : [];

      const getColIndex = (keywords, excludeKeywords = []) => {
        if (headerRowIdx === -1) return -1;
        return headerRow.findIndex(h => 
          keywords.some(k => h.toLowerCase().includes(k.toLowerCase())) &&
          !excludeKeywords.some(ex => h.toLowerCase().includes(ex.toLowerCase()))
        );
      };

      const colStudentId = getColIndex(['รหัสประจำตัว', 'เลขประจำตัว']);
      const colPrefix = getColIndex(['คำนำหน้า']);
      const colFirstName = getColIndex(['ชื่อ (ไทย)', 'ชื่อ'], ['คำนำหน้า', 'ผู้ปกครอง', 'บิดา', 'มารดา']);
      const colLastName = getColIndex(['นามสกุล (ไทย)', 'นามสกุล'], ['คำนำหน้า', 'ผู้ปกครอง', 'บิดา', 'มารดา']);
      const colClass = getColIndex(['กลุ่มเรียน', 'ระดับชั้น', 'ชั้น']);
      const colStudentPhone = getColIndex(['โทรศัพท์', 'เบอร์โทร'], ['ผู้ปกครอง', 'บิดา', 'มารดา']);
      const colStudentEmail = getColIndex(['อีเมล์', 'อีเมล']);
      const colGuardianName = getColIndex(['ชื่อ(ผู้ปกครอง)', 'ชื่อผู้ปกครอง', 'ชื่อ (ผู้ปกครอง)'], ['คำนำหน้า']);
      const colGuardianLastName = getColIndex(['นามสกุล(ผู้ปกครอง)', 'นามสกุลผู้ปกครอง', 'นามสกุล (ผู้ปกครอง)'], ['คำนำหน้า']);
      const colGuardianPhone = getColIndex(['โทรศัพท์(ผู้ปกครอง)', 'เบอร์โทรผู้ปกครอง', 'โทรศัพท์(บิดา/มารดา)']);

      const prefixes = ['นาย', 'นางสาว', 'นาง', 'เด็กชาย', 'เด็กหญิง', 'ด.ช.', 'ด.ญ.'];
      const newVisits = [];
      const startIdx = headerRowIdx !== -1 ? headerRowIdx + 1 : 0;

      for (let r = startIdx; r < rows.length; r++) {
        const row = rows[r];
        if (!row || row.length === 0) continue;

        const rowTextArr = row.map(cell => String(cell || '').trim());
        const rowTextStr = rowTextArr.join(' ');

        // 1. ตรวจจับระดับชั้น (class_level)
        let classLevel = colClass !== -1 ? String(row[colClass] || '').trim() : '';
        if (!classLevel) {
          const foundClass = rowTextArr.find(v => /ปว[ชส]\.\d\/\d/.test(v));
          if (foundClass) classLevel = foundClass;
        }

        // 2. ตรวจจับ รหัสนักเรียน (11 หลัก)
        let studentId = colStudentId !== -1 ? String(row[colStudentId] || '').trim() : '';
        if (!/^\d{11}$/.test(studentId)) {
          const foundId = rowTextArr.find(v => /^\d{11}$/.test(v));
          if (foundId) {
            studentId = foundId;
          } else {
            const matchEmailId = rowTextStr.match(/\b(\d{11})\b/);
            if (matchEmailId) studentId = matchEmailId[1];
          }
        }

        // 3. ตรวจจับ ชื่อ และ นามสกุล (โดยไม่สนใจคอลัมน์คำนำหน้าแยก และรองรับกรณีแถวเหลื่อม)
        let firstName = '';
        let lastName = '';

        const colBVal = String(row[1] || '').trim(); // คอลัมน์ B (ปกติคือรหัสนักเรียน แต่ถ้าช่องเหลื่อมจะกลายเป็นชื่อ)
        const colEVal = colFirstName !== -1 ? String(row[colFirstName] || '').trim() : '';
        const colFVal = colLastName !== -1 ? String(row[colLastName] || '').trim() : '';

        // ถ้าคอลัมน์ B เป็นข้อความชื่อภาษาไทย (ไม่ใช่นักเรียน ID และไม่ใช่คำนำหน้าโดดๆ)
        if (colBVal && !colBVal.match(/^\d+$/) && !prefixes.includes(colBVal)) {
          firstName = colBVal;
          if (colEVal && !prefixes.includes(colEVal) && !colEVal.match(/^\d+$/)) {
            lastName = colEVal;
          } else if (colFVal && !prefixes.includes(colFVal) && !colFVal.match(/^\d+$/)) {
            lastName = colFVal;
          }
        } else {
          // โครงสร้างคอลัมน์ปกติ
          if (colEVal && !prefixes.includes(colEVal)) {
            firstName = colEVal;
          }
          if (colFVal && !prefixes.includes(colFVal)) {
            lastName = colFVal;
          }
        }

        // ถ้า firstName เป็นคำนำหน้าโดดๆ ให้ล้างออก
        if (prefixes.includes(firstName)) {
          firstName = '';
        }

        // ข้ามแถวที่ไม่มีชื่อหรือรหัสนักเรียน
        if (!firstName && !studentId) continue;

        let studentPhone = colStudentPhone !== -1 ? String(row[colStudentPhone] || '').trim() : '';
        let studentEmail = colStudentEmail !== -1 ? String(row[colStudentEmail] || '').trim() : '';
        if (!studentEmail) {
          const foundEmail = rowTextArr.find(v => v.includes('@'));
          if (foundEmail) studentEmail = foundEmail;
        }

        let guardianName = colGuardianName !== -1 ? String(row[colGuardianName] || '').trim() : '';
        let guardianLastName = colGuardianLastName !== -1 ? String(row[colGuardianLastName] || '').trim() : '';
        let guardianPhone = colGuardianPhone !== -1 ? String(row[colGuardianPhone] || '').trim() : '';

        if (prefixes.includes(guardianName)) guardianName = '';
        if (prefixes.includes(guardianLastName)) guardianLastName = '';

        const guardianFullName = [guardianName, guardianLastName].filter(Boolean).join(' ');

        newVisits.push({
          student_first_name: firstName,
          student_last_name: lastName,
          class_level: classLevel,
          student_citizen_id: studentId,
          student_phone: studentPhone,
          student_email: studentEmail,
          guardian_name: guardianFullName,
          guardian_phone: guardianPhone,
          teacher_id: currentUser?.id
        });
      }

      if (newVisits.length === 0) {
        alert('ไม่สามารถอ่านรายชื่อนักเรียนจากไฟล์ได้ กรุณาตรวจสอบรูปแบบไฟล์ครับ');
        return;
      }

      const { error: insertErr } = await supabase.from('home_visits').insert(newVisits);
      if (insertErr) throw insertErr;

      alert(`🎉 นำเข้าข้อมูลสำเร็จทั้งหมด ${newVisits.length} รายการ!\nรายชื่อจะแสดงบนหน้าแดชบอร์ดทันที สามารถกด "แก้ไข" เพื่อลงข้อมูลการเยี่ยมบ้านต่อได้เลยครับ`);
      await checkUserRoleAndFetchData();
    } catch (err) {
      alert('เกิดข้อผิดพลาดในการนำเข้าไฟล์: ' + err.message);
    } finally {
      setLoading(false);
      if (e.target) e.target.value = '';
    }
  };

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
    
    const afterPrint = () => {
      setTimeout(() => {
        setIsPrinting(false);
      }, 5000);
    };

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

  const fetchFullDetailsSafe = async (visitId) => {
    try {
      const { data: visitData, error: visitError } = await supabase.from('home_visits').select('*').eq('id', visitId).single();
      if (visitError) throw visitError;
      const { data: membersData } = await supabase.from('household_members').select('*').eq('visit_id', visitId).order('member_number', { ascending: true });
      let imageUrls = [];
      let studentPhotoUrl = visitData?.student_photo_url || '';
      try {
        const { data: files } = await supabase.storage.from('visit_images').list('', { search: visitId });
        if (files && files.length > 0) {
          imageUrls = files.map(file => supabase.storage.from('visit_images').getPublicUrl(file.name).data.publicUrl);
          if (!studentPhotoUrl) {
            const profileFile = files.find(f => f.name.includes('profile_') || f.name.includes('avatar_'));
            if (profileFile) {
              studentPhotoUrl = supabase.storage.from('visit_images').getPublicUrl(profileFile.name).data.publicUrl;
            }
          }
        }
      } catch (err) {
        console.warn('Storage list error:', err);
      }
      return { visitData: visitData || {}, membersData: membersData || [], imageUrls: imageUrls || [], studentPhotoUrl };
    } catch (err) {
      console.error('fetchFullDetails error:', err);
      throw err;
    }
  };

  const handlePrint = async (visitId) => {
    try {
      setPdfLoadingId(visitId);
      const details = await fetchFullDetailsSafe(visitId);
      if (!details || !details.visitData) {
        throw new Error('ไม่พบข้อมูลบันทึกการเยี่ยมบ้านของนักเรียนรายนี้');
      }
      setPrintData(details);
      setIsPrinting(true);
    } catch (error) {
      alert('เกิดข้อผิดพลาดในการสร้างเอกสาร: ' + error.message);
      setIsPrinting(false);
    } finally {
      setPdfLoadingId(null);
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

  // ================= 🌟 ฟังก์ชัน Export เป็นไฟล์ Excel (.xlsx) ฉบับเต็ม =================
  const exportToExcel = async () => {
    if (processedVisits.length === 0) {
      alert('ไม่มีข้อมูลสำหรับส่งออกครับ');
      return;
    }

    try {
      // ดึงข้อมูลสมาชิกครัวเรือนทั้งหมดเพื่อคำนวณจำนวนและรายได้รวม
      const { data: allMembers } = await supabase.from('household_members').select('*');
      const membersByVisit = {};
      if (allMembers) {
        allMembers.forEach(m => {
          if (!membersByVisit[m.visit_id]) membersByVisit[m.visit_id] = [];
          membersByVisit[m.visit_id].push(m);
        });
      }

      const excelData = processedVisits.map((v, index) => {
        const members = membersByVisit[v.id] || [];
        const memberCount = members.length;
        const totalIncome = members.reduce((sum, m) => sum + Number(m.income_wage || 0) + Number(m.income_agri || 0) + Number(m.income_business || 0) + Number(m.income_welfare || 0) + Number(m.income_other || 0), 0);

        return {
          'ลำดับ': index + 1,
          'สถานะการเยี่ยมบ้าน': isVisitEdited(v) ? 'แก้ไขแล้ว' : 'รอแก้ไข',
          'เลขประจำตัวนักเรียน': v.student_citizen_id || '',
          'ชื่อนักเรียน': v.student_first_name || '',
          'นามสกุลนักเรียน': v.student_last_name || '',
          'ระดับชั้น': v.class_level || '',
          'เบอร์โทรนักเรียน': v.student_phone || '',
          'อีเมลนักเรียน': v.student_email || '',
          'ชื่อผู้ปกครอง': v.guardian_name || '',
          'เบอร์โทรผู้ปกครอง': v.guardian_phone || '',
          'ความสัมพันธ์ผู้ปกครอง': v.guardian_relation || '',
          'อาชีพผู้ปกครอง': v.guardian_occupation || '',
          'การศึกษาผู้ปกครอง': v.guardian_education || '',
          'เลขบัตรประชาชนผู้ปกครอง': v.guardian_citizen_id || '',
          'สวัสดิการแห่งรัฐ': v.is_registered_poor ? 'เคยลงทะเบียน' : 'ไม่ได้ลงทะเบียน',
          'จำนวนสมาชิกครัวเรือน (คน)': memberCount,
          'รายได้รวมสมาชิกในครัวเรือน (บาท)': totalIncome,
          'รายได้เฉลี่ยต่อคนต่อเดือน (บาท)': v.avg_income_per_person ?? '',
          'อาศัยอยู่กับ': v.left_with || '',
          'ความสัมพันธ์ในครอบครัว': formatRelationships(v.family_relationships),
          'เวลาที่ใช้ร่วมกันในครอบครัว (ชม.)': v.family_time_hours ?? '',
          'บุคคลพึ่งพิงในครอบครัว': formatList(v.dependents),
          'ประเภทที่อยู่อาศัย': v.housing_type || '',
          'สภาพที่อยู่อาศัย': formatList(v.housing_condition),
          'ยานพาหนะในครอบครัว': formatList(v.vehicles),
          'ที่ดินทำการเกษตร': v.agricultural_land || '',
          'อาชีพ/งานพิเศษของนักเรียน': v.student_job || '',
          'รายได้จากงานพิเศษ (บาท)': v.student_job_income ?? '',
          'เงินค่าขนม/เบี้ยเลี้ยง (บาท)': v.student_allowance ?? '',
          'ความต้องการของผู้ปกครองต่อโรงเรียน': formatList(v.parent_needs_school),
          'ความช่วยเหลือที่เคยได้รับ': formatList(v.past_help_received),
          'ข้อกังวลของผู้ปกครอง': formatList(v.parent_concerns),
          'ระยะทางไปโรงเรียน (กม.)': v.travel_distance_km ?? '',
          'เวลาเดินทาง (ชม.)': v.travel_time_hours ?? '',
          'เวลาเดินทาง (นาที)': v.travel_time_mins ?? '',
          'วิธีเดินทาง': v.travel_method || '',
          'งานบ้านที่รับผิดชอบ': formatList(v.chores),
          'งานอดิเรก': formatList(v.hobbies),
          'การเข้าถึงอินเทอร์เน็ต': v.internet_access || '',
          'อุปกรณ์สื่อสารที่ใช้': formatList(v.device_usage),
          'ความเสี่ยงด้านสุขภาพ': formatList(v.risk_health),
          'ความเสี่ยงด้านสวัสดิการ': formatList(v.risk_welfare),
          'ความเสี่ยงด้านสารเสพติด': formatList(v.risk_drugs),
          'ความเสี่ยงด้านความรุนแรง': formatList(v.risk_violence),
          'ความเสี่ยงด้านเพศ': formatList(v.risk_sexual),
          'ความเสี่ยงด้านเกม': formatList(v.risk_gaming),
          'สถานะความเสี่ยงรวม': checkRisk(v) ? 'มีความเสี่ยง' : 'ปกติ',
          'ผู้ให้ข้อมูล': v.informant || '',
          'บริบทของภาพ': v.photo_context || '',
          'พิกัด GPS': (v.latitude && v.longitude) ? `${v.latitude}, ${v.longitude}` : '',
          'วันที่บันทึกข้อมูล': new Date(v.created_at).toLocaleDateString('th-TH'),
          'ครูผู้บันทึก (อีเมล)': v.profiles?.email || '-'
        };
      });

      const worksheet = XLSX.utils.json_to_sheet(excelData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'ข้อมูลการเยี่ยมบ้าน');
      
      const fileName = `ข้อมูลเยี่ยมบ้าน_ฉบับเต็ม_${new Date().toLocaleDateString('th-TH').replace(/\//g, '-')}.xlsx`;
      XLSX.writeFile(workbook, fileName);
    } catch (err) {
      alert('เกิดข้อผิดพลาดในการสร้างไฟล์ Excel: ' + err.message);
    }
  };
  
  const formatList = (value) => {
    if (Array.isArray(value)) return value.length > 0 ? value.join(', ') : '-';
    if (typeof value === 'string' && value.trim()) return value;
    return '-';
  };
  const formatRelationships = (relationships) => {
    if (!relationships || typeof relationships !== 'object') return '-';
    try {
      const entries = Object.entries(relationships).filter(([, level]) => level);
      if (entries.length === 0) return '-';
      return entries.map(([person, level]) => `${person}: ${level}`).join(' | ');
    } catch {
      return '-';
    }
  };
  const formatGuardianName = (gName, gLastName) => {
    const prefixes = ['นาย', 'นางสาว', 'นาง', 'เด็กชาย', 'เด็กหญิง', 'ด.ช.', 'ด.ญ.'];
    const cleanFirst = (gName && prefixes.includes(gName.trim())) ? '' : (gName || '');
    const cleanLast = (gLastName && prefixes.includes(gLastName.trim())) ? '' : (gLastName || '');
    const full = [cleanFirst, cleanLast].filter(Boolean).join(' ');
    return full || '-';
  };

  return (
    <>
      <style>{`
        @media screen { 
          .printable-a4-document { margin-left: auto; margin-right: auto; } 
        }
        @media print {
          @page { size: A4 portrait; margin: 10mm; } 
          body { background: white !important; margin: 0 !important; padding: 0 !important; }
          nav, header, footer, .no-print, .dashboard-ui, .print-modal-header { display: none !important; }
          .print-modal-overlay { 
            position: static !important; 
            background: white !important; 
            padding: 0 !important; 
            margin: 0 !important; 
            width: 100% !important; 
            height: auto !important; 
            overflow: visible !important; 
          }
          .printable-a4-document { 
            width: 100% !important; 
            max-width: none !important; 
            box-shadow: none !important; 
            padding: 0 !important; 
            margin: 0 !important; 
            color: black !important;
          }
          .printable-a4-document * { 
            color: black !important; 
          }
          .print-page { 
            page-break-after: always !important; 
            break-after: page !important; 
            display: block !important; 
            background: white !important; 
          }
          .print-page:last-child { 
            page-break-after: auto !important; 
            break-after: auto !important; 
          }
        }
      `}</style>

      {/* ================= หน้าจอ DASHBOARD ปกติ ================= */}
      <div className="dashboard-ui max-w-7xl mx-auto p-6 bg-white shadow-lg rounded mt-6 mb-10 text-gray-700 relative">
        <div className="flex flex-col md:flex-row justify-between items-center mb-6 border-b pb-4 gap-4">
          <h1 className="text-2xl font-bold text-blue-800">
            📊 แดชบอร์ดข้อมูลการเยี่ยมบ้าน 
            {currentUser?.role === 'admin' && <span className="ml-2 text-xs bg-red-100 text-red-600 px-2 py-1 rounded-full uppercase">Admin View</span>}
          </h1>
          
          <div className="flex gap-2 items-center flex-wrap">
            {/* 🌟 ซ่อน Input สำหรับเลือกไฟล์ Excel */}
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileChange} 
              accept=".xlsx, .xls, .csv" 
              className="hidden" 
            />

            {/* 🌟 ช่องสีแดงหมายเลข 1: ปุ่ม Import Excel */}
            <button 
              onClick={handleImportExcelClick}
              className="bg-emerald-600 text-white px-4 py-2 rounded font-bold hover:bg-emerald-700 shadow-sm flex items-center gap-2 transition cursor-pointer"
            >
              📊 Import Excel
            </button>

            {/* 🌟 ปุ่ม Export Excel */}
            <button 
              onClick={exportToExcel} 
              className="bg-green-600 text-white px-4 py-2 rounded font-bold hover:bg-green-700 shadow-sm flex items-center gap-2 transition cursor-pointer"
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
                  <th className="p-4 text-center">สถานะ</th>
                  <th className="p-4 text-center">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {processedVisits.length > 0 ? (
                  processedVisits.map((v) => (
                    <tr key={v.id} className="hover:bg-gray-50/70 transition-colors">
                      <td className="p-4">
                        <div className="font-bold text-blue-700">{v.student_first_name} {v.student_last_name}</div>
                        <div className="text-xs text-gray-400">รหัสนักเรียน: {v.student_citizen_id || '-'}</div>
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
                      
                      {/* 🌟 ช่องสีแดงหมายเลข 2: แสดงสถานะเยี่ยม/แก้ไขแล้วหรือยัง */}
                      <td className="p-4 text-center">
                        {isVisitEdited(v) ? (
                          <span className="bg-green-100 text-green-700 border border-green-200 px-2.5 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1">
                            🟢 แก้ไขแล้ว
                          </span>
                        ) : (
                          <span className="bg-orange-100 text-orange-700 border border-orange-200 px-2.5 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1">
                            🟠 รอแก้ไข
                          </span>
                        )}
                      </td>

                      <td className="p-4 text-center flex justify-center gap-2">
                        <button onClick={() => handleViewDetails(v.id)} className="bg-blue-50 text-blue-600 border border-blue-200 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-blue-600 hover:text-white transition">รายละเอียด</button>
                        {onEdit && <button onClick={() => onEdit(v.id)} className="bg-yellow-50 text-yellow-600 border border-yellow-200 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-yellow-500 hover:text-white transition">✏️ แก้ไข</button>}
                        <button onClick={() => handlePrint(v.id)} disabled={pdfLoadingId === v.id} className="bg-purple-50 text-purple-600 border border-purple-200 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-purple-600 hover:text-white transition disabled:opacity-50 cursor-pointer">{pdfLoadingId === v.id ? "⏳ กำลังเตรียม..." : "🖨️ PDF"}</button>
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
              <button onClick={() => setSelectedVisit(null)} className="font-bold text-red-300 hover:text-red-100 cursor-pointer">ปิด (X)</button>
            </div>
            <div className="p-6 overflow-y-auto">
              {selectedVisit.latitude && selectedVisit.longitude && (
                <div className="mb-4 bg-blue-50 p-3 rounded-lg border border-blue-100 flex items-center justify-between">
                  <span className="font-bold text-blue-800">📍 มีข้อมูลพิกัดบ้านนักเรียน</span>
                  <a href={`https://www.google.com/maps/search/?api=1&query=${selectedVisit.latitude},${selectedVisit.longitude}`} target="_blank" rel="noreferrer" className="text-sm bg-blue-600 text-white px-3 py-1 rounded font-bold hover:bg-blue-700">เปิด Google Maps</a>
                </div>
              )}
              
              <button onClick={() => handlePrint(selectedVisit.id)} className="w-full bg-purple-600 text-white p-4 rounded-xl font-bold mb-4 shadow hover:bg-purple-700 transition cursor-pointer">
                🖨️ กดสร้างรายงาน (PDF) เพื่อดูข้อมูลฉบับเต็มทั้งหมด
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL PREVIEW & PRINT PDF ================= */}
      {isPrinting && printData && (
        <div className="print-modal-overlay fixed inset-0 bg-slate-900/80 z-50 overflow-y-auto p-4 flex flex-col items-center">
          
          {/* Controls Bar Header (Hidden during actual print) */}
          <div className="print-modal-header no-print sticky top-2 z-50 bg-white/95 backdrop-blur shadow-2xl rounded-2xl px-6 py-3 border border-slate-200 flex items-center justify-between w-full max-w-4xl mb-6">
            <div className="flex items-center gap-3">
              <span className="text-2xl">📄</span>
              <div>
                <h3 className="font-bold text-slate-800 text-sm md:text-base">พรีวิวเอกสารบันทึกการเยี่ยมบ้าน (A4)</h3>
                <p className="text-xs text-slate-500">{printData.visitData.student_first_name} {printData.visitData.student_last_name} ({printData.visitData.class_level || 'ไม่ระบุชั้น'})</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button 
                onClick={() => window.print()} 
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-5 py-2.5 rounded-xl text-sm shadow-md transition flex items-center gap-2 cursor-pointer"
              >
                🖨️ พิมพ์ / บันทึกเป็น PDF
              </button>
              <button 
                onClick={() => setIsPrinting(false)} 
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-4 py-2.5 rounded-xl text-sm transition cursor-pointer"
              >
                ✖️ ปิดหน้าต่าง
              </button>
            </div>
          </div>

          {/* Printable Document A4 Pages */}
          <div className="printable-a4-document text-black font-sans bg-white shadow-2xl rounded-sm p-8 max-w-[210mm] w-full mb-10">
            
            <div className="print-page mx-auto w-full box-border bg-white p-0 relative">
              <div className="flex justify-between items-start mb-6">
                <div className="flex-1 text-center">
                  <h1 className="text-2xl font-bold">บันทึกการเยี่ยมบ้าน</h1>
                </div>
                {/* 🌟 รูปถ่ายนักเรียนมุมขวาบนของ PDF */}
                {(printData?.studentPhotoUrl || printData?.visitData?.student_photo_url) && (
                  <div className="w-24 h-28 border-2 border-black p-1 bg-white shrink-0 shadow-sm ml-4 -mt-2">
                    <img 
                      src={printData.studentPhotoUrl || printData.visitData.student_photo_url} 
                      alt="รูปถ่ายนักเรียน" 
                      className="w-full h-full object-cover" 
                    />
                  </div>
                )}
              </div>
              <div className="text-sm grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <p><strong>1. ชื่อนักเรียน:</strong> {printData.visitData.student_first_name} {printData.visitData.student_last_name}</p>
                  <p><strong>ชั้น:</strong> {printData.visitData.class_level || '-'}</p>
                  <p><strong>เลขประจำตัวนักเรียน:</strong> {printData.visitData.student_citizen_id || '-'}</p>
                  <p><strong>เลขที่บัตรผู้ปกครอง:</strong> {printData.visitData.guardian_citizen_id || '-'}</p>
                  {(printData.visitData.latitude && printData.visitData.longitude) && (
                    <p className="text-gray-600 font-bold">📍 พิกัด GPS: {printData.visitData.latitude}, {printData.visitData.longitude}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <p><strong>2. ชื่อผู้ปกครอง:</strong> {formatGuardianName(printData.visitData.guardian_name, printData.visitData.guardian_last_name)}</p>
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

            <div className="print-page mx-auto w-full box-border bg-white p-0 pt-6 border-t mt-6">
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

            <div className="print-page mx-auto w-full box-border bg-white p-0 pt-6 border-t mt-6">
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

            <div className="print-page mx-auto w-full box-border bg-white p-0 pt-6 border-t mt-6">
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

            <div className="print-page mx-auto w-full box-border bg-white p-0 pt-6 border-t mt-6">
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
        </div>
      )}
    </>
  );
}

export default Dashboard;
