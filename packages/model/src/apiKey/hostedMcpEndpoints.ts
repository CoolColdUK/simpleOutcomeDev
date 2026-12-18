export interface HostedMcpEndpoint {
  readonly path: `/api/mcp${string}`;
  readonly summary: string;
}

/** Feature-scoped hosted MCP paths on the main app origin (see packages/web/app/api/mcp). */
export const HOSTED_MCP_ENDPOINTS: readonly HostedMcpEndpoint[] = [
  {path: '/api/mcp', summary: 'Core: spaces, groups, pods, profile, API key'},
  {path: '/api/mcp/todo', summary: 'Todo list pods'},
  {path: '/api/mcp/fp', summary: 'Financial planning pods'},
  {path: '/api/mcp/trip', summary: 'Trip planning pods'},
  {path: '/api/mcp/book', summary: 'Book pods'},
];

export const HOSTED_MCP_PERMISSIONS_TOOL = 'get_api_key_permissions' as const;