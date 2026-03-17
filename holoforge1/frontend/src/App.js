import React, { useState } from "react";
import axios from "axios";
import ModelViewer from "./components/ModelViewer";
import ExportPanel from "./components/export/ExportPanel";
import "./App.css";

import { API_BASE, API_ENDPOINTS, BACKEND_URL } from "./config/api";

function App() {
    const [selectedFile, setSelectedFile] = useState(null);
    const [modelUrl, setModelUrl] = useState(null);
    const [uploadStatus, setUploadStatus] = useState("");
    const [showTestCube, setShowTestCube] = useState(true);
    const [show3DViewer, setShow3DViewer] = useState(false);

    const [isRecording, setIsRecording] = useState(false);
    const [recordingProgress, setRecordingProgress] = useState(0);
    const [capturedVideoUrl, setCapturedVideoUrl] = useState(null);
    const [showExportPanel, setShowExportPanel] = useState(false);

    const mediaRecorderRef = React.useRef(null);
    const progressIntervalRef = React.useRef(null);

    const handleFileSelect = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setSelectedFile(file);
    setUploadStatus("Uploading...");

    try {
        const formData = new FormData();
        formData.append("file", file);

        console.log("🚀 Uploading:", file.name);

        const response = await axios.post(
        API_ENDPOINTS.uploadModel,
        formData,
        {
    headers: {
            "Content-Type": "multipart/form-data",  
                },
        }
        );

        console.log("✅ Upload success:", response.data);

        const fileUrl = `${BACKEND_URL}/api/${response.data.file_path}`;

        console.log("Model URL:", fileUrl);

        setModelUrl(fileUrl);
        setShowTestCube(false);
        setShow3DViewer(true);
        setUploadStatus("✅ Upload successful. Loading model...");
    } catch (error) {
        console.error("❌ Upload failed:", error);
        setUploadStatus(
        `❌ Upload failed: ${
                error.response?.data?.detail || error.message
        }`
        );
    }
    };

    const handleToggleTestCube = () => {
    setShowTestCube(!showTestCube);
    setShow3DViewer(true);
    };

    const handleToggle3DViewer = () => {
    setShow3DViewer(!show3DViewer);
    };

    const startRecording = () => {
    const canvas = document.querySelector("canvas");
    if (!canvas) {
        alert("No canvas found");
        return;
    }

    const stream = canvas.captureStream(30);

    const recorder = new MediaRecorder(stream, {
        mimeType: "video/webm;codecs=vp9,opus",
        videoBitsPerSecond: 2500000,
    });

    const chunks = [];

    recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
    };

    recorder.onstop = async () => {
        const blob = new Blob(chunks, { type: "video/webm" });

        try {
        const formData = new FormData();
        formData.append("video", blob, "recording.webm");

        const uploadResponse = await axios.post(
            API_ENDPOINTS.uploadVideo,
            formData
        );

        const serverVideoUrl =
            `${BACKEND_URL}` + uploadResponse.data.video_url;

        setCapturedVideoUrl(serverVideoUrl);
        setShowExportPanel(true);
        } catch (err) {
        console.error("Upload failed:", err);
        }

        setIsRecording(false);
        setRecordingProgress(0);
    };

    recorder.start();
    mediaRecorderRef.current = recorder;
    setIsRecording(true);

    const duration = 15000;
    const startTime = Date.now();

    progressIntervalRef.current = setInterval(() => {
        const elapsed = Date.now() - startTime;
      const progress = Math.min((elapsed / duration) * 100, 100);

        setRecordingProgress(Math.round(progress));

        if (elapsed >= duration) {
        recorder.stop();
        clearInterval(progressIntervalRef.current);
        }
    }, 100);
        };

        const stopRecording = () => {
    if (mediaRecorderRef.current?.state === "recording") {
        mediaRecorderRef.current.stop();
    }

    clearInterval(progressIntervalRef.current);
    };

    const handleExportComplete = (result) => {
    console.log("Export completed:", result);
    };

    const closeExportPanel = () => {
    setShowExportPanel(false);
    };

        return (
    <div className="app-container">
            <div className="header">
        <h1>🚀 HoloForge - 3D Viewer</h1>

        <input
            type="file"
            accept=".obj,.fbx,.gltf,.glb,.ply"
            onChange={handleFileSelect}
        />

        <button onClick={handleToggleTestCube}>
            Toggle Test Cube
        </button>

        <button onClick={handleToggle3DViewer}>
            Toggle Viewer
        </button>

        <button
            onClick={isRecording ? stopRecording : startRecording}
        >
            {isRecording
                ? `Recording ${recordingProgress}%`
            : "Generate Video"}
        </button>

        {uploadStatus && <p>{uploadStatus}</p>}
            </div>

        <div className="viewer-area">
        {show3DViewer ? (
            <ModelViewer
            modelUrl={modelUrl}
            showTestCube={showTestCube}
            />
        ) : (
            <div>Enable Viewer</div>
        )}

        {showExportPanel && capturedVideoUrl && (
            <ExportPanel
            sourceUrl={capturedVideoUrl}
            onExportComplete={handleExportComplete}
            />
        )}
        </div>
    </div>
    );
}

export default App;