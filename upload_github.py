# -*- coding: utf-8 -*-
"""用 GitHub API 把 jizhang-pwa 目录下的文件全部上传到仓库（含子目录）"""
import base64
import json
import os
import sys
import urllib.request
import urllib.error

TOKEN = sys.argv[1]
OWNER = '1121zsy'
REPO = 'jizhang'
API = f'https://api.github.com/repos/{OWNER}/{REPO}'
ROOT = os.path.dirname(os.path.abspath(__file__))  # jizhang-pwa/

SKIP_DIRS = {'__pycache__'}


def req(method, url, payload=None):
    data = json.dumps(payload).encode() if payload is not None else None
    r = urllib.request.Request(url, data=data, method=method)
    r.add_header('Authorization', f'token {TOKEN}')
    r.add_header('Accept', 'application/vnd.github+json')
    r.add_header('User-Agent', 'jizhang-uploader')
    if data is not None:
        r.add_header('Content-Type', 'application/json')
    try:
        with urllib.request.urlopen(r, timeout=60) as resp:
            body = resp.read().decode()
            return resp.status, json.loads(body) if body else None
    except urllib.error.HTTPError as e:
        body = e.read().decode()
        return e.code, body


# 1. 检查 token / 仓库
status, info = req('GET', API)
print('repo check:', status)
if status != 200:
    print(info)
    sys.exit(1)
print('repo:', info['full_name'], '| default_branch:', info.get('default_branch'), '| empty:', info.get('size') == 0)

# 2. 收集文件（相对路径 + base64）
files = []
for dirpath, dirnames, filenames in os.walk(ROOT):
    dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
    for fn in filenames:
        full = os.path.join(dirpath, fn)
        rel = os.path.relpath(full, ROOT).replace(os.sep, '/')
        with open(full, 'rb') as f:
            content = base64.b64encode(f.read()).decode()
        files.append((rel, content))

files.sort()
print('files to upload:', len(files))

# 3. 逐个上传（走 contents API，PUT 自动创建/更新）
failed = []
for rel, content in files:
    payload = {'message': f'add {rel}', 'content': content}
    status, res = req('PUT', f'{API}/contents/{rel}', payload)
    ok = status in (200, 201)
    print(('OK  ' if ok else 'FAIL'), status, rel)
    if not ok:
        failed.append((rel, res))

if failed:
    print('\nFAILED:', json.dumps(failed, ensure_ascii=False, indent=1)[:2000])
    sys.exit(2)
print('\nALL DONE')