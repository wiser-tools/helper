# Wiser Tools local helper

Most people install the helper with the Wiser Helper installer for macOS or Windows, which also connects it to the apps on that computer in one step. After that, the Wiser Helper app (in Applications on a Mac, in the Start menu on Windows) shows which apps are connected, updates the helper, turns automatic updates on or off, and removes it. The manual route below is for developers.

To install the helper manually, follow "Installing the helper" in RUNNING.md, then connect each app as below. See TOOLS.md for the installed tools and RUNNING.md for command behavior.

## Connect an app

Register a stdio MCP server named `wiser-tools-helper`. Use the full path to Node as its command and the full path to `<helper folder>/src/server.mjs` as its only argument. Each app starts its own server. Running `npm start` in the helper folder starts the same server and waits for a client on stdin.

Use this entry in the app's MCP settings for Claude Desktop or Antigravity. Claude Code accepts the inner server object with `claude mcp add-json --scope user wiser-tools-helper '<server object>'`.

```json
{
  "mcpServers": {
    "wiser-tools-helper": {
      "command": "<node executable>",
      "args": ["<helper folder>/src/server.mjs"]
    }
  }
}
```

For Codex, ChatGPT desktop's Codex integration, or Grok CLI, use the corresponding app configuration:

```toml
[mcp_servers.wiser-tools-helper]
command = "<node executable>"
args = ["<helper folder>/src/server.mjs"]
```

In Grok Bot desktop, enable execution on this computer and enter the same command and argument in the STDIO form. Reconnect after editing. Remove the entry to unregister the helper.

## Tools and roots

The helper serves every tool it installs.

Call `roots_report` to see the workspace folders the app reported and any errors. The server appends one JSON record on connection and on each roots change to `<home folder>/.wiser-tools-helper/roots.jsonl`. Set `WISER_HELPER_LOG` to use a different log outside the reported workspaces. A failed write appears in the report.
