const state = {
  originalImage: null,
  originalDataUrl: "",
  enhancedDataUrl: "",
  originalFileName: "",
  preset: "4k",
  demoGallery: [],
};

const PRESETS = {
  "4k": { width: 3840, height: 2160, label: "4K Mode" },
  "8k": { width: 7680, height: 4320, label: "8K Mode" },
};

const DEMO_SAMPLES = [
  {
    title: "Portrait Recovery",
    url: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=1200&q=80",
    originalLabel: "220 x 293",
    enhancedLabel: "960 x 1280",
  },
  {
    title: "Face Detail Boost",
    url: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=1200&q=80",
    originalLabel: "220 x 293",
    enhancedLabel: "960 x 1280",
  },
  {
    title: "Skin Tone Cleanup",
    url: "https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?auto=format&fit=crop&w=1200&q=80",
    originalLabel: "220 x 293",
    enhancedLabel: "960 x 1280",
  },
];

const elements = {
  fileInput: document.getElementById("fileInput"),
  dropzone: document.getElementById("dropzone"),
  dropzonePlaceholder: document.getElementById("dropzonePlaceholder"),
  dropzonePreview: document.getElementById("dropzonePreview"),
  uploadPreviewImage: document.getElementById("uploadPreviewImage"),
  uploadFileName: document.getElementById("uploadFileName"),
  uploadResolution: document.getElementById("uploadResolution"),
  removeImageButton: document.getElementById("removeImageButton"),
  reuploadButton: document.getElementById("reuploadButton"),
  inputStatus: document.getElementById("inputStatus"),
  outputStatus: document.getElementById("outputStatus"),
  modeStatus: document.getElementById("modeStatus"),
  originalSize: document.getElementById("originalSize"),
  aspectRatio: document.getElementById("aspectRatio"),
  exportEstimate: document.getElementById("exportEstimate"),
  qualityRange: document.getElementById("qualityRange"),
  qualityValue: document.getElementById("qualityValue"),
  customScaleRange: document.getElementById("customScaleRange"),
  customScaleValue: document.getElementById("customScaleValue"),
  brightnessRange: document.getElementById("brightnessRange"),
  brightnessValue: document.getElementById("brightnessValue"),
  contrastRange: document.getElementById("contrastRange"),
  contrastValue: document.getElementById("contrastValue"),
  saturationRange: document.getElementById("saturationRange"),
  saturationValue: document.getElementById("saturationValue"),
  sharpnessRange: document.getElementById("sharpnessRange"),
  sharpnessValue: document.getElementById("sharpnessValue"),
  formatSelect: document.getElementById("formatSelect"),
  noiseReductionToggle: document.getElementById("noiseReductionToggle"),
  preserveAspectToggle: document.getElementById("preserveAspectToggle"),
  enhanceButton: document.getElementById("enhanceButton"),
  downloadButton: document.getElementById("downloadButton"),
  beforeImage: document.getElementById("beforeImage"),
  afterImage: document.getElementById("afterImage"),
  compareFrame: document.getElementById("compareFrame"),
  previewState: document.getElementById("previewState"),
  compareSlider: document.getElementById("compareSlider"),
  compareDivider: document.getElementById("compareDivider"),
  afterWrapper: document.getElementById("afterWrapper"),
  workingCanvas: document.getElementById("workingCanvas"),
  presetGrid: document.getElementById("presetGrid"),
  customControls: document.getElementById("customControls"),
  modeNote: document.getElementById("modeNote"),
  loadDemoButton: document.getElementById("loadDemoButton"),
  demoGallery: document.getElementById("demoGallery"),
};

function nextFrame() {
  return new Promise((resolve) => requestAnimationFrame(resolve));
}

function updateRangeValue(range, output, suffix = "%") {
  output.textContent = `${range.value}${suffix}`;
}

function simplifyAspectRatio(width, height) {
  const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
  const divisor = gcd(width, height);
  return `${Math.round(width / divisor)}:${Math.round(height / divisor)}`;
}

function setModeUi() {
  const isCustom = state.preset === "custom";
  elements.customControls.classList.toggle("hidden", !isCustom);
  elements.modeStatus.textContent = isCustom ? "Custom Mode" : PRESETS[state.preset].label;
  elements.modeNote.textContent = isCustom
    ? "Custom mode unlocks manual tuning for quality, tone, sharpness, and scale."
    : `${PRESETS[state.preset].label} uses automatic AI-style detail recovery for cleaner upscale results.`;
  updateExportEstimate();
}

