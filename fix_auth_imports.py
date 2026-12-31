#!/usr/bin/env python3
"""
Replace `import { auth } from '@/auth'` with `import { auth } from '@/lib/api-auth'`
in all API route files, so each route supports both NextAuth and Bearer JWT.
"""
import os
import re

API_DIR = os.path.join(os.path.dirname(__file__), 'app', 'api')

OLD = "import { auth } from '@/auth'"
NEW = "import { auth } from '@/lib/api-auth'"

changed = 0
skipped = 0

for root, _dirs, files in os.walk(API_DIR):
    for fname in files:
        if fname != 'route.ts':
            continue
        path = os.path.join(root, fname)
        with open(path, 'r', encoding='utf-8') as f:
            content = f.read()

        if OLD not in content:
            skipped += 1
            continue

        new_content = content.replace(OLD, NEW)
        with open(path, 'w', encoding='utf-8') as f:
            f.write(new_content)
        changed += 1

print(f"Done. Changed: {changed}, Skipped (no match): {skipped}")
