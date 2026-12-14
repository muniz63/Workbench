import React, { useState, useEffect, useCallback } from 'react';
import {
  Calendar,
  CheckCircle2,
  Copy,
  Check,
  Download,
  Sparkles,
  RefreshCw,
  Clock,
  FileText,
  AlertTriangle
} from 'lucide-react';
import type { WeeklyReportData } from '../../types';
import { api } from '../../services/api';
import { useToast } from '../Common/Toast';

export const WeeklyReportView: React.FC = () => {
  const { showToast } = useToast();
  const [targetDate, setTargetDate] = useState(new Date().toISOString().slice(0, 10));
  const [weeklyData, setWeeklyData] = useState<WeeklyReportData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [editableDraft, setEditableDraft] = useState('');

  const loadWeeklyReport = useCallback(async (date: string) => {
    setIsLoading(true);
    try {
      const data = await api.getWeeklyReport(date);
      setWeeklyData(data);
      setEditableDraft(data.weeklyDraft);
    } catch (err: unknown) {
      const error = err as Error;
      showToast('周报汇总失败', { type: 'error', message: error.message });
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadWeeklyReport(targetDate);
  }, [targetDate, loadWeeklyReport]);

  const handleGenerateAi = async () => {
    setIsGenerating(true);
    try {
      const data = await api.generateAiWeeklyReport(targetDate);
      setWeeklyData(data);
      setEditableDraft(data.weeklyDraft);
      if (data.source === 'ai') {
        showToast('AI 周报已生成', {
          type: 'success',
          message: `引用了 ${data.dailyReportDates?.length ?? 0} 天日报和 ${data.totalCompletedTasks} 项已完成待办`,
        });
      } else {
        showToast('已生成规则版周报', { type: 'info', message: data.message });
      }
    } catch (err: unknown) {
      const error = err as Error;
      showToast('周报生成失败', { type: 'error', message: error.message });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(editableDraft);
      setCopied(true);
      showToast('周报已复制到剪贴板', { type: 'success' });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('复制失败', { type: 'error' });
    }
  };

  const handleDownloadFile = () => {
    if (!weeklyData) return;
    const blob = new Blob([editableDraft], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `工作周报_${weeklyData.startDate}_${weeklyData.workdayEndDate}.md`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('已下载周报文件', { type: 'success' });
  };

  const covered = weeklyData?.dailyReportDates ?? [];
  const missing = weeklyData?.missingDates ?? [];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-[20px] font-bold tracking-tight text-[#1C1D21]">周报</h1>
          <p className="text-[13px] text-[#6B7280] mt-1">
            {weeklyData
              ? `${weeklyData.startDate} ~ ${weeklyData.workdayEndDate}，日报覆盖 ${covered.length} / 5 天`
              : '按周汇总日报与已完成待办'}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <label className="flex items-center gap-2 px-3 py-2 rounded-[10px] border border-[rgba(28,29,33,0.14)] bg-[#FFFFFF] text-[13.5px] text-[#43474F]">
            <Calendar size={15} className="text-[#6B7280]" />
            <span className="font-medium">日期</span>
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="bg-transparent text-[#1C1D21] focus:outline-none"
              style={{ fontVariantNumeric: 'tabular-nums' }}
            />
          </label>
          <button
            type="button"
            onClick={() => loadWeeklyReport(targetDate)}
            disabled={isLoading}
            className="w-9 h-9 grid place-items-center rounded-[10px] border border-[rgba(28,29,33,0.14)] bg-[#FFFFFF] text-[#43474F] hover:border-[#5E6AD2] hover:text-[#5E6AD2] cursor-pointer disabled:opacity-50"
            title="重新汇总"
          >
            <RefreshCw size={15} className={isLoading ? 'animate-spin' : ''} />
          </button>
          <button
            type="button"
            onClick={handleGenerateAi}
            disabled={isGenerating}
            className="min-h-9 px-4 rounded-[9px] bg-[#5E6AD2] hover:bg-[#4B57B8] text-white text-[13.5px] font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <Sparkles size={15} className={isGenerating ? 'animate-pulse' : ''} />
            {isGenerating ? 'AI 生成中…' : 'AI 生成周报'}
          </button>
        </div>
      </div>

      {weeklyData?.message && (
        <div className="flex items-start gap-2 px-4 py-3 rounded-2xl border border-[rgba(166,110,16,0.35)] bg-[#FBF4E4] text-[13.5px] text-[#7A5510]">
          <AlertTriangle size={16} className="flex-shrink-0 mt-0.5" />
          <span>{weeklyData.message}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)] gap-4 items-start">
        <section className="rounded-2xl bg-[#FFFFFF] border border-[rgba(28,29,33,0.08)] shadow-[0_1px_3px_rgba(28,29,33,0.05)] p-5">
          <h2 className="text-[15px] font-semibold text-[#1C1D21]">本周概览</h2>
          <dl className="mt-4 flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 size={18} className="text-[#5E6AD2] flex-shrink-0" />
              <div>
                <dt className="text-[12.5px] text-[#6B7280]">本周完成</dt>
                <dd className="text-[20px] font-bold leading-tight" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {weeklyData?.totalCompletedTasks ?? 0}
                  <span className="text-[12.5px] font-medium text-[#6B7280]"> 项</span>
                </dd>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Clock size={18} className="text-[#5E6AD2] flex-shrink-0" />
              <div>
                <dt className="text-[12.5px] text-[#6B7280]">专注时长</dt>
                <dd className="text-[20px] font-bold leading-tight" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {weeklyData ? (weeklyData.totalFocusMinutes / 60).toFixed(1) : '0.0'}
                  <span className="text-[12.5px] font-medium text-[#6B7280]"> 小时</span>
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <FileText size={18} className="text-[#5E6AD2] flex-shrink-0 mt-0.5" />
              <div className="min-w-0">
                <dt className="text-[12.5px] text-[#6B7280]">日报覆盖</dt>
                <dd className="text-[20px] font-bold leading-tight" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {covered.length}
                  <span className="text-[12.5px] font-medium text-[#6B7280]"> / 5 天</span>
                </dd>
                {covered.length > 0 && (
                  <p className="text-[12.5px] text-[#43474F] mt-1" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    已引用 {covered.map((d) => d.slice(5)).join('、')}
                  </p>
                )}
                {missing.length > 0 && (
                  <p className="text-[12.5px] text-[#A66E10] mt-0.5" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    缺 {missing.map((d) => d.slice(5)).join('、')}
                  </p>
                )}
              </div>
            </div>
          </dl>
          <p className="text-[12.5px] text-[#6B7280] leading-relaxed mt-5 pt-4 border-t border-[rgba(28,29,33,0.08)]">
            AI 生成会抓本周日报、已完成待办和专注时长，用设置「模型服务」里配置的模型撰写；没配模型时自动生成规则版。
          </p>
        </section>

        <section className="rounded-2xl bg-[#FFFFFF] border border-[rgba(28,29,33,0.08)] shadow-[0_1px_3px_rgba(28,29,33,0.05)] flex flex-col overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[rgba(28,29,33,0.08)] flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2.5">
              <h2 className="text-[15px] font-semibold text-[#1C1D21]">周报草稿</h2>
              {weeklyData && (
                <span className={`text-[12px] font-medium px-2 py-0.5 rounded-full ${
                  weeklyData.source === 'ai'
                    ? 'bg-[#ECEEF9] text-[#5E6AD2]'
                    : 'bg-[#F1F2F4] text-[#6B7280]'
                }`}>
                  {weeklyData.source === 'ai' ? 'AI 生成' : '规则版'}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyMarkdown}
                className="min-h-9 px-3.5 rounded-[9px] bg-[#5E6AD2] hover:bg-[#4B57B8] text-white text-[13.5px] font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                {copied ? <Check size={15} /> : <Copy size={15} />}
                {copied ? '已复制' : '复制内容'}
              </button>
              <button
                type="button"
                onClick={handleDownloadFile}
                className="min-h-9 px-3.5 rounded-[9px] border border-[rgba(28,29,33,0.14)] hover:border-[#5E6AD2] hover:text-[#5E6AD2] text-[#43474F] text-[13.5px] font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Download size={15} />
                下载文件
              </button>
            </div>
          </div>
          <div className="p-4">
            <textarea
              value={editableDraft}
              onChange={(e) => setEditableDraft(e.target.value)}
              placeholder={isLoading ? '正在汇总本周数据…' : '点「AI 生成周报」生成草稿，也可以直接在这里编辑。'}
              className="w-full min-h-[480px] p-4 border border-[rgba(28,29,33,0.14)] rounded-xl bg-[#FFFFFF] text-[14px] leading-[24px] text-[#1C1D21] focus:outline-none focus:border-[#5E6AD2] resize-y"
            />
          </div>
        </section>
      </div>
    </div>
  );
};

export default WeeklyReportView;
