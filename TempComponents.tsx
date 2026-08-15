import React, { useState } from 'react';
import { Faculty, DepartmentData, FacultyClassMapping } from './types';
import { updateFacultyTimetable, updateSaturdayMapping } from './services/supabaseApi';
import { Calendar, Clock, MapPin, CheckCircle, Save } from 'lucide-react';

const PERIODS = [
  { id: '1', time: '09:20 - 10:15 am', name: 'Period 1' },
  { id: '2', time: '10:15 - 11:10 am', name: 'Period 2' },
  { id: '3', time: '11:20 - 12:15 pm', name: 'Period 3' },
  { id: '4', time: '12:15 - 01:10 pm', name: 'Period 4' },
  { id: '5', time: '02:00 - 02:50 pm', name: 'Period 5' },
  { id: '6', time: '02:50 - 03:40 pm', name: 'Period 6' },
  { id: '7', time: '03:40 - 04:30 pm', name: 'Period 7' }
];

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// Helper to determine current period based on time
export const getCurrentPeriod = (timeStr?: string): { name: string, isBreak: boolean } => {
  const now = timeStr ? new Date(`1970-01-01T${timeStr}`) : new Date();
  const hours = now.getHours();
  const minutes = now.getMinutes();
  const time = hours + minutes / 60;
  
  if (time >= 9.33 && time < 10.25) return { name: '1', isBreak: false }; // 9:20 - 10:15
  if (time >= 10.25 && time < 11.16) return { name: '2', isBreak: false }; // 10:15 - 11:10
  if (time >= 11.16 && time < 11.33) return { name: 'Break', isBreak: true }; // 11:10 - 11:20
  if (time >= 11.33 && time < 12.25) return { name: '3', isBreak: false }; // 11:20 - 12:15
  if (time >= 12.25 && time < 13.16) return { name: '4', isBreak: false }; // 12:15 - 1:10
  if (time >= 13.16 && time < 14.0) return { name: 'Lunch Break', isBreak: true }; // 1:10 - 2:00
  if (time >= 14.0 && time < 14.83) return { name: '5', isBreak: false }; // 2:00 - 2:50
  if (time >= 14.83 && time < 15.66) return { name: '6', isBreak: false }; // 2:50 - 3:40
  if (time >= 15.66 && time < 16.5) return { name: '7', isBreak: false }; // 3:40 - 4:30
  
  return { name: 'FREE', isBreak: true };
};

export const TimetableEditor = ({ user, showSuccess, showError, departments }: any) => {
  const [timetable, setTimetable] = useState<Record<string, Record<string, string>>>(user.timetable || {});
  const [saving, setSaving] = useState(false);
  const [saturdayMapping, setSaturdayMapping] = useState<string>(
    departments?.find((d: any) => d.departmentCode === user.department)?.saturdayMapping || 'Holiday'
  );

  const handleCellChange = (day: string, periodId: string, val: string) => {
    setTimetable(prev => ({
      ...prev,
      [day]: {
        ...(prev[day] || {}),
        [periodId]: val
      }
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateFacultyTimetable(user.id, timetable);
      if (user.facultyRole === 'HOD') {
        const dept = departments?.find((d: any) => d.departmentCode === user.department);
        if (dept) {
          await updateSaturdayMapping(dept.departmentCode, saturdayMapping);
        }
      }
      showSuccess("Timetable saved successfully!");
      // Optionally update user local state
      user.timetable = timetable;
    } catch (e: any) {
      showError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white p-6 rounded-xl shadow-md">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2"><Calendar className="text-indigo-600" /> My Timetable</h2>
        <div className="flex gap-4">
          {user.facultyRole === 'HOD' && (
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-gray-600">Saturday Schedule:</span>
              <select className="border p-1 rounded" value={saturdayMapping} onChange={e => setSaturdayMapping(e.target.value)}>
                <option value="Holiday">Holiday</option>
                <option value="Monday">Monday</option>
                <option value="Tuesday">Tuesday</option>
                <option value="Wednesday">Wednesday</option>
                <option value="Thursday">Thursday</option>
                <option value="Friday">Friday</option>
              </select>
            </div>
          )}
          <button onClick={handleSave} disabled={saving} className="bg-indigo-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-indigo-700">
            <Save size={18} /> {saving ? 'Saving...' : 'Save Timetable'}
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse border border-gray-200">
          <thead>
            <tr className="bg-gray-50 text-gray-600 text-sm">
              <th className="p-3 border">Day / Period</th>
              {PERIODS.map(p => (
                <th key={p.id} className="p-3 border text-center">
                  <div>{p.name}</div>
                  <div className="text-xs font-normal text-gray-400">{p.time}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DAYS.map(day => (
              <tr key={day}>
                <td className="p-3 border font-medium bg-gray-50">{day}</td>
                {PERIODS.map(p => (
                  <td key={p.id} className="p-2 border text-center relative group">
                    <input 
                      type="text" 
                      placeholder="e.g. III-CSE-D"
                      className="w-full text-center border-none bg-transparent focus:ring-1 focus:ring-indigo-500 rounded p-1 text-sm"
                      value={timetable[day]?.[p.id] || ''}
                      onChange={e => handleCellChange(day, p.id, e.target.value)}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const StatusViewer = ({ facultyList, departments }: any) => {
  // Logic to calculate status based on current time
  const now = new Date();
  const dayIndex = now.getDay();
  let dayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][dayIndex];
  const { name: currentPeriod, isBreak } = getCurrentPeriod();

  return (
    <div className="bg-white p-6 rounded-xl shadow-md">
      <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2"><Clock className="text-indigo-600" /> Live Faculty Status</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {facultyList.map((faculty: any) => {
          let statusText = 'FREE';
          
          if (isBreak) {
            statusText = currentPeriod;
          } else if (dayName === 'Sunday') {
            statusText = 'Holiday';
          } else {
            let activeDay = dayName;
            if (dayName === 'Saturday') {
              const dept = departments?.find((d: any) => d.departmentCode === faculty.department);
              if (dept && dept.saturdayMapping !== 'Holiday') {
                activeDay = dept.saturdayMapping;
              } else {
                activeDay = 'Holiday';
              }
            }
            
            if (activeDay === 'Holiday') {
              statusText = 'Holiday';
            } else if (faculty.timetable && faculty.timetable[activeDay] && faculty.timetable[activeDay][currentPeriod]) {
              statusText = faculty.timetable[activeDay][currentPeriod];
            }
          }

          const isBusy = statusText !== 'FREE' && statusText !== 'Break' && statusText !== 'Lunch Break' && statusText !== 'Holiday';
          
          return (
            <div key={faculty.id} className="p-4 border rounded-lg flex items-center justify-between shadow-sm">
              <div>
                <h3 className="font-bold text-gray-800">{faculty.name}</h3>
                <p className="text-sm text-gray-500">{faculty.facultyRole} - {faculty.department}</p>
              </div>
              <div className={`px-3 py-1 rounded-full text-xs font-bold ${
                isBusy ? 'bg-red-100 text-red-600' : 
                (statusText === 'FREE' ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-600')
              }`}>
                {statusText}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
