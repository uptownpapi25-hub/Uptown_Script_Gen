import React, { useState, useCallback } from 'react';
import { ScriptSegment } from '../types';

interface CodePreviewProps {
  script: ScriptSegment[];
  selectedFile: FileSystemFileHandle | null;
  onSave: () => Promise<boolean>;
}

const CodePreview: React.FC<CodePreviewProps> = ({ script, selectedFile, onSave }) => {
  const [copyButtonText, setCopyButtonText] = useState('Copy to Clipboard');
  const [saveButtonText, setSaveButtonText] = useState('Save File');
  const [fileName, setFileName] = useState('uptown_script');
  
  const getFullScriptText = useCallback(() => {
    return script.map(segment => segment.content).join('');
  }, [script]);

  const handleCopy = useCallback(() => {
    const scriptText = getFullScriptText();
    navigator.clipboard.writeText(scriptText).then(() => {
      setCopyButtonText('Copied!');
      setTimeout(() => setCopyButtonText('Copy to Clipboard'), 2000);
    }).catch(err => {
      console.error('Failed to copy text: ', err);
      setCopyButtonText('Copy Failed');
      setTimeout(() => setCopyButtonText('Copy to Clipboard'), 2000);
    });
  }, [getFullScriptText]);

  const handleSave = async () => {
    setSaveButtonText('Saving...');
    const success = await onSave();
    if (success) {
      setSaveButtonText('Saved!');
    } else {
      setSaveButtonText('Save Failed');
    }
    setTimeout(() => setSaveButtonText('Save File'), 2000);
  };

  const handleExport = useCallback(() => {
    const scriptText = getFullScriptText();
    if (!scriptText || !fileName) return;

    const blob = new Blob([scriptText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fileName.trim()}.gsc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [getFullScriptText, fileName]);


  return (
    <div className="bg-bo-dark rounded-lg shadow-xl h-full flex flex-col">
      <div className="flex flex-wrap justify-between items-center p-4 border-b border-bo-gray gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Generated GSC Script</h2>
          {selectedFile && (
            <p className="text-xs text-bo-cyan">Editing: {selectedFile.name}</p>
          )}
        </div>
        <div className="flex items-center gap-2 flex-wrap justify-end">
          <button
            onClick={handleSave}
            disabled={!selectedFile}
            className="bg-green-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-green-700 transition-all duration-200 disabled:bg-gray-500 disabled:cursor-not-allowed"
          >
            {saveButtonText}
          </button>
          
          <div className="flex items-center">
            <input 
              type="text"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              placeholder="Enter filename"
              aria-label="GSC file name"
              className="bg-bo-gray border border-bo-light-gray/50 text-white text-sm rounded-l-lg focus:ring-bo-cyan focus:border-bo-cyan block w-40 p-2"
            />
            <button
              onClick={handleExport}
              className="bg-bo-cyan text-bo-darker font-bold py-2 px-4 rounded-r-lg hover:bg-opacity-80 transition-all duration-200 flex items-center whitespace-nowrap"
              aria-label="Export GSC file"
            >
              Export as New .gsc
            </button>
          </div>

          <button
            onClick={handleCopy}
            className="bg-bo-orange text-white font-bold py-2 px-4 rounded-lg hover:bg-opacity-80 transition-all duration-200 flex items-center"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
            {copyButtonText}
          </button>
        </div>
      </div>
      <div className="flex-grow p-4 overflow-auto">
        <pre className="text-sm bg-bo-darker p-4 rounded-md h-full overflow-auto">
          <code className="language-gsc whitespace-pre-wrap">
            {script.map((segment, index) => (
              <span key={index} className={segment.type === 'injected' ? 'text-red-500' : 'text-bo-light-gray'}>
                {segment.content}
              </span>
            ))}
          </code>
        </pre>
      </div>
    </div>
  );
};

export default CodePreview;
