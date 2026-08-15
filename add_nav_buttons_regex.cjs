const fs = require('fs');
let content = fs.readFileSync('App.tsx', 'utf8');

// 1. Add buttons to FacultyDashboard
if (!content.includes('Time Table')) {
  content = content.replace(
    /<button\s+onClick=\{\(\) => setView\('ai_chat'\)\}.*?>\s*<MessageSquare.*?AI Chat\s*<\/button>/s,
    `<button 
               onClick={() => setView('timetable')} 
               className={\`px-4 py-2 rounded-md text-sm font-medium transition flex-1 sm:flex-none \${view === 'timetable' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:text-gray-900'}\`}
             >
               <Calendar size={16} className="inline mr-2"/> Time Table
             </button>
             <button 
               onClick={() => setView('status')} 
               className={\`px-4 py-2 rounded-md text-sm font-medium transition flex-1 sm:flex-none \${view === 'status' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:text-gray-900'}\`}
             >
               <Eye size={16} className="inline mr-2"/> Status
             </button>
             $&` 
  );
}

// 2. Add renderContent to FacultyDashboard
if (!content.includes('<TimetableEditor user={user}')) {
  content = content.replace(
    /if \(view === 'office_mgmt'\) return renderOfficeMgmt\(\);/g,
    `if (view === 'office_mgmt') return renderOfficeMgmt();\n    if (view === 'timetable') return <TimetableEditor user={user} departments={Object.values(Department)} />;\n    if (view === 'status') return <StatusViewer facultyList={facultyList} departments={Object.values(Department)} />;`
  );
}

// 3. Add buttons to StudentDashboard
if (!content.includes('onClick={() => setView(\'status\')} className={`px-4 py-2 rounded-md text-sm font-bold transition ${view === \'status\' ? \'bg-indigo-600 text-white shadow-md\' : \'text-gray-500 hover:text-gray-900\'}`}>Status</button>')) {
  content = content.replace(
    /<button onClick=\{\(\) => setView\('no_dues'\)\}.*?No Dues<\/button>/g,
    `$&
          <button onClick={() => setView('status')} className={\`px-4 py-2 rounded-md text-sm font-bold transition \${view === 'status' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-500 hover:text-gray-900'}\`}>Status</button>`
  );
}

// 4. Add render for StatusViewer in StudentDashboard safely
const searchStr = `      )}\n    </div>\n  );\n};\n\nconst PERIODS = [`;
const replaceStr = `      )}\n\n      {view === 'status' && (\n        <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200 mt-6">\n           <StatusViewer facultyList={facultyList} departments={Object.values(Department)} />\n        </div>\n      )}\n    </div>\n  );\n};\n\nconst PERIODS = [`;

if (!content.includes("view === 'status' && (\n        <div className=\"bg-white rounded-lg p-6 shadow-sm border border-gray-200 mt-6\">")) {
    if (content.includes(searchStr)) {
        content = content.replace(searchStr, replaceStr);
    } else {
        // Fallback: finding the exact place manually
        content = content.replace(
            /(<\/form>\s*<\/div>\s*<\/div>\s*\)\}\s*<\/div>\s*\);\s*\};\s*)(const PERIODS = \[)/,
            `$1\n      {view === 'status' && (\n        <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200 mt-6">\n           <StatusViewer facultyList={facultyList} departments={Object.values(Department)} />\n        </div>\n      )}\n\n$2`
        );
    }
}

fs.writeFileSync('App.tsx', content);
console.log('App.tsx updated successfully with navigation buttons (Regex Safe 2)');
