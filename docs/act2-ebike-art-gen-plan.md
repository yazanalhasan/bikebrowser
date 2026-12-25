# E-bike part sprites: generation plan

Goal: motor, battery, controller, display and wiring read flatter and chunkier than Act 1 (audit #154).
GPU1 only; never GPU0. Keep every output in a stage folder outside the repo until accepted.

1. Lock `bikebrowser-art` and `bikebrowser-gpu`; check there are no nvlddmkm / GPU-related WHEA events.
2. Start ComfyUI from `C:\AI\ComfyUI` with `CUDA_DEVICE_ORDER=PCI_BUS_ID`, `CUDA_VISIBLE_DEVICES=1`,
   `--port 8188 --use-pytorch-cross-attention`.
3. `python scripts/art/comfy_ebike_parts.py --stage <dir> --key motor battery controller display wiring --seed 6101 6102 6103 6104 --denoise 0.45 0.6`
4. `python scripts/art/finish_ebike_parts.py --stage <dir>` and review `sheet_<part>.png`.
5. Accept a candidate only if it beats the authored part AND still matches the part installed on
   `ebike_complete_side` (same shape and colours). Otherwise keep the authored sprite.
6. Stop ComfyUI by PID, release `bikebrowser-gpu`.
