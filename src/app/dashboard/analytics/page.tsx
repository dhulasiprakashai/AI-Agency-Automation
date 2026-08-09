'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, BarChart3, Download, Loader2, Search } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { getAnalyticsOverview, getLeadSourceOptions, exportAnalyticsCsv, AnalyticsDateRange, AnalyticsFilters } from '@/lib/supabase/analytics';
import { AnalyticsOverview } from '@/types/analytics';
import { LeadStatus } from '@/types/lead';

const chartColors = ['#2563eb', '#f59e0b', '#10b981', '#8b5cf6', '#ef4444', '#0f766e'];
const dateRanges: Array<{ label: string; value: AnalyticsDateRange }> = [
  { label: 'Today', value: 'today' },
  { label: 'Last 7 days', value: 'last7' },
  { label: 'Last 30 days', value: 'last30' },
  { label: 'Last 90 days', value: 'last90' },
  { label: 'All time', value: 'all' },
];
const statusOptions: Array<{ label: string; value: LeadStatus | 'all' }> = [
  { label: 'All statuses', value: 'all' },
  { label: 'New', value: 'New' },
  { label: 'Contacted', value: 'Contacted' },
  { label: 'Qualified', value: 'Qualified' },
  { label: 'Proposal Sent', value: 'Proposal Sent' },
  { label: 'Negotiation', value: 'Negotiation' },
  { label: 'Won', value: 'Won' },
  { label: 'Lost', value: 'Lost' },
];