function setPreset(preset) {
  state.preset = preset;
  document.querySelectorAll(".preset-card").forEach((button) => {
    button.classList.toggle("active", button.dataset.preset === preset);
  });
  setModeUi();
}

function getTargetDimensions() {
  if (!state.originalImage) {
    return null;
  }

  if (state.preset === "custom") {
    const scale = Number(elements.customScaleRange.value);
    const width = Math.max(1, Math.round(state.originalImage.width * scale));
    const height = Math.max(1, Math.round(state.originalImage.height * scale));
    return {
      width,
      height,
      drawWidth: width,
      drawHeight: height,
      offsetX: 0,
      offsetY: 0,
    };
  }

  const output = { ...PRESETS[state.preset] };
  if (!elements.preserveAspectToggle.checked) {
    return {
      ...output,
      drawWidth: output.width,
      drawHeight: output.height,
      offsetX: 0,
      offsetY: 0,
    };
  }

  const fitted = getContainRect(
    state.originalImage.width,
    state.originalImage.height,
    output.width,
    output.height
  );
  return {
    ...output,
    drawWidth: fitted.width,
    drawHeight: fitted.height,
    offsetX: fitted.offsetX,
    offsetY: fitted.offsetY,
  };
}

function getContainRect(sourceWidth, sourceHeight, targetWidth, targetHeight) {
  const scale = Math.min(targetWidth / sourceWidth, targetHeight / sourceHeight);
  const width = Math.max(1, Math.round(sourceWidth * scale));
  const height = Math.max(1, Math.round(sourceHeight * scale));
  return {
    width,
    height,
    offsetX: Math.round((targetWidth - width) / 2),
    offsetY: Math.round((targetHeight - height) / 2),
  };
}

function updateExportEstimate() {
  const dims = getTargetDimensions();
  if (!dims) {
    elements.exportEstimate.textContent = "-";
    return;
  }

  const megapixels = ((dims.width * dims.height) / 1000000).toFixed(1);
  elements.exportEstimate.textContent = `${dims.width} x ${dims.height} (${megapixels} MP)`;
}

function setPreviewState(message) {
  elements.previewState.innerHTML = `<p>${message}</p>`;
  elements.previewState.classList.remove("hidden");
  elements.compareFrame.classList.add("hidden");
}

function resetImageSelection() {
  state.originalImage = null;
  state.originalDataUrl = "";
  state.enhancedDataUrl = "";
  state.originalFileName = "";
  elements.fileInput.value = "";
  elements.inputStatus.textContent = "Waiting for image";
  elements.outputStatus.textContent = "No output yet";
  elements.downloadButton.disabled = true;
  elements.originalSize.textContent = "-";
  elements.aspectRatio.textContent = "-";
  elements.exportEstimate.textContent = "-";
  elements.dropzonePlaceholder.classList.remove("hidden");
  elements.dropzonePreview.classList.add("hidden");
  setPreviewState("Upload an image to start the enhancement workflow.");
}

function updateUploadPreview(fileName, width, height, dataUrl) {
  elements.uploadPreviewImage.src = dataUrl;
  elements.uploadFileName.textContent = fileName;
  elements.uploadResolution.textContent = `${width} x ${height}`;
  elements.dropzonePlaceholder.classList.add("hidden");
  elements.dropzonePreview.classList.remove("hidden");
}

function handleImageLoaded(image, dataUrl, fileName) {
  state.originalImage = image;
  state.originalDataUrl = dataUrl;
  state.enhancedDataUrl = "";
  state.originalFileName = fileName;

  updateUploadPreview(fileName, image.width, image.height, dataUrl);
  elements.beforeImage.src = dataUrl;
  elements.compareFrame.classList.add("hidden");
  setPreviewState("Image ready. Click Enhance Image to generate the output.");
  elements.previewState.classList.remove("hidden");
  elements.downloadButton.disabled = true;
  elements.inputStatus.textContent = "Image selected";
  elements.outputStatus.textContent = "Ready to enhance";
  elements.originalSize.textContent = `${image.width} x ${image.height}`;
  elements.aspectRatio.textContent = simplifyAspectRatio(image.width, image.height);
  updateExportEstimate();
}

