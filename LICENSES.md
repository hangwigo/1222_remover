# 모델 및 데이터 이용 기록

- [Demucs 저장소](https://github.com/facebookresearch/demucs)와 [MIT 원문](https://github.com/facebookresearch/demucs/blob/main/LICENSE) 기준으로 코드 사본이나 상당 부분을 배포할 때 저작권과 허가 고지를 보존한다. htdemucs_6s는 실험 모델이며 특히 피아노에서 다른 악기 소리나 잡음이 섞일 수 있다. 가중치는 공식 경로에서 로컬로 받는다. 이 프로젝트에서는 가중치 재배포 권한을 별도로 확인하지 않았으며 배포에 포함하지 않는다.
- [BS-RoFormer SW 6-stem 모델 카드](https://huggingface.co/FractalSurfer/BS-RoFormer-SW-6stem)는 라이선스를 unknown으로 표시하고 원저작자에게 문의하도록 안내한다. 사용 및 배포 조건 확인 전 도입을 보류한다.
- [FFmpeg](https://ffmpeg.org/legal.html) 실행 파일은 imageio-ffmpeg로 설치한다. 바이너리 재배포 시 해당 빌드의 라이선스와 소스 제공 의무를 확인한다.
- 원곡, 출력, 데이터셋은 Git에서 제외한다. 외부 음원 사용 전 분리, 공유 및 학습에 필요한 권한을 각각 확인한다.

## 로컬 테스트 음원

2026-12-24에 아래 녹음을 Wikimedia Commons에서 받아 44.1 kHz 스테레오 WAV로 변환하고 HTDemucs 6s로 분리했다.

- [Kimiko Ishizaka – Bach, Goldberg Variations, Aria](https://commons.wikimedia.org/wiki/File:Kimiko_Ishizaka_-_01_-_Aria.ogg) · CC0 1.0
- [Musopen Symphony – Mozart, Symphony No. 40, I. Molto allegro](https://commons.wikimedia.org/wiki/File:Mozart_-_Symphony_No._40_in_G_minor,_K550_-_I._Molto_allegro_%28Musopen_Symphony%29.flac) · Musopen이 녹음을 퍼블릭 도메인으로 공개
