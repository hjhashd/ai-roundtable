"use client";

import React, { useState, useEffect } from 'react';
import { Search, ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { FailureLogFilters, ApiCallLog, ErrorType } from '@/types/api-key';
import { cn } from '@/lib/utils';

interface FailureLogViewerProps {
  failureLogs: {
    logs: ApiCallLog[];
    pagination: {
      page: number;
      pageSize: number;
      totalItems: number;
      totalPages: number;
      hasNext: boolean;
      hasPrev: boolean;
    };
    summary: {
      totalFailures: number;
      uniqueProviders: number;
      uniqueApiKeys: number;
      errorTypeDistribution: Record<string, number>;
      avgResponseTime: number;
    };
  } | null;
  onLoadLogs: (filters: FailureLogFilters) => Promise<{
    data: NonNullable<FailureLogViewerProps['failureLogs']>;
  }>;
}

const ERROR_TYPE_LABELS: Record<string, string> = {
  network: '网络错误',
  auth: '认证失败',
  rate_limit: '速率限制',
  server_error: '服务端错误',
  timeout: '超时',
};

const ERROR_TYPE_COLORS: Record<string, string> = {
  network: '#0969da',
  auth: '#cf222e',
  rate_limit: '#bf8700',
  server_error: '#cf222e',
  timeout: '#8250df',
};

export default function FailureLogViewer({
  failureLogs,
  onLoadLogs,
}: FailureLogViewerProps) {
  const [filters, setFilters] = useState<FailureLogFilters>({
    page: 1,
    pageSize: 20,
    sortBy: 'created_at',
    sortOrder: 'desc',
  });

  const [localProviderId, setLocalProviderId] = useState('');
  const [localErrorType, setLocalErrorType] = useState('');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!loaded) {
      onLoadLogs({ page: 1, pageSize: 20, sortBy: 'created_at', sortOrder: 'desc' });
      setLoaded(true);
    }
  }, [loaded, onLoadLogs]);

  const handleSearch = () => {
    setLoaded(true);
    const newFilters: FailureLogFilters = {
      ...filters,
      page: 1,
      providerId: localProviderId || undefined,
      errorType: (localErrorType || undefined) as ErrorType | undefined,
    };
    setFilters(newFilters);
    onLoadLogs(newFilters);
  };

  const handlePageChange = (newPage: number) => {
    const newFilters = { ...filters, page: newPage };
    setFilters(newFilters);
    onLoadLogs(newFilters);
  };

  const handleExport = (format: 'csv' | 'json') => {
    if (!failureLogs?.logs.length) return;

    if (format === 'json') {
      const blob = new Blob([JSON.stringify(failureLogs.logs, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `failure-logs-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } else {
      const headers = ['时间', '供应商', '密钥ID', '模型', 'HTTP状态码', '错误类型', '错误消息', '响应时间(ms)'];
      const rows = failureLogs.logs.map(log => [
        new Date(log.createdAt).toISOString(),
        log.providerId,
        log.apiKeyId,
        log.requestModel,
        String(log.responseStatus || ''),
        ERROR_TYPE_LABELS[log.errorType || ''] || log.errorType || '',
        (log.errorMessage || '').replace(/"/g, '""'),
        String(log.responseTimeMs || ''),
      ]);

      const csvContent = [
        headers.join(','),
        ...rows.map(row => row.map(cell => `"${cell}"`).join(',')),
      ].join('\n');

      const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `failure-logs-${Date.now()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const summary = failureLogs?.summary;
  const pagination = failureLogs?.pagination;
  const logs = failureLogs?.logs || [];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <select
            value={localProviderId}
            onChange={(e) => setLocalProviderId(e.target.value)}
            className="px-3 py-1.5 text-xs border border-[#d0d7de] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0969da]/20 bg-white"
          >
            <option value="">全部供应商</option>
            <option value="gemini">Google Gemini</option>
            <option value="deepseek">DeepSeek</option>
            <option value="kimi">Kimi</option>
            <option value="siliconflow">SiliconFlow</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={localErrorType}
            onChange={(e) => setLocalErrorType(e.target.value)}
            className="px-3 py-1.5 text-xs border border-[#d0d7de] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0969da]/20 bg-white"
          >
            <option value="">全部错误类型</option>
            <option value="network">网络错误</option>
            <option value="auth">认证失败</option>
            <option value="rate_limit">速率限制</option>
            <option value="server_error">服务端错误</option>
            <option value="timeout">超时</option>
          </select>
        </div>

        <button
          onClick={handleSearch}
          className="flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-semibold text-white bg-[#0969da] rounded-md hover:bg-[#0550ae]"
        >
          <Search size={13} />
          查询
        </button>

        <div className="flex items-center gap-1.5 ml-auto">
          <button
            onClick={() => handleExport('csv')}
            className="flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-[#57606a] border border-[#d0d7de] rounded hover:bg-[#f6f8fa]"
          >
            <Download size={12} />
            CSV
          </button>
          <button
            onClick={() => handleExport('json')}
            className="flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-[#57606a] border border-[#d0d7de] rounded hover:bg-[#f6f8fa]"
          >
            <Download size={12} />
            JSON
          </button>
        </div>
      </div>

      {summary && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <SummaryCard label="总失败数" value={String(summary.totalFailures)} />
          <SummaryCard label="涉及供应商" value={String(summary.uniqueProviders)} />
          <SummaryCard label="涉及密钥" value={String(summary.uniqueApiKeys)} />
          <SummaryCard label="平均响应时间" value={`${summary.avgResponseTime}ms`} />
          <SummaryCard label="主要错误类型" value={
            Object.entries(summary.errorTypeDistribution)
              .sort(([, a], [, b]) => b - a)[0]?.[0]
              ? ERROR_TYPE_LABELS[Object.entries(summary.errorTypeDistribution).sort(([, a], [, b]) => b - a)[0]![0]] || '未知'
              : '--'
          } />
        </div>
      )}

      <div className="bg-white border border-[#d0d7de] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[#f6f8fa] border-b border-[#d0d7de]">
                <th className="text-left px-4 py-2.5 font-semibold text-[#57606a]">时间</th>
                <th className="text-left px-4 py-2.5 font-semibold text-[#57606a]">供应商</th>
                <th className="text-left px-4 py-2.5 font-semibold text-[#57606a]">模型</th>
                <th className="text-left px-4 py-2.5 font-semibold text-[#57606a]">状态码</th>
                <th className="text-left px-4 py-2.5 font-semibold text-[#57606a]">错误类型</th>
                <th className="text-left px-4 py-2.5 font-semibold text-[#57606a]">错误消息</th>
                <th className="text-right px-4 py-2.5 font-semibold text-[#57606a]">响应时间</th>
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-[#8c959f]">
                    暂无失败日志
                  </td>
                </tr>
              ) : (
                logs.map((log, index) => (
                  <tr
                    key={log.id}
                    className={cn(
                      'border-b border-[#d0d7de]/50 hover:bg-[#f6f8fa]',
                      index % 2 === 0 && 'bg-white'
                    )}
                  >
                    <td className="px-4 py-2.5 text-[#57606a] whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 text-[#24292f] font-medium">{log.providerId}</td>
                    <td className="px-4 py-2.5 text-[#57606a] font-mono">{log.requestModel}</td>
                    <td className="px-4 py-2.5">
                      <span className={cn(
                        'px-1.5 py-0.5 rounded text-[10px] font-medium',
                        log.responseStatus && log.responseStatus >= 500
                          ? 'bg-[#fff1f0] text-[#cf222e]'
                          : log.responseStatus && log.responseStatus >= 400
                            ? 'bg-[#fff8c5] text-[#7d4e00]'
                            : 'bg-[#f6f8fa] text-[#57606a]'
                      )}>
                        {log.responseStatus || '--'}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">
                      {log.errorType ? (
                        <span
                          className="px-1.5 py-0.5 rounded text-[10px] font-medium"
                          style={{
                            color: ERROR_TYPE_COLORS[log.errorType] || '#57606a',
                            backgroundColor: `${ERROR_TYPE_COLORS[log.errorType] || '#57606a'}10`,
                          }}
                        >
                          {ERROR_TYPE_LABELS[log.errorType] || log.errorType}
                        </span>
                      ) : '--'}
                    </td>
                    <td className="px-4 py-2.5 text-[#57606a] max-w-48 truncate" title={log.errorMessage || ''}>
                      {log.errorMessage || '--'}
                    </td>
                    <td className="px-4 py-2.5 text-[#57606a] text-right font-mono">
                      {log.responseTimeMs ? `${log.responseTimeMs}ms` : '--'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-[#d0d7de]">
            <span className="text-xs text-[#57606a]">
              共 {pagination.totalItems} 条，第 {pagination.page}/{pagination.totalPages} 页
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => handlePageChange(pagination.page - 1)}
                disabled={!pagination.hasPrev}
                className="p-1.5 text-[#57606a] hover:text-[#24292f] hover:bg-[#f6f8fa] rounded disabled:opacity-30"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="px-2 text-xs text-[#57606a]">
                {pagination.page}
              </span>
              <button
                onClick={() => handlePageChange(pagination.page + 1)}
                disabled={!pagination.hasNext}
                className="p-1.5 text-[#57606a] hover:text-[#24292f] hover:bg-[#f6f8fa] rounded disabled:opacity-30"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white border border-[#d0d7de] rounded-lg p-3">
      <div className="text-[11px] text-[#8c959f] mb-0.5">{label}</div>
      <div className="text-sm font-bold text-[#24292f]">{value}</div>
    </div>
  );
}
