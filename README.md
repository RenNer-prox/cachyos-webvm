# TinyDOS WebVM

A tiny DOS-like computer running in your browser. The CPU emulator is written in this repository in plain JavaScript. It does **not** use QEMU, WebAssembly QEMU, or an external emulator library.

## Run

```sh
npm install
npm run dev
```

Open the local Vite URL and press **POWER ON**.

## What it is

- A small 8086 real-mode interpreter with 1 MiB of addressable memory.
- A tiny COM-style boot program that actually executes on the emulated CPU.
- DOS INT 21h services used by that boot program (print string and terminate).
- A small DOS-like command environment with local browser file storage.

Commands: `HELP`, `VER`, `CLS`, `DIR`, `ECHO`, `MEM`, `DATE`, `TIME`, `WRITE`, `TYPE`, `DEL`, `REBOOT`.

Example:

```text
A:\\>WRITE NOTE.TXT hello from my DOS
A:\\>DIR
A:\\>TYPE NOTE.TXT
```

Files are saved in this browser's local storage. They are not uploaded.

## Scope

This is an educational, intentionally small 8086/DOS-like machine, **not a complete PC emulator and not MS-DOS**. It currently implements a limited instruction set and a small set of DOS commands. It does not boot arbitrary DOS disks or run arbitrary DOS software yet.
