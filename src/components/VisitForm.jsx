import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

function VisitForm({ editId, onComplete }) {
  const [step, setStep] = useState(1);

  // ================= STATE หลัก =================
  const [formData, setFormData] = useState({
    student_first_name: '', student_last_name: '', class_level: '', student_citizen_id: '',
    student_phone: '', student_email: '',
    guardian_name: '', guardian_last_name: '', guardian_phone: '', guardian_relation: '',
    guardian_occupation: '', guardian_education: '', guardian_citizen_id: '', is_registered_poor: false,
    dependents: [], housing_type: '', housing_condition: [], vehicles: [], agricultural_land: '',
    family_time_hours: '', family_relationships: {}, left_with: '', avg_income_per_person: '',
    student_job: '', student_job_income: '', student_allowance: '', parent_needs_school: [],
    past_help_received: [], parent_concerns: '', risk_health: [], risk_welfare: [],
    travel_distance_km: '', travel_time_hours: '', travel_time_mins: '', travel_method: '',
    chores: [], hobbies: [], risk_drugs: [], risk_violence: [], risk_sexual: [],
    risk_gaming: [], internet_access: '', device_usage: [], informant: '', photo_context: '',
    latitude: '', longitude: '' // 🌟 เพิ่ม state สำหรับเก็บพิกัด
  });

  const [householdMembers, setHouseholdMembers] = useState([
    { member_number: 1, age: '', relation: '', has_disability: '', income_wage: 0, income_agri: 0, income_business: 0, income_welfare: 0, income_other: 0, total_income: 0 }
  ]);
  const [imageFiles, setImageFiles] = useState([]);
  const [studentPhotoFile, setStudentPhotoFile] = useState(null);
  const [studentPhotoPreview, setStudentPhotoPreview] = useState(null);
  
  const [submitStatus, setSubmitStatus] = useState({ loading: false, success: false, error: null });
  const [isFetchingLocation, setIsFetchingLocation] = useState(false);

  const handleStudentPhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setStudentPhotoFile(file);
      setStudentPhotoPreview(URL.createObjectURL(file));
    }
  };

  // ================= ดึงข้อมูลเมื่อเป็นโหมดแก้ไข =================
  useEffect(() => {
    if (editId) {
      const loadData = async () => {
        try {
          setSubmitStatus({ loading: true, success: false, error: null });
          
          // ดึงข้อมูลหลัก
          const { data: visitData, error: visitErr } = await supabase.from('home_visits').select('*').eq('id', editId).single();
          if (visitErr) throw visitErr;
          if (visitData) setFormData(visitData);

          // ดึงข้อมูลสมาชิกครัวเรือน
          const { data: membersData, error: memErr } = await supabase.from('household_members').select('*').eq('visit_id', editId).order('member_number', { ascending: true });
          if (memErr) throw memErr;
          if (membersData && membersData.length > 0) setHouseholdMembers(membersData);
          
          setSubmitStatus({ loading: false, success: false, error: null });
        } catch (error) {
          setSubmitStatus({ loading: false, success: false, error: 'ดึงข้อมูลไม่สำเร็จ: ' + error.message });
        }
      };
      loadData();
    }
  }, [editId]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleArrayChange = (e, fieldName) => {
    const { value, checked } = e.target;
    setFormData(prev => {
      const arr = prev[fieldName] || [];
      return checked ? { ...prev, [fieldName]: [...arr, value] } : { ...prev, [fieldName]: arr.filter(i => i !== value) };
    });
  };

  const handleRelationshipChange = (person, level) => {
    setFormData(prev => ({ ...prev, family_relationships: { ...(prev.family_relationships || {}), [person]: level } }));
  };

  const handleMemberChange = (index, e) => {
    const { name, value } = e.target;
    const updated = [...householdMembers];
    updated[index][name] = value;
    setHouseholdMembers(updated);
  };
  
  const addMember = () => { 
    if (householdMembers.length < 10) {
      setHouseholdMembers([...householdMembers, { member_number: householdMembers.length + 1, age: '', relation: '', has_disability: '', income_wage: 0, income_agri: 0, income_business: 0, income_welfare: 0, income_other: 0, total_income: 0 }]); 
    }
  };
  
  const removeMember = (index) => { 
    if (householdMembers.length > 1) {
      setHouseholdMembers(householdMembers.filter((_, i) => i !== index).map((m, i) => ({ ...m, member_number: i + 1 }))); 
    }
  };

  // 🌟 ฟังก์ชันดึงพิกัด GPS
  const handleGetLocation = (e) => {
    e.preventDefault();
    if (!navigator.geolocation) {
      alert('เบราว์เซอร์ของคุณไม่รองรับการดึงตำแหน่ง (GPS) ครับ');
      return;
    }

    setIsFetchingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setFormData(prev => ({
          ...prev,
          latitude: position.coords.latitude.toString(),
          longitude: position.coords.longitude.toString()
        }));
        setIsFetchingLocation(false);
      },
      () => {
        alert('ดึงพิกัดไม่สำเร็จ กรุณากด "อนุญาต (Allow)" ให้เว็บเข้าถึง Location ก่อนครับ');
        setIsFetchingLocation(false);
      }
    );
  };

  // ================= บันทึกข้อมูล (รองรับทั้งสร้างใหม่และอัปเดต) =================
  const handleSubmit = async () => {
    try {
      setSubmitStatus({ loading: true, success: false, error: null });
      
      const parseNum = (val) => (val === '' || val === null || val === undefined) ? null : Number(val);

      // 🌟 ดึงข้อมูล Session ปัจจุบัน เพื่อหา ID ของคุณครู
      const { data: authData } = await supabase.auth.getSession();
      const userId = authData?.session?.user?.id;

      const payload = {
        ...formData,
        family_time_hours: parseNum(formData.family_time_hours),
        avg_income_per_person: parseNum(formData.avg_income_per_person),
        student_job_income: parseNum(formData.student_job_income),
        student_allowance: parseNum(formData.student_allowance),
        travel_distance_km: parseNum(formData.travel_distance_km),
        travel_time_hours: parseNum(formData.travel_time_hours),
        travel_time_mins: parseNum(formData.travel_time_mins),
      };

      // 🌟 ถ้าเป็นการเพิ่มข้อมูลใหม่ ให้ใส่ ID คนเพิ่มเข้าไปด้วย
      if (!editId && userId) {
        payload.teacher_id = userId;
      }

      let visitId = editId;

      if (editId) {
        // โหมดแก้ไข: อัปเดตข้อมูลเดิม และตั้งสถานะเป็น 'edited' เพื่อเปลี่ยนสถานะเป็น "แก้ไขแล้ว"
        payload.import_status = 'edited';
        delete payload.profiles;

        // ถ้าไม่มี teacher_id ให้ผูกกับครูคนปัจจุบันที่ทำการแก้ไข
        if (!payload.teacher_id && userId) {
          payload.teacher_id = userId;
        }

        const { data: updatedRows, error: updateErr } = await supabase
          .from('home_visits')
          .update(payload)
          .eq('id', editId)
          .select();

        if (updateErr) throw updateErr;

        if (!updatedRows || updatedRows.length === 0) {
          throw new Error('บันทึกไม่สำเร็จ เนื่องจาก Supabase RLS ไม่อนุญาตให้แก้ไขข้อมูลแถวนี้ (กรุณาตรวจสอบ Policy การ UPDATE ตาราง home_visits ใน Supabase)');
        }

        // ลบสมาชิกครอบครัวเดิมออกก่อน แล้วบันทึกชุดใหม่เข้าไป
        const { error: delMemErr } = await supabase.from('household_members').delete().eq('visit_id', editId);
        if (delMemErr) console.warn('delMemErr:', delMemErr.message);
      } else {
        // โหมดสร้างใหม่
        const { data: visitData, error: visitErr } = await supabase.from('home_visits').insert([payload]).select().single();
        if (visitErr) throw visitErr;
        visitId = visitData.id;
      }

      // บันทึกสมาชิกครอบครัว
      if (householdMembers.length > 0) {
        const members = householdMembers.map(m => ({
          visit_id: visitId, 
          member_number: m.member_number, 
          age: parseNum(m.age), 
          relation: m.relation, 
          has_disability: m.has_disability,
          income_wage: parseNum(m.income_wage), 
          income_agri: parseNum(m.income_agri), 
          income_business: parseNum(m.income_business),
          income_welfare: parseNum(m.income_welfare), 
          income_other: parseNum(m.income_other)
        }));
        const { error: memErr } = await supabase.from('household_members').insert(members);
        if (memErr) throw memErr;
      }

      // อัปโหลดรูปภาพใหม่ (ถ้ามี)
      if (imageFiles.length > 0) {
        for (const file of imageFiles) {
          const fileName = `${visitId}_${Date.now()}.${file.name.split('.').pop()}`;
          await supabase.storage.from('visit_images').upload(fileName, file);
        }
      }

      // 🌟 อัปโหลดรูปถ่ายประจำตัวนักเรียน (ถ้ามี)
      if (studentPhotoFile && visitId) {
        try {
          const photoName = `profile_${visitId}_${Date.now()}.${studentPhotoFile.name.split('.').pop()}`;
          const { error: photoErr } = await supabase.storage.from('visit_images').upload(photoName, studentPhotoFile);
          if (!photoErr) {
            const publicUrl = supabase.storage.from('visit_images').getPublicUrl(photoName).data.publicUrl;
            await supabase.from('home_visits').update({ student_photo_url: publicUrl }).eq('id', visitId);
          }
        } catch (photoErr) {
          console.warn('Upload student photo warning:', photoErr);
        }
      }
      
      setSubmitStatus({ loading: false, success: true, error: null });
      
      // เมื่ออัปเดตเสร็จให้รอกล่องเขียวโชว์ 1.5 วินาที แล้วเด้งกลับหน้า Dashboard
      if (onComplete) {
        setTimeout(() => {
          onComplete();
        }, 1500);
      }
      
    } catch (error) { 
      setSubmitStatus({ loading: false, success: false, error: error.message });
    }
  };

  const nextStep = () => setStep((prev) => prev + 1);
  const prevStep = () => setStep((prev) => prev - 1);

  const renderCheckboxes = (label, field, options) => {
    const currentValues = Array.isArray(formData[field]) ? formData[field] : [];
    return (
      <div className="mb-4 bg-gray-50 p-3 border rounded">
        <label className="block font-bold mb-2 text-sm text-blue-800">{label}</label>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {options.map(opt => (
            <label key={opt} className="flex items-center text-sm">
              <input type="checkbox" value={opt} checked={currentValues.includes(opt)} onChange={(e) => handleArrayChange(e, field)} className="mr-2" />
              {opt}
            </label>
          ))}
        </div>
      </div>
    );
  };

  // ================= หน้าจอ "บันทึกสำเร็จ" =================
  if (submitStatus.success) {
    return (
      <div className="max-w-3xl mx-auto p-10 bg-white shadow-lg rounded-xl mt-10 text-center animate-fade-in border-t-8 border-green-500">
        <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm">
          <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path>
          </svg>
        </div>
        <h2 className="text-3xl font-bold text-green-700 mb-4">{editId ? 'อัปเดตข้อมูลสำเร็จ!' : 'บันทึกข้อมูลสำเร็จ!'}</h2>
        <p className="text-gray-600 mb-8 text-lg">ข้อมูลการเยี่ยมบ้านถูกจัดเก็บเข้าสู่ฐานข้อมูลเรียบร้อยแล้ว</p>
        
        {/* ซ่อนปุ่มนี้ถ้ามีการส่ง onComplete มา เพราะมันจะเด้งกลับอัตโนมัติ */}
        {!onComplete && (
          <button 
            onClick={() => window.location.reload()} 
            className="bg-blue-600 text-white px-8 py-3 rounded-lg font-bold hover:bg-blue-700 shadow-md transition-transform hover:scale-105"
          >
            + บันทึกข้อมูลนักเรียนคนต่อไป
          </button>
        )}
      </div>
    );
  }

  // ================= หน้าจอ "แบบฟอร์ม" ปกติ =================
  return (
    <div className="max-w-5xl mx-auto p-6 bg-white shadow-lg rounded mt-6 mb-10 text-gray-700 relative">
      
      {/* Loading Overlay */}
      {submitStatus.loading && (
        <div className="absolute inset-0 bg-white bg-opacity-70 z-10 flex flex-col justify-center items-center rounded">
          <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-blue-600 mb-4"></div>
          <p className="text-blue-800 font-bold text-lg">{editId ? 'กำลังดึง/อัปเดตข้อมูล...' : 'กำลังอัปโหลดข้อมูลและรูปภาพ...'}</p>
        </div>
      )}

      <h1 className="text-2xl font-bold text-center mb-6 border-b pb-4">แบบบันทึกการเยี่ยมบ้านนักเรียน {editId && <span className="text-yellow-600 text-lg">(โหมดแก้ไข)</span>}</h1>
      
      <div className="flex justify-between text-xs font-bold mb-6 bg-gray-100 p-2 rounded">
        <span className={step === 1 ? 'text-blue-600' : ''}>หน้า 1: ข้อมูล/ครัวเรือน</span>
        <span className={step === 2 ? 'text-blue-600' : ''}>หน้า 2: สัมพันธ์/สุขภาพ</span>
        <span className={step === 3 ? 'text-blue-600' : ''}>หน้า 3: พฤติกรรมเสี่ยง</span>
        <span className={step === 4 ? 'text-blue-600' : ''}>หน้า 4: รูปถ่าย/พิกัด</span>
      </div>

      {step === 1 && (
        <div className="space-y-4 text-sm animate-fade-in">
          <h2 className="font-bold text-lg">1. ข้อมูลนักเรียนและผู้ปกครอง</h2>
          
          {/* 🌟 ปุ่มและพรีวิวแนบรูปถ่ายนักเรียน (สำหรับแสดงมุมขวาบนใน PDF) */}
          <div className="flex items-center gap-4 bg-blue-50/80 p-3 rounded-lg border border-blue-200 mb-4">
            <div className="relative w-16 h-20 border-2 border-blue-400 rounded overflow-hidden bg-gray-200 flex justify-center items-center shrink-0 shadow-sm">
              {studentPhotoPreview || formData.student_photo_url ? (
                <img src={studentPhotoPreview || formData.student_photo_url} alt="รูปนักเรียน" className="w-full h-full object-cover" />
              ) : (
                <div className="text-center text-gray-400">
                  <span className="text-2xl block">📷</span>
                  <span className="text-[9px]">รูปนักเรียน</span>
                </div>
              )}
            </div>
            <div>
              <label className="block text-xs font-bold text-blue-900 mb-1">👤 รูปถ่ายนักเรียน (แสดงมุมขวาบนของรายงาน PDF)</label>
              <input 
                type="file" 
                accept="image/*" 
                onChange={handleStudentPhotoChange} 
                className="text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-700 cursor-pointer"
              />
              <p className="text-[11px] text-gray-500 mt-1">* รองรับไฟล์ภาพ .jpg, .png สำหรับแนบเป็นรูปถ่ายประจำตัว</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input type="text" name="student_first_name" placeholder="ชื่อนักเรียน" value={formData.student_first_name || ''} onChange={handleChange} className="border p-2 rounded" />
            <input type="text" name="student_last_name" placeholder="นามสกุลนักเรียน" value={formData.student_last_name || ''} onChange={handleChange} className="border p-2 rounded" />
            <input type="text" name="class_level" placeholder="ชั้น" value={formData.class_level || ''} onChange={handleChange} className="border p-2 rounded" />
            <input type="text" name="student_citizen_id" placeholder="เลขประจำตัวนักเรียน" value={formData.student_citizen_id || ''} onChange={handleChange} className="border p-2 rounded" />
            <input type="text" name="guardian_name" placeholder="ชื่อผู้ปกครอง" value={formData.guardian_name || ''} onChange={handleChange} className="border p-2 rounded" />
            <input type="text" name="guardian_relation" placeholder="ความสัมพันธ์กับนักเรียน" value={formData.guardian_relation || ''} onChange={handleChange} className="border p-2 rounded" />
            <input type="text" name="student_phone" placeholder="เบอร์โทรนักเรียน" value={formData.student_phone || ''} onChange={handleChange} className="border p-2 rounded" />
            <input type="text" name="guardian_phone" placeholder="เบอร์โทรผู้ปกครอง" value={formData.guardian_phone || ''} onChange={handleChange} className="border p-2 rounded" />
            <input type="email" name="student_email" placeholder="อีเมลนักเรียน" value={formData.student_email || ''} onChange={handleChange} className="border p-2 rounded" />
          </div>
          <label className="flex items-center mt-3">
            <input type="checkbox" name="is_registered_poor" checked={formData.is_registered_poor || false} onChange={handleChange} className="mr-2" /> เคยลงทะเบียนเพื่อสวัสดิการแห่งรัฐ
          </label>

          <h2 className="font-bold text-lg mt-6 border-t pt-4">2. สมาชิกในครัวเรือน (สูงสุด 10 คน)</h2>
          <button onClick={addMember} className="bg-blue-500 text-white px-3 py-1 rounded text-xs mb-2 hover:bg-blue-600">+ เพิ่มสมาชิก</button>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border text-center">
              <thead className="bg-gray-100">
                <tr>
                  <th className="border p-1">คนที่</th><th className="border p-1">อายุ</th><th className="border p-1">สัมพันธ์</th><th className="border p-1">พิการ</th><th className="border p-1">ค่าจ้าง</th><th className="border p-1">เกษตร</th><th className="border p-1">ธุรกิจ</th><th className="border p-1">สวัสดิการ</th><th className="border p-1">ลบ</th>
                </tr>
              </thead>
              <tbody>
                {householdMembers.map((m, i) => (
                  <tr key={i}>
                    <td className="border p-1">{m.member_number}</td>
                    <td className="border p-1"><input type="number" name="age" value={m.age || ''} onChange={(e)=>handleMemberChange(i,e)} className="w-10 border rounded p-1" /></td>
                    <td className="border p-1"><input type="text" name="relation" value={m.relation || ''} onChange={(e)=>handleMemberChange(i,e)} className="w-14 border rounded p-1" /></td>
                    <td className="border p-1"><input type="text" name="has_disability" placeholder="ระบุ" value={m.has_disability || ''} onChange={(e)=>handleMemberChange(i,e)} className="w-14 border rounded p-1" /></td>
                    <td className="border p-1"><input type="number" name="income_wage" value={m.income_wage} onChange={(e)=>handleMemberChange(i,e)} className="w-14 border rounded p-1" /></td>
                    <td className="border p-1"><input type="number" name="income_agri" value={m.income_agri} onChange={(e)=>handleMemberChange(i,e)} className="w-14 border rounded p-1" /></td>
                    <td className="border p-1"><input type="number" name="income_business" value={m.income_business} onChange={(e)=>handleMemberChange(i,e)} className="w-14 border rounded p-1" /></td>
                    <td className="border p-1"><input type="number" name="income_welfare" value={m.income_welfare} onChange={(e)=>handleMemberChange(i,e)} className="w-14 border rounded p-1" /></td>
                    <td className="border p-1 text-red-500 font-bold cursor-pointer hover:text-red-700" onClick={()=>removeMember(i)}>X</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2 className="font-bold text-lg mt-6 border-t pt-4">3. สถานะของครัวเรือน</h2>
          {renderCheckboxes('ภาระพึ่งพิง', 'dependents', ['มีคนพิการ', 'มีผู้สูงอายุเกิน 60 ปี', 'เป็นพ่อ/แม่เลี้ยงเดี่ยว', 'มีคนอายุ 15-65 ปีว่างงาน (ที่ไม่ใช่นักเรียน/นักศึกษา)'])}
          {renderCheckboxes('สภาพที่อยู่อาศัย', 'housing_condition', ['สภาพบ้านชำรุดทรุดโทรม หรือ บ้านทำจากวัสดุพื้นบ้าน', 'ไม่มีห้องส้วมในที่อยู่อาศัยและบริเวณ'])}
          {renderCheckboxes('ยานพาหนะของครอบครัว', 'vehicles', ['รถยนต์ส่วนบุคคล', 'รถปิกอัพ/รถบรรทุกเล็ก/รถตู้', 'รถไถ/เกี่ยวข้าว/รถอีแต๋น/รถอื่นๆ'])}
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4 text-sm animate-fade-in">
          <h2 className="font-bold text-lg">5. ความสัมพันธ์ในครอบครัว</h2>
          <div>
            <label>เวลาอยู่ร่วมกันกี่ชั่วโมงต่อวัน: </label>
            <input type="number" name="family_time_hours" value={formData.family_time_hours || ''} onChange={handleChange} className="border rounded p-1 w-20" />
          </div>
          <table className="w-full text-xs border text-center mt-2">
            <thead className="bg-gray-100">
              <tr>
                <th className="border p-1">สมาชิก</th><th className="border p-1">สนิทสนม</th><th className="border p-1">เฉยๆ</th><th className="border p-1">ห่างเหิน</th><th className="border p-1">ขัดแย้ง</th>
              </tr>
            </thead>
            <tbody>
              {['บิดา', 'มารดา', 'พี่ชาย/น้องชาย', 'พี่สาว/น้องสาว', 'ปู่/ย่า/ตา/ยาย'].map(person => (
                <tr key={person}>
                  <td className="border p-1">{person}</td>
                  {['สนิทสนม', 'เฉยๆ', 'ห่างเหิน', 'ขัดแย้ง'].map(level => (
                    <td key={level} className="border p-1">
                      <input type="radio" name={`rel_${person}`} checked={formData.family_relationships?.[person] === level} onChange={() => handleRelationshipChange(person, level)} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
             <div>
               <label className="block mb-1">รายได้ครัวเรือนเฉลี่ยต่อคน</label>
               <input type="number" name="avg_income_per_person" value={formData.avg_income_per_person || ''} onChange={handleChange} className="border rounded p-2 w-full" />
             </div>
             <div>
               <label className="block mb-1">นักเรียนได้เงินมาโรงเรียนวันละ</label>
               <input type="number" name="student_allowance" value={formData.student_allowance || ''} onChange={handleChange} className="border rounded p-2 w-full" />
             </div>
          </div>
          <h2 className="font-bold text-lg mt-6 border-t pt-4">6. พฤติกรรมและความเสี่ยง (ส่วนที่ 1)</h2>
          {renderCheckboxes('6.1 สุขภาพ', 'risk_health', ['ร่างกายไม่แข็งแรง', 'มีโรคประจำตัวหรือเจ็บป่วยบ่อย', 'มีภาวะทุพโภชนาการ', 'ป่วยเป็นโรคร้ายแรง/เรื้อรัง', 'สมรรถภาพทางร่างกายต่ำ'])}
          {renderCheckboxes('6.2 สวัสดิการหรือความปลอดภัย', 'risk_welfare', ['พ่อแม่แยกทางกัน หรือแต่งงานใหม่', 'ที่พักอาศัยอยู่ในชุมชนแออัดหรือใกล้แหล่งมั่วสุม', 'บุคคลในครอบครัวเจ็บป่วย/ติดสารเสพติด/เล่นการพนัน', 'มีความขัดแย้งและมีการใช้ความรุนแรงในครอบครัว', 'ไม่มีผู้ดูแล', 'ถูกทารุณ/ทำร้าย', 'ถูกล่วงละเมิดทางเพศ'])}
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4 text-sm animate-fade-in">
          <h2 className="font-bold text-lg">6. พฤติกรรมและความเสี่ยง (ส่วนที่ 2)</h2>
          {renderCheckboxes('6.4 ภาระงานความรับผิดชอบ', 'chores', ['ช่วยงานบ้าน', 'ช่วยคนดูแลคนเจ็บป่วย/พิการ', 'ช่วยค้าขายเล็กๆน้อยๆ', 'รับจ้างแถวบ้าน', 'ช่วยงานในนาไร่'])}
          {renderCheckboxes('6.5 กิจกรรมยามว่าง', 'hobbies', ['ดูทีวี / ฟังเพลง', 'อ่านหนังสือ', 'แว้น / สก๊อย', 'ไปสวนสาธารณะ', 'ไปเที่ยวห้าง / ดูหนัง', 'เล่นเกม คอม / มือถือ', 'ไปร้านสนุกเกอร์'])}
          {renderCheckboxes('6.6 การใช้สารเสพติด', 'risk_drugs', ['คบเพื่อนในกลุ่มที่ใช้สารเสพติด', 'อยู่ในสภาพแวดล้อมที่ใช้สารเสพติด', 'ปัจจุบันเกี่ยวข้องกับสารเสพติด', 'เป็นผู้ติดบุหรี่ สุรา'])}
          {renderCheckboxes('6.7 พฤติกรรมการใช้ความรุนแรง', 'risk_violence', ['มีการทะเลาะวิวาท', 'ทำร้ายร่างกายผู้อื่น', 'ก้าวร้าว เกเร', 'ทำร้ายร่างกายตนเอง'])}
          {renderCheckboxes('6.8 พฤติกรรมทางเพศ', 'risk_sexual', ['อยู่ในกลุ่มขายบริการ', 'ใช้เครื่องมือสื่อสารที่เกี่ยวข้องกับด้านเพศบ่อยครั้ง', 'ตั้งครรภ์', 'มีการมั่วสุมทางเพศ'])}
          {renderCheckboxes('6.9 การติดเกม', 'risk_gaming', ['เล่นเกมเกินวันละ 1 ชั่วโมง', 'ใช้จ่ายเงินผิดปกติ', 'เก็บตัว แยกตัวจากลุ่มเพื่อน', 'ใช้เวลาเล่นเกมเกิน 2 ชั่วโมง', 'โกหก ลักขโมยเงินเพื่อเล่นเกม'])}
          {renderCheckboxes('6.11 การใช้เครื่องมือสื่อสาร', 'device_usage', ['เคยใช้โทรศัพท์มือถือในระหว่างการเรียน', 'ใช้โทรศัพท์มือถือในระหว่างเรียน 2 - 3/วัน', 'เข้าใช้ social เกินวันละ 1 ชั่วโมง', 'เข้าใช้ social เกินวันละ 2 ชั่วโมง'])}
        </div>
      )}

      {step === 4 && (
        <div className="space-y-4 text-sm animate-fade-in">
          <h2 className="font-bold text-lg">ภาพถ่ายและพิกัดการเยี่ยมบ้าน</h2>
          
          {/* 🌟 ส่วนดึงพิกัดที่เพิ่มเข้ามาใหม่ */}
          <div className="bg-blue-50 p-4 border border-blue-100 rounded-lg shadow-sm">
            <h3 className="font-bold text-blue-800 mb-3 flex items-center gap-2">📍 พิกัดที่ตั้งบ้านนักเรียน (ละติจูด/ลองจิจูด)</h3>
            <button 
              onClick={handleGetLocation} 
              disabled={isFetchingLocation}
              className="w-full md:w-auto mb-4 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center justify-center gap-2 transition-colors"
            >
              {isFetchingLocation ? '⏳ กำลังค้นหาพิกัด...' : '🛰️ กดเพื่อดึงตำแหน่งปัจจุบันอัตโนมัติ'}
            </button>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-blue-900 mb-1 font-semibold">ละติจูด (Latitude)</label>
                <input 
                  type="text" 
                  name="latitude"
                  value={formData.latitude || ''} 
                  onChange={handleChange}
                  placeholder="เช่น 16.42531"
                  className="w-full border border-gray-300 rounded-lg p-2 focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm text-blue-900 mb-1 font-semibold">ลองจิจูด (Longitude)</label>
                <input 
                  type="text" 
                  name="longitude"
                  value={formData.longitude || ''} 
                  onChange={handleChange}
                  placeholder="เช่น 101.15542"
                  className="w-full border border-gray-300 rounded-lg p-2 focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {formData.latitude && formData.longitude && (
              <a 
                href={`https://www.google.com/maps/search/?api=1&query=${formData.latitude},${formData.longitude}`} 
                target="_blank" 
                rel="noreferrer"
                className="inline-flex items-center gap-1 mt-4 text-sm font-bold text-blue-600 underline hover:text-blue-800"
              >
                🗺️ เปิดดูตำแหน่งใน Google Maps
              </a>
            )}
          </div>

          <div className="bg-gray-50 p-4 border rounded mt-4">
            <label className="block font-bold mb-3">กรุณาระบุ ภาพถ่ายที่แนบมาคือ</label>
            <div className="space-y-2">
              {['ภาพถ่ายบ้านนักเรียนที่ได้รับการเยี่ยมบ้าน', 'บ้านที่อาศัยอยู่กับพ่อแม่', 'บ้านของญาติ/ผู้ปกครองที่ไม่ใช่ญาติ', 'บ้านหรือที่พักประเภท วัด มูลนิธิ หอพัก', 'ภาพนักเรียนและป้ายชื่อโรงเรียนเนื่องจากถ่ายภาพบ้านไม่ได้'].map(opt => (
                <label key={opt} className="flex items-center">
                  <input type="radio" name="photo_context" value={opt} checked={formData.photo_context === opt} onChange={handleChange} className="mr-2"/> {opt}
                </label>
              ))}
            </div>
            <div className="mt-6">
              <label className="block font-bold mb-2">อัปโหลดรูปถ่ายใหม่เพิ่ม (ถ้ามี)</label>
              <input type="file" accept="image/*" multiple onChange={(e) => setImageFiles(Array.from(e.target.files))} className="w-full border bg-white p-2 rounded cursor-pointer" />
              {imageFiles.length > 0 && (<p className="mt-2 text-green-600 font-semibold">✓ เลือกไฟล์รูปภาพแล้ว {imageFiles.length} รูป</p>)}
            </div>
          </div>
        </div>
      )}

      {/* ================= กล่องแจ้งเตือนเมื่อเกิด Error ================= */}
      {submitStatus.error && (
        <div className="mt-6 bg-red-100 border-l-4 border-red-500 text-red-700 p-4 rounded" role="alert">
          <p className="font-bold">เกิดข้อผิดพลาดในการบันทึก!</p>
          <p>{submitStatus.error}</p>
        </div>
      )}

      {/* ================= ปุ่มนำทาง ================= */}
      <div className="mt-8 flex justify-between border-t pt-4">
        <button 
          onClick={prevStep} 
          disabled={step === 1 || submitStatus.loading} 
          className={`px-6 py-2 rounded font-bold ${step === 1 || submitStatus.loading ? 'bg-gray-200 text-gray-400' : 'bg-gray-500 text-white hover:bg-gray-600'}`}
        >
          ย้อนกลับ
        </button>
        
        {step < 4 ? (
          <button 
            onClick={nextStep} 
            disabled={submitStatus.loading}
            className="px-6 py-2 bg-blue-600 text-white rounded font-bold hover:bg-blue-700"
          >
            ถัดไป
          </button>
        ) : (
          <button 
            onClick={handleSubmit} 
            disabled={submitStatus.loading}
            className={`px-8 py-2 rounded font-bold shadow-md transition-colors ${submitStatus.loading ? 'bg-blue-400 text-white cursor-wait' : 'bg-green-600 text-white hover:bg-green-700'}`}
          >
            {submitStatus.loading ? 'กำลังบันทึกข้อมูล...' : (editId ? 'อัปเดตข้อมูล' : 'บันทึกข้อมูล')}
          </button>
        )}
      </div>
    </div>
  );
}

export default VisitForm;