# Windows 개발 환경 기록

2026-12-23에 빈 작업 폴더에서 시작했다. Git 2.51.2.windows.1, Anaconda 기본 Python 3.12.7, Conda 24.11.3을 확인했다. FFmpeg는 PATH에서 찾지 못했다.

| 항목 | 확인값 |
| --- | --- |
| CPU | AMD Ryzen 5 7500F, 6코어 12스레드 |
| RAM | Windows에서 확인한 총 물리 메모리 31.59 GiB |
| GPU | NVIDIA GeForce RTX 4060 Ti, 8188 MiB |
| 드라이버 | 610.88, nvidia-smi의 CUDA UMD 표시 13.3 |
| 기존 Toolkit | nvcc 12.4.99 |
| 프로젝트 | Python 3.11.14, Windows x64, Conda 경로 환경 |

[공식 PyTorch 배포표](https://pytorch.org/get-started/previous-versions/#v260)에 있는 Windows cu124 조합을 선택했다. 드라이버 표시, nvcc 버전, PyTorch가 사용하는 런타임 버전은 각각 별개다. 시스템 PATH, 드라이버 및 Toolkit은 변경하지 않았다.

## 이 PC에서 사용한 명령

PowerShell에서 프로젝트 루트를 기준으로 실행했다. 아래는 작업 이력이다. 새 설치에는 setup.cmd를 사용한다.

```powershell
git --version
Get-CimInstance Win32_Processor
Get-CimInstance Win32_ComputerSystem
nvidia-smi
nvcc --version
Get-Command ffmpeg -ErrorAction SilentlyContinue
$env:CONDA_PKGS_DIRS="$PWD\.cache\conda,$HOME\anaconda3\pkgs"
& "$HOME\anaconda3\Scripts\conda.exe" create --offline --copy -y -p "$PWD\.venv" python=3.11 pip
Copy-Item "$HOME\anaconda3\pkgs\libffi-3.4.4-hd77b12b_1\Library\bin\ffi.dll" .venv\DLLs
$env:PIP_CACHE_DIR="$PWD\.cache\pip"
$env:PATH="$PWD\.venv\Library\bin;$env:PATH"
.\.venv\python.exe -I -m pip install torch==2.6.0 torchaudio==2.6.0 --index-url https://download.pytorch.org/whl/cu124
.\.venv\python.exe -I check_env.py --require-cuda
.\.venv\python.exe -I -m pip install -r requirements.txt
.\.venv\python.exe -I -m pip check
.\.venv\python.exe -I -m pip list --format=freeze | Set-Content -Encoding ascii versions-win-cu124.txt
git init -b main
```

오프라인 캐시의 libffi 3.4.6에는 ffi-8.dll만 있어 Python의 _ctypes가 요구하는 ffi.dll을 같은 PC의 Anaconda 패키지에서 복사했다. 새 설치에서는 defaults의 libffi 3.4.4를 지정한다. 사용자 Conda 목록 등록은 샌드박스 쓰기 제한으로 생략됐다. 경로로 직접 실행할 수 있다.
