# Running a Wiser Tools tool

## Installing the helper

Install the helper once on this computer with Node 18 or later. In `<helper folder>`, run `npm ci`. In each installed tool folder with a package-lock.json, run `npm ci --ignore-scripts`. Browser setup is separate: a tool that needs a browser says how on its page. Then connect each app that will use it, as "Connect an app" in README.md describes.

## Running a tool

Call `list_tools` for installed names, owners and descriptions. Call `read_tool_page` with a tool name for its commands, arguments and system requirements.

Pass `run_tool` the installed name, a script filename directly inside its scripts folder, and an array of string arguments. The helper runs the script in that tool's directory, with Node or, for a `.py` script, Python. A tool whose page declares `requires-python` runs with the newest `python3.N` on the helper's PATH in that range, then `python3` if it is in range; on Windows the installs the `py` launcher lists count too. When none matches, the call fails and names the range and the interpreters it tried. Other tools run Python with `python3`. Supply absolute paths on this computer for input and output files.

```json
{"tool":"<tool name>","script":"<script filename>","args":["help"]}
```

Use the tool's help before running a command. Tools that need additional packages or a browser describe their setup in the tool page. A check can exit successfully while reporting a missing dependency in its result. Read the verdict before proceeding with an installation.

A completed call returns the exit status, signal, timeout status, stdout and stderr. A nonzero exit marks the call as an error. The helper caps each output stream at 100,000 characters and stops commands after ten minutes.
