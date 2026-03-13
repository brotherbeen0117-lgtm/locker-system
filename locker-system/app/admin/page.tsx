"use client";
import { useState, useEffect, useCallback } from "react";
import { supabase, Reservation, Settings, FloorConfig } from "@/lib/supabase";

export default function AdminPage() {
  const [list, setList] = useState<Reservation[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);

  const fetchData = useCallback(async () => {
    const { data: res } = await supabase.from('reservations').select('*').order('created_at', { ascending: false });
    const { data: set } = await supabase.from('settings').select('*').single();
    if (res) setList(res);
    if (set) setSettings(set);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const updateFloor = (idx: number, field: keyof FloorConfig, val: string | number) => {
    if (!settings) return;
    const newFloors = [...settings.floors];
    newFloors[idx] = { ...newFloors[idx], [field]: val };
    setSettings({ ...settings, floors: newFloors });
  };

  const saveSettings = async () => {
    if (!settings) return;
    await supabase.from('settings').update({
      open_at: new Date(settings.open_at).toISOString(),
      max_capacity: settings.max_capacity,
      floors: settings.floors
    }).eq('id', 1);
    alert("설정이 저장되었습니다.");
  };

  const deleteRes = async (id: string) => {
    if (confirm("정말 삭제하시겠습니까?")) {
      await supabase.from('reservations').delete().eq('id', id);
      fetchData();
    }
  };

  if (!settings) return <div className="p-10 font-bold">데이터 로딩 중...</div>;

  return (
    <div className="p-4 md:p-8 bg-gray-50 min-h-screen text-slate-900 font-sans antialiased">
      <h1 className="text-2xl md:text-3xl font-black mb-8 tracking-tight">학원 관리 시스템</h1>
      
      {/* 환경 설정 영역 */}
      <div className="bg-white p-5 md:p-8 rounded-3xl shadow-sm mb-8 space-y-6 border border-gray-100">
        <h2 className="text-lg font-bold text-slate-700">시스템 환경 설정</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="text-xs font-bold text-slate-400 mb-2 block uppercase">오픈 일시 (KST)</label>
            <input type="datetime-local" className="w-full border-2 border-gray-100 p-4 rounded-2xl focus:border-blue-500 outline-none transition-all" 
              value={new Date(new Date(settings.open_at).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16)} 
              onChange={e => setSettings({...settings, open_at: e.target.value})} />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-400 mb-2 block uppercase">최대 인원</label>
            <input type="number" className="w-full border-2 border-gray-100 p-4 rounded-2xl focus:border-blue-500 outline-none transition-all" value={settings.max_capacity} 
              onChange={e => setSettings({...settings, max_capacity: parseInt(e.target.value)})} />
          </div>
        </div>

        <div className="space-y-3">
          <label className="text-xs font-bold text-slate-400 block uppercase">층별 사물함 범위</label>
          {settings.floors.map((f, i) => (
            <div key={i} className="flex gap-2 items-center bg-slate-50 p-3 rounded-2xl border border-slate-100">
              <input className="bg-white border border-slate-200 p-2 rounded-xl w-24 text-center font-bold" value={f.name} onChange={e => updateFloor(i, 'name', e.target.value)} />
              <input type="number" className="bg-white border border-slate-200 p-2 rounded-xl w-20 text-center" value={f.start} onChange={e => updateFloor(i, 'start', parseInt(e.target.value))} />
              <span className="text-slate-300">~</span>
              <input type="number" className="bg-white border border-slate-200 p-2 rounded-xl w-20 text-center" value={f.end} onChange={e => updateFloor(i, 'end', parseInt(e.target.value))} />
              <button onClick={() => setSettings({...settings, floors: settings.floors.filter((_, idx) => idx !== i)})} className="text-red-400 hover:text-red-600 ml-auto p-2">✕</button>
            </div>
          ))}
          <button onClick={() => setSettings({...settings, floors: [...settings.floors, {name: "신규", start: 1, end: 10}]})} className="w-full py-3 border-2 border-dashed border-slate-200 text-slate-400 rounded-2xl text-sm font-bold hover:bg-slate-50 transition-all">+ 새로운 층 설정 추가</button>
        </div>
        <button onClick={saveSettings} className="w-full bg-slate-900 text-white p-5 rounded-2xl font-black text-lg shadow-xl shadow-slate-200 active:scale-95 transition-all">설정 내용 일괄 저장</button>
      </div>

      {/* 예약 현황 영역 (모바일 대응) */}
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-50 flex justify-between items-center">
          <h2 className="font-black text-slate-700">예약 현황 목록 <span className="text-blue-500 ml-1">{list.length}</span></h2>
        </div>
        
        {/* 데스크탑 버전 테이블 */}
        <div className="hidden md:block">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 text-[11px] font-black text-slate-400 uppercase tracking-widest">
              <tr>
                <th className="p-5">신청 시간</th>
                <th className="p-5">이름/정보</th>
                <th className="p-5 text-center">사물함 위치</th>
                <th className="p-5 text-center">비밀번호</th>
                <th className="p-5 text-right">관리</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-sm">
              {list.map(item => (
                <tr key={item.id} className="hover:bg-slate-50/50 transition-all">
                  <td className="p-5 text-slate-400 font-mono text-xs">
                    {new Date(item.created_at).toLocaleString('ko-KR', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </td>
                  <td className="p-5">
                    <div className="font-black text-slate-800">{item.student_name}</div>
                    <div className="text-xs text-slate-400">{item.school} · {item.grade} · {item.teacher}</div>
                  </td>
                  <td className="p-5 text-center">
                    <span className="bg-pink-50 text-pink-600 px-3 py-1.5 rounded-full font-black text-xs">{item.floor} {item.locker_number}번</span>
                  </td>
                  <td className="p-5 text-center font-mono font-bold text-blue-500">{item.password}</td>
                  <td className="p-5 text-right">
                    <button onClick={() => deleteRes(item.id)} className="text-red-300 hover:text-red-500 font-bold transition-colors">삭제</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 모바일 버전 카드 리스트 */}
        <div className="md:hidden divide-y divide-gray-50">
          {list.map(item => (
            <div key={item.id} className="p-5 space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[10px] font-bold text-slate-300 block mb-1">
                    {new Date(item.created_at).toLocaleString()}
                  </span>
                  <div className="font-black text-lg text-slate-800">{item.student_name}</div>
                  <div className="text-xs text-slate-400">{item.school} | {item.grade} | {item.teacher}</div>
                </div>
                <button onClick={() => deleteRes(item.id)} className="bg-red-50 text-red-500 px-3 py-1 rounded-lg text-xs font-bold">삭제</button>
              </div>
              <div className="flex justify-between items-center bg-slate-50 p-3 rounded-xl">
                <span className="text-xs font-bold text-slate-500">사물함: <span className="text-pink-600">{item.floor} {item.locker_number}번</span></span>
                <span className="text-xs font-bold text-slate-500">비번: <span className="text-blue-500 font-mono">{item.password}</span></span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}