import React, { useState } from 'react';

interface OptionsModalProps {
  onClose: () => void;
}

const OptionsModal: React.FC<OptionsModalProps> = ({ onClose }) => {
  const [browseStatus, setBrowseStatus] = useState<string>('');

  const handleBrowse = async () => {
    if ('showDirectoryPicker' in window) {
      try {
        await (window as any).showDirectoryPicker();
        setBrowseStatus('Your file explorer has been opened. Please navigate to the correct folder.');
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          setBrowseStatus('Folder selection was canceled.');
        } else {
          setBrowseStatus('An error occurred while trying to open the folder picker.');
          console.error(err);
        }
      }
    } else {
      setBrowseStatus('Your browser does not support direct folder selection. Please navigate to the folder manually.');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex justify-center items-center z-50 p-4">
      <div className="bg-bo-dark rounded-lg shadow-xl w-full max-w-2xl border-2 border-bo-gray relative">
        <button onClick={onClose} className="absolute top-3 right-4 text-white text-3xl hover:text-bo-orange transition-colors">&times;</button>
        <div className="p-8">
          <h2 className="text-3xl font-bold text-bo-orange mb-6">Options & Help</h2>
          <div className="space-y-6 text-bo-light-gray">
            <h3 className="text-xl font-semibold text-white">Finding Your Black Ops 3 Folders</h3>
            <p>You can use the button below to open your file explorer to help you locate the correct directory. Note that due to browser security, we can't select the folder for you, but this will help you navigate.</p>
            
            <div className="mt-4">
                <button 
                  onClick={handleBrowse}
                  className="bg-bo-cyan text-bo-darker font-bold py-2 px-4 rounded-lg hover:bg-opacity-80 transition-all duration-200"
                >
                  Browse for Root Folder
                </button>
                {browseStatus && <p className="text-xs mt-2 italic text-bo-light-gray">{browseStatus}</p>}
            </div>

            <div>
              <h4 className="font-bold text-lg text-white">1. Game Root Folder</h4>
              <p className="text-sm mt-1">This is where the main game is installed. The default Steam path is:</p>
              <pre className="bg-bo-darker p-3 rounded-md mt-2 text-white font-mono text-sm overflow-x-auto">C:\Program Files (x86)\Steam\steamapps\common\Call of Duty Black Ops III</pre>
              <p className="text-xs mt-1 italic">Note: Your path may be different if you installed Steam or the game on another drive.</p>
            </div>
            <div>
              <h4 className="font-bold text-lg text-white">2. Your Map Folder (`usermaps`)</h4>
              <p className="text-sm mt-1">Your generated <code className="bg-bo-darker p-1 rounded-sm text-xs">.gsc</code> and <code className="bg-bo-darker p-1 rounded-sm text-xs">.zone</code> files should be placed inside your specific map's folder. This is located within the game's root directory:</p>
              <pre className="bg-bo-darker p-3 rounded-md mt-2 text-white font-mono text-sm overflow-x-auto">&lt;Game Root Folder&gt;\\usermaps\\zm_yourmapname\\</pre>
              <p className="text-xs mt-1 italic">You'll need to create the `usermaps` and your map's folder (e.g., `zm_mymap`) if they don't exist.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OptionsModal;
