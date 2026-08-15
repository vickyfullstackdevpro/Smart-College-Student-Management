const fs = require('fs');
let content = fs.readFileSync('App.tsx', 'utf8');

// 1. Remove duplicated StatusViewer in FacultyDashboard
content = content.replace(/if \(view === 'timetable'\) return <TimetableEditor .*?\/>;\s*/g, '');
content = content.replace(/if \(view === 'status'\) return <StatusViewer .*?\/>;\s*/g, '');
content = content.replace(
  /if \(view === 'office_mgmt'\) return renderOfficeMgmt\(\);/g,
  `if (view === 'office_mgmt') return renderOfficeMgmt();\n    if (view === 'timetable') return <TimetableEditor user={user} departments={Object.values(Department)} />;\n    if (view === 'status') return <StatusViewer facultyList={facultyList} departments={Object.values(Department)} />;`
);

// 2. Add StatusViewer rendering to StudentDashboard
content = content.replace(/\{\s*view === 'status' && \(\s*<div className="bg-white rounded-lg.*?>\s*<StatusViewer.*?\/>\s*<\/div>\s*\)\s*\}/g, '');
const endOfNoDues = `                    </span>\n                  </td>\n                </tr>\n              ))}\n            </tbody>\n          </table>\n        </div>\n      )}`;
const newStatus = `\n\n      {view === 'status' && (\n        <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200 mt-6">\n           <StatusViewer facultyList={facultyList} departments={Object.values(Department)} />\n        </div>\n      )}`;
if (!content.includes(newStatus.trim())) {
  content = content.replace(endOfNoDues, endOfNoDues + newStatus);
}

fs.writeFileSync('App.tsx', content);
console.log('Final fix applied');
