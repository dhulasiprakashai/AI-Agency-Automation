import React from "react";
import { Info, Settings } from "lucide-react";

export default function SettingsPage() {
  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div>
        <h2 className="text-2xl font-bold text-slate-800">System Settings</h2>
        <p className="text-slate-500 text-sm">Configure API credentials, environment modes, and team roles.</p>
      </div>
      
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center max-w-xl mx-auto shadow-sm mt-8">
        <div className="h-12 w-12 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center mx-auto mb-4">
          <Settings className="h-6 w-6" />
        </div>
        <h3 className="text-lg font-bold text-slate-800">System Configurations</h3>
        <p className="text-slate-500 text-sm mt-2 max-w-md mx-auto">
          Here you will be able to input your OpenAI API Key, toggle between Demo/Live databases, and manage team member access.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
            OpenAI Key Input: Pending
          </span>
          <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
            Database Toggle: Pending
          </span>
        </div>
      </div>
    </div>
  );
}
