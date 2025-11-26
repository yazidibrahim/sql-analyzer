#!/usr/bin/env python3
import os
import subprocess
import signal
import sys

PORT = 8000

def kill_port(port):
    try:
        result = subprocess.run(
            ["lsof", "-ti", f":{port}"],
            capture_output=True,
            text=True,
            check=True
        )

        pids = result.stdout.strip().split("\n")
        if not pids or pids == ['']:
            print(f"No process found listening on port {port}.")
            return

        for pid in pids:
            print(f"Killing PID {pid} on port {port}...")
            try:
                os.kill(int(pid), signal.SIGKILL)
            except ProcessLookupError:
                print(f"PID {pid} no longer exists.")

        print(f"✅ All processes on port {port} have been killed.")

    except subprocess.CalledProcessError:
        print(f"No process found listening on port {port}.")

def run_uvicorn(port):
    print(f"🚀 Starting Uvicorn on port {port}...")
    try:
        subprocess.run(["uvicorn", "api:app", "--reload", "--port", str(port)])
    except KeyboardInterrupt:
        print("\n🛑 Uvicorn stopped manually.")

if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else PORT
    kill_port(port)
    run_uvicorn(port)
