import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  FolderOpen,
  Plus,
  Search,
  ExternalLink,
  Trash2,
  Edit3,
  Copy,
  Check,
  Pin,
  PinOff,
  RefreshCw,
  FileSpreadsheet,
  FileText,
  FileCode,
  Image as ImageIcon,
  Archive,
  File as FileGeneric,
  Download,
  MoreHorizontal,
  LayoutGrid,
  List as ListIcon,
  Loader2,
  Presentation
} from 'lucide-react';
import type { LinkedFile } from '../../types';
import { api } from '../../services/api';
import { useToast } from '../Common/Toast';
import { LinkFileModal } from './LinkFileModal';
import { useTheme } from '../../contexts/ThemeContext';

const CATEGORIES = [
  '全部',
  '工作文档',
  '数据表格',
  '设计资产',
  '开发配置',
  '日常办公',
  '重要资料'
];

function getFileTypeConfig(fileType: string) {
  const type = (fileType || '').toLowerCase();
  if (['xlsx', 'xls', 'csv', 'xlsm'].includes(type)) {
    return {
      label: 'EXCEL',
      badgeBg: 'bg-emerald-600',
      icon: FileSpreadsheet,
      cardBg: 'hover:border-emerald-300/80',
      iconBoxBg: 'bg-[#F1F5F4] border-emerald-200/80 text-emerald-700 shadow-emerald-500/10',
      accentColor: 'text-emerald-600',
    };
  }
  if (['ppt', 'pptx', 'key'].includes(type)) {
    return {
      label: 'PPT',
      badgeBg: 'bg-amber-600',
      icon: Presentation,
      cardBg: 'hover:border-amber-300/80',
      iconBoxBg: 'bg-[#F1F5F4] border-amber-200/80 text-amber-700 shadow-amber-500/10',
      accentColor: 'text-amber-600',
    };
  }
  if (['pdf'].includes(type)) {
    return {
      label: 'PDF',
      badgeBg: 'bg-rose-600',
      icon: FileText,
      cardBg: 'hover:border-rose-300/80',
      iconBoxBg: 'bg-[#F1F5F4] border-rose-200/80 text-rose-700 shadow-rose-500/10',
      accentColor: 'text-rose-600',
    };
  }
  if (['doc', 'docx', 'txt', 'md', 'wps'].includes(type)) {
    return {
      label: type === 'md' ? 'MARKDOWN' : 'WORD',
      badgeBg: 'bg-teal-700',
      icon: FileText,
      cardBg: 'hover:border-teal-300/80',
      iconBoxBg: 'bg-[#F1F5F4] border-teal-200/80 text-[#176C6B] shadow-sm',
      accentColor: 'text-[#176C6B]',
    };
  }
  if (['json', 'js', 'ts', 'tsx', 'html', 'css', 'py', 'sh', 'sql', 'yml', 'yaml'].includes(type)) {
    return {
      label: type.toUpperCase(),
      badgeBg: 'bg-teal-700',
      icon: FileCode,
      cardBg: 'hover:border-indigo-300/80',
      iconBoxBg: 'bg-[#F1F5F4] border-teal-200/80 text-teal-800 shadow-sm',
      accentColor: 'text-teal-700',
    };
  }
  if (['png', 'jpg', 'jpeg', 'svg', 'webp', 'gif', 'bmp', 'ico'].includes(type)) {
    return {
      label: 'IMG',
      badgeBg: 'bg-slate-600',
      icon: ImageIcon,
      cardBg: 'hover:border-purple-300/80',
      iconBoxBg: 'bg-[#F1F5F4] border-purple-200/80 text-purple-700 shadow-slate-1000/10',
      accentColor: 'text-[#3A4B4A]',
    };
  }
  if (['zip', 'rar', '7z', 'tar', 'gz'].includes(type)) {
    return {
      label: 'ZIP',
      badgeBg: 'bg-orange-600',
      icon: Archive,
      cardBg: 'hover:border-orange-300/80',
      iconBoxBg: 'bg-[#F1F5F4] border-orange-200/80 text-orange-700 shadow-orange-500/10',
      accentColor: 'text-orange-600',
    };
  }
  return {
    label: (fileType || 'FILE').toUpperCase().slice(0, 6),
    badgeBg: 'bg-slate-600',
    icon: FileGeneric,
    cardBg: 'hover:border-[rgba(16,38,38,0.14)]',
    iconBoxBg: 'bg-[#F1F5F4] border-[rgba(16,38,38,0.08)] text-[#3A4B4A] shadow-slate-500/10',
    accentColor: 'text-[#3A4B4A]',
  };
}

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '未知大小';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export const FilesView: React.FC = () => {
  const { isOledTheme } = useTheme();
  const { showToast } = useToast();

  const [files, setFiles] = useState<LinkedFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('全部');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [fileToEdit, setFileToEdit] = useState<LinkedFile | null>(null);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  const menuRef = useRef<HTMLDivElement | null>(null);

  const loadFiles = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.getFiles();
      setFiles(data);
    } catch (err: any) {
      console.error('Failed to load files:', err);
      showToast(err.message || '加载失败', { type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadFiles();
  }, [loadFiles]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setActiveMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleOpenFile = async (file: LinkedFile) => {
    try {
      setOpeningId(file.id);
      await api.openFile(file.id);
    } catch (err: any) {
      showToast(err.message || '打开文件失败', { type: 'error' });
    } finally {
      setOpeningId(null);
    }
  };

  const handleDownloadFile = (file: LinkedFile, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const downloadUrl = api.getFileDownloadUrl(file.id);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = file.name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast(`已开始下载: ${file.name}`, { type: 'success' });
    } catch (err: any) {
      showToast(err.message || '下载失败', { type: 'error' });
    }
  };

  const handleCopyPath = async (file: LinkedFile, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(file.filePath);
      setCopiedId(file.id);
      showToast('路径已复制到剪贴板', { type: 'success' });
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      showToast('复制失败，请手动复制', { type: 'error' });
    }
    setActiveMenuId(null);
  };

  const handleTogglePin = async (file: LinkedFile, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const updated = await api.updateFile(file.id, { isPinned: !file.isPinned });
      setFiles((prev) => prev.map((f) => (f.id === file.id ? updated : f)));
      showToast(file.isPinned ? '已取消置顶' : '已成功置顶', { type: 'success' });
    } catch (err: any) {
      showToast(err.message || '操作失败', { type: 'error' });
    }
    setActiveMenuId(null);
  };

  const handleDeleteFile = async (id: string, name: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm(`确定要移除快捷文件 "${name}" 吗？\n（注：仅从工作台移除快捷索引，不会删除磁盘实际文件）`)) {
      return;
    }
    try {
      await api.deleteFile(id);
      setFiles((prev) => prev.filter((f) => f.id !== id));
      showToast('文件索引已移除', { type: 'success' });
    } catch (err: any) {
      showToast(err.message || '删除失败', { type: 'error' });
    }
    setActiveMenuId(null);
  };

  const filteredFiles = files
    .filter((f) => {
      const matchCat = selectedCategory === '全部' || f.category === selectedCategory;
      const query = searchQuery.trim().toLowerCase();
      const matchSearch =
        !query ||
        f.name.toLowerCase().includes(query) ||
        f.filePath.toLowerCase().includes(query) ||
        (f.notes && f.notes.toLowerCase().includes(query));
      return matchCat && matchSearch;
    })
    .sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });

  return (
    <div className="flex flex-col gap-6 w-full max-w-7xl mx-auto pb-12 animate-fade-in">
      {/* 1. Header Toolbar */}
      <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 shadow-xs ${
        isOledTheme
          ? 'bg-[#080A0C] border border-white/[0.08] rounded-2xl'
          : 'bg-[#FDFEFE] border border-[rgba(16,38,38,0.08)] rounded-2xl'
      }`}>
        <div>
          <div className="flex items-center gap-3">
            <div className={`w-11 h-11 flex items-center justify-center shadow-md ${
              isOledTheme
                ? 'rounded-2xl bg-[#5FC4BE]/20 text-[#5FC4BE] border border-[#5FC4BE]/40 shadow-[0_0_15px_rgba(0,229,255,0.2)]'
                : 'rounded-2xl bg-[#176C6B] text-white shadow-sm'
            }`}>
              <FolderOpen size={22} strokeWidth={2.2} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className={`text-[20px] font-bold tracking-tight leading-[1.3] tracking-tight ${isOledTheme ? 'text-[#F2F5F5] font-mono' : 'text-[#0F2322]'}`}>
                  文件管理
                </h1>
                <span className={`px-2.5 py-0.5 text-[13px] font-medium font-mono rounded-full ${
                  isOledTheme
                    ? 'text-[#5FC4BE] bg-[#5FC4BE]/10 border border-[#5FC4BE]/30'
                    : 'text-[#176C6B] bg-teal-50 border border-teal-200/60'
                }`} style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {files.length} 个文件
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {/* View Mode Switch */}
          <div className={`flex items-center p-1 border ${
            isOledTheme ? 'bg-[#111417] border-white/[0.08] rounded-xl' : 'bg-slate-100/90 border-[rgba(16,38,38,0.08)] rounded-xl'
          }`}>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-1.5 transition-all cursor-pointer rounded-lg ${
                viewMode === 'grid'
                  ? isOledTheme ? 'bg-[#5FC4BE] text-[#050607] shadow-xs font-bold' : 'bg-[#FDFEFE] text-[#176C6B] shadow-2xs font-semibold'
                  : isOledTheme ? 'text-white/40 hover:text-white' : 'text-[#647674] hover:text-[#3A4B4A]'
              }`}
              title="网格视图"
            >
              <LayoutGrid size={16} />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`p-1.5 transition-all cursor-pointer rounded-lg ${
                viewMode === 'list'
                  ? isOledTheme ? 'bg-[#5FC4BE] text-[#050607] shadow-xs font-bold' : 'bg-[#FDFEFE] text-[#176C6B] shadow-2xs font-semibold'
                  : isOledTheme ? 'text-white/40 hover:text-white' : 'text-[#647674] hover:text-[#3A4B4A]'
              }`}
              title="列表视图"
            >
              <ListIcon size={16} />
            </button>
          </div>

          <button
            type="button"
            onClick={loadFiles}
            className={`p-2.5 border rounded-xl transition-all cursor-pointer shadow-2xs active:scale-95 ${
              isOledTheme
                ? 'bg-[#111417] border-white/[0.08] text-[#8FA8A4] hover:text-[#5FC4BE]'
                : 'border-[rgba(16,38,38,0.08)] bg-[#FDFEFE] hover:bg-[#FDFEFE] text-[#3A4B4A] hover:text-[#0F2322]'
            }`}
            title="刷新文件列表"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>

          <button
            type="button"
            onClick={() => {
              setFileToEdit(null);
              setIsModalOpen(true);
            }}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-[14px] font-medium rounded-xl active:scale-98 transition-all cursor-pointer ${
              isOledTheme
                ? 'bg-[#5FC4BE] hover:bg-[#2E8B87] text-[#050607] font-bold shadow-sm shadow-[#5FC4BE]/20'
                : 'bg-[#176C6B] hover:bg-teal-700 text-white shadow-sm shadow-sm'
            }`}
          >
            <Plus size={15} strokeWidth={2.5} />
            <span>添加文件</span>
          </button>
        </div>
      </div>

      {/* 2. Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 custom-scrollbar">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 text-[14px] font-medium rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                selectedCategory === cat
                  ? isOledTheme
                    ? 'bg-[#5FC4BE] text-[#050607] font-bold shadow-xs'
                    : 'bg-[#0F2322] text-white shadow-xs font-semibold'
                  : isOledTheme
                    ? 'bg-[#0C0F11] hover:bg-[#111417] text-[#8FA8A4] hover:text-[#F2F5F5] border border-white/[0.06]'
                    : 'bg-[#FDFEFE] hover:bg-[#FDFEFE] text-[#3A4B4A] hover:text-[#0F2322] border border-[rgba(16,38,38,0.08)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search size={15} className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${isOledTheme ? 'text-[#8FA8A4]' : 'text-[#647674]'}`} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜索文件名称、备注或路径..."
            className={`w-full pl-9 pr-3.5 py-2 text-[14px] border rounded-xl transition-all outline-none shadow-2xs ${
              isOledTheme
                ? 'bg-[#0C0F11] border-white/[0.08] text-[#F2F5F5] placeholder-[#8FA8A4] focus:border-[#5FC4BE] focus:ring-2 focus:ring-[#5FC4BE]/20'
                : 'bg-[#FDFEFE] border-[rgba(16,38,38,0.08)] text-[#0F2322] placeholder-[#647674] focus:bg-[#FDFEFE] focus:border-[#176C6B] focus:ring-2 focus:ring-[#176C6B]/20'
            }`}
          />
        </div>
      </div>

      {/* 3. Files Display */}
      {filteredFiles.length === 0 ? (
        <div className={`p-16 text-center rounded-2xl border shadow-xs flex flex-col items-center justify-center ${
          isOledTheme ? 'bg-[#080A0C] border-white/[0.08]' : 'bg-[#FDFEFE] border-[rgba(16,38,38,0.08)]'
        }`}>
          <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-3.5 shadow-2xs border ${
            isOledTheme ? 'bg-[#0C0F11] text-[#5FC4BE] border-[#5FC4BE]/30' : 'bg-[#F1F5F4] text-[#647674] border-[rgba(16,38,38,0.08)]'
          }`}>
            <FolderOpen size={30} strokeWidth={1.5} />
          </div>
          <div className={`text-sm font-bold ${isOledTheme ? 'text-[#F2F5F5]' : 'text-[#0F2322]'}`}>
            {searchQuery || selectedCategory !== '全部' ? '未找到符合条件的文件' : '暂无管理文件'}
          </div>
          <p className="text-xs text-[#647674] mt-1 max-w-sm mb-5 leading-relaxed">
            {searchQuery || selectedCategory !== '全部'
              ? '请尝试清除搜索关键字或切换其他分类'
              : '一键关联本地常用 Excel、Word、文档或配置，方便随时在系统中直达与下载。'}
          </p>
          <button
            type="button"
            onClick={() => {
              if (searchQuery || selectedCategory !== '全部') {
                setSearchQuery('');
                setSelectedCategory('全部');
              } else {
                setFileToEdit(null);
                setIsModalOpen(true);
              }
            }}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#176C6B] hover:bg-[#176C6B] rounded-xl shadow-xs transition-all cursor-pointer"
          >
            {searchQuery || selectedCategory !== '全部' ? (
              <span>重置筛选条件</span>
            ) : (
              <>
                <Plus size={14} strokeWidth={2.5} />
                <span>立即添加</span>
              </>
            )}
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        /* Grid Cards View */
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4 sm:gap-5">
          {filteredFiles.map((file) => {
            const typeConfig = getFileTypeConfig(file.fileType);
            const IconComponent = typeConfig.icon;
            const isOpening = openingId === file.id;
            const isMenuOpen = activeMenuId === file.id;

            return (
              <div
                key={file.id}
                onClick={() => handleOpenFile(file)}
                className={`group relative p-4 transition-all duration-300 cursor-pointer flex flex-col justify-between select-none rounded-2xl border ${
                  isOledTheme
                    ? 'bg-[#0C0F11] border-white/[0.08] hover:border-[#5FC4BE]/40 hover:shadow-[0_4px_20px_rgba(0,229,255,0.08)]'
                    : 'bg-[#FDFEFE] border-[rgba(16,38,38,0.08)] shadow-[0_2px_10px_rgba(0,0,0,0.03)] hover:shadow-[0_12px_28px_rgba(0,113,227,0.12)] hover:-translate-y-1'
                }`}
              >
                {/* Top Badge & Category */}
                <div className="flex items-center justify-between gap-1.5 mb-2.5">
                  <span className={`text-[12px] font-medium tracking-wider px-2 py-0.5 rounded-md ${
                    isOledTheme ? 'text-[#050607] bg-[#5FC4BE]' : `text-white shadow-2xs ${typeConfig.badgeBg}`
                  }`}>
                    {typeConfig.label}
                  </span>

                  <div className="flex items-center gap-1.5 min-w-0">
                    {file.isPinned && (
                      <span
                        title="已置顶"
                        className={`flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[12px] font-medium shrink-0 ${
                          isOledTheme ? 'bg-[#7FB069]/10 border border-[#7FB069]/30 text-[#7FB069]' : 'bg-amber-50 border border-amber-200/80 text-amber-600'
                        }`}
                      >
                        <Pin size={11} strokeWidth={2.5} className={isOledTheme ? 'fill-[#7FB069] text-[#7FB069]' : 'fill-amber-500 text-amber-500'} />
                        <span className="hidden sm:inline">置顶</span>
                      </span>
                    )}
                    <span
                      className={`text-[12px] font-medium px-1.5 py-0.5 rounded truncate max-w-[80px] ${
                        isOledTheme ? 'bg-[#FDFEFE] text-[#8FA8A4]' : 'bg-slate-100/80 text-[#3A4B4A]'
                      }`}
                      title={file.category || '未分类'}
                    >
                      {file.category || '日常'}
                    </span>
                  </div>
                </div>

                {/* Center Big File Icon */}
                <div className="flex flex-col items-center justify-center my-3">
                  <div
                    className={`w-14 h-14 rounded-2xl border flex items-center justify-center shadow-xs transition-transform duration-300 group-hover:scale-108 ${
                      isOledTheme ? 'bg-[#111417] border-white/[0.08] text-[#5FC4BE]' : `${typeConfig.iconBoxBg}`
                    }`}
                  >
                    <IconComponent size={28} strokeWidth={1.8} />
                  </div>
                </div>

                {/* File Title & Size Info */}
                <div className="text-center w-full px-0.5">
                  <div
                    className={`text-[15px] font-medium line-clamp-2 h-11 flex items-center justify-center leading-[22px] break-all transition-colors ${
                      isOledTheme ? 'text-[#F2F5F5] group-hover:text-[#5FC4BE]' : 'text-[#0F2322] group-hover:text-[#176C6B]'
                    }`}
                    title={file.name}
                  >
                    {file.name}
                  </div>
                  <div className={`text-[13px] font-mono mt-1 truncate ${isOledTheme ? 'text-[#8FA8A4]' : 'text-[#3A4B4A]'}`} style={{ fontVariantNumeric: 'tabular-nums' }} title={file.filePath}>
                    {formatBytes(file.size)}
                  </div>
                </div>

                {/* Bottom Refined Action Bar */}
                <div
                  className={`mt-3.5 pt-2.5 border-t flex items-center gap-1.5 relative ${
                    isOledTheme ? 'border-white/[0.06]' : 'border-[rgba(16,38,38,0.08)]'
                  }`}
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Primary "Open" Button */}
                  <button
                    type="button"
                    onClick={() => handleOpenFile(file)}
                    disabled={isOpening}
                    className={`flex-1 min-w-0 h-8 flex items-center justify-center gap-1.5 px-2.5 text-[13px] font-medium whitespace-nowrap active:scale-95 transition-all duration-200 cursor-pointer disabled:opacity-60 rounded-xl ${
                      isOledTheme
                        ? 'bg-[#5FC4BE]/10 hover:bg-[#5FC4BE] text-[#5FC4BE] hover:text-[#050607] font-bold border border-[#5FC4BE]/30'
                        : 'bg-[#176C6B]/10 hover:bg-[#176C6B] text-[#176C6B] hover:text-white shadow-2xs'
                    }`}
                    title="立即打开文件"
                  >
                    {isOpening ? (
                      <Loader2 size={13} className="animate-spin shrink-0" />
                    ) : (
                      <ExternalLink size={13} strokeWidth={2} className="shrink-0" />
                    )}
                    <span className="truncate">{isOpening ? '打开中' : '打开'}</span>
                  </button>

                  {/* Quick Download Button */}
                  <button
                    type="button"
                    onClick={(e) => handleDownloadFile(file, e)}
                    className={`w-8 h-8 flex items-center justify-center rounded-xl active:scale-95 transition-colors cursor-pointer shrink-0 border ${
                      isOledTheme
                        ? 'text-white/40 hover:text-[#5FC4BE] hover:bg-[#FDFEFE] border-white/[0.08]'
                        : 'text-[#647674] hover:text-[#176C6B] hover:bg-teal-50/80 border-[rgba(16,38,38,0.08)] hover:border-teal-200/70'
                    }`}
                    title="下载文件"
                  >
                    <Download size={13} strokeWidth={2} />
                  </button>

                  {/* More Options Trigger */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveMenuId(isMenuOpen ? null : file.id);
                      }}
                      className={`w-8 h-8 flex items-center justify-center rounded-xl transition-colors cursor-pointer shrink-0 border ${
                        isMenuOpen
                          ? isOledTheme ? 'bg-[#FDFEFE] text-white border-white/20' : 'bg-slate-200 text-[#0F2322] border-[rgba(16,38,38,0.14)]'
                          : isOledTheme ? 'text-white/40 hover:text-white hover:bg-[#FDFEFE] border-white/[0.08]' : 'text-[#647674] hover:text-[#0F2322] hover:bg-slate-100 border-[rgba(16,38,38,0.08)]'
                      }`}
                      title="更多操作"
                    >
                      <MoreHorizontal size={14} strokeWidth={2} />
                    </button>

                    {/* Popover Dropdown Menu */}
                    {isMenuOpen && (
                      <div
                        ref={menuRef}
                        className={`absolute right-0 bottom-10 z-30 w-44 rounded-2xl border p-1.5 flex flex-col gap-0.5 animate-in fade-in zoom-in-95 duration-150 ${
                          isOledTheme
                            ? 'bg-[#111417] border-white/[0.12] shadow-2xl shadow-black/80'
                            : 'bg-[#FDFEFE] border-[rgba(16,38,38,0.08)] shadow-xl shadow-slate-400/20'
                        }`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={(e) => handleTogglePin(file, e)}
                          className={`w-full flex items-center gap-2 px-2.5 py-1.5 text-xs rounded-xl transition-colors text-left cursor-pointer ${
                            isOledTheme ? 'text-[#F2F5F5] hover:bg-[#FDFEFE]' : 'text-[#3A4B4A] hover:text-[#0F2322] hover:bg-slate-100'
                          }`}
                        >
                          {file.isPinned ? (
                            <>
                              <PinOff size={13} className={isOledTheme ? 'text-[#7FB069]' : 'text-amber-500'} />
                              <span>取消置顶</span>
                            </>
                          ) : (
                            <>
                              <Pin size={13} className={isOledTheme ? 'text-[#7FB069]' : 'text-amber-500'} />
                              <span>置顶文件</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={(e) => handleCopyPath(file, e)}
                          className={`w-full flex items-center gap-2 px-2.5 py-1.5 text-xs rounded-xl transition-colors text-left cursor-pointer ${
                            isOledTheme ? 'text-[#F2F5F5] hover:bg-[#FDFEFE]' : 'text-[#3A4B4A] hover:text-[#0F2322] hover:bg-slate-100'
                          }`}
                        >
                          {copiedId === file.id ? (
                            <>
                              <Check size={13} className={isOledTheme ? 'text-[#7FB069]' : 'text-emerald-600'} />
                              <span className={isOledTheme ? 'text-[#7FB069] font-medium' : 'text-emerald-600 font-medium'}>已复制路径</span>
                            </>
                          ) : (
                            <>
                              <Copy size={13} className={isOledTheme ? 'text-[#8FA8A4]' : 'text-[#647674]'} />
                              <span>复制文件路径</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setActiveMenuId(null);
                            setFileToEdit(file);
                            setIsModalOpen(true);
                          }}
                          className={`w-full flex items-center gap-2 px-2.5 py-1.5 text-xs rounded-xl transition-colors text-left cursor-pointer ${
                            isOledTheme ? 'text-[#F2F5F5] hover:bg-[#FDFEFE] hover:text-[#5FC4BE]' : 'text-[#3A4B4A] hover:text-[#176C6B] hover:bg-teal-50/70'
                          }`}
                        >
                          <Edit3 size={13} className={isOledTheme ? 'text-[#8FA8A4]' : 'text-[#647674]'} />
                          <span>编辑文件属性</span>
                        </button>

                        <div className={`h-px my-0.5 ${isOledTheme ? 'bg-white/[0.06]' : 'bg-slate-100'}`} />

                        <button
                          type="button"
                          onClick={(e) => handleDeleteFile(file.id, file.name, e)}
                          className={`w-full flex items-center gap-2 px-2.5 py-1.5 text-xs rounded-xl transition-colors text-left cursor-pointer font-medium ${
                            isOledTheme ? 'text-rose-400 hover:bg-rose-500/10' : 'text-rose-600 hover:bg-rose-50'
                          }`}
                        >
                          <Trash2 size={13} />
                          <span>移除此文件</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* List Table View */
        <div className={`rounded-2xl overflow-hidden border shadow-xs ${
          isOledTheme ? 'bg-[#080A0C] border-white/[0.08]' : 'bg-[#FDFEFE] border-[rgba(16,38,38,0.08)]'
        }`}>
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className={`border-b text-[13px] font-medium ${
                  isOledTheme ? 'border-white/[0.06] text-[#8FA8A4] bg-[#0C0F11]' : 'border-[rgba(16,38,38,0.08)] text-[#3A4B4A] bg-slate-50/50'
                }`}>
                  <th className="py-3 px-4 font-medium">文件名称</th>
                  <th className="py-3 px-4 font-medium w-28">分类</th>
                  <th className="py-3 px-4 font-medium w-24">格式</th>
                  <th className="py-3 px-4 font-medium w-28">大小</th>
                  <th className="py-3 px-4 font-medium">本地路径</th>
                  <th className="py-3 px-4 font-medium text-right w-48">操作</th>
                </tr>
              </thead>
              <tbody className={`divide-y text-[15px] ${
                isOledTheme ? 'divide-white/[0.04]' : 'divide-slate-100'
              }`}>
                {filteredFiles.map((file) => {
                  const typeConfig = getFileTypeConfig(file.fileType);
                  const IconComponent = typeConfig.icon;
                  const isOpening = openingId === file.id;

                  return (
                    <tr
                      key={file.id}
                      className={`transition-colors group cursor-pointer ${
                        isOledTheme ? 'hover:bg-white/[0.02]' : 'hover:bg-slate-50/80'
                      }`}
                      onClick={() => handleOpenFile(file)}
                    >
                      {/* Name & Icon */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${
                            isOledTheme ? 'bg-[#111417] border-white/[0.08] text-[#5FC4BE]' : typeConfig.iconBoxBg
                          }`}>
                            <IconComponent size={18} strokeWidth={2} />
                          </div>
                          <div className="min-w-0">
                            <div className={`font-medium transition-colors flex items-center gap-1.5 ${
                              isOledTheme ? 'text-[#F2F5F5] group-hover:text-[#5FC4BE]' : 'text-[#0F2322] group-hover:text-[#176C6B]'
                            }`}>
                              <span className="truncate" title={file.name}>{file.name}</span>
                              {file.isPinned && (
                                <span title="置顶" className={`shrink-0 ${isOledTheme ? 'text-[#7FB069]' : 'text-amber-500'}`}>
                                  <Pin size={13} className={isOledTheme ? 'fill-[#7FB069]' : 'fill-amber-500'} />
                                </span>
                              )}
                            </div>
                            {file.notes && (
                              <div className={`text-[13px] truncate max-w-sm ${isOledTheme ? 'text-[#8FA8A4]' : 'text-[#3A4B4A]'}`}>
                                {file.notes}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="py-3.5 px-4">
                        <span className={`px-2 py-0.5 rounded-md text-[13px] font-medium ${
                          isOledTheme ? 'bg-[#FDFEFE] text-[#8FA8A4]' : 'bg-slate-100 text-[#3A4B4A]'
                        }`}>
                          {file.category || '未分类'}
                        </span>
                      </td>

                      {/* Type Badge */}
                      <td className="py-3.5 px-4">
                        <span className={`text-[11px] font-medium px-2 py-0.5 rounded ${
                          isOledTheme ? 'bg-[#5FC4BE] text-[#050607]' : `text-white ${typeConfig.badgeBg}`
                        }`}>
                          {typeConfig.label}
                        </span>
                      </td>

                      {/* Size */}
                      <td className={`py-3.5 px-4 font-mono text-[13px] ${isOledTheme ? 'text-[#8FA8A4]' : 'text-[#3A4B4A]'}`} style={{ fontVariantNumeric: 'tabular-nums' }}>
                        {formatBytes(file.size)}
                      </td>

                      {/* Path */}
                      <td className={`py-3.5 px-4 font-mono text-[13px] max-w-xs truncate ${isOledTheme ? 'text-white/40' : 'text-[#3A4B4A]'}`} title={file.filePath}>
                        {file.filePath}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenFile(file)}
                            disabled={isOpening}
                            className={`flex items-center gap-1 px-2.5 py-1 text-[13px] font-medium rounded-lg transition-colors cursor-pointer ${
                              isOledTheme ? 'text-[#5FC4BE] hover:bg-[#5FC4BE]/10' : 'text-[#176C6B] hover:bg-teal-50'
                            }`}
                            title="打开"
                          >
                            {isOpening ? <Loader2 size={13} className="animate-spin" /> : <ExternalLink size={13} />}
                            <span>打开</span>
                          </button>

                          <button
                            type="button"
                            onClick={(e) => handleDownloadFile(file, e)}
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                              isOledTheme ? 'text-white/40 hover:text-[#5FC4BE] hover:bg-[#FDFEFE]' : 'text-[#647674] hover:text-[#176C6B] hover:bg-teal-50'
                            }`}
                            title="下载"
                          >
                            <Download size={13} strokeWidth={2} />
                          </button>

                          <button
                            type="button"
                            onClick={(e) => handleCopyPath(file, e)}
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                              isOledTheme ? 'text-white/40 hover:text-white hover:bg-[#FDFEFE]' : 'text-[#647674] hover:text-[#3A4B4A] hover:bg-slate-100'
                            }`}
                            title="复制路径"
                          >
                            {copiedId === file.id ? (
                              <Check size={13} className={isOledTheme ? 'text-[#7FB069]' : 'text-emerald-600'} />
                            ) : (
                              <Copy size={13} />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setFileToEdit(file);
                              setIsModalOpen(true);
                            }}
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                              isOledTheme ? 'text-white/40 hover:text-[#5FC4BE] hover:bg-[#FDFEFE]' : 'text-[#647674] hover:text-[#176C6B] hover:bg-teal-50'
                            }`}
                            title="编辑"
                          >
                            <Edit3 size={13} />
                          </button>

                          <button
                            type="button"
                            onClick={(e) => handleDeleteFile(file.id, file.name, e)}
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                              isOledTheme ? 'text-white/40 hover:text-rose-400 hover:bg-rose-500/10' : 'text-[#647674] hover:text-rose-600 hover:bg-rose-50'
                            }`}
                            title="删除"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. Link File Modal */}
      <LinkFileModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setFileToEdit(null);
        }}
        fileToEdit={fileToEdit}
        onFileLinked={(savedFile) => {
          setFiles((prev) => {
            const idx = prev.findIndex((f) => f.id === savedFile.id);
            if (idx >= 0) {
              const clone = [...prev];
              clone[idx] = savedFile;
              return clone;
            }
            return [savedFile, ...prev];
          });
        }}
      />
    </div>
  );
};

export default FilesView;
