import React, { useState } from 'react';
import CodePreview from './CodePreview';
import ZoneFilePreview from './ZoneFilePreview';
import RadiantGuide from './RadiantGuide';
import { ScriptSegment, Options } from '../types';

interface EditorPanelProps {
  script: ScriptSegment[];
  zoneFileContent: ScriptSegment[];
  options: Options;
  selectedGscFile: FileSystemFileHandle | null;
  selectedZoneFile: FileSystemFileHandle | null;
  onSaveGsc: () => Promise<boolean>;
  onSaveZone: () => Promise<boolean>;
}

const EditorPanel: React.FC<EditorPanelProps> = (props) => {
  const [activeTab, setActiveTab] = useState<'radiant' | 'gsc' | 'zone'>('radiant');

  const getTabClass = (tabName: 'radiant' | 'gsc' | 'zone') => {
    return activeTab === tabName
      ? 'bg-bo-dark text-bo-orange border-bo-orange'
      : 'bg-bo-darker text-white border-transparent hover:bg-bo-gray';
  };

  return (
    <div className="h-full flex flex-col bg-bo-dark">
      <div className="flex border-b-2 border-bo-gray">
        <button
          onClick={() => setActiveTab('radiant')}
          className={`px-6 py-2 font-bold border-b-2 transition-colors duration-200 ${getTabClass('radiant')}`}
        >
          Radiant Guide
        </button>
        <button
          onClick={() => setActiveTab('gsc')}
          className={`px-6 py-2 font-bold border-b-2 transition-colors duration-200 ${getTabClass('gsc')}`}
        >
          GSC Script
        </button>
        <button
          onClick={() => setActiveTab('zone')}
          className={`px-6 py-2 font-bold border-b-2 transition-colors duration-200 ${getTabClass('zone')}`}
        >
          Zone File
        </button>
      </div>
      <div className="flex-grow min-h-0 bg-bo-darker">
        <div className={`${activeTab === 'radiant' ? 'block' : 'hidden'} h-full`}>
          <RadiantGuide options={props.options} />
        </div>
        <div className={`${activeTab === 'gsc' ? 'block' : 'hidden'} h-full`}>
          <CodePreview 
            script={props.script}
            selectedFile={props.selectedGscFile}
            onSave={props.onSaveGsc}
          />
        </div>
        <div className={`${activeTab === 'zone' ? 'block' : 'hidden'} h-full`}>
          <ZoneFilePreview
            content={props.zoneFileContent}
            selectedFile={props.selectedZoneFile}
            onSave={props.onSaveZone}
          />
        </div>
      </div>
    </div>
  );
};

export default EditorPanel;
