/**
 * Vanguard Sentinel — API Client
 * Fetch wrappers for all backend endpoints.
 */

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

/**
 * Generic fetch wrapper with error handling.
 */
async function apiFetch(endpoint, options = {}) {
  const { timeout = 30000, ...fetchOptions } = options;
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);

  try {
    const url = `${API_BASE}${endpoint}`;
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...fetchOptions.headers,
      },
      signal: controller.signal,
      ...fetchOptions,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: response.statusText }));
      throw new Error(error.detail || `API error: ${response.status}`);
    }

    return response.json();
  } finally {
    clearTimeout(id);
  }
}

/**
 * Check backend health.
 */
export async function checkHealth(timeout = 5000) {
  return apiFetch('/api/health', { timeout });
}

/**
 * Trigger data ingestion.
 */
export async function ingestData(options = {}) {
  return apiFetch('/api/ingest', { method: 'POST', ...options });
}

/**
 * Send a natural language query through the GraphRAG pipeline.
 */
export async function queryGraph(query) {
  return apiFetch('/api/query', {
    method: 'POST',
    body: JSON.stringify({ query }),
  });
}

/**
 * Fetch the full graph data for visualization.
 */
export async function fetchFullGraph(options = {}) {
  return apiFetch('/api/graph', options);
}

/**
 * Perform semantic search over log entries.
 */
export async function semanticSearch(query, topK = 5, options = {}) {
  return apiFetch('/api/search', {
    method: 'POST',
    body: JSON.stringify({ query, top_k: topK }),
    ...options,
  });
}

/**
 * Fetch a specific node and its 1-hop neighbors.
 */
export async function expandNode(nodeId, options = {}) {
  // node_id often contains # or / from neo4j elementIds, so we must encode it
  return apiFetch(`/api/graph/expand/${encodeURIComponent(nodeId)}`);
}

/**
 * Start the live event simulator.
 */
export async function startStream(interval = 5, options = {}) {
  return apiFetch(`/api/stream/start?interval=${interval}`, { method: 'POST', ...options });
}

/**
 * Stop the live event simulator.
 */
export async function stopStream(options = {}) {
  return apiFetch('/api/stream/stop', { method: 'POST', ...options });
}

/**
 * Get live stream status.
 */
export async function getStreamStatus(options = {}) {
  return apiFetch('/api/stream/status', options);
}

/**
 * Trigger an attack simulation burst.
 */
export async function simulateAttack(options = {}) {
  return apiFetch('/api/stream/simulate-attack', { method: 'POST', ...options });
}

/**
 * Generate an incident report from the current graph state.
 */
export async function generateReport(options = {}) {
  return apiFetch('/api/report/generate', options);
}

/**
 * Download the incident report as a markdown file.
 */
export async function downloadReport(filenamePrefix = 'sentinel-report') {
  const data = await generateReport();
  const blob = new Blob([data.report], { type: 'text/markdown' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filenamePrefix}-${new Date().toISOString().slice(0, 10)}.md`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return data;
}

