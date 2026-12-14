import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { listTools, readPage, readToolFile, runTool } from './run-tool.mjs';
import { tools, resultLimit } from './tools.mjs';
import { observeRoots } from './roots.mjs';

const server = new Server({ name: "wiser-tools-helper", version: '0.1.0' }, {
  capabilities: { tools: {} },
  instructions: "This helper lists, describes, and runs installed Wiser tools on this computer. It records the workspace folders reported by the connected app.",
});
const rootsReport = observeRoots(server);

server.setRequestHandler(ListToolsRequestSchema, () => ({ tools }));
server.setRequestHandler(CallToolRequestSchema, async ({ params }, { signal }) => {
  try {
    const args = params.arguments || {};
    let value;
    let failed = false;
    switch (params.name) {
      case 'list_tools': value = await listTools(); break;
      case 'read_tool_page': value = await readPage(args.tool); break;
      case 'read_tool_file': value = await readToolFile(args.tool, args.path, undefined, resultLimit); break;
      case 'run_tool':
        value = await runTool(args, undefined, signal);
        failed = value.exitCode !== 0;
        break;
      case 'roots_report': value = await rootsReport(); break;
      default: throw new Error('Unknown helper tool');
    }
    const text = typeof value === 'string' ? value : JSON.stringify(value);
    return { content: [{ type: 'text', text }], isError: failed };
  } catch (error) {
    return { isError: true, content: [{ type: 'text', text: error.message }] };
  }
});
await server.connect(new StdioServerTransport());
