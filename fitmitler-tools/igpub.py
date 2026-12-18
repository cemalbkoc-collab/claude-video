#!/usr/bin/env python3
"""fitmitler Instagram publisher via Composio (credential injected by proxy).
usage: igpub.py story <posts-relative path, e.g. gun28/story2.jpg>
       igpub.py carousel <POST_ID> <n> <caption.txt>"""
import json, sys, time, subprocess, os
IG = "40058028060508497"
BASE = "https://raw.githubusercontent.com/cemalbkoc-collab/claude-video/ccr-0413b4c7-2s683k/fitmitler-media/posts/"
CX = os.path.join(os.path.dirname(os.path.abspath(__file__)), "cx.sh")

def cx(tool, args):
    out = subprocess.run([CX, tool, json.dumps(args)], capture_output=True, text=True).stdout
    r = json.loads(out)
    if not r.get("successful", True) or r.get("error"):
        raise SystemExit(f"{tool} FAILED: {r.get('error')}")
    return r.get("data", {})

def wait(cid):
    for _ in range(30):
        st = cx("INSTAGRAM_GET_POST_STATUS", {"creation_id": cid})
        code = st.get("status_code") or st.get("status")
        if code == "FINISHED": return
        if code == "ERROR": raise SystemExit(f"container {cid} ERROR: {st}")
        time.sleep(4)
    raise SystemExit(f"container {cid} timeout")

def publish(cid):
    return cx("INSTAGRAM_CREATE_POST", {"ig_user_id": IG, "creation_id": cid})

cmd = sys.argv[1]
if cmd == "story":
    c = cx("INSTAGRAM_CREATE_MEDIA_CONTAINER", {"ig_user_id": IG, "image_url": BASE + sys.argv[2], "media_type": "STORIES"})
    wait(c["id"]); print("posted story", sys.argv[2], publish(c["id"]))
elif cmd == "carousel":
    pid, n, cap = sys.argv[2], int(sys.argv[3]), open(sys.argv[4]).read().strip()
    kids = []
    for i in range(1, n + 1):
        c = cx("INSTAGRAM_CREATE_MEDIA_CONTAINER", {"ig_user_id": IG, "image_url": f"{BASE}{pid}/{i}.jpg", "is_carousel_item": True})
        wait(c["id"]); kids.append(c["id"])
    c = cx("INSTAGRAM_CREATE_CAROUSEL_CONTAINER", {"ig_user_id": IG, "children": kids, "caption": cap})
    wait(c["id"]); print("posted carousel", pid, publish(c["id"]))
else:
    raise SystemExit(__doc__)
