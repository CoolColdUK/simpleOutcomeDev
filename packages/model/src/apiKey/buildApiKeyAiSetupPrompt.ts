import {HOSTED_MCP_ENDPOINTS, HOSTED_MCP_PERMISSIONS_TOOL} from './hostedMcpEndpoints';

export default function buildApiKeyAiSetupPrompt(webUrl: string): string {
  const base = webUrl.replace(/\/$/, '');
  const endpoints = HOSTED_MCP_ENDPOINTS.map((item) => `- ${base}${item.path} — ${item.summary}`).join('\n');
  return [
    'Connect SimpleOutcome over hosted MCP. Put the API key in an environment variable.',
    'Transport: Streamable HTTP',
    'Header: Authorization: Bearer ${SIMPLEOUTCOME_API_KEY}',
    'Do not paste the raw API key into a prompt. Store it as SIMPLEOUTCOME_API_KEY.',
    '',
    'MCP endpoints (POST JSON-RPC 2.0; use tools/list on each to discover tools):',
    endpoints,
    '',
    `Effective grants for your key: call ${HOSTED_MCP_PERMISSIONS_TOOL} on the core endpoint (${base}/api/mcp) with no arguments.`,
    'GET on an endpoint returns a small transport stub.',
  ].join('\n');
}