function handleFileSelection(file) {
  if (!file || !file.type.startsWith("image/")) {
    elements.inputStatus.textContent = "Please choose a valid image";
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    const image = new Image();
    image.onload = () => {
      const fileName = file.name || "selected-image";
      handleImageLoaded(image, reader.result, fileName);
    };
    image.src = reader.result;
  };
  reader.readAsDataURL(file);
}

function createCanvas(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function cloneCanvas(sourceCanvas) {
  const canvas = createCanvas(sourceCanvas.width, sourceCanvas.height);
  canvas.getContext("2d").drawImage(sourceCanvas, 0, 0);
  return canvas;
}

async function upscaleCanvasTiled(sourceCanvas, targetWidth, targetHeight) {
  const targetCanvas = createCanvas(targetWidth, targetHeight);
  const context = targetCanvas.getContext("2d");
  const tileSize = 1024;

  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";

  for (let sourceY = 0; sourceY < sourceCanvas.height; sourceY += tileSize) {
    const sourceTileHeight = Math.min(tileSize, sourceCanvas.height - sourceY);
    for (let sourceX = 0; sourceX < sourceCanvas.width; sourceX += tileSize) {
      const sourceTileWidth = Math.min(tileSize, sourceCanvas.width - sourceX);
      const destinationX = Math.round((sourceX / sourceCanvas.width) * targetWidth);
      const destinationY = Math.round((sourceY / sourceCanvas.height) * targetHeight);
      const destinationWidth = Math.round((sourceTileWidth / sourceCanvas.width) * targetWidth);
      const destinationHeight = Math.round((sourceTileHeight / sourceCanvas.height) * targetHeight);

      context.drawImage(
        sourceCanvas,
        sourceX,
        sourceY,
        sourceTileWidth,
        sourceTileHeight,
        destinationX,
        destinationY,
        destinationWidth,
        destinationHeight
      );
    }
    await nextFrame();
  }

  return targetCanvas;
}

async function progressiveUpscale(sourceCanvas, targetWidth, targetHeight) {
  let currentCanvas = sourceCanvas;
  const maxSourceArea = 4000000;

  if (sourceCanvas.width * sourceCanvas.height > maxSourceArea) {
    await nextFrame();
  }

  while (
    currentCanvas.width < targetWidth / 1.35 ||
    currentCanvas.height < targetHeight / 1.35
  ) {
    const nextWidth = Math.min(targetWidth, Math.round(currentCanvas.width * 2));
    const nextHeight = Math.min(targetHeight, Math.round(currentCanvas.height * 2));
    currentCanvas = await upscaleCanvasTiled(currentCanvas, nextWidth, nextHeight);
  }

  if (currentCanvas.width !== targetWidth || currentCanvas.height !== targetHeight) {
    currentCanvas = await upscaleCanvasTiled(currentCanvas, targetWidth, targetHeight);
  }

  return currentCanvas;
}

function drawCanvasWithPlacement(sourceCanvas, output) {
  const outputCanvas = createCanvas(output.width, output.height);
  const context = outputCanvas.getContext("2d");
  context.clearRect(0, 0, output.width, output.height);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(
    sourceCanvas,
    0,
    0,
    sourceCanvas.width,
    sourceCanvas.height,
    output.offsetX,
    output.offsetY,
    output.drawWidth,
    output.drawHeight
  );
  return outputCanvas;
}

function applyAutoContrast(targetCanvas) {
  const context = targetCanvas.getContext("2d");
  const imageData = context.getImageData(0, 0, targetCanvas.width, targetCanvas.height);
  const data = imageData.data;
  let min = 255;
  let max = 0;

  for (let index = 0; index < data.length; index += 4) {
    const luminance = 0.2126 * data[index] + 0.7152 * data[index + 1] + 0.0722 * data[index + 2];
    min = Math.min(min, luminance);
    max = Math.max(max, luminance);
  }

  if (max - min < 24) {
    return;
  }

  const scale = 255 / (max - min);
  for (let index = 0; index < data.length; index += 4) {
    data[index] = Math.max(0, Math.min(255, (data[index] - min) * scale));
    data[index + 1] = Math.max(0, Math.min(255, (data[index + 1] - min) * scale));
    data[index + 2] = Math.max(0, Math.min(255, (data[index + 2] - min) * scale));
  }

  context.putImageData(imageData, 0, 0);
}

function applyNoiseCleanup(targetCanvas) {
  const width = targetCanvas.width;
  const height = targetCanvas.height;
  const context = targetCanvas.getContext("2d");
  const sourceImage = context.getImageData(0, 0, width, height);
  const sourceData = sourceImage.data;
  const output = new Uint8ClampedArray(sourceData);

  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const index = (y * width + x) * 4;
      for (let channel = 0; channel < 3; channel += 1) {
        let total = 0;
        let count = 0;
        for (let ky = -1; ky <= 1; ky += 1) {
          for (let kx = -1; kx <= 1; kx += 1) {
            if (Math.abs(kx) + Math.abs(ky) > 1) {
              continue;
            }
            const neighborIndex = ((y + ky) * width + (x + kx)) * 4 + channel;
            total += sourceData[neighborIndex];
            count += 1;
          }
        }
        const average = total / count;
        output[index + channel] = Math.round(sourceData[index + channel] * 0.72 + average * 0.28);
      }
    }
  }

  sourceImage.data.set(output);
  context.putImageData(sourceImage, 0, 0);
}

