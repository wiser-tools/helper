# Book Publisher setup

System dependencies are once per machine. Consent for Wiser’s package downloads is once per person across copies. Skip setup when the checks for the requested edition already pass. Run the commands from this tool’s directory through Wiser’s local helper. For a shell on Windows use Git Bash, since PowerShell and cmd quote arguments differently.

## 1. Node

Check `node --version`. Book Publisher requires Node 22.13 or newer because `pdfjs-dist` 6 requires it. For a missing or older runtime, follow the system dependency procedure below.

## 2. Packages

The tool checks for `yaml` and `pdfjs-dist`. If packages are missing and the person has not already consented, relay its install question. You'll only be asked once: your yes also covers anything else Wiser needs to download later, including after updates. On their yes, repeat the same command with `--install` or use `WISER_ALLOW_INSTALL=1` for an authorized unattended run. For an authorized survey and repair, use `node scripts/publish.js check --install`. The tool fetches the pinned tree from the npm registry into the tool’s `node_modules/` and completes that invocation. npm also writes its own cache and logs. Leave package installation to the tool. No account, credentials or `--env` are needed.

## 3. System dependencies

```bash
node scripts/publish.js check
node scripts/publish.js check --config /path/to/book/book-config.yaml
```

Bare `check` surveys without installing. Use the config-aware check before treating a print build as ready. If its YAML reader is missing, repeat that check with install consent as above. Its JSON reports project errors and missing runtimes even on exit 0. A missing TeX file is named on stderr.

Every build uses pandoc. Print also uses pdflatex and Ghostscript, plus makeindex for an enabled index unless drafting. Only a config with `output.print` triggers the TeX file check. EPUBCheck is optional. See [Dependencies](TOOL.md#dependencies) for presence commands and the CMYK profile search order.

When a required system dependency is missing, use its own current documentation.

## 4. Verify

`init --output /path/to/new/book` writes a scaffold. `validate --config /path/to/new/book/book-config.yaml` checks it. Build the requested edition, read its JSON and inspect the reported artifacts. Every print structural check must pass. For PDF/X-1a conformance, use the printer’s upload preflight or Adobe Acrobat Pro’s Preflight. See [Success](TOOL.md#success).

## Troubleshooting

- **Package installation fails.** Check Node 22.13 or newer, that the tool directory is writable, and that its lockfile is present and matches its manifest. Follow `helper/RUNNING.md` for recovery, then repeat the authorized command.
- **Runtime missing.** Use its presence check in [Dependencies](TOOL.md#dependencies) and the system dependency procedure above.
- **Validation or conversion fails.** Correct the input named on stderr and validate or rebuild. See [Troubleshooting](TOOL.md#troubleshooting) for Standing, index and print failures. A missing OutputIntent profile or any nonzero Ghostscript conversion exit fails the build even if a PDF was written.
