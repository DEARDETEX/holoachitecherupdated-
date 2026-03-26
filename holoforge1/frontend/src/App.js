import React, { useState, useRef } from "react";
import axios from "axios";
import ModelViewer from "./components/ModelViewer";
import ExportPanel from "./components/export/ExportPanel";
import "./App.css";

import { API_ENDPOINTS, BACKEND_URL } from "./config/api";

function App() {
    const [selectedFile, setSelectedFile] = useState(null);
    const [modelUrl, setModelUrl] = useState(null);
    const [uploadStatus, setUploadStatus] = useState("");
    const [showTestCube, setShowTestCube] = useState(true);
    const [show3DViewer, setShow3DViewer] = useState(true);

    const [isRecording, setIsRecording] = useState(false);
    const [recordingProgress, setRecordingProgress] = useState(0);
    const [capturedVideoUrl, setCapturedVideoUrl] = useState(null);
    const [showExportPanel, setShowExportPanel] = useState(false);

    const mediaRecorderRef = useRef(null);
    const progressIntervalRef = useRef(null);

  // =========================
  // FILE UPLOAD
  // =========================
    const handleFileSelect = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setSelectedFile(file);
    setUploadStatus("Uploading...");

    try {
        const formData = new FormData();
        formData.append("file", file);

        const response = await axios.post(
        API_ENDPOINTS.uploadModel,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
        );

        const fileUrl = `${BACKEND_URL}/api/${response.data.file_path}`;

        setModelUrl(fileUrl);
        setShowTestCube(false);
        setUploadStatus("✅ Upload successful");
    } catch (error) {
        setUploadStatus(
        `❌ ${error.response?.data?.detail || error.message}`
        );
    }
    };

  // =========================
  // RECORDING
  // =========================
    const startRecording = () => {
    const canvas = document.querySelector("canvas");
    if (!canvas) return alert("No canvas found");

    const stream = canvas.captureStream(30);
    const recorder = new MediaRecorder(stream);

    const chunks = [];

    recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
    };

    recorder.onstop = async () => {
        const blob = new Blob(chunks, { type: "video/webm" });

        try {
        const formData = new FormData();
        formData.append("video", blob);

        const res = await axios.post(
            API_ENDPOINTS.uploadVideo,
            formData
        );

        setCapturedVideoUrl(`${BACKEND_URL}${res.data.video_url}`);
        setShowExportPanel(true);
        } catch {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "hologram.webm";
        a.click();
        }

        setIsRecording(false);
        setRecordingProgress(0);
    };

    recorder.start();
    mediaRecorderRef.current = recorder;
    setIsRecording(true);

    let start = Date.now();
    progressIntervalRef.current = setInterval(() => {
      let p = ((Date.now() - start) / 15000) * 100;
        setRecordingProgress(Math.min(p, 100));

        if (p >= 100) recorder.stop();
    }, 100);
    };

    const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    clearInterval(progressIntervalRef.current);
    };

  // =========================
  // UI
  // =========================
    return (
    <div className="app-layout gradient-animated">
      {/* HEADER */}
        <div className="header glass">
        <h1 className="hologram-text">🚀 HoloForge</h1>

        <div className="controls">
            <input type="file" onChange={handleFileSelect} />

            <button className="hover-glow" onClick={() => setShowTestCube(!showTestCube)}>
            Toggle Cube
            </button>

            <button className="hover-glow" onClick={() => setShow3DViewer(!show3DViewer)}>
            Toggle Viewer
            </button>

            <button
            className="hover-glow"
            onClick={isRecording ? stopRecording : startRecording}
            >
            {isRecording
                ? `Recording ${Math.round(recordingProgress)}%`
                : "Generate Video"}
            </button>
        </div>

        {uploadStatus && <p className="status-complete">{uploadStatus}</p>}
        </div>

      {/* VIEWER */}
        <div className="viewer-container">
        {show3DViewer && (
            <ModelViewer modelUrl={modelUrl} showTestCube={showTestCube} />
        )}
        </div>

      {/* EXPORT */}
        {showExportPanel && (
        <div className="export-panel glass">
            <ExportPanel sourceUrl={capturedVideoUrl} />
        </div>
        )}
    </div>
    );
}

export default App;