function applyDeblurBoost(targetCanvas) {
  const overlay = cloneCanvas(targetCanvas);
  const overlayContext = overlay.getContext("2d");
  overlayContext.filter = "contrast(1.03) saturate(1.02)";
  overlayContext.drawImage(overlay, 0, 0);
  overlayContext.filter = "none";

  const context = targetCanvas.getContext("2d");
  context.save();
  context.globalAlpha = 0.18;
  context.globalCompositeOperation = "overlay";
  context.drawImage(overlay, 0, 0);
  context.restore();
}

function applyDetailBoost(targetCanvas, amount = 0.48, threshold = 3) {
  const width = targetCanvas.width;
  const height = targetCanvas.height;
  const context = targetCanvas.getContext("2d");
  const sourceImage = context.getImageData(0, 0, width, height);
  const sourceData = sourceImage.data;

  const blurCanvas = cloneCanvas(targetCanvas);
  const blurContext = blurCanvas.getContext("2d");
  blurContext.filter = "blur(1.1px)";
  blurContext.drawImage(targetCanvas, 0, 0);
  blurContext.filter = "none";
  const blurData = blurContext.getImageData(0, 0, width, height).data;

  for (let index = 0; index < sourceData.length; index += 4) {
    for (let channel = 0; channel < 3; channel += 1) {
      const sourceValue = sourceData[index + channel];
      const detail = sourceValue - blurData[index + channel];
      if (Math.abs(detail) < threshold) {
        continue;
      }
      sourceData[index + channel] = Math.max(
        0,
        Math.min(255, sourceValue + detail * amount)
      );
    }
  }

  context.putImageData(sourceImage, 0, 0);
}

async function applySmartUpscaleEnhancement(upscaledCanvas) {
  const smartCanvas = cloneCanvas(upscaledCanvas);
  const context = smartCanvas.getContext("2d");
  const filteredSource = cloneCanvas(smartCanvas);

  context.filter = "contrast(1.04) saturate(1.02)";
  context.clearRect(0, 0, smartCanvas.width, smartCanvas.height);
  context.drawImage(filteredSource, 0, 0);
  context.filter = "none";
  await nextFrame();

  applyNoiseCleanup(smartCanvas);
  await nextFrame();

  applyAutoContrast(smartCanvas);
  await nextFrame();

  applyDeblurBoost(smartCanvas);
  await nextFrame();

  applyDetailBoost(smartCanvas, 0.44, 3);
  await nextFrame();

  return smartCanvas;
}

function applyCanvasFilters(sourceCanvas, targetCanvas) {
  const context = targetCanvas.getContext("2d");
  const brightness = Number(elements.brightnessRange.value) / 100;
  const contrast = Number(elements.contrastRange.value) / 100;
  const saturation = Number(elements.saturationRange.value) / 100;
  const noiseReduction = elements.noiseReductionToggle.checked;

  const filters = [
    `brightness(${brightness})`,
    `contrast(${contrast})`,
    `saturate(${saturation})`,
  ];

  if (noiseReduction) {
    filters.push("blur(0.3px)");
  }

  context.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
  context.filter = filters.join(" ");
  context.drawImage(sourceCanvas, 0, 0);
  context.filter = "none";
}