export default function AnalyticsPage() {
  const [analytics, setAnalytics] = useState<AnalyticsOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sourceOptions, setSourceOptions] = useState<string[]>([]);
  const [exportingCsv, setExportingCsv] = useState(false);
  const [filters, setFilters] = useState<AnalyticsFilters>({ dateRange: 'last30', status: 'all', source: 'all', search: '' });

  const isEmptyResults = useMemo(() => !!analytics && analytics.totalLeads === 0 && analytics.totalProposals === 0, [analytics]);
  const hasActiveFilters = useMemo(() => filters.dateRange !== 'all' || filters.status !== 'all' || filters.source !== 'all' || !!filters.search?.trim(), [filters]);

  const filterSummary = useMemo(() => {
    const summary: string[] = [];
    const range = dateRanges.find((option) => option.value === (filters.dateRange ?? 'all'));
    const status = filters.status && filters.status !== 'all' ? filters.status : 'All statuses';
    const source = filters.source && filters.source !== 'all' ? filters.source : 'All sources';

    if (range) summary.push(`Range: ${range.label}`);
    summary.push(`Status: ${status}`);
    summary.push(`Source: ${source}`);

    if (filters.search?.trim()) {
      summary.push(`Search: ${filters.search.trim()}`);
    }

    return summary;
  }, [filters]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const sources = await getLeadSourceOptions();
        if (mounted) setSourceOptions(sources);
      } catch (e) {
        // ignore
      }
    })();
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await getAnalyticsOverview(filters);
        if (mounted) setAnalytics(data);
      } catch (e) {
        if (mounted) {
          setError(e instanceof Error ? e.message : 'Unable to load analytics data.');
          setAnalytics(null);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [filters]);

  const handleDateRangeChange = (value: AnalyticsDateRange) => setFilters((c) => ({ ...c, dateRange: value }));
  const handleStatusChange = (value: LeadStatus | 'all') => setFilters((c) => ({ ...c, status: value }));
  const handleSourceChange = (value: string) => setFilters((c) => ({ ...c, source: value }));
  const handleSearchChange = (value: string) => setFilters((c) => ({ ...c, search: value }));

  const handleExportCsv = async () => {
    try {
      setExportingCsv(true);
      const csv = await exportAnalyticsCsv(filters);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      const range = dateRanges.find((option) => option.value === (filters.dateRange ?? 'all'))?.label ?? 'all-time';
      anchor.download = `analytics-leads-${range.replace(/\s+/g, '-').toLowerCase()}.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
    } catch (csvError) {
      setError(csvError instanceof Error ? csvError.message : 'Unable to export analytics CSV file.');
    } finally {
      setExportingCsv(false);
    }
  };

  const renderMain = () => {
    if (loading) return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-600">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
        <h3 className="mt-4 text-lg font-bold text-slate-800">Loading analytics</h3>
        <p className="mt-2 text-sm text-slate-500">Fetching live CRM data from Supabase.</p>
      </div>
    );

    if (error) return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h3 className="mt-4 text-lg font-bold text-slate-800">Analytics unavailable</h3>
        <p className="mt-2 text-sm text-slate-500">{error}</p>
      </div>
    );

    if (!analytics || isEmptyResults) return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <BarChart3 className="h-6 w-6" />
        </div>
        <h3 className="mt-4 text-lg font-bold text-slate-800">{hasActiveFilters ? 'No results match selected filters' : 'No CRM data available'}</h3>
        <p className="mt-2 text-sm text-slate-500">{hasActiveFilters ? 'Try adjusting the date range, status, source, or search query.' : 'New leads and proposals will appear here once data is available in Supabase.'}</p>
      </div>
    );

    return (
      <>
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Total Leads</p>
            <p className="mt-3 text-3xl font-bold text-slate-900">{analytics.totalLeads}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Hot Leads</p>
            <p className="mt-3 text-3xl font-bold text-slate-900">{analytics.hotLeads}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Warm Leads</p>
            <p className="mt-3 text-3xl font-bold text-slate-900">{analytics.warmLeads}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-500">New Leads</p>
            <p className="mt-3 text-3xl font-bold text-slate-900">{analytics.newLeads}</p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-800">Lead trend</h3>
            <p className="text-sm text-slate-500">Daily lead creation count from Supabase</p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analytics.leadTrend}>
                <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Line type="monotone" dataKey="count" stroke="#2563eb" strokeWidth={2} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-800">Proposal analytics</h3>
            <p className="text-sm text-slate-500">Metrics derived from the existing proposals table</p>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-medium text-slate-500">Total Proposals</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">{analytics.totalProposals}</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-medium text-slate-500">Ready</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">{analytics.proposalPipelineSummary.ready}</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-medium text-slate-500">Sent</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">{analytics.proposalPipelineSummary.sent}</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-medium text-slate-500">Pipeline Value</p>
              <p className="mt-2 text-lg font-bold text-slate-900">{analytics.proposalPipelineSummary.totalPipelineValue === null ? 'Unavailable' : analytics.proposalPipelineSummary.totalPipelineValue}</p>
              <p className="text-xs text-slate-500">{analytics.proposalPipelineSummary.currency ? analytics.proposalPipelineSummary.currency : 'No monetary field in existing schema'}</p>
            </div>
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-2">
            <div>
              <h4 className="text-sm font-semibold text-slate-700">Proposal trend</h4>
              <div className="mt-3 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analytics.proposalTrend}>
                    <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" />
                    <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="count" stroke="#10b981" strokeWidth={2} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-slate-700">Proposal Status Distribution</h4>
              <div className="mt-3 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={analytics.proposalStatusDistribution} dataKey="value" nameKey="name" innerRadius={60} outerRadius={100} paddingAngle={2}>
                      {analytics.proposalStatusDistribution.map((entry, index) => (
                        <Cell key={`${entry.name}-${index}`} fill={chartColors[index % chartColors.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {analytics.proposalStatusDistribution.map((entry, index) => (
                  <div key={entry.name} className="flex items-center gap-2 rounded-full bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: chartColors[index % chartColors.length] }} />
                    {entry.name} ({entry.value})
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4">
              <h3 className="text-base font-bold text-slate-800">Lead Status Distribution</h3>
              <p className="text-sm text-slate-500">Breakdown of current lead stages from Supabase</p>
            </div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={analytics.statusDistribution} dataKey="value" nameKey="name" innerRadius={70} outerRadius={110} paddingAngle={2}>
                    {analytics.statusDistribution.map((entry, index) => (
                      <Cell key={`${entry.name}-${index}`} fill={chartColors[index % chartColors.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {analytics.statusDistribution.map((entry, index) => (
                <div key={entry.name} className="flex items-center gap-2 rounded-full bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: chartColors[index % chartColors.length] }} />
                  {entry.name} ({entry.value})
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4">
              <h3 className="text-base font-bold text-slate-800">Lead Source Distribution</h3>
              <p className="text-sm text-slate-500">Breakdown of lead acquisition sources from Supabase</p>
            </div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={analytics.sourceDistribution} dataKey="value" nameKey="name" innerRadius={70} outerRadius={110} paddingAngle={2}>
                    {analytics.sourceDistribution.map((entry, index) => (
                      <Cell key={`${entry.name}-${index}`} fill={chartColors[index % chartColors.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {analytics.sourceDistribution.map((entry, index) => (
                <div key={entry.name} className="flex items-center gap-2 rounded-full bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: chartColors[index % chartColors.length] }} />
                  {entry.name} ({entry.value})
                </div>
              ))}
            </div>
          </div>
        </div>
      </>
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-800">System Analytics</h2>
            <p className="text-slate-500 text-sm">Real CRM metrics from your existing lead data.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={exportingCsv || !analytics}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400"
            >
              {exportingCsv ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              {exportingCsv ? 'Exporting' : 'Export CSV'}
            </button>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {filterSummary.map((item, index) => (
            <span key={`${item}-${index}`} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
              {item}
            </span>
          ))}
        </div>
      </div>

      <div className="grid gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-[minmax(0,1fr)_280px]">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <label className="space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Date range</span>
            <select className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200" value={filters.dateRange} onChange={(e) => handleDateRangeChange(e.target.value as AnalyticsDateRange)}>
              {dateRanges.map((o) => (<option key={o.value} value={o.value}>{o.label}</option>))}
            </select>
          </label>

          <label className="space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Status</span>
            <select className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200" value={filters.status} onChange={(e) => handleStatusChange(e.target.value as LeadStatus | 'all')}>
              {statusOptions.map((o) => (<option key={o.value} value={o.value}>{o.label}</option>))}
            </select>
          </label>

          <label className="space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Source</span>
            <select className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200" value={filters.source} onChange={(e) => handleSourceChange(e.target.value)}>
              <option value="all">All sources</option>
              {sourceOptions.map((s) => (<option key={s} value={s}>{s}</option>))}
            </select>
          </label>
        </div>

        <label className="relative flex items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 shadow-sm focus-within:border-slate-400 focus-within:ring-2 focus-within:ring-slate-200">
          <Search className="mr-2 h-4 w-4 text-slate-400" />
          <input type="search" placeholder="Search name, company, email, service" className="w-full border-0 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400" value={filters.search} onChange={(e) => handleSearchChange(e.target.value)} />
        </label>
      </div>

      {renderMain()}
    </div>
  );
}
