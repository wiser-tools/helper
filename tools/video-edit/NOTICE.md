# Third-party notice for video-edit

Video-edit uses the machine’s FFmpeg. It declares no npm dependencies, downloads nothing, and redistributes no copy of FFmpeg. When FFmpeg is missing it stops and names the presence check.

FFmpeg is supplied and licensed by its authors. Its license is LGPL-2.1-or-later or GPL-2.0-or-later depending on how the installed build was compiled and which components it enables. Read its configuration with `ffmpeg -version`. The tool has no FFmpeg version pin because it uses the person’s system build.
