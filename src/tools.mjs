export const resultLimit = 100_000;
const pageMeta = { 'anthropic/maxResultSizeChars': resultLimit };
const toolName = { type: 'string', description: 'Installed tool name from list_tools.' };

function definition(name, description, properties = {}) {
  return { name, description, inputSchema: {
    type: 'object', properties, required: Object.keys(properties), additionalProperties: false,
  } };
}

export const tools = [
  definition('list_tools', 'List installed tools with their owning expert and description.'),
  { ...definition('read_tool_page', 'Read the installed TOOL.md.', { tool: toolName }), _meta: pageMeta },
  { ...definition('read_tool_file', "Read one text file inside the installed tool's folder, by its path relative to that folder as its TOOL.md links it, such as schemas.md or templates/index.md.", {
    tool: toolName, path: { type: 'string', description: 'Path relative to the tool folder, using /.' },
  }), _meta: pageMeta },
  definition('run_tool', 'Run a Node or Python script in the installed tool directory. Supply absolute paths for files.', {
    tool: toolName, script: { type: 'string', description: 'File name directly inside scripts/.' },
    args: { type: 'array', items: { type: 'string' }, description: 'Command followed by its arguments.' },
  }),
  definition('roots_report', 'Show roots observations for this connection.'),
];
