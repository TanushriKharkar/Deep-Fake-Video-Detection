function previewVideo(event) {
  const videoInput = document.getElementById("videoInput");
  const videoPlayer = document.getElementById("videoPlayer");
  const emptyState = document.getElementById("emptyState");
  const fileInfo = document.getElementById("fileInfo");
  const file = videoInput.files[0];

  if (file) {
    const url = URL.createObjectURL(file);
    videoPlayer.src = url;
    videoPlayer.style.display = "block";
    emptyState.style.display = "none";

    const sizeMB = (file.size / (1024 * 1024)).toFixed(2);
    fileInfo.textContent = `📎 ${file.name}  ·  ${sizeMB} MB`;
    fileInfo.classList.add("visible");
  }
}

function submitVideo() {
  const videoInput = document.getElementById("videoInput");
  const videoSpinner = document.getElementById("videoSpinner");
  const detectionResult = document.getElementById("detectionResult");

  const file = videoInput.files[0];
  if (!file) {
    alert("Please upload a video file.");
    return;
  }

  videoSpinner.style.display = "flex";
  detectionResult.innerHTML = "";
  detectionResult.innerHTML = "🤖 AI Model analyzing video...";

  const formData = new FormData();
  formData.append("video", file);

  fetch("/predict", {
    method: "POST",
    body: formData,
  })
    .then((response) => response.json())
    .then((data) => {
      videoSpinner.style.display = "none";
      detectionResult.innerHTML = `
        <div class="result-inner">
          <div class="result-block">
            <span class="result-label">Detection Result</span>
            <span class="result-value">${data.result}</span>
          </div>
          <div class="result-sep"></div>
          <div class="result-block">
            <span class="result-label">Confidence Score</span>
            <span class="result-value">${data.confidence.toFixed(2)}</span>
          </div>
        </div>
      `;
    })
    .catch((error) => {
      console.error("Error:", error);
      detectionResult.innerHTML = "An error occurred while processing the video.";
      videoSpinner.style.display = "none";
    });
}