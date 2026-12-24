"""Check actual CPU/CUDA computation without downloading a model."""
import sys
import argparse
import torch
import torchaudio

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--require-cuda", action="store_true")
    args = parser.parse_args()
    print(sys.version, torch.__version__, torchaudio.__version__, torch.version.cuda)
    x = torch.arange(256, dtype=torch.float32).reshape(16, 16)
    expected = x @ x.T
    print("CPU", expected[0, 0].item())
    if torch.cuda.is_available():
        y = x.cuda()
        torch.testing.assert_close((y @ y.T).cpu(), expected)
        print(torch.cuda.get_device_name(), torch.cuda.get_device_capability(), "CUDA OK")
    elif args.require_cuda:
        raise SystemExit("CUDA unavailable")
    else:
        print("CPU only")
