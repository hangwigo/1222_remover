@echo off
setlocal
cd /d "%~dp0"
set "PY=.venv\python.exe"
set "PIP_CACHE_DIR=%CD%\.cache\pip"
set "PYTHONNOUSERSITE=1"
if exist .venv if not exist "%PY%" (
  echo Unexpected .venv directory. Check before proceeding.
  exit /b 1
)
if not exist "%PY%" (
  call conda create --copy -y -p "%CD%\.venv" --override-channels -c defaults python=3.11 libffi=3.4.4 pip
  if errorlevel 1 exit /b 1
)
set "PATH=%CD%\.venv\Library\bin;%PATH%"
"%PY%" -I -c "import ctypes,ssl,sys; assert sys.version_info[:2]==(3,11)" || exit /b 1
set "BUILD=cu124"
set "CHECK=--require-cuda"
if /i "%~1"=="cpu" (
  set "BUILD=cpu"
  set "CHECK="
)
"%PY%" -I -m pip install torch==2.6.0+%BUILD% torchaudio==2.6.0+%BUILD% --index-url https://download.pytorch.org/whl/%BUILD% || exit /b 1
"%PY%" -I check_env.py %CHECK% || exit /b 1
"%PY%" -I -m pip install -r requirements.txt || exit /b 1
"%PY%" -I -m pip check || exit /b 1
"%PY%" -I -c "import demucs.pretrained, soundfile, librosa, imageio_ffmpeg; print(librosa.__version__, soundfile.__version__, imageio_ffmpeg.get_ffmpeg_version())" || exit /b 1
