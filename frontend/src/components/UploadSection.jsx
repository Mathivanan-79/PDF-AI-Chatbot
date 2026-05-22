import React, { useState, useRef } from 'react';
import axios from 'axios';
import { UploadCloud, FileText, CheckCircle, XCircle, Loader2 } from 'lucide-react';

export default function UploadSection({ onUploadSuccess }) {
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState(null);
  const [status, setStatus] = useState('idle'); // idle, uploading, success, error
  const [errorMessage, setErrorMessage] = useState('');
  const fileInputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile.type === 'application/pdf') {
        setFile(droppedFile);
        uploadFile(droppedFile);
      } else {
        setStatus('error');
        setErrorMessage('Please upload a valid PDF file.');
      }
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFile = e.target.files[0];
      if (selectedFile.type === 'application/pdf') {
        setFile(selectedFile);
        uploadFile(selectedFile);
      } else {
        setStatus('error');
        setErrorMessage('Please upload a valid PDF file.');
      }
    }
  };

  const uploadFile = async (selectedFile) => {
    setStatus('uploading');
    setErrorMessage('');
    
    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
      let apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';
      if (apiBaseUrl.endsWith('/')) {
        apiBaseUrl = apiBaseUrl.slice(0, -1);
      }
      // Point this to your backend URL
      const response = await axios.post(`${apiBaseUrl}/upload`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      
      setStatus('success');
      setTimeout(() => {
        onUploadSuccess();
      }, 1500);
    } catch (error) {
      setStatus('error');
      setErrorMessage(error.response?.data?.detail || 'Failed to upload document.');
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto p-8 glass-dark rounded-3xl animate-fade-in">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500 mb-4">
          Chat with your PDFs
        </h1>
        <p className="text-slate-300">Upload a document to start a semantic conversation powered by LLM.</p>
      </div>

      <div
        className={`relative border-2 border-dashed rounded-2xl p-12 text-center transition-all duration-300 ease-in-out cursor-pointer flex flex-col items-center justify-center min-h-[300px]
          ${isDragging ? 'border-blue-500 bg-blue-500/10 scale-[1.02]' : 'border-slate-600 hover:border-slate-400 hover:bg-slate-800/50'}
        `}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <input 
          type="file" 
          ref={fileInputRef} 
          className="hidden" 
          accept="application/pdf"
          onChange={handleFileChange}
        />

        {status === 'idle' && !file && (
          <>
            <div className="w-20 h-20 bg-blue-500/20 rounded-full flex items-center justify-center mb-6">
              <UploadCloud size={40} className="text-blue-400" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Drag & Drop your PDF here</h3>
            <p className="text-sm text-slate-400">or click to browse from your computer</p>
          </>
        )}

        {status === 'uploading' && (
          <div className="flex flex-col items-center">
            <Loader2 size={48} className="text-blue-400 animate-spin mb-4" />
            <h3 className="text-lg font-medium text-blue-200">Processing Document...</h3>
            <p className="text-sm text-slate-400 mt-2">Extracting text and generating embeddings</p>
          </div>
        )}

        {status === 'success' && (
          <div className="flex flex-col items-center">
            <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mb-6 animate-bounce">
              <CheckCircle size={40} className="text-green-400" />
            </div>
            <h3 className="text-xl font-semibold text-green-300 mb-2">Upload Complete!</h3>
            <p className="text-sm text-slate-300 flex items-center gap-2">
              <FileText size={16} /> {file?.name}
            </p>
          </div>
        )}

        {status === 'error' && (
          <div className="flex flex-col items-center">
            <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mb-6">
              <XCircle size={40} className="text-red-400" />
            </div>
            <h3 className="text-xl font-semibold text-red-300 mb-2">Upload Failed</h3>
            <p className="text-sm text-red-400 max-w-sm">{errorMessage}</p>
            <button 
              className="mt-6 px-6 py-2 bg-slate-700 hover:bg-slate-600 rounded-full transition-colors"
              onClick={(e) => {
                e.stopPropagation();
                setStatus('idle');
                setFile(null);
              }}
            >
              Try Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
