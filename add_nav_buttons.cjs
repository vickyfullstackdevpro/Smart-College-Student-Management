const fs = require('fs');
let content = fs.readFileSync('App.tsx', 'utf8');

// 1. Add buttons to FacultyDashboard
const oldAIButton = `<button \n              onClick={() => setView('ai_chat')} \n              className={\`px-4 py-2 rounded-md text-sm font-medium transition flex-1 sm:flex-none \${view === 'ai_chat' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:text-gray-900'}\`}\n            >\n              <MessageSquare size={16} className="inline mr-2"/> AI Chat\n            </button>`;
const newAIButtonAndNavs = `<button \n              onClick={() => setView('timetable')} \n              className={\`px-4 py-2 rounded-md text-sm font-medium transition flex-1 sm:flex-none \${view === 'timetable' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:text-gray-900'}\`}\n            >\n              <Calendar size={16} className="inline mr-2"/> Time Table\n            </button>\n            <button \n              onClick={() => setView('status')} \n              className={\`px-4 py-2 rounded-md text-sm font-medium transition flex-1 sm:flex-none \${view === 'status' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:text-gray-900'}\`}\n            >\n              <Eye size={16} className="inline mr-2"/> Status\n            </button>\n            ` + oldAIButton;
content = content.replace(oldAIButton, newAIButtonAndNavs);

// 2. Add renderContent to FacultyDashboard
const oldRenderOfficeMgmt = `if (view === 'office_mgmt') return renderOfficeMgmt();`;
const newRenderOfficeMgmt = `if (view === 'office_mgmt') return renderOfficeMgmt();\n    if (view === 'timetable') return <TimetableEditor user={user} departments={Object.values(Department)} />;\n    if (view === 'status') return <StatusViewer facultyList={facultyList} departments={Object.values(Department)} />;`;
content = content.replace(oldRenderOfficeMgmt, newRenderOfficeMgmt);

// 3. Add buttons to StudentDashboard
const oldStudentNav = `<button onClick={() => setView('no_dues')} className={\`px-4 py-2 rounded-md text-sm font-bold transition \${view === 'no_dues' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-500 hover:text-gray-900'}\`}>No Dues</button>`;
const newStudentNav = `<button onClick={() => setView('no_dues')} className={\`px-4 py-2 rounded-md text-sm font-bold transition \${view === 'no_dues' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-500 hover:text-gray-900'}\`}>No Dues</button>\n          <button onClick={() => setView('status')} className={\`px-4 py-2 rounded-md text-sm font-bold transition \${view === 'status' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-500 hover:text-gray-900'}\`}>Status</button>`;
content = content.replace(oldStudentNav, newStudentNav);

// 4. Add render for StatusViewer in StudentDashboard
// Need to find the end of the No Dues view. We can just append it before the `return` of StudentDashboard ends, or right before `</div>\n  );\n};`. 
const endOfStudentDashboard = `      {view === 'no_dues' && (\n        <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200 mt-6">\n          <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">\n            <FileCheck className="text-indigo-600" /> No Due Status\n          </h2>\n          <table className="w-full text-left border-collapse">\n            <thead>\n              <tr className="bg-gray-50 border-b text-xs uppercase text-gray-500">\n                <th className="p-4 font-bold">Subject ID</th>\n                <th className="p-4 font-bold">Subject Name</th>\n                <th className="p-4 font-bold">Type</th>\n                <th className="p-4 font-bold">Status</th>\n              </tr>\n            </thead>\n            <tbody>\n              {mySubjects.length === 0 && (\n                <tr><td colSpan={4} className="p-8 text-center text-gray-400">No subjects found.</td></tr>\n              )}\n              {mySubjects.map(ss => (\n                <tr key={ss.id} className="border-b hover:bg-gray-50 transition">\n                  <td className="p-4 text-gray-600">{ss.subjectId}</td>\n                  <td className="p-4 font-bold text-gray-800">{ss.subjectName}</td>\n                  <td className="p-4 text-gray-600">{ss.isArrear ? 'Arrear' : 'Current'}</td>\n                  <td className="p-4">\n                    <span className={\`px-3 py-1 rounded-full text-xs font-bold \${\n                      ss.noDueStatus === NoDueStatus.APPROVED ? 'bg-green-100 text-green-700' :\n                      ss.noDueStatus === NoDueStatus.DECLINED ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'\n                    }\`}>\n                      {ss.noDueStatus}\n                    </span>\n                  </td>\n                </tr>\n              ))}\n            </tbody>\n          </table>\n        </div>\n      )}`;

const endOfStudentDashboardNew = endOfStudentDashboard + `\n\n      {view === 'status' && (\n        <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200 mt-6">\n           <StatusViewer facultyList={facultyList} departments={Object.values(Department)} />\n        </div>\n      )}`;

content = content.replace(endOfStudentDashboard, endOfStudentDashboardNew);

fs.writeFileSync('App.tsx', content);
console.log('App.tsx updated successfully with navigation buttons');
