#!/usr/bin/env python3
import os
import sys
import subprocess
import signal
import time

PORT = 3013 # default frontend port

def kill_port(port):
    """Kill any process using the given port, safely."""
    killed_any = False
    pids = set()

    # 1️⃣ Collect PIDs using lsof
    try:
        result = subprocess.run(["lsof", "-ti", f":{port}"], capture_output=True, text=True)
        if result.stdout.strip():
            pids.update(result.stdout.strip().split("\n"))
    except subprocess.CalledProcessError:
        pass

    # 2️⃣ Collect processes running next dev (sh or node)
    ps_result = subprocess.run(["ps", "-eo", "pid,command"], capture_output=True, text=True)
    for line in ps_result.stdout.splitlines():
        if "next dev" in line or ("next" in line and "dev" in line):
            pid = line.strip().split(None, 1)[0]
            pids.add(pid)

    if not pids:
        print(f"No process found using port {port}.")
        return

    for pid in pids:
        try:
            print(f"Killing PID {pid} using port {port}...")
            os.kill(int(pid), signal.SIGKILL)
            killed_any = True
        except ProcessLookupError:
            print(f"PID {pid} already dead.")

    if killed_any:
        print(f"✅ Cleared all processes using port {port}.")
        time.sleep(1.5)  # allow OS to release port
    else:
        print(f"No active process found using port {port}.")

def run_nextjs(port):
    print(f"🚀 Starting Next.js on port {port}...")
    env = os.environ.copy()
    env["PORT"] = str(port)
    subprocess.run(["npm", "run", "dev"], env=env)

if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else PORT
    kill_port(port)
    run_nextjs(port)
