import { useState } from 'react';
import UploadSection from './components/UploadSection';
import ChatInterface from './components/ChatInterface';

function App() {
  const [appState, setAppState] = useState('upload'); // 'upload' or 'chat'

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      {/* Dynamic Background Elements */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden -z-10">
        <div className="absolute -top-[20%] -left-[10%] w-[50%] h-[50%] bg-blue-600/20 rounded-full blur-[120px]"></div>
        <div className="absolute top-[60%] -right-[10%] w-[40%] h-[60%] bg-purple-600/20 rounded-full blur-[120px]"></div>
      </div>

      {appState === 'upload' ? (
        <UploadSection onUploadSuccess={() => setAppState('chat')} />
      ) : (
        <ChatInterface onReset={() => setAppState('upload')} />
      )}
    </div>
  );
}

export default App;
