# HTDemucs 6s 로컬 검증

## LayerTune 웹 업로드

1. GPU가 있는 PC에서 `studio.cmd`를 실행한다. 이미 로컬 서버가 동작 중이면 [로컬 믹서](http://127.0.0.1:7860/)로 접속한다.
2. 서버가 첫 실행 시 생성한 `secrets/layertune-key.txt`의 개인 인증키를 안전하게 보관한다. [cloudflared](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/)를 `.tools/cloudflared.exe`에 두고 `remote.cmd`를 실행한다. 원격용 포트는 7861이다. 7860은 인증이 없는 로컬 전용이므로 터널을 직접 연결하지 않는다.
3. 다른 PC에서 표시된 임시 HTTPS 주소를 직접 열거나 [LayerTune](https://hangwigo.github.io/layertune/)의 **원격 연결**에 붙여 넣는다. 서버 PC에서 발급한 주소인지 확인하고 키를 입력한다. 세션은 최대 12시간 유지된다. 사용 후 로그아웃한다. 터널을 재실행하면 주소가 바뀐다. 인증키 교체 시 서버를 종료하고 키 파일을 삭제한 뒤 서버를 다시 시작한다.
4. **음원 업로드**를 누르거나 파일을 화면에 놓는다. 한 번에 MP3 또는 WAV 한 곡을 처리한다. 최대 90 MB, 10분, 파일명 100자까지 지원한다. 작업이 끝나면 6개 트랙이 자동으로 열린다.

업로드한 원본 사본은 작업이 끝날 때 임시 폴더와 함께 정리한다. 분리 결과는 `outputs`에 보관한다. 원격 사용은 Cloudflare를 통해 전송되며 인증키 소지자가 서버의 모든 분리 결과를 조회하고 다운로드할 수 있는 개인용 구성이다.

Windows용 음원 분리 테스트다. VS Code에서 이 폴더를 열고 Python 인터프리터로 `.venv\python.exe`를 선택한다. 현재 PC는 설치가 끝나서 활성화 없이 바로 실행할 수 있다.

## PowerShell에서 실행

```powershell
.\.venv\python.exe -I check_env.py --require-cuda
.\run.cmd inputs\synthetic.wav
.\run.cmd inputs\synthetic.mp3 --segment 2
.\run.cmd inputs\synthetic.wav --device cpu
```

실제 사용 권한이 있는 파일로 테스트하려면 `.\run.cmd "C:\Music\my song.mp3"`처럼 경로를 지정한다. 기본 장치는 CUDA가 보이면 GPU, 그 외에는 CPU다. GPU를 반드시 사용하려면 `--device cuda`를 붙인다. 메모리가 부족하면 기본 5초 구간을 `--segment 2`로 줄이거나 CPU를 지정한다. 허용 범위는 1~7.8초다. 입력 전체와 출력은 RAM에 보관하므로 긴 파일은 주의한다.

첫 실행에 공식 모델을 `.cache/torch/hub/checkpoints`로 받는다. FFmpeg는 imageio-ffmpeg의 실행 파일을 직접 호출한다. 출력은 `outputs/<입력 파일명>/<실행 시각>/`에 vocals, drums, bass, guitar, piano, other의 32비트 부동소수점 WAV와 report.json으로 저장한다. 각 파일을 다시 읽어 길이, 채널 수, 주파수 및 유효한 수치인지 검사한다.

## 환경 재구성

새 폴더에서는 Conda가 동작하는 Anaconda Prompt에서 `setup.cmd`를 실행한다. CPU 전용 신규 설치는 `setup.cmd cpu`를 사용한다. 이 PC에서는 기존 캐시로 환경을 구성하고 GPU용 스크립트를 재실행했다. 새 PC와 CPU 전용 휠 설치는 미검증이다. 샘플이 없을 때만 `.\.venv\python.exe -I make_sample.py`로 48 kHz 원본 두 개를 만든다.

[환경 및 설치 이력](ENVIRONMENT.md) · [설치 버전](versions-win-cu124.txt) · [라이선스](LICENSES.md)

## 2026-12-23 실행 결과

4초 합성 신호로 실행했다. 4회 모두 각각 6개 WAV가 44,100 Hz, 176,400 프레임, 스테레오로 생성됐다. 실제 노래의 보컬 및 악기별 품질은 평가하지 않았다.

| 입력 | 장치 | 구간(초) | 처리(초) | PyTorch 최대 할당(MiB) |
| --- | --- | ---: | ---: | ---: |
| WAV | 자동 GPU | 5 | 2.272 | 620.50 |
| MP3 | 자동 GPU | 2 | 2.229 | 617.99 |
| WAV | CPU 지정 | 5 | 4.400 | 해당 없음 |
| MP3 | 자동 CPU | 5 | 4.421 | 해당 없음 |

마지막 실행은 새 PowerShell 프로세스에서 `$env:CUDA_VISIBLE_DEVICES="-1"` 설정 후 `.\run.cmd inputs\synthetic.mp3`로 확인했다. 처리 시간은 캐시된 모델 로딩, 디코딩, 추론, WAV 저장과 재검사를 포함한다. Python 시작 및 라이브러리 임포트, 최초 다운로드 시간은 제외했다. 최대 할당량은 torch.cuda.max_memory_allocated 기준이며 드라이버와 다른 프로세스를 포함한 전체 VRAM 사용량은 별도다. 구간 길이가 달라 형식별 속도 비교에는 적합하지 않다.