function applySharpen(targetCanvas, amount) {
  if (amount <= 0) {
    return;
  }

  const width = targetCanvas.width;
  const height = targetCanvas.height;
  const context = targetCanvas.getContext("2d");
  const imageData = context.getImageData(0, 0, width, height);
  const source = imageData.data;
  const output = new Uint8ClampedArray(source);
  const strength = amount / 100;
  const kernel = [0, -1, 0, -1, 5, -1, 0, -1, 0];

  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const index = (y * width + x) * 4;
      for (let channel = 0; channel < 3; channel += 1) {
        let value = 0;
        let kernelIndex = 0;
        for (let ky = -1; ky <= 1; ky += 1) {
          for (let kx = -1; kx <= 1; kx += 1) {
            const sourceIndex = ((y + ky) * width + (x + kx)) * 4 + channel;
            value += source[sourceIndex] * kernel[kernelIndex];
            kernelIndex += 1;
          }
        }
        output[index + channel] = Math.max(
          0,
          Math.min(255, source[index + channel] * (1 - strength) + value * strength)
        );
      }
    }
  }

  imageData.data.set(output);
  context.putImageData(imageData, 0, 0);
}

async function createBaseCanvas() {
  const baseCanvas = createCanvas(state.originalImage.width, state.originalImage.height);
  const context = baseCanvas.getContext("2d");
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(state.originalImage, 0, 0);
  await nextFrame();
  return baseCanvas;
}

async function buildEnhancedCanvas() {
  const target = getTargetDimensions();
  const baseCanvas = await createBaseCanvas();
  const upscaleWidth = elements.preserveAspectToggle.checked ? target.drawWidth : target.width;
  const upscaleHeight = elements.preserveAspectToggle.checked ? target.drawHeight : target.height;
  let upscaledCanvas = await progressiveUpscale(baseCanvas, upscaleWidth, upscaleHeight);

  if (state.preset !== "custom") {
    upscaledCanvas = await applySmartUpscaleEnhancement(upscaledCanvas);
    return {
      canvas: elements.preserveAspectToggle.checked
        ? drawCanvasWithPlacement(upscaledCanvas, target)
        : upscaledCanvas,
      target,
    };
  }

  const transformedCanvas = createCanvas(upscaledCanvas.width, upscaledCanvas.height);
  applyCanvasFilters(upscaledCanvas, transformedCanvas);
  await nextFrame();
  applySharpen(transformedCanvas, Number(elements.sharpnessRange.value));
  await nextFrame();

  return {
    canvas: transformedCanvas,
    target,
  };
}

async function enhanceImage() {
  if (!state.originalImage) {
    elements.inputStatus.textContent = "Upload an image first";
    return;
  }

  elements.outputStatus.textContent = "Enhancing...";
  elements.enhanceButton.disabled = true;
  elements.downloadButton.disabled = true;
  await nextFrame();

  try {
    const { canvas, target } = await buildEnhancedCanvas();
    elements.workingCanvas.width = canvas.width;
    elements.workingCanvas.height = canvas.height;
    elements.workingCanvas.getContext("2d").drawImage(canvas, 0, 0);

    const quality =
      state.preset === "custom" ? Number(elements.qualityRange.value) : 0.96;

    state.enhancedDataUrl = canvas.toDataURL(elements.formatSelect.value, quality);
    elements.beforeImage.src = state.originalDataUrl;
    elements.afterImage.src = state.enhancedDataUrl;
    elements.previewState.classList.add("hidden");
    elements.compareFrame.classList.remove("hidden");
    syncCompareSlider();
    elements.downloadButton.disabled = false;
    elements.outputStatus.textContent = `${target.width} x ${target.height} ready`;
  } catch (error) {
    console.error(error);
    elements.outputStatus.textContent = "Enhancement failed";
  } finally {
    elements.enhanceButton.disabled = false;
  }
}

