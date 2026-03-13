"use client";
import { useState, useEffect, useCallback } from "react";
import { supabase, Reservation, Settings } from "@/lib/supabase";

export default function StudentPage() {
  const [formData, setFormData] = useState({ name: "", school: "명지고", grade: "고1", teacher: "환T", floor: "", password: "" });
  const [selectedLocker, setSelectedLocker] = useState<number | null>(null);
  const [reservedLockers, setReservedLockers] = useState<string[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);

  const fetchData = useCallback(async () => {
    const { data: set } = await supabase.from('settings').select('*').single();
    const { data: res } = await supabase.from('reservations').select('*');
    if (set) {
      setSettings(set);
      if (!formData.floor && set.floors.length > 0) setFormData(prev => ({ ...prev, floor: set.floors[0].name }));
    }
    if (res) setReservedLockers(res.map((r: Reservation) => `${r.floor}-${r.locker_number}`));
  }, [formData.floor]);

  useEffect(() => {
    fetchData();
    const channel = supabase.channel('realtime_lockers')
      .on('postgres_changes' as any, { event: '*', schema: 'public', table: 'reservations' }, () => fetchData())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [fetchData]);

  const handleReserve = async () => {
    if (!settings) return;
    const now = new Date().getTime();
    const openTime = new Date(settings.open_at).getTime();
    if (now < openTime) return alert("아직 예약 오픈 전입니다.");
    if (reservedLockers.length >= settings.max_capacity) return alert("제한 인원이 모두 찼습니다.");
    if (!formData.name || !formData.password || !selectedLocker) return alert("정보를 모두 입력해 주세요.");

    const { error } = await supabase.from('reservations').insert([{
      student_name: formData.name, school: formData.school, grade: formData.grade,
      teacher: formData.teacher, floor: formData.floor, locker_number: selectedLocker, password: formData.password
    }]);

    if (error) {
      if (error.code === '23505') alert("이미 신청하셨거나 선택된 사물함입니다.");
      else alert("오류: " + error.message);
    } else {
      alert("예약이 성공적으로 완료되었습니다!");
      window.location.reload();
    }
  };

  const currentFloorConfig = settings?.floors.find(f => f.name === formData.floor);
  const lockerNumbers = currentFloorConfig 
    ? Array.from({ length: currentFloorConfig.end - currentFloorConfig.start + 1 }, (_, i) => currentFloorConfig.start + i)
    : [];

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col items-center p-4 md:p-8 text-black font-sans antialiased">
      <div className="bg-white rounded-[30px] shadow-2xl w-full max-w-2xl p-6 md:p-10">
        <h1 className="text-2xl md:text-3xl font-black text-center mb-10 tracking-tight">채환주 영어학원 사물함 대여</h1>
        
        <div className="space-y-4 bg-gray-50 p-5 md:p-8 rounded-[25px] border border-gray-100 mb-8">
          <input placeholder="이름" className="w-full border-none rounded-xl p-4 shadow-sm" onChange={e => setFormData({...formData, name: e.target.value})} />
          <div className="grid grid-cols-2 gap-3">
            <select className="w-full border-none rounded-xl p-4 shadow-sm" onChange={e => setFormData({...formData, school: e.target.value})}>
              <option>명지고</option><option>충암고</option><option>이대부고</option><option>정시반</option>
            </select>
            <select className="w-full border-none rounded-xl p-4 shadow-sm" onChange={e => setFormData({...formData, grade: e.target.value})}>
              <option>고1</option><option>고2</option><option>고3</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <select className="w-full border-none rounded-xl p-4 shadow-sm" onChange={e => setFormData({...formData, teacher: e.target.value})}>
              {["환T", "연T", "세T", "민T", "유T", "나T", "지T"].map(t => <option key={t}>{t}</option>)}
            </select>
            <select className="w-full border-none rounded-xl p-4 shadow-sm" value={formData.floor} onChange={e => {setFormData({...formData, floor: e.target.value}); setSelectedLocker(null);}}>
              {settings?.floors.map(f => <option key={f.name} value={f.name}>{f.name}</option>)}
            </select>
          </div>
          <input type="password" placeholder="비밀번호 4자리" className="w-full border-none rounded-xl p-4 shadow-sm" onChange={e => setFormData({...formData, password: e.target.value})} />
          <button onClick={handleReserve} className="w-full bg-[#FF2D55] text-white font-black py-5 rounded-2xl text-lg active:scale-95 transition-all">
            예약 완료하기
          </button>
        </div>

        <div className="grid grid-cols-5 sm:grid-cols-8 gap-2">
          {lockerNumbers.map(num => {
            const isReserved = reservedLockers.includes(`${formData.floor}-${num}`);
            return (
              <button key={num} disabled={isReserved} onClick={() => setSelectedLocker(num)}
                className={`py-3 text-sm font-bold rounded-lg border transition-all ${isReserved ? 'bg-gray-200 text-gray-400 border-transparent' : selectedLocker === num ? 'bg-[#FF2D55] text-white border-transparent' : 'bg-white text-gray-500 border-gray-100 hover:border-pink-300'}`}>
                {num}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}