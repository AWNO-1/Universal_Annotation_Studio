/**
 * Universal Studio API Client
 */

const API_BASE = '/api';

async function fetchJson(endpoint, options = {}) {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(errorData.detail || `HTTP Error ${res.status}`);
  }

  return res.json();
}

export const api = {
  // Model & Classes
  getModelStatus: () => fetchJson('/model/status'),
  selectModel: (modelPath, classesFilePath) =>
    fetchJson('/model/select', {
      method: 'POST',
      body: JSON.stringify({ model_path: modelPath, classes_file_path: classesFilePath }),
    }),
  getClasses: () => fetchJson('/model/classes'),

  // Project Management
  getCurrentProject: () => fetchJson('/project'),
  listProjects: () => fetchJson('/project/list'),
  openFolder: (folderPath, projectName, classesFilePath, modelPath) =>
    fetchJson('/project/open-folder', {
      method: 'POST',
      body: JSON.stringify({
        folder_path: folderPath,
        project_name: projectName,
        classes_file_path: classesFilePath,
        model_path: modelPath
      }),
    }),
  loadRecentProject: (projectName) =>
    fetchJson('/project/load-recent', {
      method: 'POST',
      body: JSON.stringify({ project_name: projectName }),
    }),
  createBackup: () =>
    fetchJson('/project/backup', {
      method: 'POST',
    }),

  // Images
  getImages: () => fetchJson('/images'),
  getImageDetail: (imageId) => fetchJson(`/images/${imageId}`),
  getImageRawUrl: (imageId) => `${API_BASE}/images/${imageId}/raw`,
  getImageThumbnailUrl: (imageId) => `${API_BASE}/images/${imageId}/thumbnail`,
  enhanceImage: (imageId, mode = 'auto') =>
    fetchJson(`/images/${imageId}/enhance`, {
      method: 'POST',
      body: JSON.stringify({ mode }),
    }),
  cropImage: (imageId, x1, y1, x2, y2) =>
    fetchJson(`/images/${imageId}/crop`, {
      method: 'POST',
      body: JSON.stringify({ x1, y1, x2, y2 }),
    }),
  rotateImage: (imageId, angle = 90) =>
    fetchJson(`/images/${imageId}/rotate`, {
      method: 'POST',
      body: JSON.stringify({ angle }),
    }),
  deleteImage: (imageId) =>
    fetchJson(`/images/${imageId}`, {
      method: 'DELETE',
    }),
  deleteProject: (projectIdentifier) =>
    fetchJson(`/project/${encodeURIComponent(projectIdentifier)}`, {
      method: 'DELETE',
    }),
  resetImage: (imageId) =>
    fetchJson(`/images/${imageId}/reset`, {
      method: 'POST',
    }),


  // Annotations
  getAnnotations: (imageId) => fetchJson(`/annotations/${imageId}`),
  saveAnnotations: (imageId, annotations, status, reviewedClasses) =>
    fetchJson(`/annotations/${imageId}`, {
      method: 'POST',
      body: JSON.stringify({
        annotations,
        status,
        reviewed_classes: reviewedClasses,
      }),
    }),
  updateImageStatus: (imageId, status, reviewedClasses) =>
    fetchJson(`/annotations/${imageId}/status`, {
      method: 'POST',
      body: JSON.stringify({ status, reviewed_classes: reviewedClasses }),
    }),

  // Inference
  runAutoLabelSingle: (imageId, params = {}) =>
    fetchJson(`/inference/image/${imageId}`, {
      method: 'POST',
      body: JSON.stringify(params),
    }),
  runAutoLabelBatch: (params = {}) =>
    fetchJson('/inference/batch', {
      method: 'POST',
      body: JSON.stringify(params),
    }),

  // Export
  exportYolo: (params) =>
    fetchJson('/export/yolo', {
      method: 'POST',
      body: JSON.stringify(params),
    }),
};