function syncCompareSlider() {
  const value = Number(elements.compareSlider.value);
  elements.afterWrapper.style.width = `${value}%`;
  elements.compareDivider.style.left = `${value}%`;
}

function downloadImage() {
  if (!state.enhancedDataUrl) {
    return;
  }

  const extensionMap = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/webp": "webp",
  };

  const fileStem = (state.originalFileName || "enhanced-image").replace(/\.[^.]+$/, "");
  const anchor = document.createElement("a");
  anchor.href = state.enhancedDataUrl;
  anchor.download = `${fileStem}-${state.preset}.${extensionMap[elements.formatSelect.value]}`;
  anchor.click();
}

function generateBaseDemoCanvas(index) {
  const canvas = createCanvas(640, 420);
  const context = canvas.getContext("2d");
  const palettes = [
    ["#182433", "#1a5e61", "#ffba61"],
    ["#101b2d", "#7249ff", "#72d8ff"],
    ["#1d1623", "#2d7660", "#ffe08a"],
  ];
  const palette = palettes[index % palettes.length];
  const gradient = context.createLinearGradient(0, 0, canvas.width, canvas.height);
  gradient.addColorStop(0, palette[0]);
  gradient.addColorStop(0.55, palette[1]);
  gradient.addColorStop(1, palette[2]);
  context.fillStyle = gradient;
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.fillStyle = "rgba(255,255,255,0.14)";
  for (let i = 0; i < 16; i += 1) {
    context.beginPath();
    context.arc(
      Math.random() * canvas.width,
      Math.random() * canvas.height,
      18 + Math.random() * 34,
      0,
      Math.PI * 2
    );
    context.fill();
  }

  context.fillStyle = "rgba(4, 10, 18, 0.78)";
  context.fillRect(58, 58, 250, 200);
  context.fillStyle = "#f9fcff";
  context.font = "700 38px Sora, sans-serif";
  context.fillText(["Portrait", "Landscape", "Product"][index], 86, 124);
  context.font = "400 19px Space Grotesk, sans-serif";
  context.fillText("Low resolution source", 86, 160);
  context.fillStyle = "rgba(255,255,255,0.2)";
  context.fillRect(86, 185, 170, 12);

  return canvas;
}

function loadImageFromUrl(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = url;
  });
}

async function generatePortraitDemoPair(index) {
  const sample = DEMO_SAMPLES[index];
  const portrait = await loadImageFromUrl(sample.url);
  const fullCanvas = createCanvas(960, 1280);
  const fullContext = fullCanvas.getContext("2d");
  fullContext.imageSmoothingEnabled = true;
  fullContext.imageSmoothingQuality = "high";
  fullContext.drawImage(portrait, 0, 0, fullCanvas.width, fullCanvas.height);

  const lowCanvas = createCanvas(220, 293);
  const lowContext = lowCanvas.getContext("2d");
  lowContext.imageSmoothingEnabled = true;
  lowContext.imageSmoothingQuality = "medium";
  lowContext.drawImage(fullCanvas, 0, 0, lowCanvas.width, lowCanvas.height);

  const enhancedCanvas = await progressiveUpscale(lowCanvas, 960, 1280);
  const smartEnhanced = await applySmartUpscaleEnhancement(enhancedCanvas);

  return {
    title: sample.title,
    originalLabel: sample.originalLabel,
    enhancedLabel: sample.enhancedLabel,
    before: lowCanvas.toDataURL("image/png"),
    after: smartEnhanced.toDataURL("image/png"),
  };
}

async function generateFallbackDemoPair(index) {
  const fullCanvas = generateBaseDemoCanvas(index);
  const lowCanvas = createCanvas(220, 293);
  const lowContext = lowCanvas.getContext("2d");
  lowContext.imageSmoothingEnabled = true;
  lowContext.imageSmoothingQuality = "medium";
  lowContext.drawImage(fullCanvas, 0, 0, lowCanvas.width, lowCanvas.height);
  const enhancedCanvas = await progressiveUpscale(lowCanvas, 960, 1280);
  const smartEnhanced = await applySmartUpscaleEnhancement(enhancedCanvas);
  return {
    title: ["Portrait Recovery", "Face Detail Boost", "Skin Tone Cleanup"][index],
    originalLabel: "220 x 293",
    enhancedLabel: "960 x 1280",
    before: lowCanvas.toDataURL("image/png"),
    after: smartEnhanced.toDataURL("image/png"),
  };
}

