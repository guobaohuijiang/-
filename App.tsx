import React, { useState, useCallback, useEffect } from 'react';
// FIX: The 'Position' enum is used as a value for state and in JSX, so it must be imported without `type`.
import { Position } from './types';
import type { WatermarkOptions, ProcessedImage, ProcessingState } from './types';
import { processImages, exportAll } from './services/imageProcessor';
import { SettingsCard } from './components/SettingsCard';
import { ImageStackIcon, QrCodeIcon, TextIcon, CogIcon } from './components/Icons';

const positionLabels: { [key in Position]: string } = {
  [Position.TopLeft]: '左上角',
  [Position.TopRight]: '右上角',
  [Position.BottomLeft]: '左下角',
  [Position.BottomRight]: '右下角',
  [Position.Center]: '居中',
};


// Sub-components defined outside App to prevent re-creation on re-renders
const FormRow: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">{children}</div>
);

const FormGroup: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div>
    <label className="block text-sm font-medium text-gray-700 mb-1.5">{label}</label>
    {children}
  </div>
);

const CustomFileInput: React.FC<{
  id: string;
  label: string;
  onChange: React.ChangeEventHandler<HTMLInputElement>;
  multiple?: boolean;
  directory?: boolean;
}> = ({ id, label, onChange, multiple, directory }) => (
  <div>
    <label htmlFor={id} className="w-full text-center px-4 py-3 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer bg-slate-50 hover:border-brand-start hover:bg-indigo-50 transition-colors duration-300 text-gray-700 font-semibold flex items-center justify-center gap-2">
      {label}
    </label>
    <input
      id={id}
      type="file"
      className="hidden"
      accept="image/*"
      multiple={multiple}
      {...(directory ? { webkitdirectory: 'true', directory: 'true' } : {})}
      onChange={onChange}
    />
  </div>
);