function createDemoCard(sample, index) {
  const article = document.createElement("article");
  article.className = "demo-card";
  article.innerHTML = `
    <div class="demo-compare">
      <img src="${sample.before}" alt="${sample.title} original sample" />
      <div class="demo-after" style="width:50%">
        <img src="${sample.after}" alt="${sample.title} enhanced sample" />
      </div>
      <input class="demo-slider" type="range" min="0" max="100" value="50" aria-label="Compare ${sample.title}" />
    </div>
    <div>
      <h3>${sample.title}</h3>
      <p>Drag the slider to compare low-res source detail against the enhanced result.</p>
    </div>
    <div class="demo-meta">
      <span>${sample.originalLabel}</span>
      <span>${sample.enhancedLabel}</span>
    </div>
  `;

  const slider = article.querySelector(".demo-slider");
  const afterWrapper = article.querySelector(".demo-after");
  slider.addEventListener("input", () => {
    afterWrapper.style.width = `${Number(slider.value)}%`;
  });
  slider.value = index === 1 ? "62" : "50";
  afterWrapper.style.width = `${slider.value}%`;

  return article;
}

async function populateDemoGallery() {
  const samples = [];
  for (let index = 0; index < 3; index += 1) {
    let sample;
    try {
      sample = await generatePortraitDemoPair(index);
    } catch (error) {
      sample = await generateFallbackDemoPair(index);
    }
    samples.push(sample);
    await nextFrame();
  }

  state.demoGallery = samples;
  elements.demoGallery.innerHTML = "";
  samples.forEach((sample, index) => {
    elements.demoGallery.appendChild(createDemoCard(sample, index));
  });
}

async function loadDemoPreset() {
  let sample;
  try {
    sample = await generatePortraitDemoPair(0);
  } catch (error) {
    sample = await generateFallbackDemoPair(0);
  }
  const image = new Image();
  image.onload = () => {
    handleImageLoaded(image, sample.before, "demo-image.png");
  };
  image.src = sample.before;
}

[
  [elements.qualityRange, elements.qualityValue],
  [elements.brightnessRange, elements.brightnessValue],
  [elements.contrastRange, elements.contrastValue],
  [elements.saturationRange, elements.saturationValue],
  [elements.sharpnessRange, elements.sharpnessValue],
].forEach(([range, output]) => {
  updateRangeValue(range, output);
  range.addEventListener("input", () => updateRangeValue(range, output));
});

elements.customScaleValue.textContent = `${Number(elements.customScaleRange.value).toFixed(1)}x`;
elements.customScaleRange.addEventListener("input", () => {
  elements.customScaleValue.textContent = `${Number(elements.customScaleRange.value).toFixed(1)}x`;
  updateExportEstimate();
});

elements.preserveAspectToggle.addEventListener("change", updateExportEstimate);

elements.fileInput.addEventListener("change", (event) => {
  handleFileSelection(event.target.files[0]);
});

elements.enhanceButton.addEventListener("click", enhanceImage);
elements.downloadButton.addEventListener("click", downloadImage);
elements.compareSlider.addEventListener("input", syncCompareSlider);
elements.loadDemoButton.addEventListener("click", loadDemoPreset);

elements.presetGrid.addEventListener("click", (event) => {
  const button = event.target.closest(".preset-card");
  if (button) {
    setPreset(button.dataset.preset);
  }
});

elements.reuploadButton.addEventListener("click", (event) => {
  event.preventDefault();
  event.stopPropagation();
  elements.fileInput.click();
});

elements.removeImageButton.addEventListener("click", (event) => {
  event.preventDefault();
  event.stopPropagation();
  resetImageSelection();
});

["dragenter", "dragover"].forEach((eventName) => {
  elements.dropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
    elements.dropzone.classList.add("is-dragging");
  });
});

["dragleave", "drop"].forEach((eventName) => {
  elements.dropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
    elements.dropzone.classList.remove("is-dragging");
  });
});

elements.dropzone.addEventListener("drop", (event) => {
  const [file] = event.dataTransfer.files;
  handleFileSelection(file);
});

setModeUi();
syncCompareSlider();
populateDemoGallery();