const App: React.FC = () => {
  const [options, setOptions] = useState<WatermarkOptions>({
    files: [],
    qrBlob: null,
    qrWidth: 220,
    qrScale: 0.18,
    qrPosition: Position.BottomRight,
    qrMargin: 24,
    text: '',
    textSize: 0,
    textScale: 0.025,
    textOpacity: 0.85,
    textColor: '#ffffff',
    textBold: true,
    textShadow: true,
    textPosition: Position.BottomLeft,
    textMargin: 24,
    textBgColor: '#000000',
    textBgOpacity: 0.3,
    suffix: '_wmqr',
  });

  const [processedImages, setProcessedImages] = useState<ProcessedImage[]>([]);
  const [processingState, setProcessingState] = useState<ProcessingState>({
    done: 0,
    total: 0,
    filename: '',
    status: 'idle',
  });

  useEffect(() => {
    // Cleanup object URLs to prevent memory leaks
    return () => {
      processedImages.forEach(image => URL.revokeObjectURL(image.url));
    };
  }, [processedImages]);


  const handleOptionsChange = useCallback(<K extends keyof WatermarkOptions,>(field: K, value: WatermarkOptions[K]) => {
    setOptions(prev => ({ ...prev, [field]: value }));
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleOptionsChange('files', Array.from(e.target.files));
    }
  };

  const handleQrChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleOptionsChange('qrBlob', e.target.files[0]);
    }
  };

  const handleProcess = async () => {
    if (options.files.length === 0) {
      alert('请先选择需要处理的图片。');
      return;
    }
    setProcessingState({ done: 0, total: options.files.length, filename: '', status: 'processing' });
    
    // Revoke previous URLs
    processedImages.forEach(image => URL.revokeObjectURL(image.url));
    setProcessedImages([]);

    const results = await processImages(options, (progress) => {
      setProcessingState(prev => ({ ...prev, done: progress.done, filename: progress.filename }));
    });

    const imagesWithUrls = results.map(r => ({
      ...r,
      url: URL.createObjectURL(r.blob)
    }));
    
    setProcessedImages(imagesWithUrls);
    setProcessingState(prev => ({ ...prev, status: 'done' }));
  };

  const handleExport = () => {
    if (processedImages.length === 0) {
      alert('没有已处理的图片可导出。');
      return;
    }
    exportAll(processedImages);
  };
  
  const inputBaseClasses = "w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-start focus:border-brand-start transition-shadow duration-200";

  return (
    <div className="min-h-screen bg-slate-100 text-gray-800 font-sans p-4 sm:p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        <header className="text-center mb-10">
          <h1 className="text-4xl sm:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-brand-start to-brand-end">图片水印大师 Pro</h1>
          <p className="text-lg text-slate-600 mt-2">在本地为您的图片批量添加水印与二维码</p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            <div className="bg-white/60 backdrop-blur-sm border border-slate-200 p-4 rounded-xl text-slate-700">
                💡 <b>安全处理</b>：所有操作均在您的浏览器中完成，图片不会上传至任何服务器。
            </div>
            <div className="bg-white/60 backdrop-blur-sm border border-slate-200 p-4 rounded-xl text-slate-700">
                ⚠️ <b>浏览器兼容</b>：选择文件夹及批量导出功能需要使用较新版本的 Chrome 或 Edge 浏览器。
            </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 mb-8">
          <SettingsCard title="选择图片" icon={<ImageStackIcon />}>
            <CustomFileInput id="inputFiles" label="选择多个文件" onChange={handleFileChange} multiple />
            <CustomFileInput id="inputDir" label="选择整个文件夹" onChange={handleFileChange} multiple directory />
            <div className="text-center text-brand-end font-semibold pt-2">
              已选择 {options.files.length} 张图片
            </div>
          </SettingsCard>
          
          <SettingsCard title="二维码/图片水印" icon={<QrCodeIcon />}>
            <CustomFileInput id="inputQR" label="上传二维码图片" onChange={handleQrChange} />
             {options.qrBlob && <p className="text-xs text-center text-gray-500 truncate mt-2">{options.qrBlob.name}</p>}
            <FormRow>
              <FormGroup label="宽度 (px)"><input type="number" min="0" value={options.qrWidth} onChange={e => handleOptionsChange('qrWidth', parseInt(e.target.value))} className={inputBaseClasses} /></FormGroup>
              <FormGroup label="缩放比例"><input type="number" min="0" max="1" step="0.01" value={options.qrScale} onChange={e => handleOptionsChange('qrScale', parseFloat(e.target.value))} className={inputBaseClasses} /></FormGroup>
            </FormRow>
            <FormRow>
              <FormGroup label="位置">
                <select value={options.qrPosition} onChange={e => handleOptionsChange('qrPosition', e.target.value as Position)} className={inputBaseClasses}>
                  {Object.values(Position).map(p => <option key={p} value={p}>{positionLabels[p]}</option>)}
                </select>
              </FormGroup>
              <FormGroup label="边距 (px)"><input type="number" min="0" value={options.qrMargin} onChange={e => handleOptionsChange('qrMargin', parseInt(e.target.value))} className={inputBaseClasses} /></FormGroup>
            </FormRow>
          </SettingsCard>

          <SettingsCard title="文字水印" icon={<TextIcon />}>
            <FormGroup label="水印文字"><input type="text" placeholder="输入您的品牌..." value={options.text} onChange={e => handleOptionsChange('text', e.target.value)} className={inputBaseClasses} /></FormGroup>
            <FormRow>
              <FormGroup label="字号 (px)"><input type="number" min="0" value={options.textSize} onChange={e => handleOptionsChange('textSize', parseInt(e.target.value))} className={inputBaseClasses} /></FormGroup>
              <FormGroup label="缩放比例"><input type="number" min="0" max="1" step="0.001" value={options.textScale} onChange={e => handleOptionsChange('textScale', parseFloat(e.target.value))} className={inputBaseClasses} /></FormGroup>
            </FormRow>
             <FormRow>
              <FormGroup label="位置">
                <select value={options.textPosition} onChange={e => handleOptionsChange('textPosition', e.target.value as Position)} className={inputBaseClasses}>
                  {Object.values(Position).map(p => <option key={p} value={p}>{positionLabels[p]}</option>)}
                </select>
              </FormGroup>
              <FormGroup label="边距 (px)"><input type="number" min="0" value={options.textMargin} onChange={e => handleOptionsChange('textMargin', parseInt(e.target.value))} className={inputBaseClasses} /></FormGroup>
            </FormRow>
            <FormRow>
              <FormGroup label="文字颜色"><input type="color" value={options.textColor} onChange={e => handleOptionsChange('textColor', e.target.value)} className={`${inputBaseClasses} h-10`} /></FormGroup>
              <FormGroup label={`透明度 (${options.textOpacity})`}><input type="range" min="0" max="1" step="0.05" value={options.textOpacity} onChange={e => handleOptionsChange('textOpacity', parseFloat(e.target.value))} className="w-full mt-2" /></FormGroup>
            </FormRow>
            <FormRow>
              <FormGroup label="背景颜色"><input type="color" value={options.textBgColor} onChange={e => handleOptionsChange('textBgColor', e.target.value)} className={`${inputBaseClasses} h-10`} /></FormGroup>
              <FormGroup label={`背景透明度 (${options.textBgOpacity})`}><input type="range" min="0" max="1" step="0.05" value={options.textBgOpacity} onChange={e => handleOptionsChange('textBgOpacity', parseFloat(e.target.value))} className="w-full mt-2" /></FormGroup>
            </FormRow>
            <div className="flex gap-6 pt-2">
              <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={options.textBold} onChange={e => handleOptionsChange('textBold', e.target.checked)} className="h-4 w-4 accent-brand-start" /> <b>加粗</b></label>
              <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={options.textShadow} onChange={e => handleOptionsChange('textShadow', e.target.checked)} className="h-4 w-4 accent-brand-start" /> 阴影</label>
            </div>
          </SettingsCard>

          <SettingsCard title="处理与导出" icon={<CogIcon />}>
            <FormGroup label="文件名后缀"><input type="text" value={options.suffix} onChange={e => handleOptionsChange('suffix', e.target.value)} className={inputBaseClasses} /></FormGroup>
            <div className="flex flex-col gap-4 mt-4">
              <button onClick={handleProcess} disabled={processingState.status === 'processing'} className="w-full px-6 py-3 text-white font-bold rounded-lg bg-gradient-to-r from-brand-start to-brand-end shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed">
                {processingState.status === 'processing' ? '处理中...' : '开始处理'}
              </button>
              <button onClick={handleExport} className="w-full px-6 py-3 text-brand-start font-semibold rounded-lg bg-white border-2 border-brand-start hover:bg-brand-start hover:text-white transition-colors duration-300">
                全部导出
              </button>
            </div>
             {processingState.status !== 'idle' && (
              <div className="mt-4 text-center p-3 bg-indigo-50 rounded-lg">
                {processingState.status === 'processing' && <p>正在处理 {processingState.done}/{processingState.total}:<br/><span className="text-sm truncate block">{processingState.filename}</span></p>}
                {processingState.status === 'done' && <p className="text-green-700 font-semibold">✅ 处理完成！共 {processedImages.length} 张图片。</p>}
              </div>
            )}
          </SettingsCard>
        </div>

        {processedImages.length > 0 && (
          <div>
            <h2 className="text-3xl font-bold text-slate-800 mb-6 text-center">处理结果预览</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
              {processedImages.map((image) => (
                <div key={image.name} className="bg-white rounded-xl overflow-hidden shadow-soft group transition-transform duration-300 hover:-translate-y-1.5 hover:shadow-soft-hover">
                  <img src={image.url} alt={image.name} className="w-full h-48 object-cover" />
                  <div className="p-4">
                    <p className="text-sm text-gray-700 truncate mb-3" title={image.name}>{image.name}</p>
                    <a href={image.url} download={image.name} className="block w-full text-center px-4 py-2 bg-brand-end text-white text-sm font-semibold rounded-md hover:bg-brand-start transition-colors">
                      下载
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <footer className="text-center py-8 text-slate-500 text-sm mt-10">
          <p>版权所有，国宝老师</p>
        </footer>
      </div>
    </div>
  );
};

export default App;